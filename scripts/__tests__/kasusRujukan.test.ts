// T-601 Task 1: validasi kumpulan kasus rujukan (CSV).
// Parser CSV mini lokal di file ini — Task 2 memindahkan parseKasusCsv ke
// scripts/evaluasi.ts dan tes ini beralih mengimpornya dari sana.
import { readFileSync } from 'node:fs';
import { KB } from '../../src/knowledge/seed';

const LOKASI_CSV = new URL('../../docs/eval/kasus-rujukan.csv', import.meta.url);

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

/** Parser CSV minimal: dukung field dikutip "..." (bukti JSON mengandung koma dan "). */
function parseCsv(teks: string): string[][] {
  const baris: string[][] = [];
  let kolom: string[] = [];
  let field = '';
  let dalamKutip = false;
  for (let i = 0; i < teks.length; i += 1) {
    const c = teks[i];
    if (dalamKutip) {
      if (c === '"') {
        if (teks[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          dalamKutip = false;
        }
      } else {
        field += c;
      }
    } else if (c === '"') {
      dalamKutip = true;
    } else if (c === ',') {
      kolom.push(field);
      field = '';
    } else if (c === '\n') {
      kolom.push(field);
      field = '';
      baris.push(kolom);
      kolom = [];
    } else if (c !== '\r') {
      field += c;
    }
  }
  if (field !== '' || kolom.length > 0) {
    kolom.push(field);
    baris.push(kolom);
  }
  return baris.filter((b) => !(b.length === 1 && b[0] === ''));
}

describe('kasus rujukan T-601', () => {
  const baris = parseCsv(readFileSync(LOKASI_CSV, 'utf8'));
  const header = baris[0];
  const data = baris.slice(1);
  const hipotesis = new Set(KB.hipotesis.map((h) => h.id));
  const variabel = new Map(KB.variabel.map((v) => [v.id, v]));

  it('header id,sumber,bukti,label', () => {
    expect(header).toEqual(['id', 'sumber', 'bukti', 'label']);
  });

  it('minimal 30 kasus', () => {
    expect(data.length).toBeGreaterThanOrEqual(30);
  });

  it('id unik', () => {
    const id = data.map((b) => b[0]);
    expect(new Set(id).size).toBe(id.length);
  });

  it('label di 12 hipotesis; kunci bukti di 24 variabel; nilai kategorik valid; sumber non-empty', () => {
    const kesalahan: string[] = [];
    for (const [id, sumber, buktiJson, label] of data) {
      if (!hipotesis.has(label)) kesalahan.push(`${id}: label tak dikenal ${label}`);
      if (sumber.trim().length === 0) kesalahan.push(`${id}: sumber kosong`);
      const bukti = JSON.parse(buktiJson) as Record<string, unknown>;
      for (const [kunci, nilai] of Object.entries(bukti)) {
        const v = variabel.get(kunci);
        if (!v) {
          kesalahan.push(`${id}: variabel tak dikenal ${kunci}`);
        } else if (v.tipe === 'kategori') {
          if (!v.nilai.some((n) => n.id === nilai)) {
            kesalahan.push(`${id}: nilai tak dikenal ${String(nilai)} untuk ${kunci}`);
          }
        } else if (typeof nilai !== 'boolean') {
          kesalahan.push(`${id}: ${kunci} harus boolean`);
        }
      }
    }
    expect(kesalahan).toEqual([]);
  });

  it('12 kasus emas hadir dengan label Lampiran B', () => {
    const perId = new Map(data.map((b) => [b[0], b[3]]));
    for (const [id, label] of Object.entries(EMAS)) {
      expect(perId.get(id)).toBe(label);
    }
  });
});
