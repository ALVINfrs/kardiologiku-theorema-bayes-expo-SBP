// Analisis ketukan Tap Nadi (T-303, PRD §11.5).
// Fungsi murni; tanpa react/react-native/expo (AGENTS §5).
import {
  TAP_NADI_BELUM_CUKUP,
  TAP_NADI_CERITA_BPM,
  TAP_NADI_CERITA_KATEGORI_KURANG,
  TAP_NADI_CERITA_KATEGORI_LEBIH,
  TAP_NADI_CERITA_KATEGORI_NORMAL,
  TAP_NADI_CERITA_RITME_KACAU,
  TAP_NADI_CERITA_RITME_LONCAT,
  TAP_NADI_CERITA_RITME_TERATUR,
  TAP_NADI_CERITA_TERBUANG,
  TAP_NADI_RITME_TAK_TENTU,
} from '../content/strings';
export interface HasilTapNadi {
  bpm: number | null;
  bpmKategori: 'kurang_60' | 'normal_60_100' | 'lebih_100' | null;
  ritme: 'teratur' | 'loncat' | 'tidak_teratur' | null;
  /** Jumlah interval yang lolos saringan (250–2500 ms). */
  ketukanValid: number;
}

export const TAP_NADI_MIN_KETUKAN = 8;
export const TAP_NADI_INTERVAL_MIN = 250;
export const TAP_NADI_INTERVAL_MAX = 2500;

function median(xs: number[]): number {
  const urut = [...xs].sort((a, b) => a - b);
  const tengah = Math.floor(urut.length / 2);
  return urut.length % 2 === 1 ? urut[tengah] : (urut[tengah - 1] + urut[tengah]) / 2;
}

/** Simpangan baku populasi (pembagi N) dari deret lengkap yang diamati. */
function simpanganBaku(xs: number[]): number {
  const rata = xs.reduce((a, b) => a + b, 0) / xs.length;
  const varians = xs.reduce((a, x) => a + (x - rata) ** 2, 0) / xs.length;
  return Math.sqrt(varians);
}

function koefisienVariasi(xs: number[]): number {
  const rata = xs.reduce((a, b) => a + b, 0) / xs.length;
  return simpanganBaku(xs) / rata;
}

function klasifikasiRitme(interval: number[], rr: number): HasilTapNadi['ritme'] {
  // Deret terlalu pendek untuk menilai variabilitas: jangan isi ritme.
  if (interval.length < 3) return null;
  if (koefisienVariasi(interval) <= 0.1) return 'teratur';
  // Pasangan loncat: interval pendek (< 0,8·RR) diikuti panjang (> 1,2·RR).
  const pasangan = new Set<number>();
  for (let i = 0; i + 1 < interval.length; i++) {
    if (interval[i] < 0.8 * rr && interval[i + 1] > 1.2 * rr) {
      pasangan.add(i);
      pasangan.add(i + 1);
    }
  }
  const sisa = interval.filter((_, i) => !pasangan.has(i));
  // Loncat: 1–2 pasangan (2–4 indeks) dan sisanya stabil (CV ≤ 0,10).
  if (pasangan.size > 0 && pasangan.size <= 4 && sisa.length >= 2) {
    if (koefisienVariasi(sisa) <= 0.1) return 'loncat';
  }
  // Tidak teratur: CV > 0,15 setelah pasangan loncat dihapus.
  if (sisa.length >= 2 && koefisienVariasi(sisa) > 0.15) return 'tidak_teratur';
  return null;
}

export function analisisKetukan(waktuMs: number[]): HasilTapNadi {
  const interval: number[] = [];
  for (let i = 0; i + 1 < waktuMs.length; i++) {
    const d = waktuMs[i + 1] - waktuMs[i];
    if (d >= TAP_NADI_INTERVAL_MIN && d <= TAP_NADI_INTERVAL_MAX) interval.push(d);
  }
  const ketukanValid = interval.length;
  if (waktuMs.length < TAP_NADI_MIN_KETUKAN || ketukanValid === 0) {
    return { bpm: null, bpmKategori: null, ritme: null, ketukanValid };
  }
  const rr = median(interval);
  const bpm = 60000 / rr;
  const bpmKategori = bpm < 60 ? 'kurang_60' : bpm <= 100 ? 'normal_60_100' : 'lebih_100';
  return { bpm, bpmKategori, ritme: klasifikasiRitme(interval, rr), ketukanValid };
}

/**
 * Cerita penilaian Tap Nadi (T-308): baris bahasa biasa dari output
 * analisisKetukan saja — tanpa klaim baru. Bila bpm null (belum cukup /
 * semua terbuang) hanya mengembalikan baris belum-cukup, tanpa angka bpm.
 */
export function ceritaTapNadi(hasil: HasilTapNadi, waktuMs: number[]): string[] {
  if (hasil.bpm === null) return [TAP_NADI_BELUM_CUKUP];
  const baris: string[] = [];
  baris.push(TAP_NADI_CERITA_BPM.replace('{bpm}', String(Math.round(hasil.bpm))));
  baris.push(
    hasil.bpmKategori === 'kurang_60'
      ? TAP_NADI_CERITA_KATEGORI_KURANG
      : hasil.bpmKategori === 'lebih_100'
        ? TAP_NADI_CERITA_KATEGORI_LEBIH
        : TAP_NADI_CERITA_KATEGORI_NORMAL,
  );
  if (hasil.ritme === 'teratur') baris.push(TAP_NADI_CERITA_RITME_TERATUR);
  else if (hasil.ritme === 'loncat') baris.push(TAP_NADI_CERITA_RITME_LONCAT);
  else if (hasil.ritme === 'tidak_teratur') baris.push(TAP_NADI_CERITA_RITME_KACAU);
  else baris.push(TAP_NADI_RITME_TAK_TENTU);
  const terbuang = waktuMs.length - 1 - hasil.ketukanValid;
  if (terbuang > 0) {
    baris.push(TAP_NADI_CERITA_TERBUANG.replace('{n}', String(terbuang)));
  }
  return baris;
}
