// AuthService (T-202, PRD §6.4/§7.4): daftar/login/logout/sesi/setupAdmin
// + pembatasan percobaan. Repository + penyimpanan sesi + penyimpanan kunci
// diinjeksikan lewat konstruktor supaya bisa dites di Jest dengan palsu
// (lihat src/ui/__tests__/AuthService.test.tsx). Instance produksi dibuat
// lewat `buatAuthService()` (sekali, di-cache) — bukan saat impor modul,
// supaya impor modul aman di Jest.
import { acakByte } from '../lib/acak';
import { muatModul } from '../lib/modulNative';
import { z } from 'zod';
import { buatExecutor, dapatkanDb, type SqlExecutor } from '../data/db';
import { UserRepositorySqlite, type Pengguna, type UserRepository } from '../data/repositories/user';
import { AUTH_ADMIN_SUDAH_ADA, AUTH_EMAIL_SUDAH_ADA, AUTH_GAGAL, AUTH_SANDI_LAMA_SALAH, AUTH_TERKUNCI } from '../content/strings';
import { useSesi } from '../store/sesi';
import {
  ITERASI_PBKDF2,
  ITERASI_PBKDF2_LAMA,
  formatKdf,
  hashSandi,
  keHex,
  uraiKdf,
  verifikasiSandi,
  type KemajuanHash,
} from './kataSandi';

/** Skema daftar: nama tak kosong, email valid, sandi ≥ 8 (PRD §7.4, T-203). */
export const skemaDaftar = z.object({
  nama: z.string().trim().min(1),
  email: z.email(),
  sandi: z.string().min(8),
});

/** Skema masuk: email valid, sandi tak kosong. */
export const skemaMasuk = z.object({
  email: z.email(),
  sandi: z.string().min(1),
});

export interface PenyimpananSesi {
  baca(): Promise<string | null>;
  simpan(v: string): Promise<void>;
  hapus(): Promise<void>;
}

/** Adapter SecureStore untuk sesi (kunci `sesi`, PRD §6.4). B22: modul
 * dimuat malas — bila ExpoSecureStore hilang di Expo Go HP, baca ⇒
 * null (dianggap tanpa sesi/tamu), tulis/hapus ⇒ no-op, bukan crash. */
export class SecureStoreSesi implements PenyimpananSesi {
  async baca(): Promise<string | null> {
    const ss = await muatModul('expo-secure-store', () =>
      import('expo-secure-store'),
    );
    if (!ss) return null;
    return ss.getItemAsync('sesi');
  }
  async simpan(v: string): Promise<void> {
    const ss = await muatModul('expo-secure-store', () =>
      import('expo-secure-store'),
    );
    if (!ss) return;
    await ss.setItemAsync('sesi', v);
  }
  async hapus(): Promise<void> {
    const ss = await muatModul('expo-secure-store', () =>
      import('expo-secure-store'),
    );
    if (!ss) return;
    await ss.deleteItemAsync('sesi');
  }
}

/** Penyimpanan kunci login (akhir jendela kunci, ISO) per email. */
export interface PenyimpananKunci {
  bacaKunci(email: string): Promise<string | null>;
  tulisKunci(email: string, hinggaIso: string): Promise<void>;
  hapusKunci(email: string): Promise<void>;
}

/** Implementasi kunci di tabel `app_meta` (PRD §6.4: memori + app_meta). */
export class AppMetaKunci implements PenyimpananKunci {
  constructor(private readonly ex: SqlExecutor) {}

  async bacaKunci(email: string): Promise<string | null> {
    const baris = await this.ex.getFirstAsync<{ value: string }>(
      'SELECT value FROM app_meta WHERE key = ?',
      [`kunci_login:${email}`],
    );
    return baris?.value ?? null;
  }

  async tulisKunci(email: string, hinggaIso: string): Promise<void> {
    await this.ex.runAsync(
      `INSERT INTO app_meta (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      [`kunci_login:${email}`, hinggaIso],
    );
  }

  async hapusKunci(email: string): Promise<void> {
    await this.ex.runAsync('DELETE FROM app_meta WHERE key = ?', [`kunci_login:${email}`]);
  }
}

const MASA_SESI_MS = 30 * 24 * 60 * 60 * 1000; // 30 hari (PRD §6.4)
const BATAS_GAGAL = 5;
const TUNDA_KUNCI_MS = 30 * 1000; // 30 detik (PRD §6.4)
const SALT_DUMMY = new Uint8Array(16).fill(0);

interface SesiTersimpan {
  userId: string;
  expiresAt: string;
}

export class AuthService {
  /** Hitungan gagal berturut-turut per email (memori, PRD §6.4). */
  private gagal = new Map<string, number>();

  constructor(
    private readonly repo: UserRepository,
    private readonly sesi: PenyimpananSesi,
    private readonly kunci: PenyimpananKunci,
  ) {}

  /** Jumlah pengguna terdaftar (dipakai gerbang T-201: "users kosong?"). */
  async hitungPengguna(): Promise<number> {
    return this.repo.hitung();
  }

  /** Sisa detik jendela kunci untuk email (0 bila tidak terkunci). */
  async sisaDetikKunci(email: string): Promise<number> {
    const hingga = await this.kunci.bacaKunci(email);
    if (!hingga) return 0;
    const sisa = Math.ceil((Date.parse(hingga) - Date.now()) / 1000);
    return sisa > 0 ? sisa : 0;
  }

  private buatSalt(): Uint8Array {
    // Sinkron (DEC-47): varian async expo-crypto berisiko menggantung di
    // Expo Go; 16 byte acak sinkron cukup. B22: acakByte memuat
    // expo-crypto secara malas + fallback JS bila modulnya hilang.
    return acakByte(16);
  }

  private buatId(): string {
    return keHex(acakByte(12));
  }

  private async simpanSesi(pengguna: Pengguna): Promise<void> {
    const sesi: SesiTersimpan = {
      userId: pengguna.id,
      expiresAt: new Date(Date.now() + MASA_SESI_MS).toISOString(),
    };
    await this.sesi.simpan(JSON.stringify(sesi));
    useSesi.getState().aturSesi(pengguna);
  }

  private async buatPengguna(
    nama: string,
    email: string,
    sandi: string,
    role: Pengguna['role'],
  ): Promise<Pengguna> {
    const salt = this.buatSalt();
    // DIAGNOSTIK HP (sementara — DEC-50, systematic-debugging Fase 1):
    // penanda ini membelah jendela 'hitung' → 'hash' jadi dua: bila
    // 'salt siap' muncul tapi 'hash' tidak, pelakunya hash; bila 'salt
    // siap' pun tidak muncul, pelakunya getRandomBytes (panggilan native
    // ExpoCrypto.getRandomValues — dipakai varian sync MAUPUN async).
    // Baris kedua memeriksa apakah Hermes punya crypto global sebagai
    // jalur acak alternatif.
    console.log('[setup-admin] salt siap');
    const kriptoGlobal = (globalThis as { crypto?: { getRandomValues?: unknown } }).crypto;
    console.log('[setup-admin] crypto global:', typeof kriptoGlobal?.getRandomValues);
    // DIAGNOSTIK HP (sementara — DEC-46).
    const mulaiHash = Date.now();
    const hash = await hashSandi(sandi, salt);
    console.log(`[setup-admin] hash ${Date.now() - mulaiHash}ms`);
    const pengguna: Pengguna = {
      id: this.buatId(),
      nama,
      email,
      passwordHash: hash,
      salt: keHex(salt),
      kdf: formatKdf(),
      role,
      createdAt: new Date().toISOString(),
      lastLoginAt: null,
      disabled: false,
    };
    await this.repo.buat(pengguna);
    return pengguna;
  }

  /** Daftar akun baru (role `user`) + langsung masuk. */
  async daftar(nama: string, email: string, sandi: string): Promise<Pengguna> {
    const input = skemaDaftar.parse({ nama, email, sandi });
    if (await this.repo.cariBerdasarkanEmail(input.email)) {
      throw new Error(AUTH_EMAIL_SUDAH_ADA);
    }
    const pengguna = await this.buatPengguna(input.nama, input.email, input.sandi, 'user');
    await this.simpanSesi(pengguna);
    return pengguna;
  }

  /** Buat admin pertama — hanya bila tabel `users` masih kosong. */
  async setupAdmin(nama: string, email: string, sandi: string): Promise<Pengguna> {
    // DIAGNOSTIK HP (sementara — DEC-46): jejak waktu tiap tahap di log
    // Metro; hapus setelah verdict HP.
    const mulai = Date.now();
    const cap = (tahap: string) =>
      console.log(`[setup-admin] ${tahap} ${Date.now() - mulai}ms`);
    if ((await this.repo.hitung()) > 0) throw new Error(AUTH_ADMIN_SUDAH_ADA);
    cap('hitung');
    const input = skemaDaftar.parse({ nama, email, sandi });
    const pengguna = await this.buatPengguna(input.nama, input.email, input.sandi, 'admin');
    cap('pengguna');
    await this.simpanSesi(pengguna);
    cap('sesi');
    return pengguna;
  }

  async login(
    email: string,
    sandi: string,
    onKemajuan?: KemajuanHash,
  ): Promise<Pengguna> {
    const input = skemaMasuk.parse({ email, sandi });
    if ((await this.sisaDetikKunci(input.email)) > 0) {
      throw new Error(AUTH_TERKUNCI);
    }
    const pengguna = await this.repo.cariBerdasarkanEmail(input.email);
    if (!pengguna || pengguna.disabled) {
      // Email tak dikenal / akun nonaktif: jalankan hash dummy supaya waktu
      // respons sama, lalu kembalikan pesan generik (tanpa bocor, T-203).
      // DEC-82: dummy dihitung di iterasi LAMA (100k) — sama dengan
      // verifikasi akun lama yang belum termigrasi; akun baru (25k) memang
      // lebih cepat, tapi itu hanya membedakan umur migrasi, bukan
      // keberadaan email.
      await hashSandi(input.sandi, SALT_DUMMY, onKemajuan, ITERASI_PBKDF2_LAMA);
      throw new Error(AUTH_GAGAL);
    }
    // DEC-82: iterasi dibaca dari kolom `kdf` akun — akun lama (100k)
    // diverifikasi 100k, akun baru 25k.
    const cocok = await verifikasiSandi(
      input.sandi,
      pengguna.salt,
      pengguna.passwordHash,
      onKemajuan,
      pengguna.kdf,
    );
    if (!cocok) {
      const jumlah = (this.gagal.get(input.email) ?? 0) + 1;
      this.gagal.set(input.email, jumlah);
      if (jumlah >= BATAS_GAGAL) {
        await this.kunci.tulisKunci(
          input.email,
          new Date(Date.now() + TUNDA_KUNCI_MS).toISOString(),
        );
      }
      throw new Error(AUTH_GAGAL);
    }
    this.gagal.delete(input.email);
    await this.kunci.hapusKunci(input.email);
    await this.repo.perbaruiLoginTerakhir(pengguna.id);
    // DEC-82: akun lama dimigrasikan ke iterasi baru — di LATAR, bukan di
    // jalur login: login pertama sesudah update tetap 10–15 dtk (verifikasi
    // hash lama tidak bisa dipercepat), migrasi tidak boleh menambahnya.
    // Gagal migrasi tidak menggagalkan login; login berikut mencoba lagi.
    if (uraiKdf(pengguna.kdf) !== ITERASI_PBKDF2) {
      void this.migrasikanHash(pengguna.id, input.sandi);
    }
    await this.simpanSesi(pengguna);
    return pengguna;
  }

  /**
   * DEC-82: hash ulang sandi di iterasi baru + simpan (best-effort, di
   * latar). Salt baru tiap migrasi; hash lama tetap berlaku sampai
   * migrasi berhasil (idempotent — login berikut mengulang bila gagal).
   */
  private async migrasikanHash(userId: string, sandi: string): Promise<void> {
    try {
      const saltBaru = this.buatSalt();
      const hashBaru = await hashSandi(sandi, saltBaru);
      await this.repo.perbaruiSandi(userId, hashBaru, keHex(saltBaru), formatKdf());
      console.log('[auth] hash sandi dimigrasikan ke iterasi baru');
    } catch (e) {
      console.warn(
        '[auth] migrasi hash gagal — coba lagi di login berikut',
        e instanceof Error ? e.message : String(e),
      );
    }
  }

  async logout(): Promise<void> {
    await this.sesi.hapus();
    useSesi.getState().bersihkan();
  }

  /** Ganti kata sandi pengguna saat ini (verifikasi sandi lama dulu). */
  async gantiSandi(sandiLama: string, sandiBaru: string): Promise<void> {
    const pengguna = useSesi.getState().pengguna;
    if (!pengguna) throw new Error(AUTH_GAGAL);
    // DEC-82: verifikasi sandi lama di iterasi akun itu (kdf tersimpan) —
    // tanpa ini akun lama (100k) tidak bisa ganti sandi sesudah iterasi
    // baru berlaku. Hash baru selalu di iterasi saat ini (formatKdf).
    const cocok = await verifikasiSandi(
      sandiLama,
      pengguna.salt,
      pengguna.passwordHash,
      undefined,
      pengguna.kdf,
    );
    if (!cocok) throw new Error(AUTH_SANDI_LAMA_SALAH);
    const salt = await this.buatSalt();
    await this.repo.perbaruiSandi(
      pengguna.id,
      await hashSandi(sandiBaru, salt),
      keHex(salt),
      formatKdf(),
    );
  }

  /** Hapus akun pengguna saat ini (cascade FK menghapus riwayat + skor). */
  async hapusAkun(): Promise<void> {
    const pengguna = useSesi.getState().pengguna;
    if (!pengguna) throw new Error(AUTH_GAGAL);
    await this.repo.hapus(pengguna.id);
    await this.logout();
  }

  /** Sesi tersimpan yang masih berlaku (null bila tidak ada/kedaluwarsa). */
  async sesiAktif(): Promise<Pengguna | null> {
    const mentah = await this.sesi.baca();
    if (!mentah) return null;
    let tersimpan: SesiTersimpan;
    try {
      tersimpan = JSON.parse(mentah) as SesiTersimpan;
    } catch {
      await this.sesi.hapus();
      return null;
    }
    if (!tersimpan.userId || Date.parse(tersimpan.expiresAt) <= Date.now()) {
      await this.sesi.hapus();
      return null;
    }
    const pengguna = await this.repo.cariBerdasarkanId(tersimpan.userId);
    if (!pengguna || pengguna.disabled) return null;
    useSesi.getState().aturSesi(pengguna);
    return pengguna;
  }

  /** Masuk sebagai tamu: hanya flag memori, tanpa sesi tersimpan. */
  masukTamu(): void {
    useSesi.getState().aturTamu();
  }
}

let instance: AuthService | null = null;

/** Instance produksi (repo SQLite + SecureStore + app_meta), dibuat sekali. */
export async function buatAuthService(): Promise<AuthService> {
  if (!instance) {
    const ex = buatExecutor(await dapatkanDb());
    instance = new AuthService(
      new UserRepositorySqlite(ex),
      new SecureStoreSesi(),
      new AppMetaKunci(ex),
    );
  }
  return instance;
}
