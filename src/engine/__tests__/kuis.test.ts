// T-505: kasus pasien virtual — mesin pembangkit (§11.6). Vitest.
import { describe, expect, it } from 'vitest';
import { KB } from '../../knowledge/seed';
import { mulberry32 } from '../../lib/rng';
import { infer } from '../bayes';
import { buatKasus } from '../kuis';
import { KUIS_NOTE } from '../../content/strings';

describe('kasus pasien virtual (T-505)', () => {
  it('RNG ber-seed ⇒ kasus sama', () => {
    const a = buatKasus(KB, mulberry32(42), 'awam');
    const b = buatKasus(KB, mulberry32(42), 'awam');
    expect(a).toEqual(b);
  });

  it('opsi unik 4: kunci + 3 distraktor posterior terbesar', () => {
    const k = buatKasus(KB, mulberry32(7), 'lanjutan');
    expect(k.opsi).toHaveLength(4);
    expect(new Set(k.opsi).size).toBe(4);
    expect(k.opsi).toContain(k.kunci);
    const hasil = infer(KB, k.bukti);
    const selainKunci = hasil.daftar
      .filter((d) => d.id !== k.kunci)
      .slice(0, 3)
      .map((d) => d.id);
    expect([...k.opsi].sort()).toEqual([k.kunci, ...selainKunci].sort());
  });

  it('mode awam tanpa variabel ekg', () => {
    const idEkg = new Set(
      KB.variabel.filter((v) => v.kelompok === 'ekg').map((v) => v.id),
    );
    for (let seed = 1; seed <= 20; seed++) {
      const k = buatKasus(KB, mulberry32(seed), 'awam');
      for (const id of Object.keys(k.bukti)) {
        expect(idEkg.has(id)).toBe(false);
      }
    }
  });

  it('6–10 variabel bukti', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const k = buatKasus(KB, mulberry32(seed), 'lanjutan');
      const n = Object.keys(k.bukti).length;
      expect(n).toBeGreaterThanOrEqual(6);
      expect(n).toBeLessThanOrEqual(10);
    }
  });

  it('pembanding = infer(kb, bukti).daftar[0]', () => {
    const k = buatKasus(KB, mulberry32(11), 'lanjutan');
    const hasil = infer(KB, k.bukti);
    expect(k.pembanding).toBe(hasil.daftar[0].id);
  });

  it('ambigu benar bila pembanding != kunci', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const k = buatKasus(KB, mulberry32(seed), 'lanjutan');
      expect(k.ambigu).toBe(k.pembanding !== k.kunci);
    }
  });

  it('KUIS_NOTE menjelaskan data sintetis', () => {
    expect(KUIS_NOTE).toContain('sintetis');
  });
});
