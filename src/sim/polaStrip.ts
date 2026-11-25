// Pola strip EKG mini (T-306) — fungsi murni, tanpa impor react/native.
// Dipakai StripEkgMini (ketuk-jawab ritme/gelombang_p) dan StripEkgAnimasi
// (langkah EKG); irisan kecil komponen Skia Fase 4 (T-402) — dipakai ulang
// di sana, bukan dibangun ulang.
// Sinyal dibangun dari jumlah Gaussian (P, QRS, T) + gigi gergaji untuk
// flutter; nilai ternormalisasi [0, 1] (1 = puncak R, 0 = garis dasar).
export type PolaStrip =
  | 'teratur'
  | 'loncat'
  | 'tidak_teratur'
  | 'normal'
  | 'tidak_ada'
  | 'gergaji'
  | 'bpm_lambat'
  | 'bpm_normal'
  | 'bpm_cepat'
  | 'qrs_sempit'
  | 'qrs_lebar'
  | 'pr_pendek'
  | 'pr_normal'
  | 'pr_panjang'
  | 'qtc_normal'
  | 'qtc_memanjang';

const JUMLAH_SAMPEL = 120;

/** Posisi denyut (indeks sampel) per pola. */
const DENYUT: Record<PolaStrip, number[]> = {
  teratur: [24, 64, 104],
  loncat: [24, 54, 104],
  tidak_teratur: [20, 50, 104],
  normal: [24, 64, 104],
  tidak_ada: [24, 64, 104],
  gergaji: [24, 64, 104],
  bpm_lambat: [24, 96],
  bpm_normal: [24, 64, 104],
  bpm_cepat: [16, 48, 80, 112],
  qrs_sempit: [24, 64, 104],
  qrs_lebar: [24, 64, 104],
  pr_pendek: [24, 64, 104],
  pr_normal: [24, 64, 104],
  pr_panjang: [24, 64, 104],
  qtc_normal: [24, 64, 104],
  qtc_memanjang: [24, 64, 104],
};

/** Offset gelombang P dari QRS (null = tanpa P). Default -10. */
const OFFSET_P: Record<PolaStrip, number | null> = {
  teratur: -10,
  loncat: -10,
  tidak_teratur: -10,
  normal: -10,
  tidak_ada: null,
  gergaji: null,
  bpm_lambat: -10,
  bpm_normal: -10,
  bpm_cepat: -10,
  qrs_sempit: -10,
  qrs_lebar: -10,
  pr_pendek: -5,
  pr_normal: -10,
  pr_panjang: -18,
  qtc_normal: -10,
  qtc_memanjang: -10,
};

/** Sigma QRS (lebar kompleks). Default 1,5; lebar = 4. */
const SIGMA_QRS: Record<PolaStrip, number> = {
  teratur: 1.5,
  loncat: 1.5,
  tidak_teratur: 1.5,
  normal: 1.5,
  tidak_ada: 1.5,
  gergaji: 1.5,
  bpm_lambat: 1.5,
  bpm_normal: 1.5,
  bpm_cepat: 1.5,
  qrs_sempit: 1.5,
  qrs_lebar: 4,
  pr_pendek: 1.5,
  pr_normal: 1.5,
  pr_panjang: 1.5,
  qtc_normal: 1.5,
  qtc_memanjang: 1.5,
};

/** Offset gelombang T dari QRS. Default +16; memanjang = +26. */
const OFFSET_T: Record<PolaStrip, number> = {
  teratur: 16,
  loncat: 16,
  tidak_teratur: 16,
  normal: 16,
  tidak_ada: 16,
  gergaji: 16,
  bpm_lambat: 16,
  bpm_normal: 16,
  bpm_cepat: 16,
  qrs_sempit: 16,
  qrs_lebar: 16,
  pr_pendek: 16,
  pr_normal: 16,
  pr_panjang: 16,
  qtc_normal: 16,
  qtc_memanjang: 26,
};

function gauss(x: number, tengah: number, sigma: number, amplitudo: number): number {
  const d = (x - tengah) / sigma;
  return amplitudo * Math.exp(-0.5 * d * d);
}

export function polaStrip(pola: PolaStrip): number[] {
  const denyut = DENYUT[pola];
  const offsetP = OFFSET_P[pola];
  const sigmaQrs = SIGMA_QRS[pola];
  const offsetT = OFFSET_T[pola];
  const nilai: number[] = [];
  for (let i = 0; i < JUMLAH_SAMPEL; i++) {
    let y = 0;
    for (const qrs of denyut) {
      // Gelombang P — tidak ada pada 'tidak_ada' (tanpa P) dan 'gergaji'
      // (diganti gigi gergaji).
      if (offsetP !== null) {
        y += gauss(i, qrs + offsetP, 3, 0.15);
      }
      y += gauss(i, qrs, sigmaQrs, 1); // QRS (puncak R)
      y += gauss(i, qrs + offsetT, 5, 0.25); // Gelombang T
    }
    if (pola === 'gergaji') {
      // Gigi gergaji: naik-turun cepat (flutter) di sepanjang strip.
      const fase = (i % 5) / 5;
      y += 0.2 * (1 - Math.abs(fase * 2 - 1));
    }
    nilai.push(Math.min(1, Math.max(0, y)));
  }
  return nilai;
}

function bulatkan1(n: number): number {
  return Math.round(n * 10) / 10;
}

/**
 * Strip dari ketukan asli pengguna (T-308): tiap waktu ketukan jadi satu
 * puncak QRS (Gaussian sigma 1,5) pada posisi ternormalisasi 0..119.
 * Hanya menandai timing ketukan — TANPA gelombang P/T, karena yang dinilai
 * di sini ritme/timing, bukan morfologi. Kombinasi memakai max (bukan
 * jumlah) supaya dua ketukan berdekatan tetap terhitung dua puncak.
 * < 2 ketukan atau rentang nol ⇒ [].
 */
export function stripKetukan(waktuMs: number[]): number[] {
  if (waktuMs.length < 2) return [];
  const awal = waktuMs[0];
  const akhir = waktuMs[waktuMs.length - 1];
  const rentang = akhir - awal;
  if (rentang <= 0) return [];
  const nilai: number[] = [];
  for (let i = 0; i < JUMLAH_SAMPEL; i++) {
    let y = 0;
    for (const t of waktuMs) {
      const posisi = ((t - awal) / rentang) * (JUMLAH_SAMPEL - 1);
      y = Math.max(y, gauss(i, posisi, 1.5, 1));
    }
    nilai.push(Math.min(1, Math.max(0, y)));
  }
  return nilai;
}

/**
 * Ubah deret nilai [0, 1] menjadi path SVG `M x,y L x,y …` dalam kotak
 * lebar × tinggi (y=1 di atas, y=0 di bawah, dengan bantalan 10%).
 * Murni — dipakai StripEkgMini untuk membangun Skia Path
 * (`Skia.Path.MakeFromSVGString`).
 */
export function buatSvgStrip(nilai: number[], lebar: number, tinggi: number): string {
  if (nilai.length === 0) return '';
  const bantalan = tinggi * 0.1;
  const langkahX = nilai.length === 1 ? 0 : lebar / (nilai.length - 1);
  const titik = nilai.map((y, i) => {
    const x = bulatkan1(i * langkahX);
    const py = bulatkan1(bantalan + (1 - y) * (tinggi - 2 * bantalan));
    return `${x},${py}`;
  });
  return `M ${titik.join(' L ')}`;
}
