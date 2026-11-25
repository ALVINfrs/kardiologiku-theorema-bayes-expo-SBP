// T-101: validator seed KB harus mengembalikan [] untuk seed v0.1.0.
import { describe, expect, it } from 'vitest';
import { KB } from '../seed';
import { parseBasisPengetahuan, validasiBasisPengetahuan } from '../validate';

describe('seed KB', () => {
  it('validator mengembalikan [] untuk seed', () => {
    expect(validasiBasisPengetahuan(KB)).toEqual([]);
  });
  it('12 hipotesis dan 24 variabel', () => {
    expect(KB.hipotesis).toHaveLength(12);
    expect(KB.variabel).toHaveLength(24);
  });
  it('jumlah prior = 1', () => {
    const jumlah = KB.hipotesis.reduce((a, h) => a + h.prior, 0);
    expect(Math.abs(jumlah - 1)).toBeLessThan(1e-9);
  });
  it('setiap baris kategori berjumlah 1', () => {
    for (const v of KB.variabel) {
      if (v.tipe !== 'kategori') continue;
      for (const baris of v.p) {
        expect(Math.abs(baris.reduce((a, b) => a + b, 0) - 1)).toBeLessThan(1e-9);
      }
    }
  });
  it('menolak data rusak (prior diubah)', () => {
    const rusak = structuredClone(KB);
    rusak.hipotesis[0].prior = 0.5;
    expect(validasiBasisPengetahuan(rusak).length).toBeGreaterThan(0);
  });
  it('menolak bentuk salah (zod)', () => {
    expect(() => parseBasisPengetahuan({ versi: 1 })).toThrow();
  });
});
