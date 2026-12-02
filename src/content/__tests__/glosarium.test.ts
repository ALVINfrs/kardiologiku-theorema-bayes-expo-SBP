// T-501: glosarium harus berisi ke-22 istilah PRD §14 (≥ 20), tiap
// istilah punya definisi tak kosong. Vitest (modul murni).
import { describe, expect, it } from 'vitest';
import { GLOSARIUM } from '../glosarium';

const ISTILAH_PRD = [
  'p', 'qrs', 't', 'pr', 'qt', 'rr', 'bpm',
  'nodus-sa', 'nodus-av', 'his', 'purkinje',
  'depolarisasi', 'repolarisasi', 'atrium', 'ventrikel',
  'takikardia', 'bradikardia', 'aritimia', 'ekg',
  'prior', 'likelihood', 'posterior',
];

describe('GLOSARIUM (T-501)', () => {
  it('berisi ≥ 20 istilah, mencakup ke-22 istilah PRD §14', () => {
    expect(GLOSARIUM.length).toBeGreaterThanOrEqual(20);
    for (const id of ISTILAH_PRD) {
      expect(GLOSARIUM.some((g) => g.id === id), `istilah ${id} hilang`).toBe(true);
    }
  });

  it('id unik; tiap istilah punya nama + definisi tak kosong', () => {
    const ids = GLOSARIUM.map((g) => g.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const g of GLOSARIUM) {
      expect(g.istilah.trim().length).toBeGreaterThan(0);
      expect(g.definisi.trim().length).toBeGreaterThan(0);
    }
  });
});
