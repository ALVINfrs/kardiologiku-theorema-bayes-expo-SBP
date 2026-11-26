// T-421: renderer Pahatan prosedural (E.2) — opacity mode, set label,
// pusat penanda. RED dulu: modul src/sim/pahatan.ts belum ada.
import { describe, expect, it } from 'vitest';
import { BAGIAN, PEMBULUH } from '../heartGeometry';
import { INFO_BAGIAN } from '../../content/infoBagian';
import {
  LABEL_PAHATAN,
  opacityPahatanBilik,
  opacityPahatanPembuluh,
  pusatPahatan,
} from '../pahatan';

describe('opacityPahatanBilik (T-421)', () => {
  it('realistis 1 / katup 0,45 / konduksi 0,15 (ala mockup proc setView)', () => {
    expect(opacityPahatanBilik(false, false)).toBe(1);
    expect(opacityPahatanBilik(false, true)).toBe(0.45);
    expect(opacityPahatanBilik(true, false)).toBe(0.15);
  });
});

describe('opacityPahatanPembuluh (T-421)', () => {
  it('realistis 1, selain itu 0,22 (ala mockup proc extFadeMats)', () => {
    expect(opacityPahatanPembuluh(false, false)).toBe(1);
    expect(opacityPahatanPembuluh(true, false)).toBe(0.22);
    expect(opacityPahatanPembuluh(false, true)).toBe(0.22);
  });
});

describe('LABEL_PAHATAN (T-421)', () => {
  it('jumlah per mode = mockup LABEL_SETS: realistis 9, konduksi 10, katup 9', () => {
    expect(LABEL_PAHATAN.realistis).toHaveLength(9);
    expect(LABEL_PAHATAN.konduksi).toHaveLength(10);
    expect(LABEL_PAHATAN.katup).toHaveLength(9);
  });

  it('id unik per set + semua id ada di INFO_BAGIAN', () => {
    for (const mode of ['realistis', 'konduksi', 'katup'] as const) {
      const ids = LABEL_PAHATAN[mode].map((l) => l.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const id of ids) expect(INFO_BAGIAN[id]).toBeDefined();
    }
  });

  it('posisi dalam jangkauan panggung (|x|,|y| < 2,5)', () => {
    for (const mode of ['realistis', 'konduksi', 'katup'] as const) {
      for (const l of LABEL_PAHATAN[mode]) {
        expect(Math.abs(l.posisi[0])).toBeLessThan(2.5);
        expect(Math.abs(l.posisi[1])).toBeLessThan(2.5);
      }
    }
  });
});

describe('pusatPahatan (T-421)', () => {
  it('bilik = posisi BAGIAN E.2', () => {
    expect(pusatPahatan('ventricle_l')).toEqual(BAGIAN.ventricle_l.posisi);
    expect(pusatPahatan('atrium_r')).toEqual(BAGIAN.atrium_r.posisi);
  });

  it('pembuluh = titik tengah PEMBULUH', () => {
    const titik = PEMBULUH.vessel_aorta.titik;
    const tengah = titik[Math.floor(titik.length / 2)] as readonly number[];
    expect(pusatPahatan('vessel_aorta')).toEqual(tengah);
  });

  it('label = posisi LABEL_PAHATAN (nodus SA)', () => {
    expect(pusatPahatan('nodus_sa')).toEqual([-0.66, 0.98, 0.08]);
  });

  it('id tak dikenal → null', () => {
    expect(pusatPahatan('tidak_ada')).toBeNull();
  });
});
