// Format tampilan (DESIGN §12): persen `81,9%` (koma desimal),
// tanggal `12 Nov 2026`, ms `120 ms`, BPM `110 bpm`.

export function formatPersenAngka(persen: number): string {
  return persen.toLocaleString('id-ID', { maximumFractionDigits: 1 });
}

export function formatPersen(persen: number): string {
  return `${formatPersenAngka(persen)}%`;
}

/**
 * Skor Bayes (T-110): notasi ilmiah 1 desimal bila |n| < 1e-4
 * (mis. `1,2e-5`); desimal 4 angka bila lebih besar (mis. `0,1235`);
 * `0` tetap `0`. Koma desimal Indonesia di semua cabang.
 */
export function formatSkor(n: number): string {
  if (n === 0) return '0';
  if (Math.abs(n) < 1e-4) return n.toExponential(1).replace('.', ',');
  return n.toFixed(4).replace('.', ',');
}

const NAMA_BULAN = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const;

export function formatTanggal(tanggal: Date): string {
  return `${tanggal.getDate()} ${NAMA_BULAN[tanggal.getMonth()]} ${tanggal.getFullYear()}`;
}

export function formatMs(ms: number): string {
  return `${Math.round(ms)} ms`;
}

export function formatBpm(bpm: number): string {
  return `${bpm} bpm`;
}
