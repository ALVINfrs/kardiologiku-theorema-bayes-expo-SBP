// Pembangkit kasus pasien virtual (T-505, PRD §11.6).
// Murni (tanpa react-native): H* ~ kategorikal(prior); 6–10 variabel;
// nilai ~ P(nilai | H*); opsi = kunci + 3 distraktor posterior terbesar.
// UI digabung ke layar Kuis di T-513 (task ini mesin saja).
import type { BasisPengetahuan, Bukti, Mode, NilaiBukti, Variabel } from './types';
import { infer } from './bayes';
import type { Rng } from '../lib/rng';

export interface KasusPasien {
  bukti: Bukti;
  opsi: string[];
  kunci: string;
  pembanding: string;
  ambigu: boolean;
}

/** Sampel satu indeks dari distribusi kategorikal berbobot. */
function pilihKategorikal(rng: Rng, bobot: number[]): number {
  const total = bobot.reduce((a, b) => a + b, 0);
  let x = rng() * total;
  for (let i = 0; i < bobot.length; i++) {
    x -= bobot[i];
    if (x <= 0) return i;
  }
  return bobot.length - 1;
}

/** Acak urutan (Fisher–Yates) tanpa mengubah daftar asal. */
function acakUrutan<T>(rng: Rng, daftar: T[]): T[] {
  const salin = [...daftar];
  for (let i = salin.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [salin[i], salin[j]] = [salin[j], salin[i]];
  }
  return salin;
}

/** Sampel satu nilai variabel dari P(nilai | hipotesis ke-i). */
function nilaiDariVariabel(v: Variabel, idxHipotesis: number, rng: Rng): NilaiBukti {
  if (v.tipe === 'biner') {
    return rng() < v.pYa[idxHipotesis];
  }
  const baris = v.p[idxHipotesis];
  return v.nilai[pilihKategorikal(rng, baris)].id;
}

export function buatKasus(kb: BasisPengetahuan, rng: Rng, mode: Mode): KasusPasien {
  const idxKunci = pilihKategorikal(
    rng,
    kb.hipotesis.map((h) => h.prior),
  );
  const kunci = kb.hipotesis[idxKunci].id;

  const kolam =
    mode === 'awam' ? kb.variabel.filter((v) => v.kelompok !== 'ekg') : kb.variabel;
  const jumlah = 6 + Math.floor(rng() * 5); // 6–10
  const terpilih = acakUrutan(rng, kolam).slice(0, jumlah);

  const bukti: Bukti = {};
  for (const v of terpilih) {
    bukti[v.id] = nilaiDariVariabel(v, idxKunci, rng);
  }

  const hasil = infer(kb, bukti);
  const distraktor = hasil.daftar
    .filter((d) => d.id !== kunci)
    .slice(0, 3)
    .map((d) => d.id);
  const opsi = acakUrutan(rng, [kunci, ...distraktor]);
  const pembanding = hasil.daftar[0].id;

  return { bukti, opsi, kunci, pembanding, ambigu: pembanding !== kunci };
}
