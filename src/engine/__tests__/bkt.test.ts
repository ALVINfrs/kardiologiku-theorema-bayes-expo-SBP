// T-512: mesin BKT (§11.8) — tes emas PRD. Vitest.
import { describe, expect, it } from 'vitest';
import {
  PARAM_BKT,
  PL_AWAL,
  peluangBenar,
  perbarui,
  perbaruiSelesaiArtikel,
  statusPenguasaan,
} from '../bkt';

describe('mesin BKT (T-512)', () => {
  it('tes emas: pL 0,20; g 0,25; s 0,10; t 0,15 ⇒ benar 0,5526; salah 0,1774', () => {
    const param = { tebak: 0.25, slip: 0.1, belajar: 0.15 };
    expect(perbarui(0.2, true, param)).toBeCloseTo(0.5526, 4);
    expect(perbarui(0.2, false, param)).toBeCloseTo(0.1774, 4);
  });

  it('peluangBenar = pL(1−s) + (1−pL)g', () => {
    expect(peluangBenar(0.2, { tebak: 0.25, slip: 0.1, belajar: 0.15 })).toBeCloseTo(
      0.38,
      4,
    );
  });

  it('pL dijepit [0,01; 0,99]', () => {
    const param = PARAM_BKT.pg;
    expect(perbarui(0.99, true, param)).toBeLessThanOrEqual(0.99);
    expect(perbarui(0.01, false, param)).toBeGreaterThanOrEqual(0.01);
    expect(perbarui(0.99, false, param)).toBeGreaterThanOrEqual(0.01);
    expect(perbarui(0.01, true, param)).toBeLessThanOrEqual(0.99);
  });

  it('selesai artikel: pL + (1−pL)·0,10', () => {
    expect(perbaruiSelesaiArtikel(0.2)).toBeCloseTo(0.28, 4);
    expect(perbaruiSelesaiArtikel(0.99)).toBeLessThanOrEqual(0.99);
  });

  it('parameter per tipe soal (§11.8)', () => {
    expect(PARAM_BKT.pg).toEqual({ tebak: 0.25, slip: 0.1, belajar: 0.15 });
    expect(PARAM_BKT.bs.tebak).toBe(0.5);
    expect(PARAM_BKT.urut.tebak).toBe(0.1);
    expect(PARAM_BKT.cocok.tebak).toBe(0.1);
    expect(PARAM_BKT.ekg.slip).toBe(0.15);
    expect(PARAM_BKT.hitung.tebak).toBe(0.05);
    expect(PARAM_BKT.kasus.tebak).toBe(0.25);
    expect(PL_AWAL).toBe(0.2);
  });

  it('status penguasaan', () => {
    expect(statusPenguasaan(null)).toBe('Belum mulai');
    expect(statusPenguasaan(0.2)).toBe('Mulai');
    expect(statusPenguasaan(0.45)).toBe('Belajar');
    expect(statusPenguasaan(0.7)).toBe('Hampir');
    expect(statusPenguasaan(0.85)).toBe('Dikuasai');
    expect(statusPenguasaan(0.99)).toBe('Dikuasai');
  });
});
