// Progres unduh GLB byte nyata (T-423) — murni, tanpa expo.
import { describe, expect, it } from 'vitest';
import { progresMuat } from '../muatProgres';

describe('progresMuat (T-423)', () => {
  it('jantung: 0–50 sesuai byte (0 → 0, setengah → 25, penuh → 50)', () => {
    expect(progresMuat('jantung', 0, 100)).toBe(0);
    expect(progresMuat('jantung', 50, 100)).toBe(25);
    expect(progresMuat('jantung', 100, 100)).toBe(50);
  });

  it('pembuluh: 50–100 sesuai byte (0 → 50, setengah → 75, penuh → 100)', () => {
    expect(progresMuat('pembuluh', 0, 100)).toBe(50);
    expect(progresMuat('pembuluh', 50, 100)).toBe(75);
    expect(progresMuat('pembuluh', 100, 100)).toBe(100);
  });

  it('total tak diketahui (0 / -1) → tengah tahap (jantung 25, pembuluh 75)', () => {
    expect(progresMuat('jantung', 10, 0)).toBe(25);
    expect(progresMuat('pembuluh', 10, -1)).toBe(75);
  });

  it('ditulis di-clamp (lebih dari total → 50/100; negatif → 0/50)', () => {
    expect(progresMuat('jantung', 200, 100)).toBe(50);
    expect(progresMuat('pembuluh', 200, 100)).toBe(100);
    expect(progresMuat('jantung', -5, 100)).toBe(0);
    expect(progresMuat('pembuluh', -5, 100)).toBe(50);
  });

  it('parse / selesai → 100', () => {
    expect(progresMuat('parse', 0, 0)).toBe(100);
    expect(progresMuat('selesai', 0, 0)).toBe(100);
  });
});
