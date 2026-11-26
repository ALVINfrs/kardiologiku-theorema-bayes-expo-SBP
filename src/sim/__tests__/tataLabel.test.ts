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

describe('tataLabel — jangkar proyeksi + sapuan vertikal (T-431)', () => {
  // Jangkar proyeksi (px) set Realistis + 2 pembuluh — 11 label seperti
  // screenshot mockup (Aorta + Arteri pulmonal di atas).
  const SET_PROYEKSI: LabelTataMasuk[] = [
    { id: 'aorta', teks: 'Aorta', x: 0, y: 0, ax: 190, ay: 30, jalur: false, jenis: 'bagian' },
    { id: 'arteri-pulmonal', teks: 'Arteri pulmonal', x: 0, y: 0, ax: 130, ay: 55, jalur: false, jenis: 'bagian' },
    { id: 'nodus-sa', teks: 'Nodus SA', x: 0, y: 0, ax: 110, ay: 75, jalur: true, jenis: 'jalur' },
    { id: 'atrium-kiri', teks: 'Atrium kiri', x: 0, y: 0, ax: 230, ay: 100, jalur: false, jenis: 'bagian' },
    { id: 'atrium-kanan', teks: 'Atrium kanan', x: 0, y: 0, ax: 90, ay: 120, jalur: false, jenis: 'bagian' },
    { id: 'nodus-av', teks: 'Nodus AV', x: 0, y: 0, ax: 165, ay: 130, jalur: true, jenis: 'jalur' },
    { id: 'berkas-his', teks: 'Berkas His', x: 0, y: 0, ax: 175, ay: 150, jalur: true, jenis: 'jalur' },
    { id: 'ventrikel-kanan', teks: 'Ventrikel kanan', x: 0, y: 0, ax: 110, ay: 180, jalur: false, jenis: 'bagian' },
    { id: 'ventrikel-kiri', teks: 'Ventrikel kiri', x: 0, y: 0, ax: 220, ay: 195, jalur: false, jenis: 'bagian' },
    { id: 'cabang-berkas', teks: 'Cabang berkas', x: 0, y: 0, ax: 160, ay: 210, jalur: true, jenis: 'jalur' },
    { id: 'serabut-purkinje', teks: 'Serabut Purkinje', x: 0, y: 0, ax: 210, ay: 240, jalur: true, jenis: 'jalur' },
  ];

  it('11 label muat di panggung 320 px — tidak tumpuk, semua di dalam', () => {
    const hasil = tataLabel(SET_PROYEKSI, LEBAR, TINGGI);
    expect(hasil).toHaveLength(11);
    for (let i = 0; i < hasil.length; i++) {
      for (let j = i + 1; j < hasil.length; j++) {
        expect(bersinggungan(hasil[i], hasil[j])).toBe(false);
      }
      expect(hasil[i].ly - hasil[i].h / 2).toBeGreaterThanOrEqual(0);
      expect(hasil[i].ly + hasil[i].h / 2).toBeLessThanOrEqual(TINGGI);
      expect(hasil[i].lx - hasil[i].w / 2).toBeGreaterThanOrEqual(0);
      expect(hasil[i].lx + hasil[i].w / 2).toBeLessThanOrEqual(LEBAR);
    }
  });

  it('sapuan vertikal menyebar chip sepanjang panggung (bukan menumpuk tengah)', () => {
    const hasil = tataLabel(SET_PROYEKSI, LEBAR, TINGGI);
    const lys = hasil.map((c) => c.ly).sort((a, b) => a - b);
    // Chip teratas di sepertiga atas, terbawah di sepertiga bawah.
    expect(lys[0]).toBeLessThan(TINGGI / 3);
    expect(lys[lys.length - 1]).toBeGreaterThan((2 * TINGGI) / 3);
    // Jarak vertikal antar chip berurutan = h + celah (>= 24 + 2).
    for (let i = 1; i < lys.length; i++) {
      expect(lys[i] - lys[i - 1]).toBeGreaterThanOrEqual(24);
    }
  });

  it('jangkar proyeksi dipakai langsung (bukan persen)', () => {
    const hasil = tataLabel(
      [{ id: 'a', teks: 'A', x: 90, y: 90, ax: 100, ay: 60, jalur: false, jenis: 'bagian' }],
      LEBAR,
      TINGGI,
    );
    // Jangkar (100, 60), bukan (90%, 90%) = (295, 288).
    expect(hasil[0].ax).toBe(100);
    expect(hasil[0].ay).toBe(60);
  });

  it('label sembunyi dibuang; label redup opacity 0.55', () => {
    const hasil = tataLabel(
      [
        { id: 'depan', teks: 'Depan', x: 30, y: 30, jalur: false, jenis: 'bagian' },
        { id: 'belakang', teks: 'Belakang', x: 50, y: 50, jalur: false, jenis: 'bagian', sembunyi: true },
        { id: 'miring', teks: 'Miring', x: 70, y: 70, jalur: false, jenis: 'bagian', redup: true },
      ],
      LEBAR,
      TINGGI,
    );
    expect(hasil.map((c) => c.id)).toEqual(['depan', 'miring']);
    expect(hasil.find((c) => c.id === 'miring')?.opacity).toBe(0.55);
    expect(hasil.find((c) => c.id === 'depan')?.opacity).toBe(1);
  });

  it('pusat dorong dari proyeksi (bukan tengah panggung bila jantung bergeser)', () => {
    const hasil = tataLabel(
      [{ id: 'a', teks: 'A', x: 0, y: 0, ax: 200, ay: 160, jalur: false, jenis: 'bagian' }],
      LEBAR,
      TINGGI,
      { x: 200, y: 160 },
    );
    // Jangkar TEPAT di pusat ⇒ didorong menyamping 64 px (bukan 30 px).
    expect(Math.abs(hasil[0].lx - 200)).toBeGreaterThanOrEqual(40);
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
