// Batas waktu muat DB (B13, DEC-73): janji yang menggantung tidak boleh
// membekukan layar — pemanggil jatuh ke fallback modul kode.
// Murni (tanpa impor RN/expo) supaya bisa dites di Node.
// DEC-83: 5000 → 10000 — di HP Alvin operasi DB butuh ~5,0–5,7 dtk
// (JS 50–80x lebih lambat dari Node; log Metro 2 Des 2026: artikel 16
// butuh 5052ms, bank 70 butuh 5011ms, init DB 5742ms), jadi batas 5 dtk
// menembak 50ms sebelum data tiba. 10 dtk = jaring pengaman; perbaikan
// nyata (cache KB, daftar ringkas, tanpa banjir log) yang membawa muat
// ke arah <5 dtk. Target ≤5 dtk tetap; tripwire 10 dtk.
// DEC-84 (R2, 3 Des 2026): 10000 → 30000 — verdict HP Alvin 07:21 WIB:
// SEMUA rantai masih timeout di 10 dtk (log Metro restart32: init DB
// 7103ms lalu 11804ms — seed 0 baris, jadi bukan seed; daftar artikel
// 10833ms; pakar/lencana/rekomendasi/tandai-selesai semua 'batas-waktu').
// Load yang SUKSES saja makan 10–25 dtk, jadi batas 10 dtk mengubah
// keberhasilan lambat menjadi galat. 30 dtk = jaring pengaman baru;
// perbaikan nyata (paralel, cache, in-flight) yang membawa muat ke <5 dtk.
export const BATAS_MUAT_MS = 30000;

// DEC-84 (R2): muat KB = 8 SELECT berurutan + rakit ulang (600 baris
// likelihood) — rantai terpanjang di app. 60 dtk supaya muat pertama
// (yang belum kena cache) tidak kepotong; sesudah cache terisi, muat
// berikut instan. Dipakai hub + editor Mode Pakar saja.
export const BATAS_MUAT_KB_MS = 60000;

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
