// Registry ilustrasi kode (T-510, Lampiran F.5): ilustrasiId → komponen.
// 17 id: il_konduksi, il_gelombang_pqrst, il_ekg_<irama> × 12,
// il_bpm_kategori, il_bayes_alur, il_nadi_cara. Gambar berlisensi (0
// dipakai saat ini, DEC-29) tidak masuk registry ini — masuk
// `gambar_aset` + `docs/ATTRIBUTION.md` bila ada.
import type { ComponentType } from 'react';
import { IRAMA } from '../../../sim/rhythms';
import { IlKonduksi } from './IlKonduksi';
import { IlGelombangPqrst } from './IlGelombangPqrst';
import { IlBpmKategori } from './IlBpmKategori';
import { IlBayesAlur } from './IlBayesAlur';
import { IlNadiCara } from './IlNadiCara';
import { buatIlEkg } from './IlEkg';
import { Miniatur } from './Miniatur';

export const ILUSTRASI: Record<string, ComponentType> = {
  il_konduksi: IlKonduksi,
  il_gelombang_pqrst: IlGelombangPqrst,
  il_bpm_kategori: IlBpmKategori,
  il_bayes_alur: IlBayesAlur,
  il_nadi_cara: IlNadiCara,
  ...Object.fromEntries(IRAMA.map((s) => [`il_ekg_${s.id}`, buatIlEkg(s.id)])),
};

/** Render ilustrasi berdasarkan id; id tak dikenal ⇒ null (bukan crash).
 * `mini` = varian thumbnail 64×64 (R3-12) — untuk kotak kecil; varian
 * penuh di kotak kecil hanya menampilkan pojok kiri-atasnya (crop). */
export function Ilustrasi({ id, mini = false }: { id: string; mini?: boolean }) {
  const Komponen = ILUSTRASI[id];
  if (!Komponen) {
    console.warn(`[ilustrasi] id tak dikenal: ${id}`);
    return null;
  }
  if (mini) return <Miniatur id={id} />;
  return <Komponen />;
}
