// Penilaian jawaban soal kuis (T-513, PRD §14.4): bentuk jawaban per
// tipe + benar/salah dari kunciJson (format didokumentasikan di kepala
// src/content/soal.ts). Murni (tanpa react-native).
import type { Soal } from '../data/repositories/belajar';

export type JawabanSoal = string | boolean | number | string[] | Record<string, string>;

function samaUrutan(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

function samaPasangan(
  a: Record<string, string>,
  b: Record<string, string>,
): boolean {
  const kunciA = Object.keys(a);
  const kunciB = Object.keys(b);
  return (
    kunciA.length === kunciB.length && kunciA.every((k) => a[k] === b[k])
  );
}

/** Nilai benar/salah satu jawaban atas satu soal (kunci dari kunciJson). */
export function benarUntuk(soal: Soal, jawaban: JawabanSoal): boolean {
  const kunci = JSON.parse(soal.kunciJson) as unknown;
  switch (soal.tipe) {
    case 'pg':
    case 'ekg':
    case 'kasus':
      return jawaban === kunci;
    case 'bs':
      return jawaban === kunci;
    case 'urut':
      return Array.isArray(jawaban) && samaUrutan(jawaban, kunci as string[]);
    case 'cocok':
      return (
        typeof jawaban === 'object' &&
        jawaban !== null &&
        !Array.isArray(jawaban) &&
        samaPasangan(jawaban, kunci as Record<string, string>)
      );
    case 'hitung': {
      const toleransi = soal.toleransi ?? 0;
      return typeof jawaban === 'number' && Math.abs(jawaban - (kunci as number)) <= toleransi;
    }
    default:
      return false;
  }
}
