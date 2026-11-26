// T-416: store pemutar simulasi — default autoplay ala mockup
// (playing=true, kecuali reduceMotion yang ditangani pemutar).
import { describe, expect, it } from 'vitest';
import { useSimulasi } from '../simulasi';

describe('store simulasi (T-416)', () => {
  it('default: berjalan true (autoplay), kecepatan 1, haptic true, irama normal', () => {
    const s = useSimulasi.getState();
    expect(s.berjalan).toBe(true);
    expect(s.kecepatan).toBe(1);
    expect(s.haptic).toBe(true);
    expect(s.iramaId).toBe('normal');
  });

  it('reset mengembalikan default autoplay', () => {
    useSimulasi.setState({ berjalan: false, kecepatan: 0.25, haptic: false });
    useSimulasi.getState().reset();
    expect(useSimulasi.getState().berjalan).toBe(true);
    expect(useSimulasi.getState().kecepatan).toBe(1);
    expect(useSimulasi.getState().haptic).toBe(true);
  });
});
