// T-427: tes gerakan halus (vitest — murni).
import { describe, expect, it } from 'vitest';
import {
  AMBANG_KETUK_PX,
  halusLangkah,
  inersiaLangkah,
  mendekat,
  mulaSeret,
} from '../gerakanHalus';

describe('mendekat — kilau merapat ke target (mockup ×0,35)', () => {
  it('satu langkah = 35% dari selisih', () => {
    expect(mendekat(0, 10, 0.35)).toBeCloseTo(3.5, 10);
    expect(mendekat(0.25, 0, 0.35)).toBeCloseTo(0.1625, 10);
  });

  it('berulang kali ⇒ sampai di target', () => {
    let n = 0;
    for (let i = 0; i < 30; i++) n = mendekat(n, 0.25, 0.35);
    expect(n).toBeCloseTo(0.25, 3);
  });
});

describe('halusLangkah — lerp bebas laju frame', () => {
  it('1×16 ms ≈ 2×8 ms (selisih < 0,01)', () => {
    const satu = halusLangkah(0, 10, 16.7, 18);
    const dua = halusLangkah(halusLangkah(0, 10, 8.35, 18), 10, 8.35, 18);
    expect(Math.abs(satu - dua)).toBeLessThan(0.01);
    expect(satu).toBeGreaterThan(2);
    expect(satu).toBeLessThan(3);
  });
});

describe('mulaSeret — ketuk vs seret (mockup: < 12 px = ketuk)', () => {
  it('gerak kecil satu jari = ketuk (bukan seret)', () => {
    expect(mulaSeret(5, 0, 1)).toBe(false);
    expect(mulaSeret(0, -8, 1)).toBe(false);
    expect(mulaSeret(AMBANG_KETUK_PX, 0, 1)).toBe(false);
  });

  it('gerak > 12 px = seret', () => {
    expect(mulaSeret(13, 0, 1)).toBe(true);
    expect(mulaSeret(0, -13, 1)).toBe(true);
  });

  it('cubit dua jari selalu seret', () => {
    expect(mulaSeret(0, 0, 2)).toBe(true);
  });
});

describe('inersiaLangkah — meluncur lalu berhenti', () => {
  it('satu frame: target maju, kecepatan teredam 0,92', () => {
    const { target, kec } = inersiaLangkah(0, 0.01, 16.7, 1.6);
    expect(target).toBeCloseTo(0.01 * 0.92 * 16.7, 4);
    expect(kec).toBeCloseTo(0.0092, 4);
  });

  it('berulang kali ⇒ kecepatan habis dan target berhenti', () => {
    let t = 0;
    let k = 0.005;
    for (let i = 0; i < 200; i++) {
      const r = inersiaLangkah(t, k, 16.7, 1.6);
      t = r.target;
      k = r.kec;
    }
    expect(k).toBe(0);
    expect(t).toBeGreaterThan(0.5);
    expect(t).toBeLessThan(1.6);
  });

  it('mentok di batas ⇒ kecepatan ke arah itu habis', () => {
    const { target, kec } = inersiaLangkah(1.5, 0.05, 16.7, 1.6);
    expect(target).toBe(1.6);
    expect(kec).toBe(0);
  });
});
