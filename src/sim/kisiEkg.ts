// Jalur kisi kertas EKG (T-413, DESIGN §10): kotak kecil 3,5dp (= 1 mm),
// kotak besar 5 kotak = 17,5dp. Murni — dipakai EkgStrip; kisi dihitung
// sekali per ukuran (bukan per frame), sesuai §10.
export const MM_DP = 3.5;
export const KOTAK_BESAR_MM = 5;

/** 1 mV = 35dp (DESIGN §10); pulsa kalibrasi 1 mV × 0,2 dtk. */
export const TINGGI_KALIBRASI_DP = 35;
export const LEBAR_KALIBRASI_DP = 17.5;
export const X_KALIBRASI_DP = 10;

function fmt(n: number): string {
  return String(Math.round(n * 10) / 10);
}

/**
 * Path SVG kisi: garis vertikal + horizontal dua arah. `kecil` tiap
 * 3,5dp; `tebal` tiap 17,5dp (menimpa kecil tiap kelipatan 5, seperti
 * mockup). Format `M x,y L x,y …` (1 desimal).
 */
export function buatJalurKisi(lebar: number, tinggi: number): { kecil: string; tebal: string } {
  const langkahKecil = MM_DP;
  const langkahBesar = MM_DP * KOTAK_BESAR_MM;
  const segmenKecil: string[] = [];
  const segmenTebal: string[] = [];
  for (let x = 0; x <= lebar; x += langkahKecil) {
    segmenKecil.push(`M ${fmt(x)},0 L ${fmt(x)},${fmt(tinggi)}`);
  }
  for (let y = 0; y <= tinggi; y += langkahKecil) {
    segmenKecil.push(`M 0,${fmt(y)} L ${fmt(lebar)},${fmt(y)}`);
  }
  for (let x = 0; x <= lebar; x += langkahBesar) {
    segmenTebal.push(`M ${fmt(x)},0 L ${fmt(x)},${fmt(tinggi)}`);
  }
  for (let y = 0; y <= tinggi; y += langkahBesar) {
    segmenTebal.push(`M 0,${fmt(y)} L ${fmt(lebar)},${fmt(y)}`);
  }
  return { kecil: segmenKecil.join(' '), tebal: segmenTebal.join(' ') };
}

/**
 * Pulsa kalibrasi 1 mV di kiri strip: naik 1 mV, kanan 0,2 dtk, turun —
 * seperti mockup (pulsa + teks '1 mV' di bawahnya).
 */
export function buatJalurKalibrasi(tinggi: number): string {
  const tengah = tinggi / 2;
  const atas = tengah - TINGGI_KALIBRASI_DP;
  return `M ${fmt(X_KALIBRASI_DP)},${fmt(tengah)} L ${fmt(X_KALIBRASI_DP)},${fmt(atas)} L ${fmt(X_KALIBRASI_DP + LEBAR_KALIBRASI_DP)},${fmt(atas)} L ${fmt(X_KALIBRASI_DP + LEBAR_KALIBRASI_DP)},${fmt(tengah)}`;
}
