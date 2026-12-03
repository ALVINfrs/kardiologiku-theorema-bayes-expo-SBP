// Migrasi bernomor (T-102, PRD §10.2/§10.3).
// Dilarang mengubah migrasi lama — buat yang baru (AGENTS §7).
import type { SqlExecutor } from './db';

export interface Migrasi {
  versi: number;
  sql: string;
}

export const MIGRASI: Migrasi[] = [
  {
    versi: 1,
    sql: `
PRAGMA foreign_keys = ON;
CREATE TABLE app_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE users (
  id TEXT PRIMARY KEY, nama TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL, salt TEXT NOT NULL, kdf TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('user','pakar','admin')),
  created_at TEXT NOT NULL, last_login_at TEXT, disabled INTEGER NOT NULL DEFAULT 0);
CREATE TABLE sumber (
  id TEXT PRIMARY KEY, jenis TEXT NOT NULL CHECK (jenis IN ('guideline','jurnal','buku','lainnya')),
  judul TEXT NOT NULL, penulis TEXT, tahun INTEGER, url TEXT);
CREATE TABLE kb_versi (
  id INTEGER PRIMARY KEY AUTOINCREMENT, versi TEXT NOT NULL, status TEXT NOT NULL
  CHECK (status IN ('estimasi','literatur','tervalidasi')), catatan TEXT, dibuat_pada TEXT NOT NULL);
CREATE TABLE hipotesis (
  id TEXT PRIMARY KEY, urutan INTEGER NOT NULL, nama TEXT NOT NULL, ringkas TEXT, deskripsi TEXT, saran TEXT,
  keparahan TEXT NOT NULL CHECK (keparahan IN ('rendah','sedang','tinggi','darurat')),
  prior REAL NOT NULL CHECK (prior > 0 AND prior < 1),
  status TEXT NOT NULL DEFAULT 'estimasi' CHECK (status IN ('estimasi','literatur','tervalidasi')),
  diubah_pakar INTEGER NOT NULL DEFAULT 0);
CREATE TABLE hipotesis_sumber (
  hipotesis_id TEXT NOT NULL REFERENCES hipotesis(id) ON DELETE CASCADE,
  sumber_id TEXT NOT NULL REFERENCES sumber(id) ON DELETE CASCADE,
  PRIMARY KEY (hipotesis_id, sumber_id));
CREATE TABLE variabel (
  id TEXT PRIMARY KEY, urutan INTEGER NOT NULL,
  kelompok TEXT NOT NULL CHECK (kelompok IN ('denyut','gejala','risiko','ekg')),
  tipe TEXT NOT NULL CHECK (tipe IN ('biner','kategori')), pertanyaan TEXT NOT NULL, bantuan TEXT);
CREATE TABLE nilai_variabel (
  variabel_id TEXT NOT NULL REFERENCES variabel(id) ON DELETE CASCADE,
  nilai_id TEXT NOT NULL, label TEXT NOT NULL, urutan INTEGER NOT NULL,
  PRIMARY KEY (variabel_id, nilai_id));
CREATE TABLE likelihood (
  hipotesis_id TEXT NOT NULL REFERENCES hipotesis(id) ON DELETE CASCADE,
  variabel_id TEXT NOT NULL, nilai_id TEXT NOT NULL,
  p REAL NOT NULL CHECK (p > 0 AND p < 1),
  status TEXT NOT NULL DEFAULT 'estimasi', sumber_id TEXT REFERENCES sumber(id),
  diubah_pakar INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (hipotesis_id, variabel_id, nilai_id),
  FOREIGN KEY (variabel_id, nilai_id) REFERENCES nilai_variabel(variabel_id, nilai_id) ON DELETE CASCADE);
CREATE TABLE log_perubahan_kb (
  id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT REFERENCES users(id), waktu TEXT NOT NULL,
  entitas TEXT NOT NULL, entitas_ref TEXT NOT NULL, nilai_lama TEXT, nilai_baru TEXT, alasan TEXT);
CREATE TABLE riwayat (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  mode TEXT NOT NULL CHECK (mode IN ('awam','lanjutan')), bukti_json TEXT NOT NULL, hasil_json TEXT NOT NULL,
  top_hipotesis_id TEXT NOT NULL, top_posterior REAL NOT NULL, flags_json TEXT NOT NULL,
  kb_versi TEXT NOT NULL, status_data TEXT NOT NULL, dibuat_pada TEXT NOT NULL);
CREATE INDEX idx_riwayat_user_waktu ON riwayat(user_id, dibuat_pada DESC);
CREATE TABLE kuis_skor (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  benar INTEGER NOT NULL, jumlah INTEGER NOT NULL, dibuat_pada TEXT NOT NULL);
CREATE TABLE artikel (
  id TEXT PRIMARY KEY, kategori TEXT NOT NULL, judul TEXT NOT NULL, ringkasan TEXT, isi_md TEXT NOT NULL,
  hipotesis_id TEXT REFERENCES hipotesis(id), sumber_id TEXT REFERENCES sumber(id),
  divalidasi INTEGER NOT NULL DEFAULT 0, bawaan INTEGER NOT NULL DEFAULT 1);
CREATE TABLE jurnal_cache (
  pmid TEXT PRIMARY KEY, judul TEXT NOT NULL, penulis TEXT, jurnal TEXT, tahun INTEGER, doi TEXT, url TEXT NOT NULL,
  hipotesis_id TEXT REFERENCES hipotesis(id), diambil_pada TEXT NOT NULL);
CREATE TABLE berita (
  id TEXT PRIMARY KEY, judul TEXT NOT NULL, ringkasan TEXT, sumber_nama TEXT NOT NULL, url TEXT NOT NULL,
  tanggal TEXT, dibuat_oleh TEXT REFERENCES users(id), diambil_pada TEXT);
CREATE TABLE glosarium (istilah TEXT PRIMARY KEY, definisi TEXT NOT NULL, sumber_id TEXT REFERENCES sumber(id));
CREATE TABLE mitos_fakta (
  id TEXT PRIMARY KEY, pernyataan TEXT NOT NULL, adalah_fakta INTEGER NOT NULL, penjelasan TEXT NOT NULL,
  sumber_id TEXT NOT NULL REFERENCES sumber(id));
CREATE TABLE setelan (key TEXT PRIMARY KEY, value TEXT NOT NULL);
`,
  },
  {
    // Migrasi #2 (T-508, PRD §10.2b): belajar, kuis, gamifikasi.
    // DDL disalin verbatim dari PRD. Jangan ubah migrasi #1.
    versi: 2,
    sql: `
CREATE TABLE topik (id TEXT PRIMARY KEY, urutan INTEGER NOT NULL, nama TEXT NOT NULL, ringkas TEXT);
CREATE TABLE topik_hipotesis (
  topik_id TEXT NOT NULL REFERENCES topik(id) ON DELETE CASCADE,
  hipotesis_id TEXT NOT NULL REFERENCES hipotesis(id) ON DELETE CASCADE,
  PRIMARY KEY (topik_id, hipotesis_id));
ALTER TABLE artikel ADD COLUMN topik_id TEXT REFERENCES topik(id);
ALTER TABLE artikel ADD COLUMN blok_json TEXT;
ALTER TABLE artikel ADD COLUMN menit_baca INTEGER;
ALTER TABLE artikel ADD COLUMN status TEXT NOT NULL DEFAULT 'draf' CHECK (status IN ('draf','siap'));
CREATE TABLE soal (
  id TEXT PRIMARY KEY, topik_id TEXT NOT NULL REFERENCES topik(id),
  tipe TEXT NOT NULL CHECK (tipe IN ('pg','bs','urut','cocok','ekg','hitung','kasus')),
  tingkat INTEGER NOT NULL CHECK (tingkat BETWEEN 1 AND 3),
  pertanyaan TEXT NOT NULL, ilustrasi_id TEXT, opsi_json TEXT, kunci_json TEXT NOT NULL, toleransi REAL,
  penjelasan TEXT NOT NULL, sumber_id TEXT NOT NULL REFERENCES sumber(id),
  status TEXT NOT NULL DEFAULT 'estimasi', bawaan INTEGER NOT NULL DEFAULT 1);
CREATE TABLE gambar_aset (
  id TEXT PRIMARY KEY, berkas TEXT NOT NULL, alt TEXT NOT NULL, pencipta TEXT NOT NULL,
  sumber_url TEXT NOT NULL, lisensi TEXT NOT NULL CHECK (lisensi IN ('CC0','Public Domain','CC BY 4.0','CC BY 3.0','CC BY 2.5','CC BY 2.0')),
  tanggal_akses TEXT NOT NULL);
CREATE TABLE belajar_progres (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  artikel_id TEXT NOT NULL REFERENCES artikel(id) ON DELETE CASCADE,
  persen INTEGER NOT NULL DEFAULT 0, selesai INTEGER NOT NULL DEFAULT 0, diperbarui TEXT NOT NULL,
  PRIMARY KEY (user_id, artikel_id));
CREATE TABLE kuis_jawaban (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  soal_id TEXT NOT NULL REFERENCES soal(id), topik_id TEXT NOT NULL, benar INTEGER NOT NULL, mode TEXT NOT NULL,
  pl_sebelum REAL NOT NULL, pl_sesudah REAL NOT NULL, dibuat_pada TEXT NOT NULL);
CREATE INDEX idx_kuis_jawaban_user ON kuis_jawaban(user_id, dibuat_pada DESC);
CREATE TABLE mastery (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  topik_id TEXT NOT NULL REFERENCES topik(id),
  pl REAL NOT NULL, jumlah_jawab INTEGER NOT NULL DEFAULT 0, diperbarui TEXT NOT NULL,
  PRIMARY KEY (user_id, topik_id));
CREATE TABLE gamifikasi (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  xp INTEGER NOT NULL DEFAULT 0, streak INTEGER NOT NULL DEFAULT 0, streak_terpanjang INTEGER NOT NULL DEFAULT 0,
  hari_aktif_terakhir TEXT, pembekuan_minggu TEXT);
CREATE TABLE lencana_user (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lencana_id TEXT NOT NULL, diraih_pada TEXT NOT NULL, PRIMARY KEY (user_id, lencana_id));
`,
  },
  {
    // Migrasi #3 (R3-16): berita bergambar — kolom ilustrasi_id
    // (id ilustrasi kode, boleh null untuk berita lama/feed).
    versi: 3,
    sql: `
ALTER TABLE berita ADD COLUMN ilustrasi_id TEXT;
`,
  },
];

/** Jalankan migrasi yang versinya lebih besar dari user_version, berurutan. */
export async function jalankanMigrasi(ex: SqlExecutor): Promise<number> {
  const baris = await ex.getFirstAsync<{ user_version: number }>(
    'PRAGMA user_version',
  );
  const saatIni = baris?.user_version ?? 0;
  let versi = saatIni;
  for (const m of MIGRASI) {
    if (m.versi <= saatIni) continue;
    await ex.withTransactionAsync(async () => {
      await ex.execAsync(m.sql);
      await ex.execAsync(`PRAGMA user_version = ${m.versi}`);
    });
    versi = m.versi;
  }
  return versi;
}
