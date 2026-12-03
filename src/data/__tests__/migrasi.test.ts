// T-102: migrasi #1 + seeding KB harus membuat DB lengkap dan idempotent.
// T-508: migrasi #2 ditambahkan — DB segar kini berakhir di versi 2.
// R3-16: migrasi #3 ditambahkan — DB segar kini berakhir di versi 3.
import { describe, expect, it } from 'vitest';
import { buatDbMemori } from './bantuanNode';
import { jalankanMigrasi } from '../migrations';
import { seedKbIfNeeded } from '../seed';

describe('migrasi + seeding', () => {
  it('peluncuran pertama membuat DB lengkap (12 hipotesis, 24 variabel)', async () => {
    const { executor, tutup } = buatDbMemori();
    const versi = await jalankanMigrasi(executor);
    expect(versi).toBe(3);
    await seedKbIfNeeded(executor);
    const h = await executor.getFirstAsync<{ n: number }>(
      'SELECT COUNT(*) AS n FROM hipotesis',
    );
    const v = await executor.getFirstAsync<{ n: number }>(
      'SELECT COUNT(*) AS n FROM variabel',
    );
    expect(h?.n).toBe(12);
    expect(v?.n).toBe(24);
    const l = await executor.getFirstAsync<{ n: number }>(
      'SELECT COUNT(*) AS n FROM likelihood',
    );
    expect(l?.n).toBeGreaterThan(0);
    tutup();
  });
  it('menjalankan ulang tidak menggandakan data', async () => {
    const { executor, tutup } = buatDbMemori();
    await jalankanMigrasi(executor);
    await seedKbIfNeeded(executor);
    const r1 = await seedKbIfNeeded(executor);
    expect(r1.disisipkan).toBe(0);
    const h = await executor.getFirstAsync<{ n: number }>(
      'SELECT COUNT(*) AS n FROM hipotesis',
    );
    expect(h?.n).toBe(12);
    tutup();
  });
  it('kb_versi tercatat', async () => {
    const { executor, tutup } = buatDbMemori();
    await jalankanMigrasi(executor);
    await seedKbIfNeeded(executor);
    const row = await executor.getFirstAsync<{ versi: string }>(
      'SELECT versi FROM kb_versi ORDER BY id DESC LIMIT 1',
    );
    expect(row?.versi).toBe('0.1.0');
    tutup();
  });
  it('user_version = 3 setelah migrasi', async () => {
    const { executor, tutup } = buatDbMemori();
    await jalankanMigrasi(executor);
    const row = await executor.getFirstAsync<{ user_version: number }>(
      'PRAGMA user_version',
    );
    expect(row?.user_version).toBe(3);
    tutup();
  });
});
