// Ruang bawah untuk ScrollView di layar yang bisa dijangkau dari tab:
// tinggi tab bar (~50–60dp) + safe area. B3 — tanpa ini konten paling
// bawah ketutup tab bar dan tidak bisa digulir ke atasnya (Android:
// padding di ScrollView sendiri tidak menambah area gulir).
export const RUANG_TAB_BAWAH = 96;

export type TemaMode = 'light' | 'dark';

// Warna tanda vektor gelap — dari docs/assets/logo/kardiologiku-mark-dark.svg
// (bukan token tema light/dark; dipakai saat varian="gelap").
export const WARNA_TANDA_GELAP = {
  jantung: '#FF6B81',
  jejak: '#E8EDF4',
} as const;

// Warna chip label 3D — dari .hlabel mockup web (bukan token tema light/dark;
// chip selalu gelap di atas panggung 3D yang juga selalu gelap).
export const WARNA_LABEL_CHIP = {
  latar: 'rgba(24,12,16,0.78)',
  garis: 'rgba(255,233,228,0.30)',
  teks: '#FFE9E4',
  // T-427: garis penunjuk label (mockup leaderSvg: rgba(255,224,190,.55)).
  penunjuk: 'rgba(255,224,190,0.55)',
} as const;

// Warna gradasi panggung 3D — dari .heart-stage mockup web (bukan token
// tema light/dark; panggung selalu gelap di kedua tema). Urutan:
// tengah (0%), tengah-gelap (58%), tepi (100%). Dipakai
// src/sim/gradasiPanggung.ts (tekstur latar) — satu-satunya sumber
// hex gradasi (DESIGN §3: hex hanya di theme.ts).
export const WARNA_GRADASI_PANGGUNG = [
  '#4A2A30',
  '#2A171C',
  '#1B0F13',
] as const;

export interface TokenWarna {
  paper: string;
  gridSmall: string;
  gridBold: string;
  surface: string;
  line: string;
  ink: string;
  inkMuted: string;
  trace: string;
  traceSoft: string;
  ok: string;
  okBg: string;
  warn: string;
  warnBg: string;
  high: string;
  highBg: string;
  danger: string;
  dangerBg: string;
  info: string;
  infoBg: string;
  conductionIdle: string; // DESIGN §9 — jalur konduksi diam (terang/gelap)
  panggung: string; // T-426 — latar panggung 3D (pusat gradien .heart-stage mockup)
}

export const tema: Record<TemaMode, TokenWarna> = {
  light: {
    paper: '#FBF1EE',
    gridSmall: '#F0D5CF',
    gridBold: '#E4B7AE',
    surface: '#FFFFFF',
    line: '#EBCFC9',
    ink: '#1D2A3A',
    inkMuted: '#5B6676',
    trace: '#B3122F',
    traceSoft: '#FBE3E3',
    ok: '#0F766E',
    okBg: '#DDF3EF',
    warn: '#8A5A00',
    warnBg: '#FDF2D0',
    high: '#B45309',
    highBg: '#FDE7D6',
    danger: '#9B1C1C',
    dangerBg: '#FDE8E8',
    info: '#1D4E89',
    infoBg: '#E3EEFB',
    conductionIdle: '#D9C7BF',
    // T-426: pusat gradien .heart-stage mockup — nilai T-414 terlalu
    // gelap sehingga jantung merah gelap tak terbaca di panggung.
    panggung: '#4A2A30',
  },
  dark: {
    paper: '#141A22',
    gridSmall: '#1B232D',
    gridBold: '#232D3A',
    surface: '#1E2530',
    line: '#2C3644',
    ink: '#E8EDF4',
    inkMuted: '#9AA6B8',
    trace: '#FF6B81',
    // Latar *Bg dark = warna terkait pada opasitas 16% di atas surface
    // (DESIGN §3.2), dihitung sekali di sini agar nilainya tetap.
    traceSoft: '#42303D',
    ok: '#34D399',
    okBg: '#224141',
    warn: '#FBBF24',
    warnBg: '#413E2E',
    high: '#FB923C',
    highBg: '#413632',
    danger: '#F87171',
    dangerBg: '#41313A',
    info: '#7FB2F0',
    infoBg: '#2E3C4F',
    conductionIdle: '#566275',
    // T-426: sama dengan light — panggung 3D satu warna.
    panggung: '#4A2A30',
  },
};

export interface WarnaSimulasi {
  heartRest: string;
  heartActive: string;
  impulse: string;
  nodeGlow: string;
  accessory: string;
  ectopic: string;
  vesselArt: string; // DESIGN §9 — pembuluh arteri
  vesselVen: string; // DESIGN §9 — pembuluh vena
  vesselCor: string; // koroner merah gelap (palet mockup, T-405)
  jalurRedup: string; // T-414 — tube konduksi diam (idleCol mockup)
  jalurAktif: string; // T-414 — jalur emas overlay (PATH_COL mockup)
  simpulEmas: string; // T-414 — simpul emas overlay (mockup)
  impulsTerang: string; // T-414 — bola impuls overlay (mockup)
  // T-420: warna legenda mockup `.legend` (verbatim).
  miokardium: string; // #9C3B32
  koroner: string; // #C23B2E
  lemak: string; // #E7CD96 lemak epikardium
  katup: string; // #EBC9B8 katup & otot papilaris
  terpilih: string; // #FFD166 bagian terpilih
  // T-426: fill + rim light mockup (key/fill/rim) — jantung merah gelap
  // butuh cahaya dari tiga arah agar terbaca di panggung gelap.
  cahayaIsi: string;
  cahayaTepi: string;
  // T-431: ambient light mockup (0xffe9e2) — ambient putih 0.7 membuat
  // merah GLB pucat; mockup pakai 0.5 hangat.
  cahayaSekitar: string;
}

export const warnaSimulasi: WarnaSimulasi = {
  heartRest: '#C96A6A',
  heartActive: '#FFD7B0',
  impulse: '#FFE08A',
  nodeGlow: '#FFC857',
  accessory: '#7DD3FC',
  ectopic: '#C4B5FD',
  // T-414: pembuluh mengikuti VESSEL_MATS mockup.
  vesselArt: '#B03A2E',
  vesselVen: '#3E6391',
  vesselCor: '#7E2A20',
  jalurRedup: '#C9AFA6',
  jalurAktif: '#FFC21F',
  simpulEmas: '#FFD94D',
  impulsTerang: '#FFF3B0',
  // T-420: warna legenda mockup `.legend` (verbatim).
  miokardium: '#9C3B32',
  koroner: '#C23B2E',
  lemak: '#E7CD96',
  katup: '#EBC9B8',
  terpilih: '#FFD166',
  // T-426: fill + rim light mockup (0xffd9c4 / 0xff9d8a).
  cahayaIsi: '#FFD9C4',
  cahayaTepi: '#FF9D8A',
  // T-431: ambient light mockup (0xffe9e2, intensitas 0.5).
  cahayaSekitar: '#FFE9E2',
};

export type Keparahan = 'rendah' | 'sedang' | 'tinggi' | 'darurat';

export type NamaIkonKeparahan =
  'CircleCheck' | 'CircleAlert' | 'TriangleAlert' | 'Siren';

export interface InfoKeparahan {
  warna: 'ok' | 'warn' | 'high' | 'danger';
  latar: 'okBg' | 'warnBg' | 'highBg' | 'dangerBg';
  ikon: NamaIkonKeparahan;
  label: string;
}

export const petaKeparahan: Record<Keparahan, InfoKeparahan> = {
  rendah: {
    warna: 'ok',
    latar: 'okBg',
    ikon: 'CircleCheck',
    label: 'Risiko rendah',
  },
  sedang: {
    warna: 'warn',
    latar: 'warnBg',
    ikon: 'CircleAlert',
    label: 'Perlu perhatian',
  },
  tinggi: {
    warna: 'high',
    latar: 'highBg',
    ikon: 'TriangleAlert',
    label: 'Perlu diperiksa',
  },
  darurat: {
    warna: 'danger',
    latar: 'dangerBg',
    ikon: 'Siren',
    label: 'Darurat',
  },
};
