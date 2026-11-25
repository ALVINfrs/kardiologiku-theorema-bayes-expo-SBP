import { describe, expect, it } from 'vitest';
import {
  BAGIAN,
  FOKUS_EKTOPIK,
  JALUR,
  LOOP_AVRT,
  NODE_AV,
  NODE_SA,
  normDalamVolume,
} from '../heartGeometry';

describe('heartGeometry (PRD Lampiran E.2/E.3)', () => {
  it('BAGIAN.ventricle_l verbatim E.2', () => {
    expect(BAGIAN.ventricle_l.posisi).toEqual([0.3, -0.47, -0.05]);
    expect(BAGIAN.ventricle_l.skala).toEqual([0.62, 0.88, 0.56]);
    expect(BAGIAN.ventricle_l.rotZ).toBe(0.45);
  });

  it('BAGIAN.atrium_r verbatim E.2', () => {
    expect(BAGIAN.atrium_r.posisi).toEqual([-0.6, 0.48, 0.05]);
  });

  it('JALUR memuat 8 jalur E.3', () => {
    const id = JALUR.map((j) => j.id);
    for (const wajib of [
      'internodal',
      'bachmann',
      'bundle_his',
      'bb_r',
      'bb_l',
      'purkinje_r',
      'purkinje_l',
      'accessory_kent',
    ]) {
      expect(id).toContain(wajib);
    }
  });

  it('node SA/AV di atrium_r (norma < 1,12)', () => {
    expect(normDalamVolume(NODE_SA, 'atrium_r')).toBeLessThan(1.12);
    expect(normDalamVolume(NODE_AV, 'atrium_r')).toBeLessThan(1.12);
  });

  it('tiap titik internodal/bachmann di salah satu atrium', () => {
    for (const id of ['internodal', 'bachmann'] as const) {
      const jalur = JALUR.find((j) => j.id === id);
      expect(jalur).toBeDefined();
      for (const p of jalur?.titik ?? []) {
        expect(
          Math.min(
            normDalamVolume(p, 'atrium_r'),
            normDalamVolume(p, 'atrium_l'),
          ),
        ).toBeLessThan(1.12);
      }
    }
  });

  it('tiap titik bundle_his di salah satu ventrikel', () => {
    const jalur = JALUR.find((j) => j.id === 'bundle_his');
    expect(jalur).toBeDefined();
    for (const p of jalur?.titik ?? []) {
      expect(
        Math.min(
          normDalamVolume(p, 'ventricle_l'),
          normDalamVolume(p, 'ventricle_r'),
        ),
      ).toBeLessThan(1.12);
    }
  });

  it('tiap titik bb_r/purkinje_r di ventricle_r', () => {
    for (const id of ['bb_r', 'purkinje_r'] as const) {
      const jalur = JALUR.find((j) => j.id === id);
      expect(jalur).toBeDefined();
      for (const p of jalur?.titik ?? []) {
        expect(normDalamVolume(p, 'ventricle_r')).toBeLessThan(1.12);
      }
    }
  });

  it('tiap titik bb_l/purkinje_l + fokus ektopik di ventricle_l', () => {
    for (const id of ['bb_l', 'purkinje_l'] as const) {
      const jalur = JALUR.find((j) => j.id === id);
      expect(jalur).toBeDefined();
      for (const p of jalur?.titik ?? []) {
        expect(normDalamVolume(p, 'ventricle_l')).toBeLessThan(1.12);
      }
    }
    expect(normDalamVolume(FOKUS_EKTOPIK, 'ventricle_l')).toBeLessThan(1.12);
  });

  it('tiap titik accessory_kent di atrium_l atau ventricle_l', () => {
    const jalur = JALUR.find((j) => j.id === 'accessory_kent');
    expect(jalur).toBeDefined();
    for (const p of jalur?.titik ?? []) {
      expect(
        Math.min(
          normDalamVolume(p, 'atrium_l'),
          normDalamVolume(p, 'ventricle_l'),
        ),
      ).toBeLessThan(1.12);
    }
  });

  it('loop AVRT menutup (awal = akhir = NODE_AV)', () => {
    expect(LOOP_AVRT[0]).toEqual(NODE_AV);
    expect(LOOP_AVRT[LOOP_AVRT.length - 1]).toEqual(NODE_AV);
  });
});
