// Repository belajar (T-508, PRD §10.2b): artikel, soal, mastery,
// progres baca, jawaban kuis, gamifikasi. Mengikuti pola
// src/data/repositories/kb.ts (parameterized SQL, tanpa impor
// react-native). Tamu tidak menulis DB (PRD §10.2b): metode tulis
// menolak bila userId bukan akun yang ada.
import type { SqlExecutor } from '../db';

export interface ArtikelBaru {
  id: string;
  kategori: string;
  judul: string;
  ringkasan: string | null;
  isiMd: string;
  hipotesisId: string | null;
  sumberId: string | null;
  divalidasi: number;
  bawaan: number;
  topikId: string | null;
  blokJson: string | null;
  menitBaca: number | null;
  status: 'draf' | 'siap';
}

export type Artikel = ArtikelBaru;

/** Artikel ringkas untuk daftar (E2E-1): Artikel tanpa `isiMd`. */
export interface ArtikelRingkasan {
  id: string;
  kategori: string;
  judul: string;
  ringkasan: string | null;
  hipotesisId: string | null;
  sumberId: string | null;
  divalidasi: number;
  bawaan: number;
  topikId: string | null;
  blokJson: string | null;
  menitBaca: number | null;
  status: 'draf' | 'siap';
}

type BarisArtikelRingkasan = Omit<BarisArtikel, 'isi_md'>;

type BarisArtikel = {
  id: string;
  kategori: string;
  judul: string;
  ringkasan: string | null;
  isi_md: string;
  hipotesis_id: string | null;
  sumber_id: string | null;
  divalidasi: number;
  bawaan: number;
  topik_id: string | null;
  blok_json: string | null;
  menit_baca: number | null;
  status: string;
};

/** Pemetaan baris → Artikel (dipakai detail() dan daftar(), B13). */
function barisKeArtikel(baris: BarisArtikel): Artikel {
  return {
    id: baris.id,
    kategori: baris.kategori,
    judul: baris.judul,
    ringkasan: baris.ringkasan,
    isiMd: baris.isi_md,
    hipotesisId: baris.hipotesis_id,
    sumberId: baris.sumber_id,
    divalidasi: baris.divalidasi,
    bawaan: baris.bawaan,
    topikId: baris.topik_id,
    blokJson: baris.blok_json,
    menitBaca: baris.menit_baca,
    status: baris.status as 'draf' | 'siap',
  };
}

export interface SoalBaru {
  id: string;
  topikId: string;
  tipe: 'pg' | 'bs' | 'urut' | 'cocok' | 'ekg' | 'hitung' | 'kasus';
  tingkat: 1 | 2 | 3;
  pertanyaan: string;
  ilustrasiId: string | null;
  opsiJson: string | null;
  kunciJson: string;
  toleransi: number | null;
  penjelasan: string;
  sumberId: string;
  status: string;
  bawaan: number;
}

export type Soal = SoalBaru;

/** Soal ringkas untuk daftar (E2E-1): Soal tanpa opsi/kunci/penjelasan. */
export interface SoalRingkasan {
  id: string;
  topikId: string;
  tipe: SoalBaru['tipe'];
  tingkat: 1 | 2 | 3;
  pertanyaan: string;
  ilustrasiId: string | null;
  toleransi: number | null;
  sumberId: string;
  status: string;
  bawaan: number;
}

type BarisSoal = {
  id: string;
  topik_id: string;
  tipe: string;
  tingkat: number;
  pertanyaan: string;
  ilustrasi_id: string | null;
  opsi_json: string | null;
  kunci_json: string;
  toleransi: number | null;
  penjelasan: string;
  sumber_id: string;
  status: string;
  bawaan: number;
};

/** Pemetaan baris → Soal (dipakai detail() dan daftar(), B13). */
function barisKeSoal(baris: BarisSoal): Soal {
  return {
    id: baris.id,
    topikId: baris.topik_id,
    tipe: baris.tipe as SoalBaru['tipe'],
    tingkat: baris.tingkat as 1 | 2 | 3,
    pertanyaan: baris.pertanyaan,
    ilustrasiId: baris.ilustrasi_id,
    opsiJson: baris.opsi_json,
    kunciJson: baris.kunci_json,
    toleransi: baris.toleransi,
    penjelasan: baris.penjelasan,
    sumberId: baris.sumber_id,
    status: baris.status,
    bawaan: baris.bawaan,
  };
}

export interface Mastery {
  userId: string;
  topikId: string;
  pl: number;
  jumlahJawab: number;
  diperbarui: string;
}

export interface ProgresBaca {
  userId: string;
  artikelId: string;
  persen: number;
  selesai: number;
  diperbarui: string;
}

export interface KuisJawabanBaru {
  id: string;
  userId: string;
  soalId: string;
  topikId: string;
  benar: number;
  mode: string;
  plSebelum: number;
  plSesudah: number;
}

export interface KuisJawaban extends KuisJawabanBaru {
  dibuatPada: string;
}

export interface Gamifikasi {
  userId: string;
  xp: number;
  streak: number;
  streakTerpanjang: number;
  hariAktifTerakhir: string | null;
  pembekuanMinggu: string | null;
}

async function pastikanPenggunaAda(ex: SqlExecutor, userId: string): Promise<void> {
  const baris = await ex.getFirstAsync<{ id: string }>(
    'SELECT id FROM users WHERE id = ?',
    [userId],
  );
  if (!baris) {
    throw new Error('Tamu tidak menulis DB: pengguna tidak ada');
  }
}

function sekarang(): string {
  return new Date().toISOString();
}

export class ArtikelRepository {
  constructor(private readonly ex: SqlExecutor) {}

  async simpan(a: ArtikelBaru): Promise<void> {
    await this.ex.runAsync(
      `INSERT INTO artikel (id, kategori, judul, ringkasan, isi_md, hipotesis_id, sumber_id, divalidasi, bawaan, topik_id, blok_json, menit_baca, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         kategori = excluded.kategori, judul = excluded.judul, ringkasan = excluded.ringkasan,
         isi_md = excluded.isi_md, hipotesis_id = excluded.hipotesis_id, sumber_id = excluded.sumber_id,
         divalidasi = excluded.divalidasi, bawaan = excluded.bawaan, topik_id = excluded.topik_id,
         blok_json = excluded.blok_json, menit_baca = excluded.menit_baca, status = excluded.status`,
      [
        a.id, a.kategori, a.judul, a.ringkasan, a.isiMd, a.hipotesisId, a.sumberId,
        a.divalidasi, a.bawaan, a.topikId, a.blokJson, a.menitBaca, a.status,
      ],
    );
  }

  async detail(id: string): Promise<Artikel | null> {
    const baris = await this.ex.getFirstAsync<BarisArtikel>(
      'SELECT id, kategori, judul, ringkasan, isi_md, hipotesis_id, sumber_id, divalidasi, bawaan, topik_id, blok_json, menit_baca, status FROM artikel WHERE id = ?',
      [id],
    );
    if (!baris) return null;
    return barisKeArtikel(baris);
  }

  async daftar(topikId?: string): Promise<Artikel[]> {
    // B13: satu query (dulu N+1: 1 SELECT id + N× detail() = 17 panggilan
    // untuk 16 artikel; di HP lambat layar diam di tahap muat).
    const baris = await this.ex.getAllAsync<BarisArtikel>(
      topikId
        ? 'SELECT id, kategori, judul, ringkasan, isi_md, hipotesis_id, sumber_id, divalidasi, bawaan, topik_id, blok_json, menit_baca, status FROM artikel WHERE topik_id = ? ORDER BY judul'
        : 'SELECT id, kategori, judul, ringkasan, isi_md, hipotesis_id, sumber_id, divalidasi, bawaan, topik_id, blok_json, menit_baca, status FROM artikel ORDER BY judul',
      topikId ? [topikId] : [],
    );
    return baris.map(barisKeArtikel);
  }

  /**
   * Daftar ringkas untuk LIST (E2E-1): tanpa `isi_md` (markdown utuh —
   * daftar hanya butuh blok_json untuk thumbnail + ringkasan). Di HP Alvin
   * daftar 16 artikel butuh 5052ms (log Metro); kolom TEXT besar yang tak
   * dipakai adalah beban yang bisa dihapus. `detail()` tetap penuh.
   */
  async daftarRingkasan(topikId?: string): Promise<ArtikelRingkasan[]> {
    const baris = await this.ex.getAllAsync<BarisArtikelRingkasan>(
      topikId
        ? 'SELECT id, kategori, judul, ringkasan, hipotesis_id, sumber_id, divalidasi, bawaan, topik_id, blok_json, menit_baca, status FROM artikel WHERE topik_id = ? ORDER BY judul'
        : 'SELECT id, kategori, judul, ringkasan, hipotesis_id, sumber_id, divalidasi, bawaan, topik_id, blok_json, menit_baca, status FROM artikel ORDER BY judul',
      topikId ? [topikId] : [],
    );
    return baris.map((b) => ({
      id: b.id,
      kategori: b.kategori,
      judul: b.judul,
      ringkasan: b.ringkasan,
      hipotesisId: b.hipotesis_id,
      sumberId: b.sumber_id,
      divalidasi: b.divalidasi,
      bawaan: b.bawaan,
      topikId: b.topik_id,
      blokJson: b.blok_json,
      menitBaca: b.menit_baca,
      status: b.status as 'draf' | 'siap',
    }));
  }

  /** Ubah status + divalidasi (T-506). Mengembalikan jumlah baris. */
  async ubahStatus(id: string, status: string, divalidasi: number): Promise<number> {
    const hasil = await this.ex.runAsync(
      'UPDATE artikel SET status = ?, divalidasi = ? WHERE id = ?',
      [status, divalidasi, id],
    );
    return hasil.changes;
  }
}

export class SoalRepository {
  constructor(private readonly ex: SqlExecutor) {}

  async simpan(s: SoalBaru): Promise<void> {
    await this.ex.runAsync(
      `INSERT INTO soal (id, topik_id, tipe, tingkat, pertanyaan, ilustrasi_id, opsi_json, kunci_json, toleransi, penjelasan, sumber_id, status, bawaan)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         topik_id = excluded.topik_id, tipe = excluded.tipe, tingkat = excluded.tingkat,
         pertanyaan = excluded.pertanyaan, ilustrasi_id = excluded.ilustrasi_id,
         opsi_json = excluded.opsi_json, kunci_json = excluded.kunci_json,
         toleransi = excluded.toleransi, penjelasan = excluded.penjelasan,
         sumber_id = excluded.sumber_id, status = excluded.status, bawaan = excluded.bawaan`,
      [
        s.id, s.topikId, s.tipe, s.tingkat, s.pertanyaan, s.ilustrasiId, s.opsiJson,
        s.kunciJson, s.toleransi, s.penjelasan, s.sumberId, s.status, s.bawaan,
      ],
    );
  }

  async detail(id: string): Promise<Soal | null> {
    const baris = await this.ex.getFirstAsync<BarisSoal>(
      'SELECT id, topik_id, tipe, tingkat, pertanyaan, ilustrasi_id, opsi_json, kunci_json, toleransi, penjelasan, sumber_id, status, bawaan FROM soal WHERE id = ?',
      [id],
    );
    if (!baris) return null;
    return barisKeSoal(baris);
  }

  async daftar(topikId?: string): Promise<Soal[]> {
    // B13: satu query (dulu N+1: 1 SELECT id + N× detail() = 71 panggilan
    // untuk 70 soal; di HP lambat layar kuis diam di 'Memuat… 25%').
    const baris = await this.ex.getAllAsync<BarisSoal>(
      topikId
        ? 'SELECT id, topik_id, tipe, tingkat, pertanyaan, ilustrasi_id, opsi_json, kunci_json, toleransi, penjelasan, sumber_id, status, bawaan FROM soal WHERE topik_id = ? ORDER BY id'
        : 'SELECT id, topik_id, tipe, tingkat, pertanyaan, ilustrasi_id, opsi_json, kunci_json, toleransi, penjelasan, sumber_id, status, bawaan FROM soal ORDER BY id',
      topikId ? [topikId] : [],
    );
    return baris.map(barisKeSoal);
  }

  /**
   * Daftar ringkas untuk LIST (E2E-1): tanpa `opsi_json`, `kunci_json`,
   * `penjelasan` (kolom TEXT besar — daftar hub Pakar hanya butuh
   * pertanyaan/tipe/tingkat/status). Bank kuis tetap memakai `daftar()`
   * penuh (butuh opsi + kunci). `detail()` tetap penuh.
   */
  async daftarRingkasan(topikId?: string): Promise<SoalRingkasan[]> {
    const baris = await this.ex.getAllAsync<{
      id: string;
      topik_id: string;
      tipe: string;
      tingkat: number;
      pertanyaan: string;
      ilustrasi_id: string | null;
      toleransi: number | null;
      sumber_id: string;
      status: string;
      bawaan: number;
    }>(
      topikId
        ? 'SELECT id, topik_id, tipe, tingkat, pertanyaan, ilustrasi_id, toleransi, sumber_id, status, bawaan FROM soal WHERE topik_id = ? ORDER BY id'
        : 'SELECT id, topik_id, tipe, tingkat, pertanyaan, ilustrasi_id, toleransi, sumber_id, status, bawaan FROM soal ORDER BY id',
      topikId ? [topikId] : [],
    );
    return baris.map((b) => ({
      id: b.id,
      topikId: b.topik_id,
      tipe: b.tipe as SoalBaru['tipe'],
      tingkat: b.tingkat as 1 | 2 | 3,
      pertanyaan: b.pertanyaan,
      ilustrasiId: b.ilustrasi_id,
      toleransi: b.toleransi,
      sumberId: b.sumber_id,
      status: b.status,
      bawaan: b.bawaan,
    }));
  }

  /** Ubah status (T-506). Mengembalikan jumlah baris. */
  async ubahStatus(id: string, status: string): Promise<number> {
    const hasil = await this.ex.runAsync('UPDATE soal SET status = ? WHERE id = ?', [
      status,
      id,
    ]);
    return hasil.changes;
  }
}

export class MasteryRepository {
  constructor(private readonly ex: SqlExecutor) {}

  async simpan(userId: string, topikId: string, pl: number, jumlahJawab: number): Promise<void> {
    await pastikanPenggunaAda(this.ex, userId);
    await this.ex.runAsync(
      `INSERT INTO mastery (user_id, topik_id, pl, jumlah_jawab, diperbarui) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(user_id, topik_id) DO UPDATE SET
         pl = excluded.pl, jumlah_jawab = excluded.jumlah_jawab, diperbarui = excluded.diperbarui`,
      [userId, topikId, pl, jumlahJawab, sekarang()],
    );
  }

  async muat(userId: string, topikId: string): Promise<Mastery | null> {
    const baris = await this.ex.getFirstAsync<{
      user_id: string;
      topik_id: string;
      pl: number;
      jumlah_jawab: number;
      diperbarui: string;
    }>('SELECT user_id, topik_id, pl, jumlah_jawab, diperbarui FROM mastery WHERE user_id = ? AND topik_id = ?', [
      userId,
      topikId,
    ]);
    if (!baris) return null;
    return {
      userId: baris.user_id,
      topikId: baris.topik_id,
      pl: baris.pl,
      jumlahJawab: baris.jumlah_jawab,
      diperbarui: baris.diperbarui,
    };
  }

  async daftar(userId: string): Promise<Mastery[]> {
    const baris = await this.ex.getAllAsync<{
      user_id: string;
      topik_id: string;
      pl: number;
      jumlah_jawab: number;
      diperbarui: string;
    }>('SELECT user_id, topik_id, pl, jumlah_jawab, diperbarui FROM mastery WHERE user_id = ? ORDER BY topik_id', [
      userId,
    ]);
    return baris.map((b) => ({
      userId: b.user_id,
      topikId: b.topik_id,
      pl: b.pl,
      jumlahJawab: b.jumlah_jawab,
      diperbarui: b.diperbarui,
    }));
  }
}

export class ProgresBacaRepository {
  constructor(private readonly ex: SqlExecutor) {}

  async simpan(userId: string, artikelId: string, persen: number, selesai: number): Promise<void> {
    await pastikanPenggunaAda(this.ex, userId);
    // R3-10: progres MONOTONIK — selesai=1 tidak boleh ditimpa jadi 0,
    // persen tidak boleh mundur. Di HP Alvin, simpan scroll (fire-and-
    // forget, closure `selesai` basi) mendarat SESUDAH simpan "Tandai
    // selesai" tapi SEBELUM baca-baliknya — baris kembali selesai=0,
    // lencana "Sudah dibaca" muncul lalu hilang (log restart40).
    await this.ex.runAsync(
      `INSERT INTO belajar_progres (user_id, artikel_id, persen, selesai, diperbarui) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(user_id, artikel_id) DO UPDATE SET
         persen = MAX(excluded.persen, belajar_progres.persen),
         selesai = MAX(excluded.selesai, belajar_progres.selesai),
         diperbarui = excluded.diperbarui`,
      [userId, artikelId, persen, selesai, sekarang()],
    );
  }

  /**
   * R3-18: "tandai selesai" dalam SATU pernyataan — tanpa
   * pastikanPenggunaAda (pengguna login pasti ada di tabel users;
   * sesi dibuat dari baris itu; artikel ada karena dari seed/konten)
   * dan tanpa baca-balik. Satu percobaan R3-14 = 4 putaran (muat +
   * SELECT pengguna + UPSERT + muat) dalam satu anggaran 30 dtk — di
   * antrean macet selalu timeout (log restart40 sesi 18:1x: 3×
   * batas-waktu untuk 1 ketuk, putaran mati saat app ditutup).
   * UPSERT monotonik (DEC-89): tanpa throw = tersimpan.
   */
  async tandaiSelesai(userId: string, artikelId: string): Promise<void> {
    await this.ex.runAsync(
      `INSERT INTO belajar_progres (user_id, artikel_id, persen, selesai, diperbarui) VALUES (?, ?, 100, 1, ?)
       ON CONFLICT(user_id, artikel_id) DO UPDATE SET
         persen = MAX(excluded.persen, belajar_progres.persen),
         selesai = MAX(excluded.selesai, belajar_progres.selesai),
         diperbarui = excluded.diperbarui`,
      [userId, artikelId, sekarang()],
    );
  }

  async muat(userId: string, artikelId: string): Promise<ProgresBaca | null> {
    const baris = await this.ex.getFirstAsync<{
      user_id: string;
      artikel_id: string;
      persen: number;
      selesai: number;
      diperbarui: string;
    }>(
      'SELECT user_id, artikel_id, persen, selesai, diperbarui FROM belajar_progres WHERE user_id = ? AND artikel_id = ?',
      [userId, artikelId],
    );
    if (!baris) return null;
    return {
      userId: baris.user_id,
      artikelId: baris.artikel_id,
      persen: baris.persen,
      selesai: baris.selesai,
      diperbarui: baris.diperbarui,
    };
  }

  /** Jumlah artikel yang sudah selesai dibaca (lencana T-514). */
  async hitungSelesai(userId: string): Promise<number> {
    const baris = await this.ex.getFirstAsync<{ n: number }>(
      'SELECT COUNT(*) AS n FROM belajar_progres WHERE user_id = ? AND selesai = 1',
      [userId],
    );
    return baris?.n ?? 0;
  }

  /** Seluruh progres satu pengguna (selesai + belum), terbaru dulu (R3-8:
      pembaca butuh baris selesai; hub memfilter di memori). */
  async daftar(userId: string): Promise<ProgresBaca[]> {
    const baris = await this.ex.getAllAsync<{
      user_id: string;
      artikel_id: string;
      persen: number;
      selesai: number;
      diperbarui: string;
    }>(
      'SELECT user_id, artikel_id, persen, selesai, diperbarui FROM belajar_progres WHERE user_id = ? ORDER BY diperbarui DESC',
      [userId],
    );
    return baris.map((b) => ({
      userId: b.user_id,
      artikelId: b.artikel_id,
      persen: b.persen,
      selesai: b.selesai,
      diperbarui: b.diperbarui,
    }));
  }

  /** Artikel yang sedang dibaca (belum selesai), terbaru dulu (B18). */
  async daftarBelumSelesai(userId: string): Promise<ProgresBaca[]> {
    const baris = await this.ex.getAllAsync<{
      user_id: string;
      artikel_id: string;
      persen: number;
      selesai: number;
      diperbarui: string;
    }>(
      'SELECT user_id, artikel_id, persen, selesai, diperbarui FROM belajar_progres WHERE user_id = ? AND selesai = 0 ORDER BY diperbarui DESC',
      [userId],
    );
    return baris.map((b) => ({
      userId: b.user_id,
      artikelId: b.artikel_id,
      persen: b.persen,
      selesai: b.selesai,
      diperbarui: b.diperbarui,
    }));
  }
}

export class KuisJawabanRepository {
  constructor(private readonly ex: SqlExecutor) {}

  async catat(j: KuisJawabanBaru): Promise<void> {
    await pastikanPenggunaAda(this.ex, j.userId);
    await this.ex.runAsync(
      `INSERT INTO kuis_jawaban (id, user_id, soal_id, topik_id, benar, mode, pl_sebelum, pl_sesudah, dibuat_pada)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [j.id, j.userId, j.soalId, j.topikId, j.benar, j.mode, j.plSebelum, j.plSesudah, sekarang()],
    );
  }

  async daftar(userId: string): Promise<KuisJawaban[]> {
    const baris = await this.ex.getAllAsync<{
      id: string;
      user_id: string;
      soal_id: string;
      topik_id: string;
      benar: number;
      mode: string;
      pl_sebelum: number;
      pl_sesudah: number;
      dibuat_pada: string;
    }>(
      'SELECT id, user_id, soal_id, topik_id, benar, mode, pl_sebelum, pl_sesudah, dibuat_pada FROM kuis_jawaban WHERE user_id = ? ORDER BY dibuat_pada DESC',
      [userId],
    );
    return baris.map((b) => ({
      id: b.id,
      userId: b.user_id,
      soalId: b.soal_id,
      topikId: b.topik_id,
      benar: b.benar,
      mode: b.mode,
      plSebelum: b.pl_sebelum,
      plSesudah: b.pl_sesudah,
      dibuatPada: b.dibuat_pada,
    }));
  }

  /** Jumlah jawaban benar per tipe soal (lencana ahli EKG / detektif pasien, T-514). */
  async hitungBenarPerTipe(userId: string, tipe: string): Promise<number> {
    const baris = await this.ex.getFirstAsync<{ n: number }>(
      `SELECT COUNT(*) AS n FROM kuis_jawaban kj JOIN soal s ON s.id = kj.soal_id
       WHERE kj.user_id = ? AND kj.benar = 1 AND s.tipe = ?`,
      [userId, tipe],
    );
    return baris?.n ?? 0;
  }

  /** Apakah soal ini pernah dijawab benar (XP +10 pertama kali vs +4 ulang, T-514). */
  async pernahBenar(userId: string, soalId: string): Promise<boolean> {
    const baris = await this.ex.getFirstAsync<{ id: string }>(
      'SELECT id FROM kuis_jawaban WHERE user_id = ? AND soal_id = ? AND benar = 1 LIMIT 1',
      [userId, soalId],
    );
    return baris !== null;
  }

  /** Jumlah soal dijawab pada satu hari lokal (hari aktif butuh ≥ 5, T-514). */
  async hitungHariIni(userId: string, hari: string): Promise<number> {
    const baris = await this.ex.getFirstAsync<{ n: number }>(
      `SELECT COUNT(*) AS n FROM kuis_jawaban
       WHERE user_id = ? AND date(dibuat_pada, 'localtime') = ?`,
      [userId, hari],
    );
    return baris?.n ?? 0;
  }
}

export interface KuisSkorBaru {
  id: string;
  userId: string;
  benar: number;
  jumlah: number;
}

export interface KuisSkor extends KuisSkorBaru {
  dibuatPada: string;
}

/** Skor per sesi kuis (lencana kuis perdana / skor sempurna, T-514). */
export class KuisSkorRepository {
  constructor(private readonly ex: SqlExecutor) {}

  async simpan(s: KuisSkorBaru): Promise<void> {
    await pastikanPenggunaAda(this.ex, s.userId);
    await this.ex.runAsync(
      'INSERT INTO kuis_skor (id, user_id, benar, jumlah, dibuat_pada) VALUES (?, ?, ?, ?, ?)',
      [s.id, s.userId, s.benar, s.jumlah, sekarang()],
    );
  }

  async daftar(userId: string): Promise<KuisSkor[]> {
    const baris = await this.ex.getAllAsync<{
      id: string;
      user_id: string;
      benar: number;
      jumlah: number;
      dibuat_pada: string;
    }>(
      'SELECT id, user_id, benar, jumlah, dibuat_pada FROM kuis_skor WHERE user_id = ? ORDER BY dibuat_pada DESC',
      [userId],
    );
    return baris.map((b) => ({
      id: b.id,
      userId: b.user_id,
      benar: b.benar,
      jumlah: b.jumlah,
      dibuatPada: b.dibuat_pada,
    }));
  }
}

/** Lencana yang diraih pengguna (PRD F.4, T-514). */
export class LencanaRepository {
  constructor(private readonly ex: SqlExecutor) {}

  async simpan(userId: string, lencanaId: string): Promise<void> {
    await pastikanPenggunaAda(this.ex, userId);
    await this.ex.runAsync(
      'INSERT OR IGNORE INTO lencana_user (user_id, lencana_id, diraih_pada) VALUES (?, ?, ?)',
      [userId, lencanaId, sekarang()],
    );
  }

  async daftar(userId: string): Promise<string[]> {
    const baris = await this.ex.getAllAsync<{ lencana_id: string }>(
      'SELECT lencana_id FROM lencana_user WHERE user_id = ? ORDER BY diraih_pada',
      [userId],
    );
    return baris.map((b) => b.lencana_id);
  }

  async sudahPunya(userId: string, lencanaId: string): Promise<boolean> {
    const baris = await this.ex.getFirstAsync<{ lencana_id: string }>(
      'SELECT lencana_id FROM lencana_user WHERE user_id = ? AND lencana_id = ?',
      [userId, lencanaId],
    );
    return baris !== null;
  }
}

export class GamifikasiRepository {
  constructor(private readonly ex: SqlExecutor) {}

  async simpan(g: Gamifikasi): Promise<void> {
    await pastikanPenggunaAda(this.ex, g.userId);
    await this.ex.runAsync(
      `INSERT INTO gamifikasi (user_id, xp, streak, streak_terpanjang, hari_aktif_terakhir, pembekuan_minggu) VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET
         xp = excluded.xp, streak = excluded.streak, streak_terpanjang = excluded.streak_terpanjang,
         hari_aktif_terakhir = excluded.hari_aktif_terakhir, pembekuan_minggu = excluded.pembekuan_minggu`,
      [g.userId, g.xp, g.streak, g.streakTerpanjang, g.hariAktifTerakhir, g.pembekuanMinggu],
    );
  }

  async muat(userId: string): Promise<Gamifikasi | null> {
    const baris = await this.ex.getFirstAsync<{
      user_id: string;
      xp: number;
      streak: number;
      streak_terpanjang: number;
      hari_aktif_terakhir: string | null;
      pembekuan_minggu: string | null;
    }>(
      'SELECT user_id, xp, streak, streak_terpanjang, hari_aktif_terakhir, pembekuan_minggu FROM gamifikasi WHERE user_id = ?',
      [userId],
    );
    if (!baris) return null;
    return {
      userId: baris.user_id,
      xp: baris.xp,
      streak: baris.streak,
      streakTerpanjang: baris.streak_terpanjang,
      hariAktifTerakhir: baris.hari_aktif_terakhir,
      pembekuanMinggu: baris.pembekuan_minggu,
    };
  }
}

export interface Topik {
  id: string;
  urutan: number;
  nama: string;
}

export class TopikRepository {
  constructor(private readonly ex: SqlExecutor) {}

  async daftar(): Promise<Topik[]> {
    const baris = await this.ex.getAllAsync<{
      id: string;
      urutan: number;
      nama: string;
    }>('SELECT id, urutan, nama FROM topik ORDER BY urutan');
    return baris.map((b) => ({ id: b.id, urutan: b.urutan, nama: b.nama }));
  }

  /** Peta topik → daftar hipotesis (untuk rekomendasi T-512/T-513). */
  async petaHipotesis(): Promise<Record<string, string[]>> {
    const baris = await this.ex.getAllAsync<{
      topik_id: string;
      hipotesis_id: string;
    }>('SELECT topik_id, hipotesis_id FROM topik_hipotesis ORDER BY topik_id, hipotesis_id');
    const peta: Record<string, string[]> = {};
    for (const b of baris) {
      (peta[b.topik_id] ??= []).push(b.hipotesis_id);
    }
    return peta;
  }
}
