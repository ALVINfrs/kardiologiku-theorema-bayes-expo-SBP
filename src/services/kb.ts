// Layanan Mode Pakar (T-506, PRD T-506): editor hipotesis/variabel +
// kurasi artikel/soal. Tiap perubahan: alasan wajib, validasi
// (0<p<1, jumlah baris = 1), log ke log_perubahan_kb, versi KB naik,
// baris KB ditandai diubah_pakar (seed ulang tidak menimpanya).
// Modul ini memakai acak malas (B22) — dites di Vitest dengan mock
// (rantai impornya merujuk __DEV__ — lihat pelajaran T-513).
import { acakByte } from '../lib/acak';
import { buatExecutor, dapatkanDb, type SqlExecutor } from '../data/db';
import {
  KbRepository,
  type EntriLog,
  type PatchHipotesisDb,
} from '../data/repositories/kb';
import {
  ArtikelRepository,
  SoalRepository,
  type SoalBaru,
} from '../data/repositories/belajar';
import type { BasisPengetahuan, Keparahan, StatusData } from '../engine/types';
import { can, type Peran } from '../lib/rbac';
import {
  PAKAR_ALASAN_WAJIB,
  PAKAR_IMPOR_JSON_TIDAK_VALID,
  PAKAR_IMPOR_STRUKTUR,
  PAKAR_P_TIDAK_VALID,
  PAKAR_SOAL_TIDAK_VALID,
  PAKAR_STATUS_TIDAK_VALID,
  PAKAR_SUMBER_TIDAK_ADA,
  PAKAR_TIDAK_ADA_PERUBAHAN,
  PAKAR_TIDAK_BOLEH_KB,
  PAKAR_TIDAK_BOLEH_KONTEN,
  PAKAR_TIDAK_DITEMUKAN,
} from '../content/strings';
import { batalkanCacheArtikel, batalkanCacheSoal } from './cacheBelajar';
import { keHex } from './kataSandi';
import { parseBasisPengetahuan } from '../knowledge/validate';

export type { EntriLog };

export interface DepsKb {
  ex?: SqlExecutor;
  repoKb?: KbRepository;
  repoArtikel?: ArtikelRepository;
  repoSoal?: SoalRepository;
}

export interface PatchHipotesis {
  prior?: number;
  nama?: string;
  ringkas?: string;
  deskripsi?: string;
  saran?: string;
  keparahan?: Keparahan;
  status?: StatusData;
  acuan?: string[];
}

export interface PerubahanLikelihood {
  hipotesisId: string;
  nilaiId: string;
  p: number;
  sumberId?: string | null;
}

export interface PatchVariabel {
  pertanyaan?: string;
  bantuan?: string | null;
  likelihood?: PerubahanLikelihood[];
}

export type StatusArtikel = 'draf' | 'siap';
export type StatusSoal = 'estimasi' | 'draf' | 'tervalidasi';

/** Soal baru dari pakar: id dibuat layanan, status default 'draf'. */
export type SoalPakarBaru = Omit<SoalBaru, 'id' | 'bawaan' | 'status'> & {
  status?: StatusSoal;
};

const STATUS_ARTIKEL: StatusArtikel[] = ['draf', 'siap'];
const STATUS_SOAL: StatusSoal[] = ['estimasi', 'draf', 'tervalidasi'];
const TIPE_SOAL: SoalBaru['tipe'][] = ['pg', 'bs', 'urut', 'cocok', 'ekg', 'hitung', 'kasus'];

interface Konteks {
  ex: SqlExecutor;
  repoKb: KbRepository;
  repoArtikel: ArtikelRepository;
  repoSoal: SoalRepository;
}

async function konteks(deps: DepsKb): Promise<Konteks> {
  const ex = deps.ex ?? buatExecutor(await dapatkanDb());
  return {
    ex,
    repoKb: deps.repoKb ?? new KbRepository(ex),
    repoArtikel: deps.repoArtikel ?? new ArtikelRepository(ex),
    repoSoal: deps.repoSoal ?? new SoalRepository(ex),
  };
}

function pastikanAlasan(alasan: string): string {
  const bersih = alasan.trim();
  if (bersih === '') throw new Error(PAKAR_ALASAN_WAJIB);
  return bersih;
}

function pastikanPeluang(p: number): void {
  if (typeof p !== 'number' || !Number.isFinite(p) || p <= 0 || p >= 1) {
    throw new Error(PAKAR_P_TIDAK_VALID);
  }
}

function pastikanBolehKb(peran: Peran): void {
  if (!can(peran, 'ubahKb')) throw new Error(PAKAR_TIDAK_BOLEH_KB);
}

function pastikanBolehKonten(peran: Peran): void {
  if (!can(peran, 'validasiKonten')) throw new Error(PAKAR_TIDAK_BOLEH_KONTEN);
}

async function pastikanSumberAda(ex: SqlExecutor, sumberId: string): Promise<void> {
  const baris = await ex.getFirstAsync<{ id: string }>(
    'SELECT id FROM sumber WHERE id = ?',
    [sumberId],
  );
  if (!baris) throw new Error(PAKAR_SUMBER_TIDAK_ADA);
}

async function pastikanAda(
  ex: SqlExecutor,
  tabel: string,
  id: string,
): Promise<void> {
  const baris = await ex.getFirstAsync<{ id: string }>(
    `SELECT id FROM ${tabel} WHERE id = ?`,
    [id],
  );
  if (!baris) throw new Error(PAKAR_TIDAK_DITEMUKAN);
}

function sekarang(): string {
  return new Date().toISOString();
}

/** Cache KB di memori (E2E-1). Dipanggil tiap tulis KB berhasil; tes memakai
 * ini untuk mengosongkan cache antar tes (satu proses = satu DB di aplikasi). */
let kbCache: BasisPengetahuan | null = null;

// R2-4: janji muat yang sedang jalan (jalur default saja) — pemanggil
// bersamaan (hub + ketuk 'Coba lagi' + deteksi) berbagi SATU muat, bukan
// masing-masing memulai 8 query baru. Tanpa ini, tiap 'Coba lagi' di HP
// Alvin memulai muat 10–40 dtk baru dari nol.
let janjiKb: Promise<BasisPengetahuan> | null = null;

export function batalkanCacheKb(): void {
  kbCache = null;
  janjiKb = null;
}

export async function muatKb(deps: DepsKb = {}): Promise<BasisPengetahuan> {
  // E2E-1: cache KB di memori (jalur default saja). Di HP Alvin muatKb()
  // >5 dtk (8 query + rakit 600 baris likelihood di JS yang 50–80x lebih
  // lambat dari Node) — hub + tiap editor + deteksi + ekspor masing-masing
  // memanggilnya, jadi tanpa cache tiap buka Mode Pakar = muat penuh lagi.
  // Jalur DI (deps.repoKb/ex) TIDAK di-cache: tes memakai DB segar per tes.
  const jalurDefault = deps.repoKb === undefined && deps.ex === undefined;
  if (jalurDefault && kbCache !== null) {
    return kbCache;
  }
  if (jalurDefault && janjiKb !== null) {
    return janjiKb;
  }
  // `let` dulu (bukan `const` + acuan-diri): TS2454 menolak `const janji`
  // yang dirujuk di dalam inisialisasinya sendiri.
  const janji = (async () => {
    const { repoKb } = await konteks(deps);
    return repoKb.muat();
  })();
  if (jalurDefault) {
    janjiKb = janji;
    // Cache diisi di sini (bukan di dalam janji): penangan .then jalan
    // sesudah penugasan, jadi tidak ada acuan-diri (TS2454). Janji yang
    // selesai (sukses/gagal) dibuang supaya percobaan berikut boleh
    // mencoba lagi (pola dapatkanDb) — sukses sudah di-cache. Bila penulis
    // membatalkan cache di tengah muat, janjiKb sudah null dan hasil basi
    // ini tidak masuk cache.
    void janji.then(
      (kb) => {
        if (janjiKb === janji) {
          kbCache = kb;
          janjiKb = null;
        }
      },
      () => {
        if (janjiKb === janji) janjiKb = null;
      },
    );
  }
  return janji;
}

export async function detailHipotesis(
  id: string,
  deps: DepsKb = {},
): Promise<import('../data/repositories/kb').DetailHipotesis | null> {
  const { repoKb } = await konteks(deps);
  return repoKb.detailHipotesis(id);
}

export async function detailVariabel(
  id: string,
  deps: DepsKb = {},
): Promise<import('../data/repositories/kb').DetailVariabel | null> {
  const { repoKb } = await konteks(deps);
  return repoKb.detailVariabel(id);
}

export async function versiKb(deps: DepsKb = {}): Promise<string> {
  const { repoKb } = await konteks(deps);
  return (await repoKb.versiTerbaru()).versi;
}

export async function daftarLog(deps: DepsKb = {}): Promise<EntriLog[]> {
  const { repoKb } = await konteks(deps);
  return repoKb.daftarLog();
}

export async function ubahHipotesis(
  peran: Peran,
  id: string,
  patch: PatchHipotesis,
  alasan: string,
  userId: string,
  deps: DepsKb = {},
): Promise<void> {
  pastikanBolehKb(peran);
  const alasanBersih = pastikanAlasan(alasan);
  if (patch.prior !== undefined) pastikanPeluang(patch.prior);
  if (
    patch.keparahan !== undefined &&
    !(['rendah', 'sedang', 'tinggi', 'darurat'] as const).includes(patch.keparahan)
  ) {
    throw new Error(PAKAR_STATUS_TIDAK_VALID);
  }
  if (
    patch.status !== undefined &&
    !(['estimasi', 'literatur', 'tervalidasi'] as const).includes(patch.status)
  ) {
    throw new Error(PAKAR_STATUS_TIDAK_VALID);
  }
  const { ex, repoKb } = await konteks(deps);
  if (patch.acuan !== undefined) {
    for (const sumberId of patch.acuan) {
      await pastikanSumberAda(ex, sumberId);
    }
  }
  const lama = await repoKb.detailHipotesis(id);
  if (!lama) throw new Error(PAKAR_TIDAK_DITEMUKAN);
  // Diff hanya field yang disediakan + benar-benar berubah.
  const lamaJson: Record<string, unknown> = {};
  const baruJson: Record<string, unknown> = {};
  const dbPatch: PatchHipotesisDb = {};
  const bandingkan = <K extends keyof PatchHipotesisDb>(
    kunci: K,
    nilaiBaru: PatchHipotesisDb[K] | undefined,
    nilaiLama: PatchHipotesisDb[K],
  ): void => {
    if (nilaiBaru === undefined || nilaiBaru === nilaiLama) return;
    lamaJson[kunci] = nilaiLama;
    baruJson[kunci] = nilaiBaru;
    dbPatch[kunci] = nilaiBaru;
  };
  bandingkan('prior', patch.prior, lama.prior);
  bandingkan('nama', patch.nama, lama.nama);
  bandingkan('ringkas', patch.ringkas, lama.ringkas);
  bandingkan('deskripsi', patch.deskripsi, lama.deskripsi);
  bandingkan('saran', patch.saran, lama.saran);
  bandingkan('keparahan', patch.keparahan, lama.keparahan);
  bandingkan('status', patch.status, lama.status);
  const acuanBerubah =
    patch.acuan !== undefined &&
    JSON.stringify([...patch.acuan].sort()) !== JSON.stringify([...lama.acuan].sort());
  if (acuanBerubah) {
    lamaJson.acuan = lama.acuan;
    baruJson.acuan = patch.acuan;
  }
  if (Object.keys(baruJson).length === 0) throw new Error(PAKAR_TIDAK_ADA_PERUBAHAN);
  await ex.withTransactionAsync(async () => {
    const berubah = await repoKb.ubahHipotesis(id, dbPatch);
    if (berubah !== 1) throw new Error(PAKAR_TIDAK_DITEMUKAN);
    if (acuanBerubah && patch.acuan !== undefined) {
      await repoKb.gantiAcuan(id, patch.acuan);
    }
    await repoKb.catatLog({
      userId,
      waktu: sekarang(),
      entitas: 'hipotesis',
      entitasRef: id,
      nilaiLama: JSON.stringify(lamaJson),
      nilaiBaru: JSON.stringify(baruJson),
      alasan: alasanBersih,
    });
    await repoKb.naikkanVersi(`Pakar: hipotesis ${id}`);
  });
  batalkanCacheKb();
}

export async function ubahVariabel(
  peran: Peran,
  id: string,
  patch: PatchVariabel,
  alasan: string,
  userId: string,
  deps: DepsKb = {},
): Promise<void> {
  pastikanBolehKb(peran);
  const alasanBersih = pastikanAlasan(alasan);
  if (patch.pertanyaan !== undefined && patch.pertanyaan.trim() === '') {
    throw new Error(PAKAR_SOAL_TIDAK_VALID);
  }
  for (const ubah of patch.likelihood ?? []) {
    pastikanPeluang(ubah.p);
  }
  const { ex, repoKb } = await konteks(deps);
  for (const ubah of patch.likelihood ?? []) {
    if (ubah.sumberId !== undefined && ubah.sumberId !== null) {
      await pastikanSumberAda(ex, ubah.sumberId);
    }
  }
  const lama = await repoKb.detailVariabel(id);
  if (!lama) throw new Error(PAKAR_TIDAK_DITEMUKAN);
  const adaPerubahanTeks =
    (patch.pertanyaan !== undefined && patch.pertanyaan !== lama.pertanyaan) ||
    (patch.bantuan !== undefined && patch.bantuan !== lama.bantuan);
  // Validasi tiap baris likelihood ada + benar-benar berubah.
  const perubahan: {
    hipotesisId: string;
    nilaiId: string;
    p: number;
    sumberId?: string | null;
    pLama: number;
    sumberLama: string | null;
  }[] = [];
  for (const ubah of patch.likelihood ?? []) {
    const baris = lama.likelihood.find(
      (l) => l.hipotesisId === ubah.hipotesisId && l.nilaiId === ubah.nilaiId,
    );
    if (!baris) throw new Error(PAKAR_TIDAK_DITEMUKAN);
    if (
      ubah.p === baris.p &&
      (ubah.sumberId === undefined || ubah.sumberId === baris.sumberId)
    ) {
      continue;
    }
    perubahan.push({
      ...ubah,
      pLama: baris.p,
      sumberLama: baris.sumberId,
    });
  }
  if (!adaPerubahanTeks && perubahan.length === 0) {
    throw new Error(PAKAR_TIDAK_ADA_PERUBAHAN);
  }
  await ex.withTransactionAsync(async () => {
    if (adaPerubahanTeks) {
      const berubah = await repoKb.ubahVariabel(id, {
        pertanyaan: patch.pertanyaan,
        bantuan: patch.bantuan,
      });
      if (berubah !== 1) throw new Error(PAKAR_TIDAK_DITEMUKAN);
      await repoKb.catatLog({
        userId,
        waktu: sekarang(),
        entitas: 'variabel',
        entitasRef: id,
        nilaiLama: JSON.stringify({
          pertanyaan: lama.pertanyaan,
          bantuan: lama.bantuan,
        }),
        nilaiBaru: JSON.stringify({
          pertanyaan: patch.pertanyaan ?? lama.pertanyaan,
          bantuan: patch.bantuan ?? lama.bantuan,
        }),
        alasan: alasanBersih,
      });
    }
    for (const ubah of perubahan) {
      const berubah = await repoKb.ubahLikelihood(ubah.hipotesisId, id, ubah.nilaiId, {
        p: ubah.p,
        sumberId: ubah.sumberId,
      });
      if (berubah !== 1) throw new Error(PAKAR_TIDAK_DITEMUKAN);
      // Variabel biner: jaga invarian p(tidak) = 1 - p(ya) (seed).
      const cermin =
        lama.tipe === 'biner'
          ? ubah.nilaiId === 'ya'
            ? 'tidak'
            : ubah.nilaiId === 'tidak'
              ? 'ya'
              : null
          : null;
      let pCermin: number | null = null;
      if (cermin) {
        pCermin = 1 - ubah.p;
        const berubahCermin = await repoKb.ubahLikelihood(
          ubah.hipotesisId,
          id,
          cermin,
          { p: pCermin },
        );
        if (berubahCermin !== 1) throw new Error(PAKAR_TIDAK_DITEMUKAN);
      }
      await repoKb.catatLog({
        userId,
        waktu: sekarang(),
        entitas: 'likelihood',
        entitasRef: `${id}|${ubah.hipotesisId}|${ubah.nilaiId}`,
        nilaiLama: JSON.stringify({ p: ubah.pLama, sumberId: ubah.sumberLama }),
        nilaiBaru: JSON.stringify({
          p: ubah.p,
          sumberId: ubah.sumberId ?? ubah.sumberLama,
          ...(pCermin === null ? {} : { [`p_${cermin}`]: pCermin }),
        }),
        alasan: alasanBersih,
      });
    }
    await repoKb.naikkanVersi(`Pakar: variabel ${id}`);
  });
  batalkanCacheKb();
}

export async function ubahStatusArtikel(
  peran: Peran,
  id: string,
  status: StatusArtikel,
  alasan: string,
  userId: string,
  deps: DepsKb = {},
): Promise<void> {
  pastikanBolehKonten(peran);
  const alasanBersih = pastikanAlasan(alasan);
  if (!STATUS_ARTIKEL.includes(status)) throw new Error(PAKAR_STATUS_TIDAK_VALID);
  const { ex, repoKb, repoArtikel } = await konteks(deps);
  const lama = await repoArtikel.detail(id);
  if (!lama) throw new Error(PAKAR_TIDAK_DITEMUKAN);
  // 'siap' = pakar memvalidasi artikel (PRD T-506: draf → siap, divalidasi).
  const divalidasi = status === 'siap' ? 1 : 0;
  await ex.withTransactionAsync(async () => {
    const berubah = await repoArtikel.ubahStatus(id, status, divalidasi);
    if (berubah !== 1) throw new Error(PAKAR_TIDAK_DITEMUKAN);
    await repoKb.catatLog({
      userId,
      waktu: sekarang(),
      entitas: 'artikel',
      entitasRef: id,
      nilaiLama: JSON.stringify({ status: lama.status, divalidasi: lama.divalidasi }),
      nilaiBaru: JSON.stringify({ status, divalidasi }),
      alasan: alasanBersih,
    });
    await repoKb.naikkanVersi(`Pakar: artikel ${id}`);
  });
  batalkanCacheKb();
  // R3-1: status artikel berubah ⇒ cache artikel batal.
  batalkanCacheArtikel();
}

export async function ubahStatusSoal(
  peran: Peran,
  id: string,
  status: StatusSoal,
  alasan: string,
  userId: string,
  deps: DepsKb = {},
): Promise<void> {
  pastikanBolehKonten(peran);
  const alasanBersih = pastikanAlasan(alasan);
  if (!STATUS_SOAL.includes(status)) throw new Error(PAKAR_STATUS_TIDAK_VALID);
  const { ex, repoKb, repoSoal } = await konteks(deps);
  const lama = await repoSoal.detail(id);
  if (!lama) throw new Error(PAKAR_TIDAK_DITEMUKAN);
  await ex.withTransactionAsync(async () => {
    const berubah = await repoSoal.ubahStatus(id, status);
    if (berubah !== 1) throw new Error(PAKAR_TIDAK_DITEMUKAN);
    await repoKb.catatLog({
      userId,
      waktu: sekarang(),
      entitas: 'soal',
      entitasRef: id,
      nilaiLama: JSON.stringify({ status: lama.status }),
      nilaiBaru: JSON.stringify({ status }),
      alasan: alasanBersih,
    });
    await repoKb.naikkanVersi(`Pakar: soal ${id}`);
  });
  batalkanCacheKb();
  // R3-1: status soal berubah ⇒ cache soal batal.
  batalkanCacheSoal();
}

function validasiIsiSoal(soal: SoalPakarBaru): void {
  // Format opsi/kunci per tipe (soal.ts): pg/ekg/kasus = daftar + teks benar;
  // bs = null + boolean; urut = dua daftar berisi butir yang sama;
  // cocok = {kiri, kanan} + pasangan; hitung = null + angka.
  const opsi = soal.opsiJson === null ? null : cobaJson(soal.opsiJson);
  const kunci = cobaJson(soal.kunciJson);
  switch (soal.tipe) {
    case 'pg':
    case 'ekg':
    case 'kasus': {
      if (!Array.isArray(opsi) || opsi.length === 0) {
        throw new Error(PAKAR_SOAL_TIDAK_VALID);
      }
      if (typeof kunci !== 'string' || !(opsi as unknown[]).includes(kunci)) {
        throw new Error(PAKAR_SOAL_TIDAK_VALID);
      }
      break;
    }
    case 'bs': {
      if (soal.opsiJson !== null || typeof kunci !== 'boolean') {
        throw new Error(PAKAR_SOAL_TIDAK_VALID);
      }
      break;
    }
    case 'urut': {
      if (!Array.isArray(opsi) || !Array.isArray(kunci)) {
        throw new Error(PAKAR_SOAL_TIDAK_VALID);
      }
      const a = [...(opsi as string[])].sort();
      const b = [...(kunci as string[])].sort();
      if (a.length === 0 || JSON.stringify(a) !== JSON.stringify(b)) {
        throw new Error(PAKAR_SOAL_TIDAK_VALID);
      }
      break;
    }
    case 'cocok': {
      const o = opsi as { kiri?: unknown; kanan?: unknown } | null;
      if (
        !o ||
        !Array.isArray(o.kiri) ||
        !Array.isArray(o.kanan) ||
        o.kiri.length === 0 ||
        typeof kunci !== 'object' ||
        kunci === null ||
        Array.isArray(kunci)
      ) {
        throw new Error(PAKAR_SOAL_TIDAK_VALID);
      }
      for (const [k, v] of Object.entries(kunci as Record<string, unknown>)) {
        if (!o.kiri.includes(k) || !o.kanan.includes(v)) {
          throw new Error(PAKAR_SOAL_TIDAK_VALID);
        }
      }
      break;
    }
    case 'hitung': {
      if (soal.opsiJson !== null || typeof kunci !== 'number' || !Number.isFinite(kunci)) {
        throw new Error(PAKAR_SOAL_TIDAK_VALID);
      }
      break;
    }
  }
}

function cobaJson(teks: string): unknown {
  try {
    return JSON.parse(teks);
  } catch {
    throw new Error(PAKAR_SOAL_TIDAK_VALID);
  }
}

export async function tambahSoal(
  peran: Peran,
  soal: SoalPakarBaru,
  alasan: string,
  userId: string,
  deps: DepsKb = {},
): Promise<string> {
  pastikanBolehKonten(peran);
  const alasanBersih = pastikanAlasan(alasan);
  if (
    soal.pertanyaan.trim() === '' ||
    soal.penjelasan.trim() === '' ||
    soal.kunciJson.trim() === '' ||
    !TIPE_SOAL.includes(soal.tipe) ||
    ![1, 2, 3].includes(soal.tingkat)
  ) {
    throw new Error(PAKAR_SOAL_TIDAK_VALID);
  }
  validasiIsiSoal(soal);
  const { ex, repoKb, repoSoal } = await konteks(deps);
  await pastikanAda(ex, 'topik', soal.topikId);
  await pastikanSumberAda(ex, soal.sumberId);
  const id = keHex(acakByte(12));
  const status = soal.status ?? 'draf';
  await ex.withTransactionAsync(async () => {
    await repoSoal.simpan({ ...soal, id, status, bawaan: 0 });
    await repoKb.catatLog({
      userId,
      waktu: sekarang(),
      entitas: 'soal',
      entitasRef: id,
      nilaiLama: null,
      nilaiBaru: JSON.stringify({
        topikId: soal.topikId,
        tipe: soal.tipe,
        pertanyaan: soal.pertanyaan,
        status,
      }),
      alasan: alasanBersih,
    });
    await repoKb.naikkanVersi(`Pakar: soal baru ${id}`);
  });
  batalkanCacheKb();
  // R3-1: soal baru ⇒ cache soal batal.
  batalkanCacheSoal();
  return id;
}

// --- Ekspor/impor KB JSON (T-507) ------------------------------------------
// Skema = seed (BasisPengetahuan; validasi zod + konsistensi via
// parseBasisPengetahuan). Impor mengganti NILAI saja: struktur (ID
// hipotesis/variabel + nilai kategori + tipe variabel) harus sama dengan
// DB (DEC-07: tambah/hapus butuh persetujuan) — kalau tidak, ditolak.
// Versi file diabaikan untuk penomoran: impor selalu menaikkan patch dari
// versi DB saat ini (seperti edit pakar lain di T-506). Baris hasil impor
// ditandai diubah_pakar (seed ulang tidak menimpanya). Status per-hipotesis
// dan sumber_id likelihood tidak ada di skema seed — tidak ikut berkas.

export async function eksporKb(deps: DepsKb = {}): Promise<string> {
  const kb = await muatKb(deps);
  return JSON.stringify(kb, null, 2);
}

export type HasilImpor = { ok: true; versi: string } | { ok: false; galat: string };

/** Impor mengembalikan hasil (tidak melempar untuk data tak valid — plan). */
export async function imporKb(
  peran: Peran,
  json: string,
  alasan: string,
  userId: string,
  deps: DepsKb = {},
): Promise<HasilImpor> {
  if (!can(peran, 'ubahKb')) return { ok: false, galat: PAKAR_TIDAK_BOLEH_KB };
  const alasanBersih = alasan.trim();
  if (alasanBersih === '') return { ok: false, galat: PAKAR_ALASAN_WAJIB };
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    return { ok: false, galat: PAKAR_IMPOR_JSON_TIDAK_VALID };
  }
  let kb: BasisPengetahuan;
  try {
    kb = parseBasisPengetahuan(data);
  } catch (e) {
    return { ok: false, galat: e instanceof Error ? e.message : String(e) };
  }
  const { ex, repoKb } = await konteks(deps);
  const lama = await repoKb.muat();
  const galatStruktur = periksaStrukturSama(lama, kb);
  if (galatStruktur) return { ok: false, galat: galatStruktur };
  try {
    const versiBaru = await ex.withTransactionAsync(async () => {
      const versi = await repoKb.naikkanVersi(kb.catatan);
      // Sumber dari peta acuan (seperti seed: hanya teks sitasi → 'lainnya').
      for (const [id, sitasi] of Object.entries(kb.acuan)) {
        await ex.runAsync(
          `INSERT INTO sumber (id, jenis, judul) VALUES (?, 'lainnya', ?)
           ON CONFLICT(id) DO UPDATE SET judul = excluded.judul`,
          [id, sitasi],
        );
      }
      for (const h of kb.hipotesis) {
        const berubah = await repoKb.ubahHipotesis(h.id, {
          prior: h.prior,
          nama: h.nama,
          ringkas: h.ringkas,
          deskripsi: h.deskripsi,
          saran: h.saran,
          keparahan: h.keparahan,
        });
        if (berubah !== 1) throw new Error(PAKAR_TIDAK_DITEMUKAN);
        await repoKb.gantiAcuan(h.id, h.acuan);
      }
      for (const v of kb.variabel) {
        const berubah = await repoKb.ubahVariabel(v.id, {
          pertanyaan: v.pertanyaan,
          bantuan: v.bantuan ?? null,
        });
        if (berubah !== 1) throw new Error(PAKAR_TIDAK_DITEMUKAN);
        if (v.tipe === 'biner') {
          for (const [i, pYa] of v.pYa.entries()) {
            const hipId = kb.hipotesis[i].id;
            await tulisLikelihood(repoKb, hipId, v.id, 'ya', pYa);
            await tulisLikelihood(repoKb, hipId, v.id, 'tidak', 1 - pYa);
          }
        } else {
          for (const n of v.nilai) {
            await ex.runAsync(
              'UPDATE nilai_variabel SET label = ? WHERE variabel_id = ? AND nilai_id = ?',
              [n.label, v.id, n.id],
            );
          }
          for (const [i, baris] of v.p.entries()) {
            const hipId = kb.hipotesis[i].id;
            for (const [j, p] of baris.entries()) {
              await tulisLikelihood(repoKb, hipId, v.id, v.nilai[j].id, p);
            }
          }
        }
      }
      await repoKb.catatLog({
        userId,
        waktu: sekarang(),
        entitas: 'kb',
        entitasRef: 'impor',
        nilaiLama: JSON.stringify({ versi: lama.versi }),
        nilaiBaru: JSON.stringify({ versi }),
        alasan: alasanBersih,
      });
      return versi;
    });
    batalkanCacheKb();
    return { ok: true, versi: versiBaru };
  } catch (e) {
    return { ok: false, galat: e instanceof Error ? e.message : String(e) };
  }
}

async function tulisLikelihood(
  repoKb: KbRepository,
  hipotesisId: string,
  variabelId: string,
  nilaiId: string,
  p: number,
): Promise<void> {
  const berubah = await repoKb.ubahLikelihood(hipotesisId, variabelId, nilaiId, {
    p,
  });
  if (berubah !== 1) throw new Error(PAKAR_TIDAK_DITEMUKAN);
}

/** Struktur impor harus sama dengan DB; kembalikan pesan galat atau null. */
function periksaStrukturSama(
  lama: BasisPengetahuan,
  baru: BasisPengetahuan,
): string | null {
  const sama = (a: string[], b: string[]): boolean =>
    JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
  if (!sama(lama.hipotesis.map((h) => h.id), baru.hipotesis.map((h) => h.id))) {
    return PAKAR_IMPOR_STRUKTUR;
  }
  if (!sama(lama.variabel.map((v) => v.id), baru.variabel.map((v) => v.id))) {
    return PAKAR_IMPOR_STRUKTUR;
  }
  for (const vBaru of baru.variabel) {
    const vLama = lama.variabel.find((v) => v.id === vBaru.id);
    if (!vLama || vLama.tipe !== vBaru.tipe) return PAKAR_IMPOR_STRUKTUR;
    if (vBaru.tipe === 'kategori' && vLama.tipe === 'kategori') {
      if (!sama(vLama.nilai.map((n) => n.id), vBaru.nilai.map((n) => n.id))) {
        return PAKAR_IMPOR_STRUKTUR;
      }
    }
  }
  return null;
}

/** Tulis JSON ekspor ke berkas + buka lembar bagikan (pola ekspor PDF). */
export async function bagikanKb(json: string, versi: string): Promise<void> {
  // Impor dinamis: expo-file-system/sharing tidak boleh dimuat di Node.
  const { File, Paths } = await import('expo-file-system');
  const Sharing = await import('expo-sharing');
  const nama = `kardiologiku-kb-${versi}.json`;
  const berkas = new File(Paths.document, nama);
  await berkas.write(json);
  await Sharing.shareAsync(berkas.uri, {
    mimeType: 'application/json',
    dialogTitle: nama,
  });
}
