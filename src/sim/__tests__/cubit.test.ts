// T-411: matematika cubit (pinch zoom) — murni, Vitest.
// T-415: delta aditif diganti rasio (paritas mockup: setZoom(z * lama/baru)).
import { describe, expect, it } from 'vitest';
import { jarakCubit, rasioZoomCubit } from '../cubit';

describe('cubit (T-411)', () => {
  it('jarak dua titik (3-4-5)', () => {
    expect(jarakCubit({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5);
  });

  it('cubit pertama (tanpa jarak lama) → rasio 1 (z tetap)', () => {
    expect(rasioZoomCubit(null, 100)).toBe(1);
  });

  it('jari merenggang 100→120 → rasio 100/120 (zoom masuk)', () => {
    expect(rasioZoomCubit(100, 120)).toBeCloseTo(100 / 120, 10);
  });

  it('jari merapat 100→80 → rasio 100/80 (zoom keluar)', () => {
    expect(rasioZoomCubit(100, 80)).toBeCloseTo(100 / 80, 10);
  });

  it('jarak sama → rasio 1', () => {
    expect(rasioZoomCubit(100, 100)).toBe(1);
  });
});
