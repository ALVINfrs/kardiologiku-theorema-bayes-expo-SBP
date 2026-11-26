// T-420: matematika ikuti-impuls — murni (preseden fpsPenjaga/kamera).
// Paritas mockup (index.html): kamera lerp 0,10 ke arah impuls + offset
// (0,55; 0,35; 2,1); berakhir setelah satu detak RR penuh ATAU 7 detik.
import { describe, expect, it } from 'vitest';
import { ikutiSelesai, posisiKameraIkuti } from '../ikuti';

describe('ikuti (T-420)', () => {
  it('posisiKameraIkuti: lerp 0,10 ke arah impuls + offset', () => {
    // Kamera di (0; 0,28; 7,6), impuls di (0; 0; 0) → target
    // (0,55; 0,35; 2,1); baru = lama + (target - lama) * 0,10.
    const baru = posisiKameraIkuti([0, 0, 0], [0, 0.28, 7.6]);
    expect(baru[0]).toBeCloseTo(0.055, 10);
    expect(baru[1]).toBeCloseTo(0.28 + (0.35 - 0.28) * 0.1, 10);
    expect(baru[2]).toBeCloseTo(7.6 + (2.1 - 7.6) * 0.1, 10);
  });

  it('posisiKameraIkuti: kamera sudah di target → diam', () => {
    expect(posisiKameraIkuti([0, 0, 0], [0.55, 0.35, 2.1])).toEqual([0.55, 0.35, 2.1]);
  });

  it('ikutiSelesai: berakhir saat jam mencapai beatStart + RR', () => {
    expect(ikutiSelesai(800, 0, 800, 0, 100)).toBe(true);
    expect(ikutiSelesai(799, 0, 800, 0, 100)).toBe(false);
  });

  it('ikutiSelesai: berakhir setelah 7 detik dinding', () => {
    expect(ikutiSelesai(100, 0, 800, 0, 7001)).toBe(true);
    expect(ikutiSelesai(100, 0, 800, 0, 7000)).toBe(false);
  });
});
