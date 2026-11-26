// T-420: matematika ledakkan bagian — murni (preseden fpsPenjaga/kamera).
// Paritas mockup (index.html): tiap bagian bergeser sepanjang arah
// (pusat bagian − pusat jantung (0; 0,30; 0)) × ledakCur * 0,55;
// ledakCur mendekati target dengan lerp 0,12 per frame.
import type { Titik3 } from './heartGeometry';

export const FAKTOR_LEDAK = 0.55;
export const LANGKAH_LEDAK = 0.12;
export const PUSAT_JANTUNG: Titik3 = [0, 0.3, 0];

export function arahLedak(pusat: Titik3, pusatJantung: Titik3 = PUSAT_JANTUNG): Titik3 {
  const dx = pusat[0] - pusatJantung[0];
  const dy = pusat[1] - pusatJantung[1];
  const dz = pusat[2] - pusatJantung[2];
  const len = Math.hypot(dx, dy, dz);
  if (len * len < 0.01) return [0, 1, 0];
  return [dx / len, dy / len, dz / len];
}

export function offsetLedak(arah: Titik3, ledakCur: number): Titik3 {
  return [arah[0] * ledakCur * FAKTOR_LEDAK, arah[1] * ledakCur * FAKTOR_LEDAK, arah[2] * ledakCur * FAKTOR_LEDAK];
}

export function langkahLedak(cur: number, target: number): number {
  return cur + (target - cur) * LANGKAH_LEDAK;
}
