// T-411: matematika cubit (pinch zoom) — murni.
// Dipakai PanResponder HeartView3D: jarak antar dua sentuhan → delta z
// kamera (0,01 z per px — sama dengan laju rotasi E.6 0,01 rad/px).
export interface TitikSentuh {
  x: number;
  y: number;
}

export function jarakCubit(a: TitikSentuh, b: TitikSentuh): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

const FAKTOR_CUBIT = 0.01;

export function deltaZoomCubit(jarakLama: number | null, jarakBaru: number): number {
  if (jarakLama === null) return 0;
  return -(jarakBaru - jarakLama) * FAKTOR_CUBIT;
}
