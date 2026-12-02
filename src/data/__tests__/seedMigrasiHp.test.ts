// Regresi bug FK HP Alvin (2 Des 2026, sesudah T-513):
// `Uncaught (in promise) Error code 19: FOREIGN KEY constraint failed`
// saat buka app. Penyebab: HP-nya sudah menjalankan seed konten era T-501
// (konten_seed_versi = '1', 5 sumber, TANPA wiki_bayes), lalu T-511
// menambah wiki_bayes ke SUMBER_TAMBAHAN tanpa menaikkan VERSI_KONTEN —
// seed konten ter-skip, lalu seed belajar gagal di artikel/soal Bayes
// (sumber_id wiki_bayes tidak ada di tabel sumber) dan inisialisasiDb
// melempar tanpa tertangkap. Tes ini membangun persis keadaan DB HP itu,
// lalu memastikan inisialisasiDb (kode terbaru) berhasil dan melengkapi
// wiki_bayes + artikel/soal Bayes. Vitest, adapter node:sqlite.
import { describe, expect, it } from 'vitest';
import { buatDbMemori } from './bantuanNode';
import { jalankanMigrasi } from '../migrations';
import { seedKbIfNeeded, seedTopikIfNeeded } from '../seed';
import { inisialisasiDb } from '../init';
import { GLOSARIUM } from '../../content/glosarium';
import { MITOS_FAKTA } from '../../content/mitos';
import { SUMBER_TAMBAHAN } from '../../content/sumberTambahan';
import type { SqlExecutor } from '../db';

/** Tiru hasil seed konten era T-501: 5 sumber (tanpa wiki_bayes).
 *  Upsert seperti seed asli (sumber KB bisa berbagi id). */
async function seedKontenEraT501(ex: SqlExecutor): Promise<void> {
  await ex.withTransactionAsync(async () => {
    for (const s of SUMBER_TAMBAHAN.filter((x) => x.id !== 'wiki_bayes')) {
      await ex.runAsync(
        `INSERT INTO sumber (id, jenis, judul, penulis, tahun, url) VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           jenis = excluded.jenis, judul = excluded.judul,
           penulis = excluded.penulis, tahun = excluded.tahun, url = excluded.url`,
        [s.id, s.jenis, s.judul, s.penulis ?? null, s.tahun ?? null, s.url ?? null],
      );
    }
    for (const g of GLOSARIUM) {
      await ex.runAsync(
        `INSERT INTO glosarium (istilah, definisi, sumber_id) VALUES (?, ?, ?)
         ON CONFLICT(istilah) DO UPDATE SET
           definisi = excluded.definisi, sumber_id = excluded.sumber_id`,
        [g.id, g.definisi, g.sumberId ?? null],
      );
    }
    for (const m of MITOS_FAKTA) {
      await ex.runAsync(
        `INSERT INTO mitos_fakta (id, pernyataan, adalah_fakta, penjelasan, sumber_id) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           pernyataan = excluded.pernyataan, adalah_fakta = excluded.adalah_fakta,
           penjelasan = excluded.penjelasan, sumber_id = excluded.sumber_id`,
        [m.id, m.pernyataan, m.benar ? 1 : 0, m.penjelasan, m.sumberId],
      );
    }
    await ex.runAsync(
      `INSERT INTO app_meta (key, value) VALUES ('konten_seed_versi', '1')`,
    );
  });
}

describe('regresi FK wiki_bayes di DB hasil migrasi HP (bug 2 Des 2026)', () => {
  it('inisialisasiDb melengkapi wiki_bayes + artikel/soal Bayes, tanpa lempar', async () => {
    const { executor, tutup } = buatDbMemori();
    await jalankanMigrasi(executor);
    await seedKbIfNeeded(executor);
    await seedKontenEraT501(executor);
    await seedTopikIfNeeded(executor);

    // Keadaan HP sebelum perbaikan: wiki_bayes belum ada.
    const sebelum = await executor.getFirstAsync<{ n: number }>(
      `SELECT COUNT(*) AS n FROM sumber WHERE id = 'wiki_bayes'`,
    );
    expect(sebelum?.n).toBe(0);

    await expect(inisialisasiDb(executor)).resolves.not.toThrow();

    const sumber = await executor.getFirstAsync<{ n: number }>(
      `SELECT COUNT(*) AS n FROM sumber WHERE id = 'wiki_bayes'`,
    );
    expect(sumber?.n).toBe(1);
    const artikel = await executor.getFirstAsync<{ n: number }>(
      `SELECT COUNT(*) AS n FROM artikel WHERE id = 'art-bayes' AND sumber_id = 'wiki_bayes'`,
    );
    expect(artikel?.n).toBe(1);
    const soal = await executor.getFirstAsync<{ n: number }>(
      `SELECT COUNT(*) AS n FROM soal WHERE sumber_id = 'wiki_bayes'`,
    );
    expect(soal?.n).toBe(5);
    const versi = await executor.getFirstAsync<{ value: string }>(
      `SELECT value FROM app_meta WHERE key = 'belajar_seed_versi'`,
    );
    expect(versi?.value).toBe('3');
    tutup();
  });

  it('panggil 2× tetap idempotent setelah perbaikan', async () => {
    const { executor, tutup } = buatDbMemori();
    await jalankanMigrasi(executor);
    await seedKbIfNeeded(executor);
    await seedKontenEraT501(executor);
    await seedTopikIfNeeded(executor);
    await inisialisasiDb(executor);
    await expect(inisialisasiDb(executor)).resolves.not.toThrow();
    const soal = await executor.getFirstAsync<{ n: number }>(
      `SELECT COUNT(*) AS n FROM soal WHERE sumber_id = 'wiki_bayes'`,
    );
    expect(soal?.n).toBe(5);
    tutup();
  });
});
