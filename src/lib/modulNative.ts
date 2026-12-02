// B22: pemuat malas modul native Expo — dynamic import di try/catch;
// bila modulnya hilang di Expo Go HP, import menolak dan pemanggil
// mendapat null + warn, bukan redbox saat startup (crash ExpoCrypto
// 2 Des 21:26 WIB). Dipakai semua pemakaian modul native yang tadinya
// import statis, kecuali expo-font (lihat DEC-80).
export async function muatModul<T>(
  nama: string,
  importir: () => Promise<T>,
): Promise<T | null> {
  try {
    return await importir();
  } catch (e) {
    console.warn(
      `[modul] ${nama} tidak tersedia — fitur terkait nonaktif:`,
      e instanceof Error ? e.message : String(e),
    );
    return null;
  }
}
