// Tes gradasi panggung (T-431) — warna verbatim CSS mockup `.heart-stage`:
//   radial-gradient(120% 110% at 50% 28%,
//     #4A2A30 0%, #2A171C 58%, #1B0F13 100%)
import { describe, expect, it } from 'vitest';
import {
  UKURAN_TEKSTUR_GRADASI,
  dataGradasiPanggung,
  warnaGradasi,
} from '../gradasiPanggung';

describe('warnaGradasi (T-431)', () => {
  it('pusat gradasi = #4A2A30 (u 0.5, v 0.28)', () => {
    expect(warnaGradasi(0.5, 0.28)).toEqual([0x4a, 0x2a, 0x30]);
  });

  it('berhenti tengah 58% = #2A171C', () => {
    // Titik pada jarak elips 0.58 dari pusat (arah +u).
    expect(warnaGradasi(0.5 + 0.58 * 0.6, 0.28)).toEqual([0x2a, 0x17, 0x1c]);
  });

  it('sudut bawah = #1B0F13 (jarak elips >= 1)', () => {
    expect(warnaGradasi(0, 1)).toEqual([0x1b, 0x0f, 0x13]);
    expect(warnaGradasi(1, 1)).toEqual([0x1b, 0x0f, 0x13]);
  });

  it('sudut atas nyaris #1B0F13 (jarak elips 0.98 — di dalam elips)', () => {
    // (0,0): d = 0.976 — interpolasi 94% menuju tepi, bukan tepat tepi.
    const [r, g, b] = warnaGradasi(0, 0);
    expect(Math.abs(r - 0x1b)).toBeLessThanOrEqual(1);
    expect(Math.abs(g - 0x0f)).toBeLessThanOrEqual(1);
    expect(Math.abs(b - 0x13)).toBeLessThanOrEqual(1);
  });

  it('di antara berhenti, warna beralih (bukan lompat)', () => {
    const [r, g, b] = warnaGradasi(0.5 + 0.29 * 0.6, 0.28);
    expect(r).toBeGreaterThan(0x2a);
    expect(r).toBeLessThan(0x4a);
    expect(g).toBeGreaterThan(0x17);
    expect(g).toBeLessThan(0x2a);
    expect(b).toBeGreaterThan(0x1c);
    expect(b).toBeLessThan(0x30);
  });
});

describe('dataGradasiPanggung (T-431)', () => {
  it('ukuran RGBA 128x128, alpha 255', () => {
    const data = dataGradasiPanggung();
    expect(data.length).toBe(
      UKURAN_TEKSTUR_GRADASI * UKURAN_TEKSTUR_GRADASI * 4,
    );
    expect(data[3]).toBe(255);
    const akhir =
      UKURAN_TEKSTUR_GRADASI * UKURAN_TEKSTUR_GRADASI * 4 - 1;
    expect(data[akhir]).toBe(255);
  });

  it('piksel tengah-atas = #4A2A30, sudut = #1B0F13', () => {
    const data = dataGradasiPanggung();
    const n = UKURAN_TEKSTUR_GRADASI;
    // Baris 0 = atas; pusat gradasi di (u 0.5, v 0.28) — piksel yang
    // pusatnya paling dekat (baris 35, kolom 63) tepat #4A2A30.
    const iTengah = (35 * n + 63) * 4;
    expect([data[iTengah], data[iTengah + 1], data[iTengah + 2]]).toEqual([
      0x4a, 0x2a, 0x30,
    ]);
    // Sudut kiri-bawah (baris 127) tepat #1B0F13 (jarak elips > 1);
    // sudut kiri-atas hanya nyaris (pusat pikselnya di dalam elips).
    const iSudut = (127 * n + 0) * 4;
    expect([data[iSudut], data[iSudut + 1], data[iSudut + 2]]).toEqual([
      0x1b, 0x0f, 0x13,
    ]);
  });
});
