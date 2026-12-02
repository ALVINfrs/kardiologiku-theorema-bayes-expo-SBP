// Deteksi Debug Remote JS (T-432).
import { describe, expect, it } from 'vitest';
import { debugJarakJauhAktif } from '../debugJarakJauh';

describe('debugJarakJauhAktif (T-432)', () => {
  it('dev + tanpa HermesInternal → true (Debug Remote JS aktif)', () => {
    expect(debugJarakJauhAktif({}, true)).toBe(true);
  });

  it('dev + HermesInternal ada → false (Hermes normal)', () => {
    expect(debugJarakJauhAktif({ HermesInternal: {} }, true)).toBe(false);
  });

  it('production + tanpa HermesInternal → false (gate dev)', () => {
    expect(debugJarakJauhAktif({}, false)).toBe(false);
  });

  it('production + HermesInternal ada → false', () => {
    expect(debugJarakJauhAktif({ HermesInternal: {} }, false)).toBe(false);
  });
});
