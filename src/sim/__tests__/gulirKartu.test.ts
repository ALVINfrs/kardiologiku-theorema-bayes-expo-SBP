// Target gulir kartu detail (T-434) — murni, tanpa expo/React.
import { describe, expect, it } from 'vitest';
import { PANGGUNG_TERLIHAT, targetGulirKartu } from '../gulirKartu';

describe('targetGulirKartu (T-434)', () => {
  it('kartu di y=454 → 318 (panggung 128px tetap terlihat, kartu ke layar)', () => {
    expect(targetGulirKartu(454)).toBe(454 - 8 - PANGGUNG_TERLIHAT);
    expect(targetGulirKartu(454)).toBe(318);
  });

  it('PANGGUNG_TERLIHAT 128 ≥ 116 (kedua tombol zoom 48+8+48+margin 12)', () => {
    expect(PANGGUNG_TERLIHAT).toBeGreaterThanOrEqual(116);
  });

  it('kartu dekat atas (y=100) → 0 (tidak gulir negatif)', () => {
    expect(targetGulirKartu(100)).toBe(0);
  });

  it('kartu di y=136 → 0 (tepat di batas)', () => {
    expect(targetGulirKartu(136)).toBe(0);
  });
});
