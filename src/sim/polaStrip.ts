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
  | 'gergaji';

const JUMLAH_SAMPEL = 120;

/** Posisi denyut (indeks sampel) per pola. */
const DENYUT: Record<PolaStrip, number[]> = {
  teratur: [24, 64, 104],
  loncat: [24, 54, 104],
  tidak_teratur: [20, 50, 104],
  normal: [24, 64, 104],
  tidak_ada: [24, 64, 104],
  gergaji: [24, 64, 104],
};

function gauss(x: number, tengah: number, sigma: number, amplitudo: number): number {
  const d = (x - tengah) / sigma;
  return amplitudo * Math.exp(-0.5 * d * d);
}

export function polaStrip(pola: PolaStrip): number[] {
  const denyut = DENYUT[pola];
  const nilai: number[] = [];
  for (let i = 0; i < JUMLAH_SAMPEL; i++) {
    let y = 0;
    for (const qrs of denyut) {
      // Gelombang P — tidak ada pada 'tidak_ada' (tanpa P) dan 'gergaji'
      // (diganti gigi gergaji).
      if (pola !== 'tidak_ada' && pola !== 'gergaji') {
        y += gauss(i, qrs - 10, 3, 0.15);
      }
      y += gauss(i, qrs, 1.5, 1); // QRS (puncak R)
      y += gauss(i, qrs + 16, 5, 0.25); // Gelombang T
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
