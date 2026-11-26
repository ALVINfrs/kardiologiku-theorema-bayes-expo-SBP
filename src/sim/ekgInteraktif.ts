// EKG interaktif (T-424) — murni, tanpa expo/React.
// penandaDetak dipindah dari EkgStrip.tsx ke sini: logika murni milik
// src/sim (aturan AGENTS §5); EkgStrip me-re-export agar impor lama
// tetap jalan. Gelombang di titik + info ketuk hanya dari seed/PRD §12
// (tidak ada angka medis baru).
import { sintesisEkg } from './ekgSynth';
import type { BeatSchedule } from './beatSchedule';

/** Puncak P berada 40 ms setelah ATRIA_START (T-409, sama seperti sintesisEkg). */
const PUNCAK_P_SETELAH_ATRIA_MS = 40;

/**
 * Waktu penanda detak saat ini (ms): QRS = VENT_START terbesar ≤ tMs
 * (atau pertama bila belum ada detak); P = ATRIA_START terbesar ≤ QRS
 * + 40 ms (T-409); T = REPOL_PEAK pertama setelah QRS itu.
 * p = null bila detak tanpa ATRIA_START (ektopik PVC/VT) — dulu
 * QRS − 200 ms, garis P hantu di strip + label P palsu saat diketuk.
 * null bila jadwal tanpa VENT_START.
 */
export function penandaDetak(
  schedule: BeatSchedule,
  tMs: number,
): { p: number | null; qrs: number; t: number | null } | null {
  let vent: number | undefined;
  let ventBerikut: number | undefined;
  for (const e of schedule.events) {
    if (e.kind !== 'VENT_START') continue;
    if (e.tMs <= tMs) vent = e.tMs;
    else if (ventBerikut === undefined) ventBerikut = e.tMs;
  }
  const acuan = vent ?? ventBerikut;
  if (acuan === undefined) return null;
  // P milik DETAK YANG SAMA dengan QRS: ATRIA_START setelah VENT_START
  // sebelumnya (bukan ATRIA_START detak sinus sebelumnya — itulah yang
  // membuat detak ektopik sempat dapat p = atria-lama + 40).
  let ventSebelumnya: number | undefined;
  for (const e of schedule.events) {
    if (e.kind === 'VENT_START' && e.tMs < acuan) {
      if (ventSebelumnya === undefined || e.tMs > ventSebelumnya) ventSebelumnya = e.tMs;
    }
  }
  let atria: number | undefined;
  for (const e of schedule.events) {
    if (
      e.kind === 'ATRIA_START' &&
      e.tMs <= acuan &&
      (ventSebelumnya === undefined || e.tMs > ventSebelumnya)
    ) {
      atria = e.tMs;
    }
  }
  const p = atria !== undefined ? atria + PUNCAK_P_SETELAH_ATRIA_MS : null;
  let repol: number | undefined;
  for (const e of schedule.events) {
    if (e.kind === 'REPOL_PEAK' && e.tMs > acuan && (repol === undefined || e.tMs < repol)) {
      repol = e.tMs;
    }
  }
  return { p, qrs: acuan, t: repol ?? null };
}

export type GelombangKetuk = 'P' | 'QRS' | 'T' | 'lain';

export interface InfoKetuk {
  gelombang: GelombangKetuk;
  mV: number;
  tMs: number;
}

/** Setengah lebar jendela ketuk per gelombang (ms): P ~100 ms, QRS ~90 ms, T ~200 ms. */
const JENDELA_KETUK_MS: Record<'P' | 'QRS' | 'T', number> = { P: 50, QRS: 45, T: 100 };

/** x ketuk (dp, 0..lebar) → tMs absolut dalam jendela paged yang tampil. */
export function waktuDariX(
  x: number,
  lebar: number,
  awalDetik: number,
  jendelaDetik: number,
): number {
  const fraksi = Math.min(Math.max(x / lebar, 0), 1);
  return Math.round((awalDetik + fraksi * jendelaDetik) * 1000);
}

/**
 * Gelombang di titik itu: penanda terdekat dalam jendela ketuknya, bila
 * ada. FA tidak punya gelombang P diskret (PRD §12.3: P none) — atrium
 * bergetar, bukan satu P — jadi 'P' tidak pernah dilaporkan untuk FA
 * walau ATRIA_START ada di jadwal.
 */
export function gelombangDiTitik(schedule: BeatSchedule, tMs: number): GelombangKetuk {
  const penanda = penandaDetak(schedule, tMs);
  if (!penanda) return 'lain';
  const kandidat: { g: 'P' | 'QRS' | 'T'; t: number }[] = [];
  if (penanda.p !== null && schedule.iramaId !== 'fibrilasi_atrium') {
    kandidat.push({ g: 'P', t: penanda.p });
  }
  kandidat.push({ g: 'QRS', t: penanda.qrs });
  if (penanda.t !== null) kandidat.push({ g: 'T', t: penanda.t });
  let terbaik: { g: GelombangKetuk; jarak: number } = { g: 'lain', jarak: Infinity };
  for (const k of kandidat) {
    const jarak = Math.abs(tMs - k.t);
    if (jarak <= JENDELA_KETUK_MS[k.g] && jarak < terbaik.jarak) {
      terbaik = { g: k.g, jarak };
    }
  }
  return terbaik.g;
}

/** Info titik ketuk: gelombang di titik itu + nilai mV jejak di sana. */
export function infoKetuk(schedule: BeatSchedule, tMs: number): InfoKetuk {
  return { gelombang: gelombangDiTitik(schedule, tMs), mV: sintesisEkg(schedule, tMs), tMs };
}
