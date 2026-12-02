// Pelacak penguasaan — Bayesian Knowledge Tracing (T-512, PRD §11.8).
// Murni (tanpa react-native). Semua parameter adalah estimasi
// (konstanta di sini); tulis sebagai batasan di laporan.
import type { SoalBaru } from '../data/repositories/belajar';

export interface ParamBkt {
  tebak: number;
  slip: number;
  belajar: number;
}

export type TipeSoal = SoalBaru['tipe'];

export const PARAM_BKT: Record<TipeSoal, ParamBkt> = {
  pg: { tebak: 0.25, slip: 0.1, belajar: 0.15 },
  bs: { tebak: 0.5, slip: 0.1, belajar: 0.15 },
  urut: { tebak: 0.1, slip: 0.1, belajar: 0.15 },
  cocok: { tebak: 0.1, slip: 0.1, belajar: 0.15 },
  ekg: { tebak: 0.25, slip: 0.15, belajar: 0.15 },
  hitung: { tebak: 0.05, slip: 0.1, belajar: 0.15 },
  kasus: { tebak: 0.25, slip: 0.1, belajar: 0.15 },
};

export const PL_AWAL = 0.2;
export const PL_MIN = 0.01;
export const PL_MAKS = 0.99;

function jepit(pL: number): number {
  return Math.min(PL_MAKS, Math.max(PL_MIN, pL));
}

/** P(benar) = pL·(1−s) + (1−pL)·g */
export function peluangBenar(pL: number, param: ParamBkt): number {
  return pL * (1 - param.slip) + (1 - pL) * param.tebak;
}

/**
 * Perbarui pL sesudah satu jawaban (Teorema Bayes + transisi belajar),
 * dijepit ke [0,01; 0,99].
 * Tes emas (pL 0,20; g 0,25; s 0,10; t 0,15): benar ⇒ 0,5526; salah ⇒ 0,1774.
 */
export function perbarui(pL: number, benar: boolean, param: ParamBkt): number {
  const { tebak: g, slip: s, belajar: t } = param;
  const sesudah = benar
    ? (pL * (1 - s)) / (pL * (1 - s) + (1 - pL) * g)
    : (pL * s) / (pL * s + (1 - pL) * (1 - g));
  return jepit(sesudah + (1 - sesudah) * t);
}

/** Selesai membaca artikel: pL' = pL + (1−pL)·0,10 (sekali per artikel). */
export function perbaruiSelesaiArtikel(pL: number): number {
  return jepit(pL + (1 - pL) * 0.1);
}

export type StatusPenguasaan = 'Belum mulai' | 'Mulai' | 'Belajar' | 'Hampir' | 'Dikuasai';

/** Status penguasaan (§11.8); null = belum ada jawaban/artikel. */
export function statusPenguasaan(pL: number | null): StatusPenguasaan {
  if (pL === null) return 'Belum mulai';
  if (pL < 0.3) return 'Mulai';
  if (pL < 0.6) return 'Belajar';
  if (pL < 0.85) return 'Hampir';
  return 'Dikuasai';
}
