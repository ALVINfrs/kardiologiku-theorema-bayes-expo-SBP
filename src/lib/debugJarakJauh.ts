// Deteksi Debug Remote JS (T-432) — modul murni, tanpa import RN/expo.
// Saat Debug Remote JS aktif, JavaScript jalan di Chrome, bukan di Hermes:
// `global.HermesInternal` tidak ada, dan expo-gl tidak bisa membuat konteks
// GL ("GL is currently not available" — redbox di HP Alvin 2 Des 2026).
// HeartView memakai ini untuk menampilkan pesan ramah + tampilan 2D,
// tanpa pernah me-mount GLView. `dev` = global __DEV__ (di production
// remote debugging tidak ada, dan gate ini mencegah positif-palsu bila
// suatu build production memakai mesin JS selain Hermes).
export interface GlobalMesinJs {
  HermesInternal?: unknown;
}

export function debugJarakJauhAktif(globalObj: GlobalMesinJs, dev: boolean): boolean {
  return dev && globalObj.HermesInternal === undefined;
}
