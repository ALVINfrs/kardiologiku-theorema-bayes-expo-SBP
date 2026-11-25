// Mesin what-if (T-302, PRD §11.4): hitung ulang infer untuk tiap nilai
// alternatif satu variabel (termasuk "tidak tahu" = hapus bukti).
// Fungsi murni; tanpa react/react-native/expo (AGENTS §5). Tidak menulis riwayat.
import { infer, kemungkinanBukti } from './bayes';
import type { BasisPengetahuan, Bukti, NilaiBukti } from './types';
import { WIZARD_TIDAK_TAHU } from '../content/strings';

export interface BarisWhatIf {
  nilai: NilaiBukti | null;
  label: string;
  top3: { id: string; posterior: number }[];
  /** Selisih (pp) posterior hipotesis top-1 AWAL: positif = ia kehilangan peluang. */
  selisihPp: number;
  peringkatBerubah: boolean;
}

export function hitungWhatIf(
  kb: BasisPengetahuan,
  bukti: Bukti,
  variabelId: string,
): BarisWhatIf[] {
  const v = kb.variabel.find((x) => x.id === variabelId);
  if (!v) throw new Error(`Variabel tidak dikenal: ${variabelId}`);
  const awal = infer(kb, bukti);
  const topAwal = awal.daftar[0];
  if (!topAwal) throw new Error('Tidak ada hipotesis');
  const alternatif: { nilai: NilaiBukti | null; label: string }[] =
    v.tipe === 'biner'
      ? [true, false].map((a) => ({ nilai: a as NilaiBukti, label: kemungkinanBukti(v, a)!.label }))
      : v.nilai.map((n) => ({ nilai: n.id as NilaiBukti, label: n.label }));
  alternatif.push({ nilai: null, label: WIZARD_TIDAK_TAHU });
  return alternatif.map(({ nilai, label }) => {
    const buktiUbah: Bukti = { ...bukti };
    if (nilai === null) delete buktiUbah[v.id];
    else buktiUbah[v.id] = nilai;
    const hasil = infer(kb, buktiUbah);
    const top3 = hasil.daftar
      .slice(0, 3)
      .map((d) => ({ id: d.id, posterior: d.posterior }));
    const posteriorTopAwal =
      hasil.daftar.find((d) => d.id === topAwal.id)?.posterior ?? 0;
    return {
      nilai,
      label,
      top3,
      selisihPp: (topAwal.posterior - posteriorTopAwal) * 100,
      peringkatBerubah: hasil.daftar[0]?.id !== topAwal.id,
    };
  });
}
