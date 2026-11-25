// BeatScheduler — satu jadwal, tiga keluaran (PRD §12.1).
// Murni + deterministik: RNG hanya lewat src/lib/rng.ts (mulberry32).
import { mulberry32 } from '../lib/rng';
import type { IramaSpec } from './rhythms';

export type BeatKind =
  | 'SA_FIRE'
  | 'ATRIA_START'
  | 'ATRIA_END'
  | 'AV_ENTER'
  | 'AV_EXIT'
  | 'HIS'
  | 'PURKINJE'
  | 'VENT_START'
  | 'VENT_END'
  | 'REPOL_PEAK'
  | 'ECTOPIC_FIRE'
  | 'ACCESSORY_START'
  | 'ACCESSORY_END'
  | 'RETRO_ATRIA'
  | 'BLOCKED'
  | 'FLUTTER_WAVE'
  | 'FIB_WAVELET';

export interface BeatEvent {
  kind: BeatKind;
  tMs: number;
}

export interface BeatSchedule {
  iramaId: string;
  durasiMs: number;
  seed: number;
  events: BeatEvent[];
}

// PR default bila seed tidak menetapkan PR (FA, flutter, svt); QTc default
// bila null (vt) — fallback terdokumentasi, bukan angka seed.
const PR_DEFAULT = 160;
const QTC_DEFAULT = 400;

// Urutan array mengikuti urutan FISIOLOGIS per detak (PRD §12.1), BUKAN
// urutan tMs murni — PR normal (160 ms) lebih pendek dari waktu Purkinje
// (165 ms), jadi VENT_START mendahului PURKINJE secara tMs. Konsumen yang
// butuh urutan waktu mengurutkan sendiri berdasarkan tMs.
export function buatJadwal(spec: IramaSpec, durasiMs: number, seed: number): BeatSchedule {
  const rng = mulberry32(seed);
  const events: BeatEvent[] = [];
  const pr = spec.pr ?? PR_DEFAULT;
  const qtc = spec.qtc ?? QTC_DEFAULT;

  const dorong = (kind: BeatKind, tMs: number): void => {
    events.push({ kind, tMs: Math.round(tMs) });
  };
  const rrAcak = (bpm: number, jitter: number): number =>
    (60000 / bpm) * (1 + jitter * (rng() - 0.5) * 2);

  // Satu detak sinus lengkap (9 event, §12.1). SA_FIRE berbagi tMs dengan
  // ATRIA_START — nodus SA menyala saat atrium mulai teraktivasi.
  // ATRIA_END ada di BeatKind tapi tidak diemisikan (tidak ada waktu
  // acuannya di §12.1, dan tidak ada konsumen yang membutuhkannya).
  const detakSinus = (tAtria: number, rr: number): void => {
    const qt = qtc * Math.sqrt(rr / 1000); // Bazett, RR dalam detik
    dorong('SA_FIRE', tAtria);
    dorong('ATRIA_START', tAtria);
    dorong('AV_ENTER', tAtria + 60);
    dorong('AV_EXIT', tAtria + 140);
    dorong('HIS', tAtria + 150);
    dorong('PURKINJE', tAtria + 165);
    dorong('VENT_START', tAtria + pr);
    dorong('VENT_END', tAtria + pr + spec.qrs);
    dorong('REPOL_PEAK', tAtria + pr + 0.65 * qt);
  };

  switch (spec.id) {
    case 'atrial_flutter': {
      // Atrium 300/menit (gelombang tiap 200 ms), ventrikel 150/menit (2:1).
      // Gelombang diemisikan setelah detak ventrikel (lihat catatan urutan).
      let tAtria = 0;
      while (tAtria < durasiMs) {
        const rr = rrAcak(spec.bpm, spec.jitter);
        detakSinus(tAtria, rr);
        tAtria += rr;
      }
      for (let t = 0; t < durasiMs; t += 200) {
        dorong('FLUTTER_WAVE', t);
      }
      break;
    }
    case 'blok_av': {
      // Atrium 90/menit, ventrikel 45/menit (2:1): detak genap dikonduksi
      // penuh (PR 220), detak ganjil berhenti di nodus AV (BLOCKED).
      let tAtria = 0;
      let detakKe = 0;
      while (tAtria < durasiMs) {
        const rr = rrAcak(spec.bpmAtrium ?? spec.bpm, spec.jitter);
        if (detakKe % 2 === 0) {
          detakSinus(tAtria, rr);
        } else {
          dorong('SA_FIRE', tAtria);
          dorong('ATRIA_START', tAtria);
          dorong('AV_ENTER', tAtria + 60);
          dorong('BLOCKED', tAtria + 140);
        }
        detakKe += 1;
        tAtria += rr;
      }
      break;
    }
    case 'pvc': {
      // Detak prematur pada 60% RR setelah ATRIA_START detak sebelumnya
      // (acuan detak §12.1 — BUKAN VENT_START), tanpa ATRIA_START; detak
      // sinus berikutnya dilewati (tidak dikonduksi — jeda kompensasi
      // ≈ 1,4×RR); tidak dua PVC berturut.
      let tAtria = 0;
      let atriaTerakhir: number | null = null;
      let pvcSebelumnya = false;
      while (tAtria < durasiMs) {
        const rr = rrAcak(spec.bpm, spec.jitter);
        if (
          atriaTerakhir !== null &&
          !pvcSebelumnya &&
          rng() < (spec.peluangPvc ?? 0)
        ) {
          const tPvc: number = atriaTerakhir + 0.6 * rr;
          dorong('ECTOPIC_FIRE', tPvc);
          dorong('VENT_START', tPvc + 10);
          dorong('VENT_END', tPvc + 10 + (spec.qrsEktopik ?? spec.qrs));
          dorong('REPOL_PEAK', tPvc + 10 + 0.65 * qtc * Math.sqrt(rr / 1000));
          pvcSebelumnya = true;
          tAtria += rr; // detak sinus ini dilewati (jeda kompensasi)
          continue;
        }
        detakSinus(tAtria, rr);
        atriaTerakhir = tAtria;
        pvcSebelumnya = false;
        tAtria += rr;
      }
      break;
    }
    case 'vt': {
      // Fokus ventrikel: hanya ECTOPIC_FIRE → VENT_START → VENT_END →
      // REPOL_PEAK (tanpa jalur SA/AV).
      let t = 0;
      while (t < durasiMs) {
        const rr = rrAcak(spec.bpm, spec.jitter);
        dorong('ECTOPIC_FIRE', t);
        dorong('VENT_START', t + 10);
        dorong('VENT_END', t + 10 + spec.qrs);
        dorong('REPOL_PEAK', t + 10 + 0.65 * qtc * Math.sqrt(rr / 1000));
        t += rr;
      }
      break;
    }
    default: {
      let tAtria = 0;
      while (tAtria < durasiMs) {
        const rr = rrAcak(spec.bpm, spec.jitter);
        detakSinus(tAtria, rr);
        if (spec.id === 'fibrilasi_atrium') {
          // SA tetap menyala tapi atrium tidak mengikuti — 3 wavelet acak
          // per detak di dalam interval RR.
          for (let i = 0; i < 3; i++) {
            dorong('FIB_WAVELET', tAtria + rng() * rr);
          }
        }
        if (spec.id === 'wpw') {
          // Impuls pecah di atrium: jalur Kent mulai bersamaan AV_ENTER,
          // berakhir di VENT_START (fusi dengan gelombang His-Purkinje).
          dorong('ACCESSORY_START', tAtria + 60);
          dorong('ACCESSORY_END', tAtria + pr);
        }
        if (spec.id === 'svt') {
          // Loop AVRT: atrium teraktivasi retrograd dari Kent setelah
          // ventrikel (±100 ms setelah VENT_START).
          dorong('RETRO_ATRIA', tAtria + pr + 100);
        }
        tAtria += rr;
      }
      break;
    }
  }

  return { iramaId: spec.id, durasiMs, seed, events };
}
