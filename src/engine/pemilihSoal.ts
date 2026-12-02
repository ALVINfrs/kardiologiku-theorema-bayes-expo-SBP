// Pemilihan soal adaptif — information gain (T-512, PRD §11.9).
// Murni (tanpa react-native). IG paling besar di sekitar pL ≈ 0,5
// (paling tidak pasti), jadi aplikasi "fokus ke yang paling belum pasti".
import { PARAM_BKT, PL_AWAL } from './bkt';
import type { SoalBaru } from '../data/repositories/belajar';

export interface MasteryTopik {
  topikId: string;
  pL: number;
}

export interface JawabanLalu {
  soalId: string;
  dijawabPada: string; // ISO
}

const TUJUH_HARI_MS = 7 * 24 * 60 * 60 * 1000;

/** Entropi biner H(p) = −p·log2 p − (1−p)·log2(1−p); H(0) = H(1) = 0. */
export function entropiBiner(p: number): number {
  if (p <= 0 || p >= 1) return 0;
  return -p * Math.log2(p) - (1 - p) * Math.log2(1 - p);
}

/**
 * Gain informasi tentang L bila satu soal ditanyakan:
 * IG = H(pL) − [ P(benar)·H(pL|benar) + P(salah)·H(pL|salah) ].
 */
export function gainInformasi(pL: number, g: number, s: number): number {
  const pBenar = pL * (1 - s) + (1 - pL) * g;
  const pLBenar = (pL * (1 - s)) / pBenar;
  const pLSalah = (pL * s) / (pL * s + (1 - pL) * (1 - g));
  return (
    entropiBiner(pL) -
    (pBenar * entropiBiner(pLBenar) + (1 - pBenar) * entropiBiner(pLSalah))
  );
}

function rataRata(xs: number[]): number {
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}

/** Tingkat soal dari pL: 1 bila <0,40; 2 bila 0,40–0,75; 3 bila >0,75. */
export function tingkatDariPl(pL: number): 1 | 2 | 3 {
  if (pL < 0.4) return 1;
  if (pL <= 0.75) return 2;
  return 3;
}

interface Kandidat {
  soal: SoalBaru;
  skorTopik: number;
}

/**
 * Pilih soal berikutnya (§11.9): topik berskor IG tertinggi
 * (×(1 + 2·boostDeteksi), ×0,5 bila topik itu 2 soal berturut-turut),
 * tingkat menyesuaikan pL (jatuh ke tingkat terdekat yang ada),
 * soal yang belum dijawab 7 hari terakhir (bila habis: yang paling
 * lama tak dijawab). Deterministik: urutan bank yang memutuskan seri.
 */
export function pilihBerikutnya(
  mastery: MasteryTopik[],
  bank: SoalBaru[],
  boostDeteksi: Record<string, number>,
  jawabanLalu: JawabanLalu[] = [],
  duaTopikTerakhir: string[] = [],
  sekarang: Date = new Date(),
): SoalBaru {
  const pLPerTopik = new Map(mastery.map((m) => [m.topikId, m.pL]));
  const topikUrutan: string[] = [];
  const soalPerTopik = new Map<string, SoalBaru[]>();
  for (const s of bank) {
    if (!soalPerTopik.has(s.topikId)) {
      soalPerTopik.set(s.topikId, []);
      topikUrutan.push(s.topikId);
    }
    soalPerTopik.get(s.topikId)?.push(s);
  }

  let topikTerpilih = topikUrutan[0];
  let skorTerbaik = -Infinity;
  for (const topikId of topikUrutan) {
    const soalTopik = soalPerTopik.get(topikId) ?? [];
    const pL = pLPerTopik.get(topikId) ?? PL_AWAL;
    const g = rataRata(soalTopik.map((s) => PARAM_BKT[s.tipe].tebak));
    const s = rataRata(soalTopik.map((x) => PARAM_BKT[x.tipe].slip));
    let skor = gainInformasi(pL, g, s) * (1 + 2 * (boostDeteksi[topikId] ?? 0));
    if (duaTopikTerakhir.length >= 2 && duaTopikTerakhir.every((t) => t === topikId)) {
      skor *= 0.5;
    }
    if (skor > skorTerbaik) {
      skorTerbaik = skor;
      topikTerpilih = topikId;
    }
  }

  const pL = pLPerTopik.get(topikTerpilih) ?? PL_AWAL;
  const target = tingkatDariPl(pL);
  const soalTopik = soalPerTopik.get(topikTerpilih) ?? [];
  const tingkatTersedia = [...new Set(soalTopik.map((s) => s.tingkat))].sort(
    (a, b) => Math.abs(a - target) - Math.abs(b - target) || a - b,
  );
  const tingkat = tingkatTersedia[0] ?? target;
  const kandidat: Kandidat[] = soalTopik
    .filter((s) => s.tingkat === tingkat)
    .map((soal) => ({ soal, skorTopik: skorTerbaik }));

  const terakhir = new Map(jawabanLalu.map((j) => [j.soalId, new Date(j.dijawabPada).getTime()]));
  const batas = sekarang.getTime() - TUJUH_HARI_MS;
  const segar = kandidat.filter((k) => {
    const t = terakhir.get(k.soal.id);
    return t === undefined || t < batas;
  });
  // Bila ada yang segar: yang pertama di urutan bank. Bila habis:
  // yang paling lama tak dijawab (tidak pernah dijawab = paling lama).
  const pilihan = segar.length > 0 ? segar[0] : [...kandidat].sort(
    (a, b) => (terakhir.get(a.soal.id) ?? -Infinity) - (terakhir.get(b.soal.id) ?? -Infinity),
  )[0];
  return pilihan.soal;
}
