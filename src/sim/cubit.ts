// T-411: matematika cubit (pinch zoom) — murni.
// T-415: delta aditif diganti rasio (paritas mockup:
// setZoom(z * pinchDist / d) — rasio jarak, 1 bila belum ada jarak lama).
export interface TitikSentuh {
  x: number;
  y: number;
}

export function jarakCubit(a: TitikSentuh, b: TitikSentuh): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function rasioZoomCubit(jarakLama: number | null, jarakBaru: number): number {
  if (jarakLama === null || jarakLama <= 0 || jarakBaru <= 0) return 1;
  return jarakLama / jarakBaru;
}
