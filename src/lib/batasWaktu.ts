// Batas waktu muat DB (B13, DEC-73): janji yang menggantung tidak boleh
// membekukan layar — pemanggil jatuh ke fallback modul kode.
// Murni (tanpa impor RN/expo) supaya bisa dites di Node.
export const BATAS_MUAT_MS = 5000;

// B20: batas auth (PBKDF2 100 rb iterasi ≈ 10–15 dtk di HP Alvin; 30 dtk
// = 2× cadangan) — panggilan auth yang menggantung tidak boleh membuat
// tombol loading selamanya; pemanggil jatuh ke galat ramah.
export const BATAS_AUTH_MS = 30000;

/** Pesan galat saat denganBatasWaktu habis — pemanggil membandingkannya
 * untuk menampilkan galat ramah, bukan pesan teknis. */
export const GALAT_BATAS_WAKTU = 'batas-waktu';

/** Balapan janji melawan penghitung waktu; menolak 'batas-waktu' bila habis.
 * Nilai non-janji diterima (dibungkus Promise.resolve) supaya pemanggil
 * yang menyerahkan hasil sinkron tidak melempar TypeError. */
export function denganBatasWaktu<T>(janji: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((selesai, tolak) => {
    const penghitung = setTimeout(() => {
      tolak(new Error(GALAT_BATAS_WAKTU));
    }, ms);
    Promise.resolve(janji).then(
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
