// Batas waktu muat DB (B13, DEC-73): janji yang menggantung tidak boleh
// membekukan layar — pemanggil jatuh ke fallback modul kode.
// Murni (tanpa impor RN/expo) supaya bisa dites di Node.
export const BATAS_MUAT_MS = 5000;

/** Balapan janji melawan penghitung waktu; menolak 'batas-waktu' bila habis. */
export function denganBatasWaktu<T>(janji: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((selesai, tolak) => {
    const penghitung = setTimeout(() => {
      tolak(new Error('batas-waktu'));
    }, ms);
    janji.then(
      (nilai) => {
        clearTimeout(penghitung);
        selesai(nilai);
      },
      (galat) => {
        clearTimeout(penghitung);
        tolak(galat);
      },
    );
  });
}
