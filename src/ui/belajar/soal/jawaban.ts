// Kontrak bersama komponen soal (T-513, PRD §14.4).
// Penilaian murni tinggal di src/engine/penilaian.ts.
import type { Soal } from '../../../data/repositories/belajar';

export { benarUntuk, type JawabanSoal } from '../../../engine/penilaian';

export interface PropsSoalDasar {
  soal: Soal;
  jawaban: import('../../../engine/penilaian').JawabanSoal | null;
  onUbahJawaban: (j: import('../../../engine/penilaian').JawabanSoal | null) => void;
  terkunci: boolean;
}

/** Urai opsiJson menjadi daftar pilihan (pg/ekg/kasus) atau null. */
export function opsiPilihan(soal: Soal): string[] {
  if (!soal.opsiJson) return [];
  const parsed = JSON.parse(soal.opsiJson) as unknown;
  return Array.isArray(parsed) ? (parsed as string[]) : [];
}
