// T-415: matematika kamera 3D — murni, Vitest. Paritas mockup:
// zoom rasio (bukan aditif), tombol multiplikatif, rotasi delta
// inkremental + clamp (mockup: setZoom absolut, tombol z*0.72 / z*1.38,
// seret e.clientX - px).
import { describe, expect, it } from 'vitest';
import {
  FAKTOR_ZOOM_TOMBOL_KELUAR,
  FAKTOR_ZOOM_TOMBOL_MASUK,
  jepitZoom,
  KAMERA_MAX_Z,
  KAMERA_MIN_Z,
  KAMERA_RUMAH_Z,
  putarBaru,
  zoomRasio,
  zoomTombol,
} from '../kamera';

describe('kamera (T-415)', () => {
  it('konstanta sama dengan mockup (CAM_MIN 3,4 / CAM_MAX 12 / HOME 7,6)', () => {
    expect(KAMERA_MIN_Z).toBe(3.4);
    expect(KAMERA_MAX_Z).toBe(12);
    expect(KAMERA_RUMAH_Z).toBe(7.6);
    expect(FAKTOR_ZOOM_TOMBOL_MASUK).toBe(0.72);
    expect(FAKTOR_ZOOM_TOMBOL_KELUAR).toBe(1.38);
  });

  it('jepitZoom: di dalam rentang tetap, di luar dijepit', () => {
    expect(jepitZoom(7.6)).toBe(7.6);
    expect(jepitZoom(2)).toBe(KAMERA_MIN_Z);
    expect(jepitZoom(20)).toBe(KAMERA_MAX_Z);
  });

  it('zoomRasio: cubit pertama (tanpa jarak lama) → z tetap', () => {
    expect(zoomRasio(7.6, null, 100)).toBe(7.6);
  });

  it('zoomRasio: jari merenggang 2× → z separuh (zoom masuk)', () => {
    expect(zoomRasio(7.6, 100, 200)).toBeCloseTo(3.8, 10);
  });

  it('zoomRasio: jari merapat separuh → z 2× (zoom keluar)', () => {
    expect(zoomRasio(3.8, 200, 100)).toBeCloseTo(7.6, 10);
  });

  it('zoomRasio: rasio sama terasa sama di semua level zoom', () => {
    // Cubit yang sama (jarak 50→100, merenggang 2×) di z=12 dan z=3,4:
    // keduanya ÷2 (yang kedua mentok di batas bawah).
    expect(zoomRasio(12, 50, 100)).toBeCloseTo(6, 10);
    expect(zoomRasio(3.4, 50, 100)).toBeCloseTo(KAMERA_MIN_Z, 10);
  });

  it('zoomTombol masuk: z*0,72; keluar: z*1,38 (faktor mockup)', () => {
    expect(zoomTombol(7.6, 'masuk')).toBeCloseTo(7.6 * 0.72, 10);
    expect(zoomTombol(7.6, 'keluar')).toBeCloseTo(7.6 * 1.38, 10);
  });

  it('zoomTombol dijepit di batas', () => {
    expect(zoomTombol(3.4, 'masuk')).toBe(KAMERA_MIN_Z);
    expect(zoomTombol(12, 'keluar')).toBe(KAMERA_MAX_Z);
  });

  it('putarBaru: delta inkremental, bukan kumulatif', () => {
    // Dua move 10px berturut-turut = +20px total, bukan 10+20.
    const sesudah1 = putarBaru({ x: 0, y: -0.35 }, 10, 0);
    expect(sesudah1.y).toBeCloseTo(-0.25, 10);
    const sesudah2 = putarBaru(sesudah1, 10, 0);
    expect(sesudah2.y).toBeCloseTo(-0.15, 10);
  });

  it('putarBaru: dijepit y ±1,6 dan x ±0,6 (mockup; T-427: y 1,0 salah)', () => {
    expect(putarBaru({ x: 0, y: 1.5 }, 50, 0).y).toBe(1.6);
    expect(putarBaru({ x: 0, y: -1.5 }, -50, 0).y).toBe(-1.6);
    expect(putarBaru({ x: 0.5, y: 0 }, 0, 30).x).toBe(0.6);
    expect(putarBaru({ x: -0.5, y: 0 }, 0, -30).x).toBe(-0.6);
  });
});
