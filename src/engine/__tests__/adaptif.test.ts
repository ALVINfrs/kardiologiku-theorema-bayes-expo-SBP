// T-301: pertanyaan adaptif (information gain, PRD §11.3).
// Vitest; globals (tanpa import 'vitest'); KB asli + KB sintetis kecil.
import { infer } from '../bayes';
import { hitungGain, pilihBerikutnya } from '../adaptif';
import type { HasilDeteksi } from '../../services/deteksi';
import { KB } from '../../knowledge/seed';
import type { BasisPengetahuan, Bukti, Hipotesis, Variabel } from '../types';

const G01: Bukti = { bpm: 'lebih_100', ritme: 'tidak_teratur', berdebar: true };
const G11: Bukti = { bpm: 'kurang_60', pr: 'panjang', p_tanpa_qrs: true, pingsan: true };

function deteksi(kb: BasisPengetahuan, bukti: Bukti): HasilDeteksi {
  return { hasil: infer(kb, bukti), flags: [] };
}

function hipotesis(id: string, prior: number): Hipotesis {
  return {
    id,
    urutan: 1,
    nama: id,
    ringkas: '',
    deskripsi: '',
    saran: '',
    keparahan: 'rendah',
    prior,
    acuan: [],
  };
}

/** KB sintetis 2 hipotesis untuk mengunci kondisi berhenti yang sulit dicapai KB asli. */
function kbSintetis(variabel: Variabel[]): BasisPengetahuan {
  return {
    versi: 'sintetis-0.1',
    status: 'estimasi',
    catatan: 'KB sintetis untuk tes adaptif',
    acuan: {},
    hipotesis: [hipotesis('h1', 0.5), hipotesis('h2', 0.5)],
    variabel,
  };
}

describe('adaptif (T-301)', () => {
  it('gain tiap variabel belum terjawab >= 0', () => {
    const hasil = infer(KB, G01);
    for (const v of KB.variabel) {
      if (G01[v.id] !== undefined) continue;
      expect(hitungGain(KB, hasil, v)).toBeGreaterThanOrEqual(0);
    }
  });

  it('bukti G01 (lanjutan) memilih gelombang_p', () => {
    const saran = pilihBerikutnya(KB, G01, deteksi(KB, G01), 'lanjutan');
    expect(saran.variabelId).toBe('gelombang_p');
    expect(saran.gain).toBeGreaterThan(0.4);
    expect(saran.alasan).toContain('Fibrilasi Atrium');
    expect(saran.alasan).toContain('Atrial Flutter');
  });

  it('mode awam tidak pernah memilih variabel ekg', () => {
    const saran = pilihBerikutnya(KB, G01, deteksi(KB, G01), 'awam');
    expect(saran.variabelId).not.toBeNull();
    const v = KB.variabel.find((x) => x.id === saran.variabelId);
    expect(v).toBeDefined();
    expect(v!.kelompok).not.toBe('ekg');
  });

  it('berhenti bila posterior teratas >= 0.90 (G11)', () => {
    const saran = pilihBerikutnya(KB, G11, deteksi(KB, G11), 'lanjutan');
    expect(saran.variabelId).toBeNull();
    expect(saran.alasan).toBeNull();
  });

  it('berhenti bila gain maks < 0.01 (variabel tanpa daya beda)', () => {
    // v1 dijawab -> posterior [0.8, 0.2] (top < 0.90); v2 likelihood sama
    // untuk kedua hipotesis -> gain v2 = 0 < 0.01 -> null.
    const kb = kbSintetis([
      { id: 'v1', kelompok: 'gejala', pertanyaan: 'V1?', tipe: 'biner', pYa: [0.8, 0.2] },
      { id: 'v2', kelompok: 'gejala', pertanyaan: 'V2?', tipe: 'biner', pYa: [0.5, 0.5] },
    ]);
    const saran = pilihBerikutnya(kb, { v1: true }, deteksi(kb, { v1: true }), 'lanjutan');
    expect(saran.variabelId).toBeNull();
    expect(saran.alasan).toBeNull();
  });

  it('berhenti bila tak ada variabel tersisa', () => {
    const kb = kbSintetis([
      { id: 'v1', kelompok: 'gejala', pertanyaan: 'V1?', tipe: 'biner', pYa: [0.8, 0.2] },
    ]);
    const saran = pilihBerikutnya(kb, { v1: true }, deteksi(kb, { v1: true }), 'lanjutan');
    expect(saran.variabelId).toBeNull();
    expect(saran.alasan).toBeNull();
  });

  it('seri gain memilih variabel yang lebih dulu di urutan KB', () => {
    const kb = kbSintetis([
      { id: 'v1', kelompok: 'gejala', pertanyaan: 'V1?', tipe: 'biner', pYa: [0.9, 0.1] },
      { id: 'v2', kelompok: 'gejala', pertanyaan: 'V2?', tipe: 'biner', pYa: [0.9, 0.1] },
    ]);
    const saran = pilihBerikutnya(kb, {}, deteksi(kb, {}), 'lanjutan');
    expect(saran.variabelId).toBe('v1');
  });

  it('bukti kosong memilih satu variabel tanpa crash', () => {
    const saran = pilihBerikutnya(KB, {}, deteksi(KB, {}), 'lanjutan');
    expect(saran.variabelId).not.toBeNull();
    expect(saran.gain).toBeGreaterThan(0);
    expect(saran.alasan).toContain('Irama Sinus Normal');
    expect(saran.alasan).toContain('Sinus Takikardia');
  });

  it('memilih dalam < 100 ms untuk KB penuh', () => {
    const hasil = deteksi(KB, G01);
    pilihBerikutnya(KB, G01, hasil, 'lanjutan'); // pemanasan
    const awal = performance.now();
    pilihBerikutnya(KB, G01, hasil, 'lanjutan');
    expect(performance.now() - awal).toBeLessThan(100);
  });
});
