// B20: log waktu ketuk → respons (diukur di HP lewat log Metro).
// Panggil mulaiKetuk() di awal handler ketuk, catatKetuk() tepat sesudah
// setState umpan balik (spinner/kunci/navigasi) — selisihnya = waktu yang
// dirasakan pengguna sebelum layar merespons. Murni (tanpa impor RN/expo)
// supaya bisa dites di Node.
export function mulaiKetuk(): number {
  return Date.now();
}

export function catatKetuk(label: string, mulai: number): void {
  console.log(`[ketuk] ${label} ${Date.now() - mulai} mdtk`);
}
