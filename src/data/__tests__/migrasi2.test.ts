// T-508: migrasi #2 berjalan di atas DB migrasi #1 tanpa kehilangan
// data; DB segar langsung ke versi 2; seed 14 topik + pemetaan +
// aturan_aplikasi; idempotent. Vitest, adapter node:sqlite.
import { describe, expect, it } from 'vitest';
import { buatDbMemori } from './bantuanNode';
import { jalankanMigrasi, MIGRASI } from '../migrations';
import { seedKbIfNeeded, seedTopikIfNeeded } from '../seed';

const PENGGUNA_SQL =
  "INSERT INTO users (id, nama, email, password_hash, salt, kdf, role, created_at, disabled) VALUES ('u1', 'Alvin', 'a@b.c', 'h', 's', 'pbkdf2', 'user', '2026-12-02', 0)";

describe('migrasi #2 (T-508)', () => {
  it('berjalan di atas DB migrasi #1 tanpa kehilangan data', async () => {
    const { executor, tutup } = buatDbMemori();
    // Simulasi DB lama: hanya migrasi #1.
    await executor.execAsync(MIGRASI[0].sql);
    await executor.execAsync('PRAGMA user_version = 1');
    await seedKbIfNeeded(executor);
    await executor.runAsync(PENGGUNA_SQL);
    const versi = await jalankanMigrasi(executor);
    expect(versi).toBe(3);
    const u = await executor.getFirstAsync<{ n: number }>(
      'SELECT COUNT(*) AS n FROM users',
    );
    expect(u?.n).toBe(1);
    const h = await executor.getFirstAsync<{ n: number }>(
      'SELECT COUNT(*) AS n FROM hipotesis',
    );
    expect(h?.n).toBe(12);
    const t = await executor.getFirstAsync<{ n: number }>(
      "SELECT COUNT(*) AS n FROM sqlite_master WHERE type = 'table' AND name IN ('topik','soal','mastery','gamifikasi')",
    );
    expect(t?.n).toBe(4);
    tutup();
  });

  it('DB segar: jalankanMigrasi → versi 3', async () => {
    const { executor, tutup } = buatDbMemori();
    expect(await jalankanMigrasi(executor)).toBe(3);
    tutup();
  });

  it('seed topik: 14 topik + pemetaan hipotesis + aturan_aplikasi', async () => {
    const { executor, tutup } = buatDbMemori();
    await jalankanMigrasi(executor);
    await seedKbIfNeeded(executor);
    await seedTopikIfNeeded(executor);
    const t = await executor.getFirstAsync<{ n: number }>(
      'SELECT COUNT(*) AS n FROM topik',
    );
    expect(t?.n).toBe(14);
    const m = await executor.getFirstAsync<{ n: number }>(
      "SELECT COUNT(*) AS n FROM topik_hipotesis WHERE topik_id = 'sinus'",
    );
    expect(m?.n).toBe(3);
    const s = await executor.getFirstAsync<{ n: number }>(
      "SELECT COUNT(*) AS n FROM sumber WHERE id = 'aturan_aplikasi'",
    );
    expect(s?.n).toBe(1);
    tutup();
  });

  it('idempotent: migrasi + seed topik 2× tetap 14 topik', async () => {
    const { executor, tutup } = buatDbMemori();
    await jalankanMigrasi(executor);
    await seedKbIfNeeded(executor);
    await seedTopikIfNeeded(executor);
    await jalankanMigrasi(executor);
    await seedTopikIfNeeded(executor);
    const t = await executor.getFirstAsync<{ n: number }>(
      'SELECT COUNT(*) AS n FROM topik',
    );
    expect(t?.n).toBe(14);
    tutup();
  });
});
