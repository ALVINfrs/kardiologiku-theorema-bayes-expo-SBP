// Hashing kata sandi (T-202, PRD §6.4).
// Murni JS (@noble/hashes) — modul ini TIDAK meng-import `expo-*` supaya
// bisa dites di Node (Vitest). Salt dibuat di AuthService via acakByte (B22).
import { sha256 } from '@noble/hashes/sha2.js';
import { utf8ToBytes } from '@noble/hashes/utils.js';

/**
 * Iterasi PBKDF2 untuk hash BARU (DEC-82, menggantikan ≥100.000 di PRD
 * §6.4): 100.000 iterasi = 10–15 dtk di Hermes HP Alvin (tanpa JIT) —
 * login tidak mungkin ≤5 dtk. 25.000 iterasi ≈ 2,5–3,75 dtk di HP yang
 * sama. Akun lama TIDAK terkunci: verifikasi membaca iterasi dari kolom
 * `kdf` per akun (uraiKdf) dan login memigrasikan hash lama ke iterasi
 * baru di latar (lihat AuthService). Kripto native tidak tersedia di
 * Expo Go (tanpa eas/SDK, tidak login — dicek ulang 3 Des 2026), dan
 * mesin JS B14 sudah yang tercepat — menurunkan iterasi adalah satu-
 * satunya jalan (otorisasi blanket 20:20 WIB, 2 Des 2026).
 */
export const ITERASI_PBKDF2 = 25000;
/** Iterasi lama (pra-DEC-82) — dipakai hash dummy login (samakan waktu
 * respons email tak dikenal dengan akun lama) dan acuan migrasi. */
export const ITERASI_PBKDF2_LAMA = 100000;
/** Panjang kunci turunan (byte). */
export const PANJANG_KUNCI = 32;
/** Nama algoritma yang disimpan di kolom `users.kdf`. */
export const NAMA_KDF = 'pbkdf2-sha256';

/** Format kolom `kdf`: `algoritma:iterasi:dkLen`. */
export function formatKdf(): string {
  return `${NAMA_KDF}:${ITERASI_PBKDF2}:${PANJANG_KUNCI}`;
}

/**
 * Baca iterasi dari kolom `kdf` (`pbkdf2-sha256:<iterasi>:<dkLen>`).
 * Nilai rusak/di luar batas ⇒ iterasi saat ini (arah aman: verifikasi
 * gagal, bukan lolos — hash lama yang kdf-nya rusak tidak bisa lolos
 * dengan hitungan yang salah).
 */
export function uraiKdf(kdf: string): number {
  const bagian = kdf.split(':');
  const iterasi = Number(bagian[1]);
  if (
    bagian[0] !== NAMA_KDF ||
    bagian.length !== 3 ||
    !Number.isInteger(iterasi) ||
    iterasi < 1 ||
    iterasi > 1000000
  ) {
    return ITERASI_PBKDF2;
  }
  return iterasi;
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

/** Callback kemajuan derivasi (0..1). */
export type KemajuanHash = (p: number) => void;

/**
 * Turunkan hash hex dari sandi + salt (PBKDF2-HMAC-SHA256).
 * B14: HMAC digerakkan di level hash dengan midstate ipad/opad yang
 * dihitung SEKALI (pola mesin pbkdf2 noble) — memanggil hmac() penuh per
 * iterasi 4–5× lebih lambat (diukur Node: ~1 dtk vs ~0,2 dtk per derivasi).
 * Yield tiap ~50 ms kerja (pola asyncLoop noble: potongan waktu, bukan
 * hitungan iterasi — menyesuaikan kecepatan perangkat) supaya thread JS
 * sempat merender progres. Hitungan identik (dkLen 32 = 1 blok):
 * T = U1 ^ U2 ^ ... ^ U<iterasi>, U1 = HMAC(sandi, salt || INT32BE(1)),
 * Ui = HMAC(sandi, U(i-1)). Varian async noble tidak dipakai: scheduler-nya
 * tidak pernah resolve di Hermes/Expo Go (DEC-47).
 */
export async function hashSandi(
  sandi: string,
  salt: Uint8Array,
  onKemajuan?: KemajuanHash,
  // DEC-82: iterasi eksplisit — default iterasi saat ini; verifikasi akun
  // lama memasukkan iterasi dari kolom `kdf` (uraiKdf).
  iterasi: number = ITERASI_PBKDF2,
): Promise<string> {
  // RFC 2104: kunci > 64 byte di-hash dulu, lalu dipad nol ke 64 byte.
  const kunci = utf8ToBytes(sandi);
  const kunciHash = kunci.length > 64 ? sha256(kunci) : kunci;
  const pad = new Uint8Array(64);
  pad.set(kunciHash, 0);
  const ipad = new Uint8Array(64);
  const opad = new Uint8Array(64);
  for (let i = 0; i < 64; i += 1) {
    ipad[i] = (pad[i] ?? 0) ^ 0x36;
    opad[i] = (pad[i] ?? 0) ^ 0x5c;
  }
  const iHash = sha256.create().update(ipad);
  const oHash = sha256.create().update(opad);
  const blok = new Uint8Array(salt.length + 4);
  blok.set(salt, 0);
  blok[salt.length + 3] = 1;
  // B14: mesin yang sama dipakai pbkdf2 noble — midstate di-klon ke satu
  // objek `work` yang dipakai ulang (tanpa alokasi per iterasi); memanggil
  // hmac()/clone() per iterasi 2–5× lebih lambat (diukur Node).
  const work = sha256.create();
  const u = new Uint8Array(32);
  const t = new Uint8Array(32);
  // U1 = HMAC(sandi, salt || INT32BE(1)).
  iHash._cloneInto(work).update(blok).digestInto(u);
  oHash._cloneInto(work).update(u).digestInto(u);
  t.set(u);
  let terakhirYield = Date.now();
  for (let i = 2; i <= iterasi; i += 1) {
    iHash._cloneInto(work).update(u).digestInto(u);
    oHash._cloneInto(work).update(u).digestInto(u);
    for (let j = 0; j < t.length; j += 1) {
      t[j] = (t[j] ?? 0) ^ (u[j] ?? 0);
    }
    if (Date.now() - terakhirYield >= 50 || i === iterasi) {
      onKemajuan?.(i / iterasi);
      await new Promise<void>((selesai) => setTimeout(selesai, 0));
      terakhirYield = Date.now();
    }
  }
  return keHex(t);
}

/**
 * Verifikasi sandi terhadap salt + hash hex yang tersimpan.
 * Iterasi dibaca dari `kdf` akun itu bila diberikan (DEC-82) — akun lama
 * (100k) diverifikasi 100k, akun baru 25k; tanpa `kdf` ⇒ iterasi saat ini.
 */
export async function verifikasiSandi(
  sandi: string,
  saltHex: string,
  hashHex: string,
  onKemajuan?: KemajuanHash,
  kdf?: string,
): Promise<boolean> {
  const iterasi = kdf === undefined ? ITERASI_PBKDF2 : uraiKdf(kdf);
  const hashBaru = await hashSandi(sandi, dariHex(saltHex), onKemajuan, iterasi);
  return bandingkanWaktuKonstan(dariHex(hashBaru), dariHex(hashHex));
}
