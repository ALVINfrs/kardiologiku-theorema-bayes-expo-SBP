// Target gulir kartu detail (T-434) — murni, tanpa expo/React.
// T-427 menggulir kartu ke atas layar (kartuY - 8) sehingga panggung 3D
// (320 px) hilang seluruhnya dari layar — kontrol zoom/seret tak bisa
// dipencet sampai pengguna menggulir balik (laporan Alvin 2 Des 2026).
// Sisakan PANGGUNG_TERLIHAT px panggung di atas kartu: kedua tombol zoom
// (48 + 8 + 48 + margin bawah 12 = 116 px dari bawah panggung) tetap
// terlihat + bisa dipencet, dan kartu tetap masuk layar.

// Panggung yang disisakan di atas kartu detail (px).
export const PANGGUNG_TERLIHAT = 128;

export function targetGulirKartu(kartuY: number): number {
  return Math.max(0, kartuY - 8 - PANGGUNG_TERLIHAT);
}
