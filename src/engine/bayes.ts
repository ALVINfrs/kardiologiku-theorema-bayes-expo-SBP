// Mesin inferensi Bayes (T-104, PRD §11.1).
// Port docs/reference/engine/bayes.ts (tanpa validasiBasisPengetahuan —
// validator tinggal di src/knowledge/validate.ts, T-101).
// Aturan keras AGENTS §7: bukti tak terisi dilewati; hitung di ruang log;
// EPS = 1e-6; normalisasi prior di awal.
import type {
  BasisPengetahuan,
  Bukti,
  HasilInferensi,
  LangkahBukti,
  NilaiBukti,
  Pendorong,
  Variabel,
} from './types';

const EPS = 1e-6;

export function normalisasi(xs: number[]): number[] {
  const total = xs.reduce((a, b) => a + b, 0);
  return xs.map((x) => x / total);
}

/** Ambil P(bukti | tiap hipotesis). Mengembalikan null kalau nilai tidak valid untuk variabel itu. */
export function kemungkinanBukti(
  v: Variabel,
  nilai: NilaiBukti,
): { p: number[]; label: string } | null {
  if (v.tipe === 'biner') {
    if (typeof nilai !== 'boolean') return null;
    return { p: v.pYa.map((py) => (nilai ? py : 1 - py)), label: nilai ? 'Ya' : 'Tidak' };
  }
  if (typeof nilai !== 'string') return null;
  const idx = v.nilai.findIndex((n) => n.id === nilai);
  if (idx < 0) return null;
  return { p: v.p.map((baris) => baris[idx]), label: v.nilai[idx].label };
}

/**
 * Naive Bayes multi-bukti:
 * P(H|E1..En) = P(H) * prod P(Ej|H) / sum_k [P(Hk) * prod P(Ej|Hk)]
 * Bukti yang tidak diisi dilewati (bukan dianggap "tidak").
 * Dihitung di ruang log supaya tidak underflow.
 */
export function infer(kb: BasisPengetahuan, bukti: Bukti): HasilInferensi {
  const prior = normalisasi(kb.hipotesis.map((h) => h.prior));
  const logSkor = prior.map((p) => Math.log(p));
  const langkah: LangkahBukti[] = [];

  for (const v of kb.variabel) {
    const nilai = bukti[v.id];
    if (nilai === undefined) continue;
    const k = kemungkinanBukti(v, nilai);
    if (!k) continue;
    k.p.forEach((p, i) => {
      logSkor[i] += Math.log(Math.max(p, EPS));
    });
    langkah.push({
      variabelId: v.id,
      pertanyaan: v.pertanyaan,
      nilaiLabel: k.label,
      kemungkinan: k.p,
    });
  }

  const maks = Math.max(...logSkor);
  const relatif = logSkor.map((l) => Math.exp(l - maks));
  const totalRelatif = relatif.reduce((a, b) => a + b, 0);
  const skor = logSkor.map((l) => Math.exp(l));
  const penyebut = skor.reduce((a, b) => a + b, 0);

  const daftar = kb.hipotesis
    .map((h, i) => ({
      id: h.id,
      nama: h.nama,
      prior: prior[i],
      skor: skor[i],
      posterior: relatif[i] / totalRelatif,
    }))
    .sort((a, b) => b.posterior - a.posterior);

  return { daftar, langkah, penyebut };
}

/** Bukti mana yang paling menguatkan hipotesis `topId` dibanding `lawanId` (rasio likelihood). */
export function pendorong(
  hasil: HasilInferensi,
  kb: BasisPengetahuan,
  topId: string,
  lawanId: string,
): Pendorong[] {
  const iTop = kb.hipotesis.findIndex((h) => h.id === topId);
  const iLawan = kb.hipotesis.findIndex((h) => h.id === lawanId);
  return hasil.langkah
    .map((l) => {
      const pTop = l.kemungkinan[iTop];
      const pLawan = l.kemungkinan[iLawan];
      return {
        variabelId: l.variabelId,
        pertanyaan: l.pertanyaan,
        nilaiLabel: l.nilaiLabel,
        pTop,
        pLawan,
        rasio: Math.max(pTop, EPS) / Math.max(pLawan, EPS),
      };
    })
    .sort((a, b) => Math.log(b.rasio) - Math.log(a.rasio));
}
