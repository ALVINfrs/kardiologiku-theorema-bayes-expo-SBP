// T-420: matematika ledakkan bagian — murni (preseden fpsPenjaga/kamera).
// Paritas mockup (index.html): tiap bagian bergeser sepanjang arah
// (pusat bagian − pusat jantung (0; 0,30; 0)) × ledakCur * 0,55;
// ledakCur mendekati target dengan lerp 0,12 per frame.
import { describe, expect, it } from 'vitest';
import { arahLedak, langkahLedak, offsetLedak } from '../ledakan';

describe('ledakan (T-420)', () => {
  it('arahLedak: dinormalisasi dari pusat jantung', () => {
    const a = arahLedak([0.3, -0.47, -0.05]);
    const len = Math.hypot(0.3, -0.77, -0.05);
    expect(a[0]).toBeCloseTo(0.3 / len, 10);
    expect(a[1]).toBeCloseTo(-0.77 / len, 10);
    expect(a[2]).toBeCloseTo(-0.05 / len, 10);
  });

  it('arahLedak: pusat jantung → (0,1,0)', () => {
    expect(arahLedak([0, 0.3, 0])).toEqual([0, 1, 0]);
  });

  it('offsetLedak: arah * cur * 0,55', () => {
    expect(offsetLedak([0, 1, 0], 1)).toEqual([0, 0.55, 0]);
    expect(offsetLedak([1, 0, 0], 0.5)).toEqual([0.275, 0, 0]);
    expect(offsetLedak([0, 1, 0], 0)).toEqual([0, 0, 0]);
  });

  it('langkahLedak: lerp 0,12 ke target', () => {
    expect(langkahLedak(0, 1)).toBeCloseTo(0.12, 10);
    expect(langkahLedak(0.5, 1)).toBeCloseTo(0.56, 10);
    expect(langkahLedak(1, 0)).toBeCloseTo(0.88, 10);
  });
});
