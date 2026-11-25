// Sintesis EKG dari jadwal (PRD §12.4) — jumlah Gaussian P/Q/R/S/T +
// modifikasi per irama. Murni + deterministik; sampling implisit 250 Hz
// (pemanggil yang mencuplik).
import { iramaDariId } from './rhythms';
import type { BeatSchedule } from './beatSchedule';

function gauss(t: number, tengah: number, sigma: number, amplitudo: number): number {
  const d = (t - tengah) / sigma;
  return amplitudo * Math.exp(-0.5 * d * d);
}

interface Detak {
  rMs: number | null;
  atriaMs: number | null;
  repolMs: number | null;
  ektopik: boolean;
}

const CACHE_DETAK = new WeakMap<BeatSchedule, Detak[]>();

// Pindai event jadwal menjadi daftar detak. Satu detak dibuka oleh
// ATRIA_START (sinus) atau ECTOPIC_FIRE (ektopik), ditutup oleh
// ATRIA_START/ECTOPIC_FIRE berikutnya atau BLOCKED (P tanpa QRS).
function daftarDetak(schedule: BeatSchedule): Detak[] {
  const jadi = CACHE_DETAK.get(schedule);
  if (jadi) return jadi;
  const detak: Detak[] = [];
  let kini: Detak | null = null;
  const tutup = (): void => {
    if (kini) {
      detak.push(kini);
      kini = null;
    }
  };
  for (const e of schedule.events) {
    switch (e.kind) {
      case 'ATRIA_START':
        tutup();
        kini = { rMs: null, atriaMs: e.tMs, repolMs: null, ektopik: false };
        break;
      case 'ECTOPIC_FIRE':
        tutup();
        kini = { rMs: null, atriaMs: null, repolMs: null, ektopik: true };
        break;
      case 'VENT_START':
        if (!kini) kini = { rMs: null, atriaMs: null, repolMs: null, ektopik: true };
        kini.rMs = e.tMs;
        break;
      case 'REPOL_PEAK':
        if (kini) kini.repolMs = e.tMs;
        break;
      case 'BLOCKED':
        tutup();
        break;
      default:
        break;
    }
  }
  tutup();
  CACHE_DETAK.set(schedule, detak);
  return detak;
}

export function sintesisEkg(schedule: BeatSchedule, tMs: number): number {
  const spec = iramaDariId(schedule.iramaId);
  const t = tMs / 1000; // detik
  let nilai = 0;

  // Gelombang kontinu global.
  if (spec.id === 'fibrilasi_atrium') {
    nilai += 0.03 * Math.sin(2 * Math.PI * 7 * t); // f-wave 7 Hz, 0,03 mV
  }
  if (spec.id === 'atrial_flutter') {
    const fase = (t / 0.2) % 1;
    nilai += 0.12 * (2 * fase - 1); // gigi gergaji 0,12 mV, periode 0,2 s
  }

  // Jumlahkan Gaussian tiap detak di dekat t (±1,5 detik sudah > 16σ).
  for (const d of daftarDetak(schedule)) {
    const acuan = d.rMs ?? d.atriaMs;
    if (acuan === null || Math.abs(tMs - acuan) > 1500) continue;
    if (d.rMs !== null) {
      const rDetik = d.rMs / 1000;
      const sigmaR = d.ektopik
        ? spec.id === 'vt'
          ? 0.045
          : 0.025 // PVC σ_R 0,025
        : spec.id === 'wpw'
          ? 0.018 // WPW QRS lebih lebar (130/90 × 0,012)
          : 0.012;
      if (!d.ektopik && spec.gelombangP === 'ada' && d.atriaMs !== null) {
        // T-409: puncak P = ATRIA_START + 40 ms. Rumus lama (R−200 ms,
        // §12.4 "−0,20 s") menempatkan puncak SEBELUM onset atrium
        // (ATRIA_START = VENT_START − PR, PR 100–220 ms) — gelombang
        // tak bisa memuncak sebelum aktivasi yang menghasilkannya
        // dimulai — dan strip mendahului impuls 3D sampai 100 ms.
        // Sumber: PRD §12.1 (ATRIA_START = onset depolarisasi atrium)
        // + durasi P ≤ 120 ms (BMJ), puncak ≈ tengah depolarisasi.
        // Amplitudo (0,15) dan σ (0,025) tetap dari §12.4.
        nilai += gauss(t, d.atriaMs / 1000 + 0.04, 0.025, 0.15); // P
      }
      if (spec.id === 'wpw') {
        nilai += gauss(t, rDetik - 0.05, 0.03, 0.15); // delta
      }
      nilai += gauss(t, rDetik - 0.025, 0.01, -0.1); // Q
      nilai += gauss(t, rDetik, sigmaR, 1); // R
      nilai += gauss(t, rDetik + 0.025, 0.01, -0.25); // S
      if (spec.id === 'brugada') {
        nilai += gauss(t, rDetik + 0.06, 0.05, 0.35); // elevasi J
      }
      // Gelombang T — μ dari REPOL_PEAK jadwal (0,65×QT Bazett; tabel
      // §12.4 "+0,25" adalah nilai normalnya, bukan konstanta).
      const muT = d.repolMs !== null ? d.repolMs / 1000 : rDetik + 0.25;
      const sigmaT = spec.id === 'long_qt' ? 0.06 : 0.045;
      const ampT = d.ektopik
        ? spec.id === 'vt'
          ? -0.3 // VT: T berlawanan
          : -0.35 // PVC: T terbalik
        : spec.id === 'brugada'
          ? -0.2
          : 0.3;
      nilai += gauss(t, muT, sigmaT, ampT);
    } else if (d.atriaMs !== null) {
      // Detak terblokir (blok AV): P tanpa QRS; puncak P =
      // ATRIA_START + 40 ms (sama seperti detak konduksi, T-409).
      nilai += gauss(t, d.atriaMs / 1000 + 0.04, 0.025, 0.15);
    }
  }
  return nilai;
}
