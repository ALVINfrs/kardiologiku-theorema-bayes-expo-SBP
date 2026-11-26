// Progres unduh GLB byte nyata (T-423) — murni, tanpa expo/React.
// Bobot 50/50: jantung 0–50, pembuluh 50–100, parse → 100. Total tak
// diketahui (Content-Length absen) → tengah tahap (25 / 75).
export type FaseMuat = 'jantung' | 'pembuluh' | 'parse' | 'selesai';

export function progresMuat(fase: FaseMuat, ditulis: number, total: number): number {
  if (fase === 'parse' || fase === 'selesai') return 100;
  if (total <= 0) return fase === 'jantung' ? 25 : 75;
  const dalamTahap = Math.min(Math.max(ditulis / total, 0), 1);
  if (fase === 'jantung') return Math.round(dalamTahap * 50);
  return Math.round(50 + dalamTahap * 50);
}
