// T-106: DeteksiService — infer Bayes + red flag, memoized per bukti.
// Kunci cache = JSON.stringify(bukti); bukti ≤ 24 kunci, urutan kunci stabil
// karena setBukti membangun objek baru dari state yang sama.
import { infer } from '../engine/bayes';
import { evaluasiRedFlag } from '../engine/redflag';
import type { Bukti, HasilInferensi, RedFlag } from '../engine/types';
import { KB } from '../knowledge/seed';

export interface HasilDeteksi {
  hasil: HasilInferensi;
  flags: RedFlag[];
}

const cache = new Map<string, HasilDeteksi>();

export const DeteksiService = {
  hitung(bukti: Bukti): HasilDeteksi {
    const kunci = JSON.stringify(bukti);
    const ada = cache.get(kunci);
    if (ada) return ada;
    const hasil = infer(KB, bukti);
    const r: HasilDeteksi = { hasil, flags: evaluasiRedFlag(KB, bukti, hasil) };
    cache.set(kunci, r);
    return r;
  },
};
