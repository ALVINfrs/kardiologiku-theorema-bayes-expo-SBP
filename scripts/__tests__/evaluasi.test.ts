// T-601 Task 2: tes skrip evaluasi (parser CSV + skor top-1/top-3 + ringkasan md).
import { readFileSync } from 'node:fs';
import { KB } from '../../src/knowledge/seed';
import { hitungSkor, parseKasusCsv, rangkumHasilMd } from '../evaluasi';

const TEKS_CSV = readFileSync(
  new URL('../../docs/eval/kasus-rujukan.csv', import.meta.url),
  'utf8',
);

describe('parseKasusCsv', () => {
  it('mem-parsing 30 kasus dari CSV nyata', () => {
    const kasus = parseKasusCsv(TEKS_CSV, KB);
    expect(kasus).toHaveLength(30);
    expect(kasus.find((k) => k.id === 'G01')?.label).toBe('fibrilasi_atrium');
    expect(kasus.find((k) => k.id === 'G12')?.bukti).toEqual({});
    expect(kasus.find((k) => k.id === 'L15')?.sumber).toContain('Joglar');
  });

  it('gagal keras pada label tak dikenal', () => {
    const buruk =
      'id,sumber,bukti,label\nX1,Sumber,"{""bpm"":""lebih_100""}",bukan_irama\n';
    expect(() => parseKasusCsv(buruk, KB)).toThrow(/label tak dikenal/);
  });

  it('gagal keras pada kunci bukti tak dikenal', () => {
    const buruk =
      'id,sumber,bukti,label\nX1,Sumber,"{""denyut"":""cepat""}",normal\n';
    expect(() => parseKasusCsv(buruk, KB)).toThrow(/variabel tak dikenal/);
  });

  it('gagal keras pada nilai kategorik tak dikenal', () => {
    const buruk =
      'id,sumber,bukti,label\nX1,Sumber,"{""bpm"":""sangat_cepat""}",normal\n';
    expect(() => parseKasusCsv(buruk, KB)).toThrow(/nilai tak dikenal/);
  });
});

describe('hitungSkor', () => {
  const kasus = parseKasusCsv(TEKS_CSV, KB);
  const hasil = hitungSkor(kasus, KB);

  it('30 kasus; top-3 >= top-1; semua kasus terhitung', () => {
    expect(hasil.total).toBe(30);
    expect(hasil.perKasus).toHaveLength(30);
    expect(hasil.top3Benar).toBeGreaterThanOrEqual(hasil.top1Benar);
    expect(hasil.top1Benar).toBeGreaterThanOrEqual(0);
  });

  it('tanpa bukti, top-1 = prior terbesar (normal)', () => {
    const g12 = hasil.perKasus.find((p) => p.id === 'G12');
    expect(g12?.top1).toBe('normal');
    expect(g12?.benarTop1).toBe(true);
  });

  it('matriks kebingungan: tiap baris label berjumlah sesuai jumlah kasusnya', () => {
    for (const [label, baris] of Object.entries(hasil.matriks)) {
      const jumlahKasus = kasus.filter((k) => k.label === label).length;
      const jumlahPrediksi = Object.values(baris).reduce((a, b) => a + b, 0);
      expect(jumlahPrediksi).toBe(jumlahKasus);
    }
  });
});

describe('rangkumHasilMd', () => {
  it('memuat angka top-1/top-3 dan daftar kasus meleset', () => {
    const kasus = parseKasusCsv(TEKS_CSV, KB);
    const hasil = hitungSkor(kasus, KB);
    const md = rangkumHasilMd(hasil);
    expect(md).toContain(`top-1: ${hasil.top1Benar}/${hasil.total}`);
    expect(md).toContain(`top-3: ${hasil.top3Benar}/${hasil.total}`);
    expect(md).toContain('Kasus meleset');
  });
});
