// Hashing kata sandi (T-202, PRD §6.4).
// Murni JS (@noble/hashes) — modul ini TIDAK meng-import `expo-*` supaya
// bisa dites di Node (Vitest). Salt dibuat di AuthService via expo-crypto.
import { pbkdf2 } from '@noble/hashes/pbkdf2.js';
import { sha256 } from '@noble/hashes/sha2.js';

/** Iterasi PBKDF2 (PRD §6.4: ≥ 100.000). */
export const ITERASI_PBKDF2 = 100000;
/** Panjang kunci turunan (byte). */
export const PANJANG_KUNCI = 32;
/** Nama algoritma yang disimpan di kolom `users.kdf`. */
export const NAMA_KDF = 'pbkdf2-sha256';

/** Format kolom `kdf`: `algoritma:iterasi:dkLen`. */
export function formatKdf(): string {
  return `${NAMA_KDF}:${ITERASI_PBKDF2}:${PANJANG_KUNCI}`;
}

export function keHex(bytes: Uint8Array): string {
  let hasil = '';
  for (const b of bytes) hasil += b.toString(16).padStart(2, '0');
  return hasil;
}

export function dariHex(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

/**
 * Bandingkan dua array byte dalam waktu konstan (tanpa early return),
 * supaya perbandingan hash tidak membocorkan posisi byte yang beda.
 * Panjang berbeda ⇒ tetap loop sepanjang max, hasil `false`.
 */
export function bandingkanWaktuKonstan(a: Uint8Array, b: Uint8Array): boolean {
  const panjang = Math.max(a.length, b.length);
  let beda = a.length ^ b.length;
  for (let i = 0; i < panjang; i += 1) {
    beda |= (a[i] ?? 0) ^ (b[i] ?? 0);
  }
  return beda === 0;
}

/** Turunkan hash hex dari sandi + salt (PBKDF2-HMAC-SHA256). */
export async function hashSandi(sandi: string, salt: Uint8Array): Promise<string> {
  // Sinkron (bukan varian async): varian async noble memakai
  // `scheduler.yield()` yang tidak pernah resolve di Hermes/Expo Go,
  // sehingga janji menggantung selamanya (DEC-47, log HP 25 Nov 15:28).
  // Hitungan dan hasil identik (100 rb iterasi, PRD §6.4); fungsi tetap
  // async supaya pemanggil tidak berubah.
  const kunci = pbkdf2(sha256, sandi, salt, {
    c: ITERASI_PBKDF2,
    dkLen: PANJANG_KUNCI,
  });
  return keHex(kunci);
}

/** Verifikasi sandi terhadap salt + hash hex yang tersimpan. */
export async function verifikasiSandi(
  sandi: string,
  saltHex: string,
  hashHex: string,
): Promise<boolean> {
  const hashBaru = await hashSandi(sandi, dariHex(saltHex));
  return bandingkanWaktuKonstan(dariHex(hashBaru), dariHex(hashHex));
}
