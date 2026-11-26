// T-431: gradasi panggung ala mockup — murni.
// Mockup (index.html `.heart-stage`): radial-gradient elips 120%x110%
// di 50%/28% — tengah warna panggung, tengah-gelap 58%, tepi 100%.
// Panggung app sebelumnya DATAR (warna tengah gradasi) — tepi yang
// lebih gelap di mockup membuat jantung merah terlihat lebih pekat
// (kontras). Gradasi ini dipakai sebagai tekstur (THREE.DataTexture)
// pada bidang latar di dalam scene 3D — tanpa alpha Canvas (tidak
// andal di expo-gl, lihat T-426) dan tanpa dependensi baru
// (Skia/linear-gradient tidak dipakai). Baris 0 data = ATAS panggung
// (tekstur dibalik flipY di pemakai).
// Hex berhenti gradasi HANYA di theme.ts (WARNA_GRADASI_PANGGUNG) —
// DESIGN §3: tidak ada hex di luar theme.ts (tes theme.test.ts
// memindai file sumber TERMASUK komentar).

import { WARNA_GRADASI_PANGGUNG } from '../ui/theme';

// Pusat + jari-jari elips gradasi (ruang UV, 0..1) — verbatim CSS.
export const PUSAT_GRADASI = { x: 0.5, y: 0.28 };
export const JARI_GRADASI = { x: 0.6, y: 0.55 };

function hexKeRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
}

// Berhenti warna (posisi, warna): 0% / 58% / 100% (verbatim CSS).
export const BERHENTI_GRADASI: { posisi: number; warna: [number, number, number] }[] = [
  { posisi: 0, warna: hexKeRgb(WARNA_GRADASI_PANGGUNG[0]) },
  { posisi: 0.58, warna: hexKeRgb(WARNA_GRADASI_PANGGUNG[1]) },
  { posisi: 1, warna: hexKeRgb(WARNA_GRADASI_PANGGUNG[2]) },
];

// Ukuran tekstur (px) — cukup untuk gradasi halus, murah di GPU.
export const UKURAN_TEKSTUR_GRADASI = 128;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

// Warna gradasi pada titik UV (u: kiri→kanan, v: atas→bawah, 0..1).
// Jarak elips dari pusat dinormalisasi 0..1 (1 = tepi elips).
export function warnaGradasi(u: number, v: number): [number, number, number] {
  const dx = (u - PUSAT_GRADASI.x) / JARI_GRADASI.x;
  const dy = (v - PUSAT_GRADASI.y) / JARI_GRADASI.y;
  const d = Math.min(1, Math.hypot(dx, dy));
  let bawah = BERHENTI_GRADASI[0]!;
  let atas = BERHENTI_GRADASI[BERHENTI_GRADASI.length - 1]!;
  for (let i = 0; i < BERHENTI_GRADASI.length - 1; i++) {
    const a = BERHENTI_GRADASI[i]!;
    const b = BERHENTI_GRADASI[i + 1]!;
    if (d >= a.posisi && d <= b.posisi) {
      bawah = a;
      atas = b;
      break;
    }
  }
  const bentang = atas.posisi - bawah.posisi;
  const t = bentang > 0 ? (d - bawah.posisi) / bentang : 0;
  return [
    Math.round(lerp(bawah.warna[0], atas.warna[0], t)),
    Math.round(lerp(bawah.warna[1], atas.warna[1], t)),
    Math.round(lerp(bawah.warna[2], atas.warna[2], t)),
  ];
}

// Data piksel RGBA (Uint8Array, baris 0 = atas) untuk DataTexture.
export function dataGradasiPanggung(): Uint8Array {
  const n = UKURAN_TEKSTUR_GRADASI;
  const data = new Uint8Array(n * n * 4);
  for (let baris = 0; baris < n; baris++) {
    for (let kolom = 0; kolom < n; kolom++) {
      const u = (kolom + 0.5) / n;
      const v = (baris + 0.5) / n;
      const [r, g, b] = warnaGradasi(u, v);
      const i = (baris * n + kolom) * 4;
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = 255;
    }
  }
  return data;
}
