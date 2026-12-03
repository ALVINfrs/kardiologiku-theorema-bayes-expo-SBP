// Inisialisasi DB saat pertama dibuka (perbaikan crash T-201, 25 Nov 2026).
// Sebelum perbaikan ini tidak ada kode aplikasi yang pernah memanggil
// `jalankanMigrasi` / `seedKbIfNeeded` — DB segar tidak punya tabel, lalu
// gerbang sesi (`app/index.tsx` → `hitungPengguna()`) melempar
// "no such table: users" dan aplikasi blank putih di HP. `dapatkanDb()`
// memanggil fungsi ini sekali saat membuka DB, jadi SEMUA akses DB
// (auth, riwayat, admin) dijamin skemanya sudah ada. Idempotent:
// migrasi dijaga PRAGMA user_version, seed dijaga kb_seed_versi.
import type { SqlExecutor } from './db';
import { jalankanMigrasi } from './migrations';
import { seedKbIfNeeded, seedKontenIfNeeded, seedTopikIfNeeded, seedBelajarIfNeeded, seedBeritaIfNeeded } from './seed';

export async function inisialisasiDb(ex: SqlExecutor): Promise<void> {
  await jalankanMigrasi(ex);
  // B13: waktu tiap seed terukur — seed yang lambat terlihat di log Metro.
  const mulaiKb = Date.now();
  const kb = await seedKbIfNeeded(ex);
  console.log('[seed] kb', kb.disisipkan, `${Date.now() - mulaiKb}ms`);
  const mulaiKonten = Date.now();
  const konten = await seedKontenIfNeeded(ex);
  console.log('[seed] konten', konten.disisipkan, `${Date.now() - mulaiKonten}ms`);
  const mulaiTopik = Date.now();
  const topik = await seedTopikIfNeeded(ex);
  console.log('[seed] topik', topik.disisipkan, `${Date.now() - mulaiTopik}ms`);
  const mulaiBelajar = Date.now();
  const belajar = await seedBelajarIfNeeded(ex);
  console.log('[seed] belajar', belajar.disisipkan, `${Date.now() - mulaiBelajar}ms`);
  const mulaiBerita = Date.now();
  const berita = await seedBeritaIfNeeded(ex);
  console.log('[seed] berita', berita.disisipkan, `${Date.now() - mulaiBerita}ms`);
  // B1: satu baris bukti seed jalan — sukses sebelumnya diam, sehingga
  // tidak bisa dibedakan dari seed yang tidak jalan (bug kuis kosong 2 Des).
  console.log(
    '[seed] kb',
    kb.disisipkan,
    'konten',
    konten.disisipkan,
    'topik',
    topik.disisipkan,
    'belajar',
    belajar.disisipkan,
    'berita',
    berita.disisipkan,
  );
}
