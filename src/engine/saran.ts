// Saran tindakan di Hasil (T-307, DEC-52) — pemetaan deterministik dari
// keparahan hipotesis teratas + red flag (tanpa angka klinis baru).
// Ringkas kenapa memakai pendorong() yang sudah ada (T-110) — 2 teratas,
// bukan hitungan baru. Pengingat obat SELALU umum (tanpa nama/jenis obat).
// Param `deteksi` bertipe struktural { hasil, flags } (= HasilDeteksi) agar
// engine tidak mengimpor services (hindari impor sirkular).
import { pendorong } from './bayes';
import type { BasisPengetahuan, HasilInferensi, RedFlag } from './types';
import {
  SARAN_DARURAT_ISI,
  SARAN_DARURAT_JUDUL,
  SARAN_PENGINGAT_OBAT,
  SARAN_RENDAH_ISI,
  SARAN_RENDAH_JUDUL,
  SARAN_SEDANG_ISI,
  SARAN_SEDANG_JUDUL,
  SARAN_TINGGI_ISI,
  SARAN_TINGGI_JUDUL,
} from '../content/strings';

export type TingkatSaran = 'darurat' | 'tinggi' | 'sedang' | 'rendah';

export interface SaranTindakan {
  tingkat: TingkatSaran;
  judul: string;
  isi: string;
  teleponDarurat: boolean;
  pengingatObat: string;
  kenapa: { variabelId: string; pertanyaan: string; nilaiLabel: string }[];
}

const PETA_SARAN: Record<TingkatSaran, { judul: string; isi: string }> = {
  darurat: { judul: SARAN_DARURAT_JUDUL, isi: SARAN_DARURAT_ISI },
  tinggi: { judul: SARAN_TINGGI_JUDUL, isi: SARAN_TINGGI_ISI },
  sedang: { judul: SARAN_SEDANG_JUDUL, isi: SARAN_SEDANG_ISI },
  rendah: { judul: SARAN_RENDAH_JUDUL, isi: SARAN_RENDAH_ISI },
};

export function saranUntuk(
  kb: BasisPengetahuan,
  deteksi: { hasil: HasilInferensi; flags: RedFlag[] },
): SaranTindakan {
  const daftar = deteksi.hasil.daftar;
  const teratas = daftar[0];
  const kedua = daftar[1];
  const hip = teratas ? kb.hipotesis.find((h) => h.id === teratas.id) : undefined;
  const keparahan = hip?.keparahan ?? 'rendah';
  const adaDarurat = deteksi.flags.some((f) => f.tingkat === 'darurat');
  const adaSegera = deteksi.flags.some((f) => f.tingkat === 'segera');

  // Red flag menaikkan tingkat: darurat ⇒ darurat; segera ⇒ minimal tinggi.
  let tingkat: TingkatSaran;
  if (keparahan === 'darurat' || adaDarurat) tingkat = 'darurat';
  else if (keparahan === 'tinggi' || adaSegera) tingkat = 'tinggi';
  else if (keparahan === 'sedang') tingkat = 'sedang';
  else tingkat = 'rendah';

  // Ringkas kenapa: 2 pendorong teratas (pendorong() T-110).
  const kenapa =
    teratas && kedua
      ? pendorong(deteksi.hasil, kb, teratas.id, kedua.id)
          .slice(0, 2)
          .map((p) => ({
            variabelId: p.variabelId,
            pertanyaan: p.pertanyaan,
            nilaiLabel: p.nilaiLabel,
          }))
      : [];

  const peta = PETA_SARAN[tingkat];
  return {
    tingkat,
    judul: peta.judul,
    isi: peta.isi,
    teleponDarurat: tingkat === 'darurat',
    pengingatObat: SARAN_PENGINGAT_OBAT,
    kenapa,
  };
}
