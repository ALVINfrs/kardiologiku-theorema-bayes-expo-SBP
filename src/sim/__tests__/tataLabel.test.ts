// T-427: tes tata letak label 3D (vitest — murni).
import { describe, expect, it } from 'vitest';
import { MAKS_LABEL, tataLabel, type LabelTataMasuk } from '../tataLabel';

// Jangkar persen (labelPos) set Realistis — 4 bagian + 5 jalur, sesuai
// screenshot Alvin 26 Nov 12:34 WIB (klaster tengah: Nodus AV / Berkas
// His / Cabang berkas / Ventrikel kiri saling tumpuk).
const SET_REALISTIS: LabelTataMasuk[] = [
  { id: 'atrium-kanan', teks: 'Atrium kanan', x: 24.44, y: 37.0, jalur: false, jenis: 'bagian' },
  { id: 'atrium-kiri', teks: 'Atrium kiri', x: 65.28, y: 28.0, jalur: false, jenis: 'bagian' },
  { id: 'ventrikel-kanan', teks: 'Ventrikel kanan', x: 32.22, y: 54.5, jalur: false, jenis: 'bagian' },
  { id: 'ventrikel-kiri', teks: 'Ventrikel kiri', x: 67.22, y: 60.0, jalur: false, jenis: 'bagian' },
  { id: 'nodus-sa', teks: 'Nodus SA', x: 31.67, y: 22.0, jalur: true, jenis: 'jalur' },
  { id: 'nodus-av', teks: 'Nodus AV', x: 43.89, y: 39.0, jalur: true, jenis: 'jalur' },
  { id: 'berkas-his', teks: 'Berkas His', x: 47.22, y: 46.0, jalur: true, jenis: 'jalur' },
  { id: 'cabang-berkas', teks: 'Cabang berkas', x: 44.44, y: 60.5, jalur: true, jenis: 'jalur' },
  { id: 'serabut-purkinje', teks: 'Serabut Purkinje', x: 65.28, y: 74.0, jalur: true, jenis: 'jalur' },
];

const LEBAR = 328;
const TINGGI = 320;

function bersinggungan(
  a: { lx: number; ly: number; w: number; h: number },
  b: { lx: number; ly: number; w: number; h: number },
): boolean {
  return (
    Math.abs(a.lx - b.lx) < (a.w + b.w) / 2 &&
    Math.abs(a.ly - b.ly) < (a.h + b.h) / 2
  );
}

describe('tataLabel — set Realistis (screenshot 26 Nov 12:34 WIB)', () => {
  it('tidak ada dua chip yang tumpang tindih', () => {
    const hasil = tataLabel(SET_REALISTIS, LEBAR, TINGGI);
    expect(hasil).toHaveLength(9);
    for (let i = 0; i < hasil.length; i++) {
      for (let j = i + 1; j < hasil.length; j++) {
        expect(bersinggungan(hasil[i], hasil[j])).toBe(false);
      }
    }
  });

  it('semua chip di dalam panggung', () => {
    const hasil = tataLabel(SET_REALISTIS, LEBAR, TINGGI);
    for (const c of hasil) {
      expect(c.lx - c.w / 2).toBeGreaterThanOrEqual(0);
      expect(c.lx + c.w / 2).toBeLessThanOrEqual(LEBAR);
      expect(c.ly - c.h / 2).toBeGreaterThanOrEqual(0);
      expect(c.ly + c.h / 2).toBeLessThanOrEqual(TINGGI);
    }
  });

  it('tidak ada chip di zona tombol zoom kanan-bawah', () => {
    const hasil = tataLabel(SET_REALISTIS, LEBAR, TINGGI);
    for (const c of hasil) {
      const diZona = c.lx + c.w / 2 > LEBAR - 62 && c.ly + c.h / 2 > TINGGI - 118;
      expect(diZona).toBe(false);
    }
  });

  it('klaster tengah tergeser + bergaris penunjuk', () => {
    const hasil = tataLabel(SET_REALISTIS, LEBAR, TINGGI);
    const av = hasil.find((c) => c.id === 'nodus-av');
    const his = hasil.find((c) => c.id === 'berkas-his');
    const cabang = hasil.find((c) => c.id === 'cabang-berkas');
    // Nodus AV + Cabang berkas terdorong jauh dari jangkarnya (> 22 px).
    expect(av?.garis).toBe(true);
    expect(cabang?.garis).toBe(true);
    // Berkas His hampir tidak bergeser (chipnya sudah menutupi jangkar)
    // — tanpa garis pun tetap jelas; yang penting tidak menumpuk AV.
    expect(his?.garis).toBe(false);
    // Nodus AV dan Berkas His tidak lagi di titik yang sama.
    expect(Math.abs((av?.ly ?? 0) - (his?.ly ?? 0))).toBeGreaterThanOrEqual(28);
  });
});

describe('tataLabel — kasus tepi', () => {
  it('label di pojok kanan-bawah digeser keluar zona zoom', () => {
    const hasil = tataLabel(
      [{ id: 'pojok', teks: 'Pojok', x: 88, y: 88, jalur: false, jenis: 'bagian' }],
      LEBAR,
      TINGGI,
    );
    const c = hasil[0];
    const diZona = c.lx + c.w / 2 > LEBAR - 62 && c.ly + c.h / 2 > TINGGI - 118;
    expect(diZona).toBe(false);
  });

  it('label sendirian di tempatnya ⇒ tanpa garis penunjuk', () => {
    const hasil = tataLabel(
      [{ id: 'sendiri', teks: 'Sendiri', x: 20, y: 20, jalur: false, jenis: 'bagian' }],
      LEBAR,
      TINGGI,
    );
    expect(hasil[0].garis).toBe(false);
  });

  it('batas jumlah 11 — label jalur selalu lolos', () => {
    const masuk: LabelTataMasuk[] = [
      ...SET_REALISTIS,
      { id: 'katup-aorta', teks: 'Katup aorta', x: 50, y: 30, jalur: false, jenis: 'bagian' },
      { id: 'katup-pulmonal', teks: 'Katup pulmonal', x: 55, y: 35, jalur: false, jenis: 'bagian' },
      { id: 'katup-mitral', teks: 'Katup mitral', x: 60, y: 40, jalur: false, jenis: 'bagian' },
      { id: 'septum', teks: 'Septum', x: 45, y: 50, jalur: false, jenis: 'bagian' },
      { id: 'otot-papilaris', teks: 'Otot papilaris', x: 50, y: 55, jalur: false, jenis: 'bagian' },
    ];
    expect(masuk).toHaveLength(14);
    const hasil = tataLabel(masuk, LEBAR, TINGGI);
    expect(hasil).toHaveLength(MAKS_LABEL);
    for (const j of SET_REALISTIS.filter((m) => m.jalur)) {
      expect(hasil.some((c) => c.id === j.id)).toBe(true);
    }
    for (let i = 0; i < hasil.length; i++) {
      for (let j = i + 1; j < hasil.length; j++) {
        expect(bersinggungan(hasil[i], hasil[j])).toBe(false);
      }
    }
  });
});
