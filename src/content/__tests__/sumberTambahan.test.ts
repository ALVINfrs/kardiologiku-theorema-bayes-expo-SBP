// T-501: sumber tambahan terverifikasi — id unik, jenis sesuai
// CHECK tabel sumber, judul tak kosong. Vitest (modul murni).
import { describe, expect, it } from 'vitest';
import { SUMBER_TAMBAHAN } from '../sumberTambahan';

describe('SUMBER_TAMBAHAN (T-501)', () => {
  it('id unik; jenis valid; judul tak kosong', () => {
    const ids = SUMBER_TAMBAHAN.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(SUMBER_TAMBAHAN.length).toBeGreaterThan(0);
    for (const s of SUMBER_TAMBAHAN) {
      expect(['guideline', 'jurnal', 'buku', 'lainnya']).toContain(s.jenis);
      expect(s.judul.trim().length).toBeGreaterThan(0);
    }
  });
});
