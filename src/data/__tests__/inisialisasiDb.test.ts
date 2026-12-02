// Tes inisialisasi DB (perbaikan crash T-201): migrasi + seed KB jalan
// sebelum ada query apa pun — DB segar tidak boleh melempar
// "no such table: users". Vitest, adapter node:sqlite.
import { describe, expect, it, vi } from 'vitest';
import { buatDbMemori } from './bantuanNode';
import { inisialisasiDb } from '../init';
import { ARTIKEL } from '../../content/artikel';
import { artikelSeedKeArtikel } from '../seed';
import { UserRepositorySqlite } from '../repositories/user';

describe('inisialisasiDb (perbaikan crash T-201)', () => {
  it('DB segar: tabel users ada + hitung() 0 tanpa lempar', async () => {
    const { executor, tutup } = buatDbMemori();
    await inisialisasiDb(executor);
    const repo = new UserRepositorySqlite(executor);
    expect(await repo.hitung()).toBe(0);
    const tabel = await executor.getAllAsync<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'users'",
    );
    expect(tabel).toHaveLength(1);
    tutup();
  });

  it('KB ter-seed: 12 hipotesis', async () => {
    const { executor, tutup } = buatDbMemori();
    await inisialisasiDb(executor);
    const baris = await executor.getAllAsync('SELECT id FROM hipotesis');
    expect(baris).toHaveLength(12);
    tutup();
  });

  it('idempotent: panggil 2× tetap 12 hipotesis + hitung 0', async () => {
    const { executor, tutup } = buatDbMemori();
    await inisialisasiDb(executor);
    await inisialisasiDb(executor);
    const baris = await executor.getAllAsync('SELECT id FROM hipotesis');
    expect(baris).toHaveLength(12);
    expect(await new UserRepositorySqlite(executor).hitung()).toBe(0);
    tutup();
  });
});

// B1: inisialisasiDb mencatat hasil seed (bukti seed jalan di log Metro —
// sukses sebelumnya diam, sehingga tidak bisa dibedakan dari seed yang
// tidak jalan).
describe('inisialisasiDb (B1)', () => {
  it('seed jalan + tercatat di log', async () => {
    const { executor, tutup } = buatDbMemori();
    const spy = vi.spyOn(console, 'log').mockImplementation(() => {});
    try {
      await inisialisasiDb(executor);
      const baris = await executor.getAllAsync<{ n: number }>(
        'SELECT COUNT(*) AS n FROM soal',
      );
      expect(baris[0]?.n).toBe(70);
      const logSeed = spy.mock.calls.flat().join(' ');
      expect(logSeed).toContain('[seed]');
      expect(logSeed).toContain('belajar');
    } finally {
      spy.mockRestore();
      tutup();
    }
  });

  it('artikelSeedKeArtikel: pemetaan seed ⇒ Artikel', () => {
    const a = artikelSeedKeArtikel(ARTIKEL[0]);
    expect(a.id).toBe(ARTIKEL[0].id);
    expect(a.judul).toBe(ARTIKEL[0].judul);
    expect(a.blokJson).not.toBeNull();
    expect(JSON.parse(a.blokJson as string)).toHaveLength(
      ARTIKEL[0].blok.length,
    );
  });
});
