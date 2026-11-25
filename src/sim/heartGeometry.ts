// Data geometri jantung (PRD Lampiran E.2/E.3) — data murni, TANPA three.
// Koordinat verbatim; tes volume (norma < 1,12) lolos tanpa penyetelan.

export type Titik3 = [number, number, number];

export type BagianJantung = 'ventricle_l' | 'ventricle_r' | 'atrium_r' | 'atrium_l';

export interface BagianGeometri {
  posisi: Titik3;
  skala: Titik3;
  rotZ: number;
  segmen: [number, number]; // SphereGeometry(1, seg, seg)
}

export const BAGIAN: Record<BagianJantung, BagianGeometri> = {
  ventricle_l: {
    posisi: [0.3, -0.47, -0.05],
    skala: [0.62, 0.88, 0.56],
    rotZ: 0.45,
    segmen: [28, 20],
  },
  ventricle_r: {
    posisi: [-0.3, -0.4, 0.22],
    skala: [0.5, 0.72, 0.42],
    rotZ: 0.15,
    segmen: [28, 20],
  },
  atrium_r: {
    posisi: [-0.6, 0.48, 0.05],
    skala: [0.48, 0.46, 0.38],
    rotZ: 0,
    segmen: [24, 18],
  },
  atrium_l: {
    posisi: [0.36, 0.58, -0.22],
    skala: [0.4, 0.34, 0.34],
    rotZ: -0.2,
    segmen: [24, 18],
  },
};

export interface PembuluhGeometri {
  titik: Titik3[];
  radius: number;
}

// Pembuluh dekoratif statis (E.2), warna vesselArt/vesselVen di T-404/T-405.
export const PEMBULUH: Record<string, PembuluhGeometri> = {
  vessel_aorta: {
    titik: [
      [0.05, 0.3, 0],
      [0.1, 0.8, 0],
      [0.3, 1.2, -0.05],
      [0.65, 1.15, -0.15],
      [0.8, 0.65, -0.25],
    ],
    radius: 0.16,
  },
  vessel_pulmonal: {
    titik: [
      [-0.05, 0.25, 0.4],
      [-0.1, 0.7, 0.45],
      [-0.45, 1, 0.3],
    ],
    radius: 0.13,
  },
  vessel_vcs: {
    titik: [
      [-0.66, 0.84, 0.08],
      [-0.64, 1.3, 0.06],
      [-0.62, 1.6, 0.05],
    ],
    radius: 0.11,
  },
  vessel_vci: {
    titik: [
      [-0.72, 0.1, 0.05],
      [-0.74, -0.55, 0.05],
      [-0.74, -1, 0.05],
    ],
    radius: 0.11,
  },
};

export const NODE_SA: Titik3 = [-0.66, 0.84, 0.08];
export const NODE_AV: Titik3 = [-0.22, 0.18, 0.03];
export const FOKUS_EKTOPIK: Titik3 = [0.45, -0.67, 0.1];

export type JalurId =
  | 'internodal'
  | 'bachmann'
  | 'bundle_his'
  | 'bb_r'
  | 'bb_l'
  | 'purkinje_r'
  | 'purkinje_l'
  | 'accessory_kent';

export interface JalurKonduksi {
  id: JalurId;
  titik: Titik3[];
  radius: number;
}

// titik purkinje: [akar (= ujung bb sejalur), ujung cabang 1..5] — BUKAN
// polyline, melainkan 5 cabang dari akar (gambar: 5 segmen akar→ujung).
export const JALUR: JalurKonduksi[] = [
  {
    id: 'internodal',
    titik: [NODE_SA, [-0.64, 0.58, 0.1], [-0.5, 0.36, 0.08], [-0.34, 0.24, 0.05], NODE_AV],
    radius: 0.025,
  },
  {
    id: 'bachmann',
    titik: [NODE_SA, [-0.3, 0.86, 0.02], [0.12, 0.82, -0.14], [0.4, 0.62, -0.2]],
    radius: 0.02,
  },
  {
    id: 'bundle_his',
    titik: [NODE_AV, [-0.14, 0.04, 0.04], [-0.08, -0.08, 0.05]],
    radius: 0.035,
  },
  {
    id: 'bb_r',
    titik: [
      [-0.08, -0.08, 0.05],
      [-0.16, -0.45, 0.12],
      [-0.3, -0.85, 0.2],
    ],
    radius: 0.03,
  },
  {
    id: 'bb_l',
    titik: [
      [-0.08, -0.08, 0.05],
      [0.08, -0.5, 0.02],
      [0.4, -1, -0.02],
    ],
    radius: 0.03,
  },
  {
    id: 'purkinje_r',
    titik: [
      [-0.3, -0.85, 0.2],
      [-0.55, -0.67, 0.35],
      [-0.45, -0.42, 0.5],
      [-0.1, -0.52, 0.5],
      [-0.5, -0.32, 0.15],
      [-0.2, -1.05, 0.15],
    ],
    radius: 0.012,
  },
  {
    id: 'purkinje_l',
    titik: [
      [0.4, -1, -0.02],
      [0.75, -0.67, 0.1],
      [0.8, -0.32, 0.05],
      [0.55, -0.17, -0.3],
      [0.6, -0.72, -0.35],
      [0.2, -0.32, -0.3],
    ],
    radius: 0.012,
  },
  {
    id: 'accessory_kent',
    titik: [
      [0.55, 0.22, 0.08],
      [0.7, 0.08, 0.12],
      [0.8, -0.1, 0.1],
    ],
    radius: 0.025,
  },
];

// Tes volume (E.3): norma |S⁻¹ · Rz(−θ) · (p − c)| untuk bagian b.
export function normDalamVolume(p: Titik3, b: BagianJantung): number {
  const { posisi: c, skala: s, rotZ: th } = BAGIAN[b];
  const dx = p[0] - c[0];
  const dy = p[1] - c[1];
  const dz = p[2] - c[2];
  const x = Math.cos(th) * dx + Math.sin(th) * dy;
  const y = -Math.sin(th) * dx + Math.cos(th) * dy;
  return Math.sqrt((x / s[0]) ** 2 + (y / s[1]) ** 2 + (dz / s[2]) ** 2);
}

// Loop AVRT (E.3): node_av → bundle_his → bb_l (sampai (0.08,−0.50,0.02))
// → penghubung → ujung bawah Kent → Kent arah balik → penghubung → node_av.
// Harus tertutup mulus (awal = akhir = NODE_AV).
export const LOOP_AVRT: Titik3[] = [
  NODE_AV,
  [-0.14, 0.04, 0.04],
  [-0.08, -0.08, 0.05],
  [0.08, -0.5, 0.02],
  [0.4, -0.35, 0.05],
  [0.8, -0.1, 0.1],
  [0.55, 0.22, 0.08],
  [0.4, 0.45, -0.1],
  [0.1, 0.3, 0],
  NODE_AV,
];

// Loop flutter (E.3): elips di permukaan depan atrium_r.
export const LOOP_FLUTTER_Z = 0.32;
export function titikLoopFlutter(fase: number): Titik3 {
  return [-0.6 + 0.34 * Math.cos(fase), 0.48 + 0.34 * Math.sin(fase), LOOP_FLUTTER_Z];
}
