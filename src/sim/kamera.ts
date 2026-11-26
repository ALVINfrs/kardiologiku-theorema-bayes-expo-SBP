// T-415: matematika kamera 3D — murni (preseden fpsPenjaga/cubit).
// Paritas mockup (index.html): setZoom absolut + clamp CAM_MIN 3,4 /
// CAM_MAX 12,0; tombol z*0,72 / z*1,38; cubit z * pinchDist/d; seret
// delta inkremental (e.clientX - px) 0,01 rad/px, y ±1,6 / x ±0,6
// (T-427: batas y mockup 1,6 — T-415 salah mencatat 1,0).
import { rasioZoomCubit } from './cubit';

export const KAMERA_MIN_Z = 3.4;
export const KAMERA_MAX_Z = 12;
export const KAMERA_RUMAH_Z = 7.6;
export const PUTAR_Y_AWAL = -0.3;
export const PUTAR_Y_BATAS = 1.6;
export const PUTAR_X_BATAS = 0.6;
export const FAKTOR_ZOOM_TOMBOL_MASUK = 0.72;
export const FAKTOR_ZOOM_TOMBOL_KELUAR = 1.38;

export interface PutaranKamera {
  x: number;
  y: number;
}

export function jepitZoom(z: number): number {
  return Math.max(KAMERA_MIN_Z, Math.min(KAMERA_MAX_Z, z));
}

// Cubit (pinch) dua jari: z dikali rasio jarak (mockup:
// setZoom(camera.position.z * pinchDist / d)).
export function zoomRasio(z: number, jarakLama: number | null, jarakBaru: number): number {
  return jepitZoom(z * rasioZoomCubit(jarakLama, jarakBaru));
}

// Tombol zoom (mockup: btnZoomIn z*0,72; btnZoomOut z*1,38).
export function zoomTombol(z: number, arah: 'masuk' | 'keluar'): number {
  return jepitZoom(
    z * (arah === 'masuk' ? FAKTOR_ZOOM_TOMBOL_MASUK : FAKTOR_ZOOM_TOMBOL_KELUAR),
  );
}

// Seret putar: delta INKREMENTAL sejak move sebelumnya (bukan g.dx
// kumulatif — itu menembak batas dalam satu seretan). Laju 0,01 rad/px.
export function putarBaru(putaran: PutaranKamera, ddx: number, ddy: number): PutaranKamera {
  return {
    y: Math.max(-PUTAR_Y_BATAS, Math.min(PUTAR_Y_BATAS, putaran.y + ddx * 0.01)),
    x: Math.max(-PUTAR_X_BATAS, Math.min(PUTAR_X_BATAS, putaran.x + ddy * 0.01)),
  };
}
