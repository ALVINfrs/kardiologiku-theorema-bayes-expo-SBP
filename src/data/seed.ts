// Seeding konten belajar (T-501, PRD §14).
// Membandingkan app_meta.konten_seed_versi dengan VERSI_KONTEN; bila
// lebih baru: upsert sumber tambahan, glosarium, mitos_fakta (tabel
// sudah ada sejak migrasi #1). Urutan penting: sumber dulu, baru
// glosarium/mitos (FK sumber_id).
import { KB } from '../knowledge/seed';
import type { SqlExecutor } from './db';
import { GLOSARIUM } from '../content/glosarium';
import { MITOS_FAKTA } from '../content/mitos';
import { SUMBER_TAMBAHAN } from '../content/sumberTambahan';
import { ARTIKEL } from '../content/artikel';
import { SOAL } from '../content/soal';
import type { Artikel } from './repositories/belajar';
import type { ArtikelSeed, BlokArtikel } from '../content/artikelSchema';

export interface HasilSeed {
  disisipkan: number;
  dilewati: number;
}

const KUNCI_VERSI_SEED = 'kb_seed_versi';
const KUNCI_VERSI_KONTEN = 'konten_seed_versi';
// VERSI_KONTEN '2' (naik dari '1' di T-511): wiki_bayes ditambahkan ke
// SUMBER_TAMBAHAN setelah '1' terlanjur tersebar ke HP — tanpa kenaikan,
// seed konten ter-skip dan seed belajar gagal FK (bug 2 Des 2026, DEC-66).
// ATURAN: tiap kali SUMBER_TAMBAHAN / GLOSARIUM / MITOS_FAKTA berubah,
// naikkan versi ini; upsert di bawah idempotent, jadi jalankan ulang aman.
const VERSI_KONTEN = '2';

async function diubahPakar(
  ex: SqlExecutor,
  tabel: string,
  klausaWhere: string,
  params: (string | number | null)[],
): Promise<boolean> {
  const baris = await ex.getFirstAsync<{ diubah_pakar: number }>(
    `SELECT diubah_pakar FROM ${tabel} WHERE ${klausaWhere}`,
    params,
  );
  return (baris?.diubah_pakar ?? 0) === 1;
}

export async function seedKbIfNeeded(ex: SqlExecutor): Promise<HasilSeed> {
  const meta = await ex.getFirstAsync<{ value: string }>(
    'SELECT value FROM app_meta WHERE key = ?',
    [KUNCI_VERSI_SEED],
  );
  if (meta?.value === KB.versi) {
    return { disisipkan: 0, dilewati: 0 };
  }

  let disisipkan = 0;
  let dilewati = 0;
  await ex.withTransactionAsync(async () => {
    // Sumber dari acuan seed (hanya teks sitasi tersedia → jenis 'lainnya').
    for (const [id, sitasi] of Object.entries(KB.acuan)) {
      await ex.runAsync(
        `INSERT INTO sumber (id, jenis, judul) VALUES (?, 'lainnya', ?)
         ON CONFLICT(id) DO UPDATE SET judul = excluded.judul`,
        [id, sitasi],
      );
      disisipkan += 1;
    }

    for (const h of KB.hipotesis) {
      if (
        await diubahPakar(ex, 'hipotesis', 'id = ?', [h.id])
      ) {
        dilewati += 1;
        continue;
      }
      await ex.runAsync(
        `INSERT INTO hipotesis (id, urutan, nama, ringkas, deskripsi, saran, keparahan, prior)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           urutan = excluded.urutan, nama = excluded.nama, ringkas = excluded.ringkas,
           deskripsi = excluded.deskripsi, saran = excluded.saran,
           keparahan = excluded.keparahan, prior = excluded.prior`,
        [h.id, h.urutan, h.nama, h.ringkas, h.deskripsi, h.saran, h.keparahan, h.prior],
      );
      disisipkan += 1;
      for (const sumberId of h.acuan) {
        await ex.runAsync(
          `INSERT OR IGNORE INTO hipotesis_sumber (hipotesis_id, sumber_id) VALUES (?, ?)`,
          [h.id, sumberId],
        );
      }
    }

    for (const [urutanVariabel, v] of KB.variabel.entries()) {
      await ex.runAsync(
        `INSERT INTO variabel (id, urutan, kelompok, tipe, pertanyaan, bantuan)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           urutan = excluded.urutan, kelompok = excluded.kelompok, tipe = excluded.tipe,
           pertanyaan = excluded.pertanyaan, bantuan = excluded.bantuan`,
        [v.id, urutanVariabel, v.kelompok, v.tipe, v.pertanyaan, v.bantuan ?? null],
      );
      disisipkan += 1;

      if (v.tipe === 'biner') {
        await ex.runAsync(
          `INSERT INTO nilai_variabel (variabel_id, nilai_id, label, urutan) VALUES (?, 'ya', 'Ya', 0)
           ON CONFLICT(variabel_id, nilai_id) DO UPDATE SET label = excluded.label, urutan = excluded.urutan`,
          [v.id],
        );
        await ex.runAsync(
          `INSERT INTO nilai_variabel (variabel_id, nilai_id, label, urutan) VALUES (?, 'tidak', 'Tidak', 1)
           ON CONFLICT(variabel_id, nilai_id) DO UPDATE SET label = excluded.label, urutan = excluded.urutan`,
          [v.id],
        );
        for (const [i, pYa] of v.pYa.entries()) {
          const hipId = KB.hipotesis[i].id;
          for (const [nilaiId, p] of [
            ['ya', pYa],
            ['tidak', 1 - pYa],
          ] as const) {
            if (
              await diubahPakar(ex, 'likelihood', 'hipotesis_id = ? AND variabel_id = ? AND nilai_id = ?', [
                hipId,
                v.id,
                nilaiId,
              ])
            ) {
              dilewati += 1;
              continue;
            }
            await ex.runAsync(
              `INSERT INTO likelihood (hipotesis_id, variabel_id, nilai_id, p) VALUES (?, ?, ?, ?)
               ON CONFLICT(hipotesis_id, variabel_id, nilai_id) DO UPDATE SET p = excluded.p`,
              [hipId, v.id, nilaiId, p],
            );
            disisipkan += 1;
          }
        }
      } else {
        for (const [j, nilai] of v.nilai.entries()) {
          await ex.runAsync(
            `INSERT INTO nilai_variabel (variabel_id, nilai_id, label, urutan) VALUES (?, ?, ?, ?)
             ON CONFLICT(variabel_id, nilai_id) DO UPDATE SET label = excluded.label, urutan = excluded.urutan`,
            [v.id, nilai.id, nilai.label, j],
          );
          for (const [i, baris] of v.p.entries()) {
            const hipId = KB.hipotesis[i].id;
            if (
              await diubahPakar(ex, 'likelihood', 'hipotesis_id = ? AND variabel_id = ? AND nilai_id = ?', [
                hipId,
                v.id,
                nilai.id,
              ])
            ) {
              dilewati += 1;
              continue;
            }
            await ex.runAsync(
              `INSERT INTO likelihood (hipotesis_id, variabel_id, nilai_id, p) VALUES (?, ?, ?, ?)
               ON CONFLICT(hipotesis_id, variabel_id, nilai_id) DO UPDATE SET p = excluded.p`,
              [hipId, v.id, nilai.id, baris[j]],
            );
            disisipkan += 1;
          }
        }
      }
    }

    await ex.runAsync(
      `INSERT INTO kb_versi (versi, status, catatan, dibuat_pada) VALUES (?, ?, ?, ?)`,
      [KB.versi, KB.status, KB.catatan, new Date().toISOString()],
    );
    await ex.runAsync(
      `INSERT INTO app_meta (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      [KUNCI_VERSI_SEED, KB.versi],
    );
  });
  return { disisipkan, dilewati };
}

export async function seedKontenIfNeeded(ex: SqlExecutor): Promise<HasilSeed> {
  const meta = await ex.getFirstAsync<{ value: string }>(
    'SELECT value FROM app_meta WHERE key = ?',
    [KUNCI_VERSI_KONTEN],
  );
  if (meta?.value === VERSI_KONTEN) {
    return { disisipkan: 0, dilewati: 0 };
  }

  let disisipkan = 0;
  await ex.withTransactionAsync(async () => {
    for (const s of SUMBER_TAMBAHAN) {
      await ex.runAsync(
        `INSERT INTO sumber (id, jenis, judul, penulis, tahun, url) VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           jenis = excluded.jenis, judul = excluded.judul,
           penulis = excluded.penulis, tahun = excluded.tahun, url = excluded.url`,
        [s.id, s.jenis, s.judul, s.penulis ?? null, s.tahun ?? null, s.url ?? null],
      );
      disisipkan += 1;
    }

    for (const g of GLOSARIUM) {
      await ex.runAsync(
        `INSERT INTO glosarium (istilah, definisi, sumber_id) VALUES (?, ?, ?)
         ON CONFLICT(istilah) DO UPDATE SET
           definisi = excluded.definisi, sumber_id = excluded.sumber_id`,
        [g.id, g.definisi, g.sumberId ?? null],
      );
      disisipkan += 1;
    }

    for (const m of MITOS_FAKTA) {
      await ex.runAsync(
        `INSERT INTO mitos_fakta (id, pernyataan, adalah_fakta, penjelasan, sumber_id) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           pernyataan = excluded.pernyataan, adalah_fakta = excluded.adalah_fakta,
           penjelasan = excluded.penjelasan, sumber_id = excluded.sumber_id`,
        [m.id, m.pernyataan, m.benar ? 1 : 0, m.penjelasan, m.sumberId],
      );
      disisipkan += 1;
    }

    await ex.runAsync(
      `INSERT INTO app_meta (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      [KUNCI_VERSI_KONTEN, VERSI_KONTEN],
    );
  });
  return { disisipkan, dilewati: 0 };
}

// Taksonomi topik belajar (T-508, PRD Lampiran F.1).
const TOPIK: { id: string; urutan: number; nama: string; hipotesis: string[] }[] = [
  { id: 'konduksi_ekg', urutan: 1, nama: 'Sistem konduksi dan membaca EKG', hipotesis: [] },
  { id: 'sinus', urutan: 2, nama: 'Irama sinus (normal, takikardia, bradikardia)', hipotesis: ['normal', 'sinus_takikardia', 'sinus_bradikardia'] },
  { id: 'fibrilasi_atrium', urutan: 3, nama: 'Fibrilasi atrium', hipotesis: ['fibrilasi_atrium'] },
  { id: 'atrial_flutter', urutan: 4, nama: 'Atrial flutter', hipotesis: ['atrial_flutter'] },
  { id: 'svt', urutan: 5, nama: 'Takikardia supraventrikular', hipotesis: ['svt'] },
  { id: 'pvc', urutan: 6, nama: 'Kontraksi prematur ventrikel', hipotesis: ['pvc'] },
  { id: 'vt', urutan: 7, nama: 'Takikardia ventrikel', hipotesis: ['vt'] },
  { id: 'wpw', urutan: 8, nama: 'Sindrom WPW', hipotesis: ['wpw'] },
  { id: 'long_qt', urutan: 9, nama: 'Sindrom Long QT', hipotesis: ['long_qt'] },
  { id: 'brugada', urutan: 10, nama: 'Sindrom Brugada', hipotesis: ['brugada'] },
  { id: 'blok_av', urutan: 11, nama: 'Blok AV', hipotesis: ['blok_av'] },
  { id: 'tanda_bahaya', urutan: 12, nama: 'Tanda bahaya dan kapan ke IGD', hipotesis: [] },
  { id: 'gaya_hidup', urutan: 13, nama: 'Gaya hidup sehat untuk jantung', hipotesis: [] },
  { id: 'bayes', urutan: 14, nama: 'Konsep Teorema Bayes', hipotesis: [] },
];

const KUNCI_VERSI_TOPIK = 'topik_seed_versi';
const VERSI_TOPIK = '1';
const KUNCI_VERSI_BELAJAR = 'belajar_seed_versi';
// DEC-66: '2' video konduksi, '3' video ekg-dasar, '4' video nadi-bahaya
// (2 Des 2026).
const VERSI_BELAJAR = '6';

/** Isi teks (isi_md) dari blok artikel — untuk kolom lama artikel. */
function isiMdDariBlok(blok: BlokArtikel[]): string {
  const baris: string[] = [];
  for (const b of blok) {
    if (b.tipe === 'judul' || b.tipe === 'paragraf' || b.tipe === 'callout') {
      baris.push(b.teks);
    } else if (b.tipe === 'daftar') {
      baris.push(...b.butir);
    } else if (b.tipe === 'gambar') {
      baris.push(b.alt);
    }
  }
  return baris.join('\n\n');
}

/**
 * Artikel seed (modul kode) ⇒ baris Artikel (bentuk repository).
 * Pemetaan SAMA dengan INSERT di seedBelajarIfNeeded — B1 memakai ini
 * sebagai fallback bila tabel artikel kosong (seed belum jalan).
 */
export function artikelSeedKeArtikel(a: ArtikelSeed): Artikel {
  const topik = TOPIK.find((t) => t.id === a.topikId);
  const hipotesisId =
    topik && topik.hipotesis.length === 1 ? topik.hipotesis[0] : null;
  return {
    id: a.id,
    kategori: a.topikId,
    judul: a.judul,
    ringkasan: null,
    isiMd: isiMdDariBlok(a.blok),
    hipotesisId,
    sumberId: a.sumberId,
    divalidasi: 0,
    bawaan: 1,
    topikId: a.topikId,
    blokJson: JSON.stringify(a.blok),
    menitBaca: a.menitBaca,
    status: a.status,
  };
}

export async function seedBelajarIfNeeded(ex: SqlExecutor): Promise<HasilSeed> {
  const meta = await ex.getFirstAsync<{ value: string }>(
    'SELECT value FROM app_meta WHERE key = ?',
    [KUNCI_VERSI_BELAJAR],
  );
  if (meta?.value === VERSI_BELAJAR) {
    return { disisipkan: 0, dilewati: 0 };
  }

  let disisipkan = 0;
  await ex.withTransactionAsync(async () => {
    for (const a of ARTIKEL) {
      const topik = TOPIK.find((t) => t.id === a.topikId);
      const hipotesisId = topik && topik.hipotesis.length === 1 ? topik.hipotesis[0] : null;
      try {
        await ex.runAsync(
          `INSERT INTO artikel (id, kategori, judul, ringkasan, isi_md, hipotesis_id, sumber_id, divalidasi, bawaan, topik_id, blok_json, menit_baca, status)
           VALUES (?, ?, ?, NULL, ?, ?, ?, 0, 1, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             kategori = excluded.kategori, judul = excluded.judul, isi_md = excluded.isi_md,
             hipotesis_id = excluded.hipotesis_id, sumber_id = excluded.sumber_id,
             topik_id = excluded.topik_id, blok_json = excluded.blok_json,
             menit_baca = excluded.menit_baca, status = excluded.status`,
          [
            a.id,
            a.topikId,
            a.judul,
            isiMdDariBlok(a.blok),
            hipotesisId,
            a.sumberId,
            a.topikId,
            JSON.stringify(a.blok),
            a.menitBaca,
            a.status,
          ],
        );
      } catch (e) {
        // Log id + tabel sebelum lempar ulang: pesan FK mentah tidak
        // menyebut baris mana yang gagal (bug 2 Des 2026).
        console.error('[seed-belajar] gagal menyisipkan artikel', a.id, e);
        throw e;
      }
      disisipkan += 1;
    }

    for (const s of SOAL) {
      try {
        await ex.runAsync(
          `INSERT INTO soal (id, topik_id, tipe, tingkat, pertanyaan, ilustrasi_id, opsi_json, kunci_json, toleransi, penjelasan, sumber_id, status, bawaan)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
           ON CONFLICT(id) DO UPDATE SET
             topik_id = excluded.topik_id, tipe = excluded.tipe, tingkat = excluded.tingkat,
             pertanyaan = excluded.pertanyaan, ilustrasi_id = excluded.ilustrasi_id,
             opsi_json = excluded.opsi_json, kunci_json = excluded.kunci_json,
             toleransi = excluded.toleransi, penjelasan = excluded.penjelasan,
             sumber_id = excluded.sumber_id, status = excluded.status`,
          [
            s.id,
            s.topikId,
            s.tipe,
            s.tingkat,
            s.pertanyaan,
            s.ilustrasiId,
            s.opsiJson,
            s.kunciJson,
            s.toleransi,
            s.penjelasan,
            s.sumberId,
            s.status,
          ],
        );
      } catch (e) {
        console.error('[seed-belajar] gagal menyisipkan soal', s.id, e);
        throw e;
      }
      disisipkan += 1;
    }

    await ex.runAsync(
      `INSERT INTO app_meta (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      [KUNCI_VERSI_BELAJAR, VERSI_BELAJAR],
    );
  });
  return { disisipkan, dilewati: 0 };
}

export async function seedTopikIfNeeded(ex: SqlExecutor): Promise<HasilSeed> {
  const meta = await ex.getFirstAsync<{ value: string }>(
    'SELECT value FROM app_meta WHERE key = ?',
    [KUNCI_VERSI_TOPIK],
  );
  if (meta?.value === VERSI_TOPIK) {
    return { disisipkan: 0, dilewati: 0 };
  }

  let disisipkan = 0;
  await ex.withTransactionAsync(async () => {
    // Sumber internal (PRD Lampiran F.3): dipakai soal tanda bahaya.
    await ex.runAsync(
      `INSERT INTO sumber (id, jenis, judul) VALUES (?, 'lainnya', ?)
       ON CONFLICT(id) DO UPDATE SET judul = excluded.judul`,
      ['aturan_aplikasi', 'Aturan tanda bahaya Kardiologiku, PRD §11.2'],
    );
    disisipkan += 1;

    for (const t of TOPIK) {
      await ex.runAsync(
        `INSERT INTO topik (id, urutan, nama, ringkas) VALUES (?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET urutan = excluded.urutan, nama = excluded.nama`,
        [t.id, t.urutan, t.nama, null],
      );
      disisipkan += 1;
      for (const hipId of t.hipotesis) {
        await ex.runAsync(
          `INSERT OR IGNORE INTO topik_hipotesis (topik_id, hipotesis_id) VALUES (?, ?)`,
          [t.id, hipId],
        );
      }
    }

    await ex.runAsync(
      `INSERT INTO app_meta (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      [KUNCI_VERSI_TOPIK, VERSI_TOPIK],
    );
  });
  return { disisipkan, dilewati: 0 };
}

// R3-16: berita kurasi (DEC-95) — 8 tautan ke sumber nyata yang
// terverifikasi (WHO, AHA, Mayo Clinic, Cleveland Clinic, BHF);
// ringkasan ditulis sendiri (maks 200 karakter); tanggal = tanggal
// kurasi, BUKAN tanggal terbit halaman. Tanpa fetch, tanpa gambar
// eksternal — gambar = ilustrasi kode (DEC-91).
const KUNCI_VERSI_BERITA = 'berita_seed_versi';
const VERSI_BERITA = '1';

const BERITA_SEED: {
  id: string;
  judul: string;
  ringkasan: string;
  sumberNama: string;
  url: string;
  ilustrasiId: string;
}[] = [
  {
    id: 'seed-berita-who-cvd',
    judul: 'Penyakit jantung masih penyebab kematian utama di dunia',
    ringkasan:
      'WHO mencatat sekitar 19,8 juta orang meninggal akibat penyakit kardiovaskular pada 2022 — sekitar 32% dari seluruh kematian di dunia. Sebagian besar bisa dicegah.',
    sumberNama: 'WHO',
    url: 'https://www.who.int/news-room/fact-sheets/detail/cardiovascular-diseases-(cvds)',
    ilustrasiId: 'il_konduksi',
  },
  {
    id: 'seed-berita-aha-afib',
    judul: 'Hidup dengan fibrilasi atrium: panduan dari American Heart Association',
    ringkasan:
      'Fibrilasi atrium membuat detak jantung tidak teratur dan menaikkan risiko stroke. Panduan AHA ini menjelaskan cara mengenali, mengelola, dan menurunkan risikonya.',
    sumberNama: 'American Heart Association',
    url: 'https://www.heart.org/en/health-topics/atrial-fibrillation',
    ilustrasiId: 'il_ekg_fibrilasi_atrium',
  },
  {
    id: 'seed-berita-mayo-aritmia',
    judul: 'Aritmia: detak terlalu cepat, terlalu lambat, atau tidak teratur',
    ringkasan:
      'Mayo Clinic menjelaskan aritmia — takikardia di atas 100 denyut per menit, bradikardia di bawah 60, serta jenis-jenisnya seperti fibrilasi atrium, flutter, SVT, dan takikardia ventrikel.',
    sumberNama: 'Mayo Clinic',
    url: 'https://www.mayoclinic.org/diseases-conditions/heart-arrhythmia/symptoms-causes/syc-20350668',
    ilustrasiId: 'il_gelombang_pqrst',
  },
  {
    id: 'seed-berita-cleveland-aritmia',
    judul: 'Pilihan penanganan aritmia: dari obat sampai alat pacu jantung',
    ringkasan:
      'Cleveland Clinic merangkum penanganan aritmia berdasarkan jenis dan beratnya: obat, perubahan gaya hidup, kardioversi, ablasi, pacemaker, ICD, sampai operasi.',
    sumberNama: 'Cleveland Clinic',
    url: 'https://my.clevelandclinic.org/health/diseases/16749-arrhythmia',
    ilustrasiId: 'il_bpm_kategori',
  },
  {
    id: 'seed-berita-bhf-afib',
    judul: 'Fibrilasi atrium: kenali gejalanya dari denyut nadi',
    ringkasan:
      'British Heart Foundation menjelaskan fibrilasi atrium: sinyal listrik di serambi jantung tidak terkirim dengan baik sehingga detak jadi acak. Denyut istirahat normal 60–100 per menit.',
    sumberNama: 'British Heart Foundation',
    url: 'https://www.bhf.org.uk/informationsupport/conditions/atrial-fibrillation',
    ilustrasiId: 'il_nadi_cara',
  },
  {
    id: 'seed-berita-mayo-ekg',
    judul: 'EKG: cara dokter membaca irama jantungmu',
    ringkasan:
      'Elektrokardiogram merekam seberapa cepat atau lambat jantung berdetak dan membantu menemukan aritmia serta bekas serangan jantung. Ada juga monitor portabel seperti Holter.',
    sumberNama: 'Mayo Clinic',
    url: 'https://www.mayoclinic.org/tests-procedures/ekg/about/pac-20384983',
    ilustrasiId: 'il_ekg_normal',
  },
  {
    id: 'seed-berita-cleveland-ekg',
    judul: 'Tes EKG 12-lead: 10 detik merekam, 10 menit persiapan',
    ringkasan:
      'Cleveland Clinic menjelaskan jalannya tes EKG: 12 elektroda ditempel di dada, lengan, dan tungkai, lalu komputer menggambar pola gelombang listrik jantung. Tesnya berisiko rendah.',
    sumberNama: 'Cleveland Clinic',
    url: 'https://my.clevelandclinic.org/health/diagnostics/16953-electrocardiogram-ekg',
    ilustrasiId: 'il_konduksi',
  },
  {
    id: 'seed-berita-aha-takikardia',
    judul: 'Takikardia: detak istirahat di atas 100 per menit',
    ringkasan:
      'American Heart Association menjelaskan takikardia: SVT dari serambi, takikardia sinus dari nodus sinus, dan takikardia ventrikel dari bilik — semuanya didiagnosis lewat EKG.',
    sumberNama: 'American Heart Association',
    url: 'https://www.heart.org/en/health-topics/arrhythmia/about-arrhythmia/tachycardia--fast-heart-rate',
    ilustrasiId: 'il_ekg_sinus_takikardia',
  },
];

export async function seedBeritaIfNeeded(ex: SqlExecutor): Promise<HasilSeed> {
  const meta = await ex.getFirstAsync<{ value: string }>(
    'SELECT value FROM app_meta WHERE key = ?',
    [KUNCI_VERSI_BERITA],
  );
  if (meta?.value === VERSI_BERITA) {
    return { disisipkan: 0, dilewati: 0 };
  }

  let disisipkan = 0;
  await ex.withTransactionAsync(async () => {
    for (const b of BERITA_SEED) {
      await ex.runAsync(
        `INSERT INTO berita (id, judul, ringkasan, sumber_nama, url, tanggal, dibuat_oleh, diambil_pada, ilustrasi_id)
         VALUES (?, ?, ?, ?, ?, '2026-12-03', NULL, '2026-12-03T00:00:00.000Z', ?)
         ON CONFLICT(id) DO UPDATE SET
           judul = excluded.judul, ringkasan = excluded.ringkasan,
           sumber_nama = excluded.sumber_nama, url = excluded.url,
           tanggal = excluded.tanggal, ilustrasi_id = excluded.ilustrasi_id`,
        [b.id, b.judul, b.ringkasan, b.sumberNama, b.url, b.ilustrasiId],
      );
      disisipkan += 1;
    }

    await ex.runAsync(
      `INSERT INTO app_meta (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      [KUNCI_VERSI_BERITA, VERSI_BERITA],
    );
  });
  return { disisipkan, dilewati: 0 };
}
