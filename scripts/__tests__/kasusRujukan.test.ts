// T-601 Task 1: validasi kumpulan kasus rujukan (CSV).
// Parser tinggal di scripts/evaluasi.ts (parseKasusCsv) — gagal keras pada
// header/label/kunci/nilai tak dikenal, jadi CSV rusak = tes ini gagal.
import { readFileSync } from 'node:fs';
import { KB } from '../../src/knowledge/seed';
import { parseKasusCsv } from '../evaluasi';

const TEKS_CSV = readFileSync(
  new URL('../../docs/eval/kasus-rujukan.csv', import.meta.url),
  'utf8',
);

// Label 12 kasus emas PRD Lampiran B (bukti + label di bayes.test.ts).
const EMAS: Record<string, string> = {
  G01: 'fibrilasi_atrium',
  G02: 'svt',
  G03: 'pvc',
  G04: 'sinus_takikardia',
  G05: 'sinus_bradikardia',
  G06: 'atrial_flutter',
  G07: 'vt',
  G08: 'wpw',
  G09: 'long_qt',
  G10: 'brugada',
  G11: 'blok_av',
  G12: 'normal',
};

describe('kasus rujukan T-601', () => {
  const kasus = parseKasusCsv(TEKS_CSV, KB);

  it('header id,sumber,bukti,label', () => {
    const buruk = 'id,sumber,bukti,salah\nX1,Sumber,"{}",normal\n';
    expect(() => parseKasusCsv(buruk, KB)).toThrow(/header CSV/);
  });

  it('minimal 30 kasus', () => {
    expect(kasus.length).toBeGreaterThanOrEqual(30);
  });

  it('id unik', () => {
    const id = kasus.map((k) => k.id);
    expect(new Set(id).size).toBe(id.length);
  });

  it('semua sumber non-empty', () => {
    for (const k of kasus) {
      expect(k.sumber.trim().length).toBeGreaterThan(0);
    }
  });

  it('12 kasus emas hadir dengan label Lampiran B', () => {
    const perId = new Map(kasus.map((k) => [k.id, k.label]));
    for (const [id, label] of Object.entries(EMAS)) {
      expect(perId.get(id)).toBe(label);
    }
  });
});
