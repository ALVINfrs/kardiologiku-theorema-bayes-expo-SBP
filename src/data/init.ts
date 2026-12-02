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
import { seedKbIfNeeded, seedKontenIfNeeded, seedTopikIfNeeded, seedBelajarIfNeeded } from './seed';

export async function inisialisasiDb(ex: SqlExecutor): Promise<void> {
  await jalankanMigrasi(ex);
  const kb = await seedKbIfNeeded(ex);
  const konten = await seedKontenIfNeeded(ex);
  const topik = await seedTopikIfNeeded(ex);
  const belajar = await seedBelajarIfNeeded(ex);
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
  );
}
