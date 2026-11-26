// Renderer Pahatan prosedural (T-421, DEC-17 + mockup setView proc) — data
// murni, TANPA three. Opacity mode + set label + pusat penanda, semuanya
// dari E.2 (heartGeometry.ts) dan LABEL_SETS mockup (index.html:1725).

import { BAGIAN, PEMBULUH } from './heartGeometry';
import type { Titik3 } from './heartGeometry';
import type { ModeTampilan } from '../content/infoBagian';

export type SumberJantung = 'glb' | 'pahatan';

// Mockup proc setView (index.html:2062): muscleMat.opacity realistis 1 /
// katup 0,45 / konduksi 0,15.
export function opacityPahatanBilik(tembusPandang: boolean, potongan: boolean): number {
  if (potongan) return 0.45;
  if (tembusPandang) return 0.15;
  return 1;
}

// Mockup proc setView (index.html:2070): extFadeMats ghost ? 0,22 : 1
// (lemak 0,15/0,98 — app E.2 tidak punya lemak, jadi satu angka).
export function opacityPahatanPembuluh(tembusPandang: boolean, potongan: boolean): number {
  if (tembusPandang || potongan) return 0.22;
  return 1;
}

export interface LabelPahatan {
  id: string;
  teks: string;
  posisi: Titik3;
}

// Mockup LABEL_SETS (index.html:1725-1752) + LABEL_PID (1755-1766) — teks
// dan posisi verbatim; id = kunci INFO_BAGIAN.
export const LABEL_PAHATAN: Record<ModeTampilan, LabelPahatan[]> = {
  realistis: [
    { id: 'aorta', teks: 'Aorta', posisi: [0.1, 1.62, -0.12] },
    { id: 'cabang_aorta', teks: 'Cabang lengkung aorta', posisi: [-0.16, 2.0, -0.14] },
    { id: 'arteri_pulmonal', teks: 'Arteri pulmonal', posisi: [-0.58, 1.22, 0.18] },
    { id: 'vena_kava_sup', teks: 'Vena kava superior', posisi: [-0.58, 1.8, 0.04] },
    { id: 'atrium_kanan', teks: 'Atrium kanan', posisi: [-0.92, 0.42, 0.12] },
    { id: 'ventrikel_kanan', teks: 'Ventrikel kanan', posisi: [-0.64, -0.28, 0.46] },
    { id: 'ventrikel_kiri', teks: 'Ventrikel kiri', posisi: [0.62, -0.5, 0.16] },
    { id: 'apeks', teks: 'Apeks', posisi: [0.4, -1.2, 0.08] },
    { id: 'koroner_lad', teks: 'A. koroner (LAD)', posisi: [0.02, 0.1, 0.95] },
  ],
  konduksi: [
    { id: 'nodus_sa', teks: 'Nodus SA', posisi: [-0.66, 0.98, 0.08] },
    { id: 'nodus_av', teks: 'Nodus AV', posisi: [-0.22, 0.3, 0.03] },
    { id: 'his', teks: 'Berkas His', posisi: [-0.11, 0.02, 0.05] },
    { id: 'purkinje', teks: 'Purkinje', posisi: [0.52, -1.02, -0.02] },
    { id: 'atrium_kanan', teks: 'Atrium kanan', posisi: [-0.95, 0.62, 0.05] },
    { id: 'atrium_kiri', teks: 'Atrium kiri', posisi: [0.55, 0.78, -0.22] },
    { id: 'ventrikel_kiri', teks: 'Ventrikel kiri', posisi: [0.72, -0.75, -0.05] },
    { id: 'ventrikel_kanan', teks: 'Ventrikel kanan', posisi: [-0.62, -0.62, 0.3] },
    { id: 'aorta', teks: 'Aorta', posisi: [0.42, 1.32, -0.1] },
    { id: 'kent', teks: 'Jalur Kent', posisi: [0.86, 0.1, 0.12] },
  ],
  katup: [
    { id: 'katup_aorta', teks: 'Katup aorta', posisi: [0.09, 0.7, 0.02] },
    { id: 'katup_pulmonal', teks: 'Katup pulmonal', posisi: [-0.23, 0.7, 0.27] },
    { id: 'katup_mitral', teks: 'Katup mitral', posisi: [0.28, 0.18, -0.12] },
    { id: 'katup_trikuspid', teks: 'Katup trikuspid', posisi: [-0.34, 0.16, 0.14] },
    { id: 'septum', teks: 'Septum', posisi: [0.02, -0.28, 0.1] },
    { id: 'dinding_lv', teks: 'Dinding ventrikel kiri (paling tebal)', posisi: [0.3, -0.47, 0.48] },
    { id: 'dinding_rv', teks: 'Dinding ventrikel kanan (tipis)', posisi: [-0.3, -0.4, 0.62] },
    { id: 'otot_papilaris', teks: 'Otot papilaris', posisi: [0.48, -0.86, -0.02] },
    { id: 'ventrikel_kiri', teks: 'Rongga ventrikel kiri', posisi: [0.58, -0.62, -0.05] },
  ],
};

// Pusat penanda emas bagian terpilih (frame E.3 — grup putar menambah
// offset y 0,3, sama seperti jalur konduksi). Urutan: BAGIAN E.2 →
// titik tengah PEMBULUH → posisi LABEL_PAHATAN → null.
export function pusatPahatan(id: string): Titik3 | null {
  const bilik = BAGIAN[id as keyof typeof BAGIAN];
  if (bilik) return bilik.posisi;
  const pembuluh = PEMBULUH[id];
  if (pembuluh) return pembuluh.titik[Math.floor(pembuluh.titik.length / 2)];
  for (const mode of ['realistis', 'konduksi', 'katup'] as const) {
    const label = LABEL_PAHATAN[mode].find((l) => l.id === id);
    if (label) return label.posisi;
  }
  return null;
}
