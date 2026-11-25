// T-401: spesifikasi 12 irama (PRD §12.3) + pemetaan mode (PRD §12.5).
import { describe, expect, it } from 'vitest';
import { IRAMA, iramaDariId, modeDariIrama } from '../rhythms';

const NILAI_123 = [
  { id: 'normal', bpm: 75, jitter: 0.02, gelombangP: 'ada', pr: 160, qrs: 90, qtc: 400 },
  { id: 'sinus_takikardia', bpm: 130, jitter: 0.02, gelombangP: 'ada', pr: 140, qrs: 85, qtc: 400 },
  { id: 'sinus_bradikardia', bpm: 48, jitter: 0.03, gelombangP: 'ada', pr: 170, qrs: 90, qtc: 400 },
  { id: 'fibrilasi_atrium', bpm: 110, jitter: 0.35, gelombangP: 'tidak_ada', pr: null, qrs: 90, qtc: 400 },
  { id: 'atrial_flutter', bpm: 150, jitter: 0.01, gelombangP: 'gergaji', pr: null, qrs: 90, qtc: 400, bpmAtrium: 300 },
  { id: 'svt', bpm: 180, jitter: 0.01, gelombangP: 'tersembunyi', pr: null, qrs: 85, qtc: 400 },
  { id: 'pvc', bpm: 75, jitter: 0.02, gelombangP: 'ada', pr: 160, qrs: 90, qtc: 400, qrsEktopik: 140, peluangPvc: 0.2 },
  { id: 'vt', bpm: 170, jitter: 0.02, gelombangP: 'tidak_ada', pr: null, qrs: 160, qtc: null },
  { id: 'wpw', bpm: 75, jitter: 0.02, gelombangP: 'ada', pr: 100, qrs: 130, qtc: 400 },
  { id: 'long_qt', bpm: 70, jitter: 0.02, gelombangP: 'ada', pr: 160, qrs: 90, qtc: 520 },
  { id: 'brugada', bpm: 75, jitter: 0.02, gelombangP: 'ada', pr: 170, qrs: 100, qtc: 410 },
  { id: 'blok_av', bpm: 45, jitter: 0.01, gelombangP: 'ada', pr: 220, qrs: 90, qtc: 400, bpmAtrium: 90 },
] as const;

describe('IRAMA', () => {
  it('berisi 12 irama sesuai urutan seed', () => {
    expect(IRAMA.map((s) => s.id)).toEqual(NILAI_123.map((n) => n.id));
  });

  it('nilai tiap irama sesuai PRD §12.3', () => {
    for (const n of NILAI_123) {
      const spec = IRAMA.find((s) => s.id === n.id);
      expect(spec).toBeDefined();
      expect(spec).toMatchObject(n);
    }
  });
});

describe('iramaDariId', () => {
  it('wpw punya PR 100', () => {
    expect(iramaDariId('wpw').pr).toBe(100);
  });

  it('id tidak dikenal melempar galat', () => {
    expect(() => iramaDariId('tidak-ada')).toThrow();
  });
});

describe('modeDariIrama', () => {
  it('memetakan 12 irama ke mode simulasi', () => {
    const peta: Record<string, string> = {
      normal: 'normal',
      sinus_takikardia: 'normal',
      sinus_bradikardia: 'normal',
      long_qt: 'normal',
      brugada: 'normal',
      fibrilasi_atrium: 'af',
      atrial_flutter: 'flutter',
      svt: 'avrt',
      pvc: 'pvc',
      vt: 'vt',
      wpw: 'wpw',
      blok_av: 'blok',
    };
    for (const [id, mode] of Object.entries(peta)) {
      expect(modeDariIrama(id)).toBe(mode);
    }
  });
});
