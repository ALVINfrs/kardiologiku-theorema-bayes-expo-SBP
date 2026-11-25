// Spesifikasi 12 irama jantung (PRD §12.3) — angka ilustrasi edukatif;
// cocokkan dengan buku/jurnal di T-409 dan catat revisinya.
export type GelombangP = 'ada' | 'tidak_ada' | 'gergaji' | 'tersembunyi';

export interface IramaSpec {
  id: string;
  bpm: number;
  jitter: number;
  gelombangP: GelombangP;
  pr: number | null;
  qrs: number;
  qtc: number | null;
  bpmAtrium?: number;
  qrsEktopik?: number;
  peluangPvc?: number;
}

export const IRAMA: IramaSpec[] = [
  { id: 'normal', bpm: 75, jitter: 0.02, gelombangP: 'ada', pr: 160, qrs: 90, qtc: 400 },
  { id: 'sinus_takikardia', bpm: 130, jitter: 0.02, gelombangP: 'ada', pr: 140, qrs: 85, qtc: 400 },
  { id: 'sinus_bradikardia', bpm: 48, jitter: 0.03, gelombangP: 'ada', pr: 170, qrs: 90, qtc: 400 },
  { id: 'fibrilasi_atrium', bpm: 110, jitter: 0.35, gelombangP: 'tidak_ada', pr: null, qrs: 90, qtc: 400 },
  { id: 'atrial_flutter', bpm: 150, jitter: 0.01, gelombangP: 'gergaji', pr: null, qrs: 90, qtc: 400, bpmAtrium: 300 },
  { id: 'svt', bpm: 180, jitter: 0.01, gelombangP: 'tersembunyi', pr: null, qrs: 85, qtc: 400 },
  { id: 'pvc', bpm: 75, jitter: 0.02, gelombangP: 'ada', pr: 160, qrs: 90, qtc: 400, qrsEktopik: 140, peluangPvc: 0.2 },
  { id: 'vt', bpm: 170, jitter: 0.02, gelombangP: 'tidak_ada', pr: null, qrs: 160, qtc: null },
  { id: 'wpw', bpm: 75, jitter: 0.02, gelombangP: 'ada', pr: 100, qrs: 130, qtc: 400 },
  { id: 'long_qt', bpm: 70, jitter: 0.02, gelombangP: 'ada', pr: 160, qrs: 90, qtc: 520 },
  { id: 'brugada', bpm: 75, jitter: 0.02, gelombangP: 'ada', pr: 170, qrs: 100, qtc: 410 },
  { id: 'blok_av', bpm: 45, jitter: 0.01, gelombangP: 'ada', pr: 220, qrs: 90, qtc: 400, bpmAtrium: 90 },
];

export function iramaDariId(id: string): IramaSpec {
  const spec = IRAMA.find((s) => s.id === id);
  if (!spec) throw new Error(`Irama tidak dikenal: ${id}`);
  return spec;
}

// Mode visual simulasi (PRD §12.5 + Lampiran E.7).
export type ModeSimulasi =
  | 'normal'
  | 'wpw'
  | 'avrt'
  | 'af'
  | 'flutter'
  | 'pvc'
  | 'vt'
  | 'blok';

export function modeDariIrama(iramaId: string): ModeSimulasi {
  switch (iramaId) {
    case 'fibrilasi_atrium':
      return 'af';
    case 'atrial_flutter':
      return 'flutter';
    case 'svt':
      return 'avrt';
    case 'pvc':
      return 'pvc';
    case 'vt':
      return 'vt';
    case 'wpw':
      return 'wpw';
    case 'blok_av':
      return 'blok';
    default:
      return 'normal';
  }
}
