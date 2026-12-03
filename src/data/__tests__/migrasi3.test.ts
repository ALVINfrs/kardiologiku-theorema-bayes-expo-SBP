// R3-16: migrasi #3 — kolom ilustrasi_id di tabel berita; DB lama (v2)
// naik ke v3 tanpa kehilangan baris. Vitest, adapter node:sqlite.
import { describe, expect, it } from 'vitest';
import { buatDbMemori } from './bantuanNode';
import { jalankanMigrasi, MIGRASI } from '../migrations';

describe('migrasi #3 (R3-16)', () => {
  it('DB segar: jalankanMigrasi → versi 3 + kolom ilustrasi_id ada', async () => {
    const { executor, tutup } = buatDbMemori();
    expect(await jalankanMigrasi(executor)).toBe(3);
    const kolom = await executor.getAllAsync<{ name: string }>(
      'PRAGMA table_info(berita)',
    );
    expect(kolom.map((k) => k.name)).toContain('ilustrasi_id');
    tutup();
  });

  it('berjalan di atas DB v2 tanpa kehilangan baris berita', async () => {
    const { executor, tutup } = buatDbMemori();
    await executor.execAsync(MIGRASI[0].sql);
    await executor.execAsync(MIGRASI[1].sql);
    await executor.execAsync('PRAGMA user_version = 2');
    await executor.runAsync(
      `INSERT INTO berita (id, judul, ringkasan, sumber_nama, url, tanggal, dibuat_oleh, diambil_pada)
       VALUES ('b-lama', 'Judul lama', NULL, 'Sumber', 'https://contoh.id/1', '2026-12-01', NULL, '2026-12-01T00:00:00.000Z')`,
    );
    expect(await jalankanMigrasi(executor)).toBe(3);
    const baris = await executor.getFirstAsync<{
      judul: string;
      ilustrasi_id: string | null;
    }>('SELECT judul, ilustrasi_id FROM berita WHERE id = ?', ['b-lama']);
    expect(baris?.judul).toBe('Judul lama');
    expect(baris?.ilustrasi_id).toBeNull();
    tutup();
  });
});
