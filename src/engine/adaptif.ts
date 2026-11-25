// Mesin pertanyaan adaptif (T-301, PRD §11.3): information gain.
// Fungsi murni; tanpa react/react-native/expo (AGENTS §5).
// Untuk tiap variabel belum terjawab (sesuai mode): gain(v) =
// H(posterior) - E[H(posterior | v)]. Berhenti bila posterior teratas
// >= 0.90, gain maks < 0.01, atau tak ada variabel tersisa.
import { kemungkinanBukti } from './bayes';
import type {
  BasisPengetahuan,
  Bukti,
  HasilInferensi,
  Mode,
  NilaiBukti,
  Variabel,
} from './types';
import type { HasilDeteksi } from '../services/deteksi';
import { ADAPTIF_ALASAN } from '../content/strings';

export interface SaranAdaptif {
  variabelId: string | null;
  alasan: string | null;
  gain: number;
}

export const AMBANG_BERHENTI_POSTERIOR = 0.9;
export const AMBANG_BERHENTI_GAIN = 0.01;

/** Entropi Shannon (bit) dari sebuah distribusi posterior. */
export function entropi(posterior: number[]): number {
  return -posterior.reduce((s, p) => s + (p > 0 ? p * Math.log2(p) : 0), 0);
}

/** Posterior per hipotesis dalam urutan kb.hipotesis (daftar hasil terurut posterior). */
function posteriorPerHipotesis(kb: BasisPengetahuan, hasil: HasilInferensi): number[] {
  return kb.hipotesis.map((h) => hasil.daftar.find((d) => d.id === h.id)?.posterior ?? 0);
}

/** Information gain variabel v: H(posterior) - E[H(posterior | v)]. Secara matematis >= 0. */
export function hitungGain(
  kb: BasisPengetahuan,
  hasil: HasilInferensi,
  v: Variabel,
): number {
  const posterior = posteriorPerHipotesis(kb, hasil);
  const h = entropi(posterior);
  const nilai: NilaiBukti[] =
    v.tipe === 'biner' ? [true, false] : v.nilai.map((n) => n.id);
  let harapan = 0;
  for (const a of nilai) {
    const k = kemungkinanBukti(v, a);
    if (!k) continue;
    const pa = posterior.reduce((s, p, i) => s + p * k.p[i], 0);
    if (pa <= 0) continue;
    const posteriorBaru = posterior.map((p, i) => (p * k.p[i]) / pa);
    harapan += pa * entropi(posteriorBaru);
  }
  // Math.max hanya memangkas derau floating-point; gain teoritis tidak pernah negatif.
  return Math.max(0, h - harapan);
}

export function pilihBerikutnya(
  kb: BasisPengetahuan,
  bukti: Bukti,
  deteksi: HasilDeteksi,
  mode: Mode,
): SaranAdaptif {
  const hasil = deteksi.hasil;
  const teratas = hasil.daftar[0];
  if (!teratas || teratas.posterior >= AMBANG_BERHENTI_POSTERIOR) {
    return { variabelId: null, alasan: null, gain: 0 };
  }
  let terbaik: Variabel | null = null;
  let gainTerbaik = 0;
  for (const v of kb.variabel) {
    if (bukti[v.id] !== undefined) continue;
    if (mode === 'awam' && v.kelompok === 'ekg') continue;
    const gain = hitungGain(kb, hasil, v);
    // Perbandingan ketat + urutan KB: seri dimenangkan variabel yang lebih dulu.
    if (gain > gainTerbaik) {
      gainTerbaik = gain;
      terbaik = v;
    }
  }
  if (!terbaik || gainTerbaik < AMBANG_BERHENTI_GAIN) {
    return { variabelId: null, alasan: null, gain: 0 };
  }
  const kedua = hasil.daftar[1];
  const alasan = ADAPTIF_ALASAN.replace('{H1}', teratas.nama).replace(
    '{H2}',
    kedua ? kedua.nama : teratas.nama,
  );
  return { variabelId: terbaik.id, alasan, gain: gainTerbaik };
}
