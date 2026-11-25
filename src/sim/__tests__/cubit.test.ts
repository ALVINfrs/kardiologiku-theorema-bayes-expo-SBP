// T-411: matematika cubit (pinch zoom) — murni, Vitest.
import { describe, expect, it } from 'vitest';
import { deltaZoomCubit, jarakCubit } from '../cubit';

describe('cubit (T-411)', () => {
  it('jarak dua titik (3-4-5)', () => {
    expect(jarakCubit({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5);
  });

  it('cubit pertama (tanpa jarak lama) → delta 0', () => {
    expect(deltaZoomCubit(null, 100)).toBe(0);
  });

  it('jari merenggang → zoom masuk (z berkurang)', () => {
    expect(deltaZoomCubit(100, 120)).toBeCloseTo(-0.2, 10);
  });

  it('jari merapat → zoom keluar (z bertambah)', () => {
    expect(deltaZoomCubit(100, 80)).toBeCloseTo(0.2, 10);
  });
});
