// R3-16: seed berita kurasi — 8 berita terkait dengan gambar
// (ilustrasi kode), dari sumber nyata yang terverifikasi; lokal,
// tanpa fetch; idempotent. Vitest, adapter node:sqlite.
import { describe, expect, it } from 'vitest';
import { buatDbMemori } from './bantuanNode';
import { inisialisasiDb } from '../init';

describe('seed berita (R3-16)', () => {
  it('DB segar: 8 berita, semua bergambar + URL https', async () => {
    const { executor, tutup } = buatDbMemori();
    await inisialisasiDb(executor);
    const baris = await executor.getAllAsync<{
      id: string;
      url: string;
      ilustrasi_id: string | null;
    }>('SELECT id, url, ilustrasi_id FROM berita');
    expect(baris).toHaveLength(8);
    for (const b of baris) {
      expect(b.ilustrasi_id).toMatch(/^il_/);
      expect(b.url).toMatch(/^https:\/\//);
    }
    const idUnik = new Set(baris.map((b) => b.id));
    expect(idUnik.size).toBe(8);
    tutup();
  });

  it('idempotent: panggil 2× tetap 8 berita', async () => {
    const { executor, tutup } = buatDbMemori();
    await inisialisasiDb(executor);
    await inisialisasiDb(executor);
    const n = await executor.getFirstAsync<{ n: number }>(
      'SELECT COUNT(*) AS n FROM berita',
    );
    expect(n?.n).toBe(8);
    tutup();
  });
});
