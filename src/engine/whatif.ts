// Mesin what-if (T-302, PRD §11.4): hitung ulang infer untuk tiap nilai
// alternatif satu variabel (termasuk "tidak tahu" = hapus bukti).
// Fungsi murni; tanpa react/react-native/expo (AGENTS §5). Tidak menulis riwayat.
// T-312: tiap baris membawa narasi (kalimat dari angka infer) + helper
// palingBerpengaruh (baris dengan |selisihPp| terbesar).
import { infer, kemungkinanBukti } from './bayes';
import type { BasisPengetahuan, Bukti, NilaiBukti } from './types';
import {
  WHATIF_NARASI_BERUBAH,
  WHATIF_NARASI_SAMA,
  WIZARD_TIDAK_TAHU,
} from '../content/strings';
import { formatPersenAngka } from '../lib/format';

export interface BarisWhatIf {
  nilai: NilaiBukti | null;
  label: string;
  top3: { id: string; posterior: number }[];
  /** Selisih (pp) posterior hipotesis top-1 AWAL: positif = ia kehilangan peluang. */
  selisihPp: number;
  peringkatBerubah: boolean;
  /** Kalimat penjelasan dari angka infer (T-312). */
  narasi: string;
}

function isiTemplate(template: string, nilai: Record<string, string>): string {
  let hasil = template;
  for (const [kunci, v] of Object.entries(nilai)) {
    hasil = hasil.replace(`{${kunci}}`, v);
  }
  return hasil;
}

/**
 * Baris dengan |selisihPp| terbesar — perubahan yang paling mengubah hasil.
 * Seri ⇒ baris pertama; baris kosong ⇒ null.
 */
export function palingBerpengaruh(baris: BarisWhatIf[]): BarisWhatIf | null {
  let terbaik: BarisWhatIf | null = null;
  for (const b of baris) {
    if (!terbaik || Math.abs(b.selisihPp) > Math.abs(terbaik.selisihPp)) {
      terbaik = b;
    }
  }
  return terbaik;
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
    const selisihPp = (topAwal.posterior - posteriorTopAwal) * 100;
    const peringkatBerubah = hasil.daftar[0]?.id !== topAwal.id;
    // Narasi (T-312): kalimat dari angka infer — top-1 baru vs top-1 awal.
    let narasi: string;
    if (!peringkatBerubah) {
      narasi = isiTemplate(WHATIF_NARASI_SAMA, {
        pertanyaan: v.pertanyaan,
        label,
        topAwal: topAwal.nama,
        x: formatPersenAngka(topAwal.posterior * 100),
        y: formatPersenAngka(posteriorTopAwal * 100),
      });
    } else {
      const topBaru = hasil.daftar[0];
      if (!topBaru) throw new Error('Tidak ada hipotesis');
      const x = awal.daftar.find((d) => d.id === topBaru.id)?.posterior ?? 0;
      const y = topBaru.posterior;
      const efek =
        selisihPp > 0 ? 'menurunkan' : selisihPp < 0 ? 'menaikkan' : 'tidak mengubah';
      narasi = isiTemplate(WHATIF_NARASI_BERUBAH, {
        pertanyaan: v.pertanyaan,
        label,
        topBaru: topBaru.nama,
        arah: y > x ? 'naik' : 'turun',
        x: formatPersenAngka(x * 100),
        y: formatPersenAngka(y * 100),
        z: formatPersenAngka(Math.abs(y - x) * 100),
        efek,
        topAwal: topAwal.nama,
      });
    }
    return {
      nilai,
      label,
      top3,
      selisihPp,
      peringkatBerubah,
      narasi,
    };
  });
}
