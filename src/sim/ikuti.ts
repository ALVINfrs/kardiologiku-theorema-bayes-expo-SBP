// T-420: matematika ikuti-impuls — murni (preseden fpsPenjaga/kamera).
// Paritas mockup (index.html): kamera lerp 0,10 ke arah impuls + offset
// (0,55; 0,35; 2,1); berakhir setelah satu detak RR penuh ATAU 7 detik.
import type { Titik3 } from './heartGeometry';

export const LERP_IKUTI = 0.1;
export const OFFSET_IKUTI: Titik3 = [0.55, 0.35, 2.1];
export const BATAS_IKUTI_MS = 7000;

export function posisiKameraIkuti(posImpulsDunia: Titik3, posKamera: Titik3): Titik3 {
  return [
    posKamera[0] + (posImpulsDunia[0] + OFFSET_IKUTI[0] - posKamera[0]) * LERP_IKUTI,
    posKamera[1] + (posImpulsDunia[1] + OFFSET_IKUTI[1] - posKamera[1]) * LERP_IKUTI,
    posKamera[2] + (posImpulsDunia[2] + OFFSET_IKUTI[2] - posKamera[2]) * LERP_IKUTI,
  ];
}

export function ikutiSelesai(
  tMs: number,
  beatStartMs: number,
  beatRRMs: number,
  t0Ms: number,
  kiniMs: number,
): boolean {
  return tMs >= beatStartMs + beatRRMs || kiniMs - t0Ms > BATAS_IKUTI_MS;
}
