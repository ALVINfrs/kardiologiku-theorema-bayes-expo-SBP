# Fase 2: Auth dan role (lokal) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Auth lokal penuh: Setup Admin pertama, login/daftar/tamu dengan PBKDF2 + sesi SecureStore 30 hari, RBAC tampilan, riwayat tersimpan per pengguna, Profil, dan kelola pengguna admin.

**Architecture:** Hashing murni di `src/services/kataSandi.ts` (Vitest, Node — tanpa import `expo-*`); `AuthService` (Jest — SecureStore + expo-crypto di-mock pola DEC-40) menerima repository + penyimpanan sesi lewat injeksi; `UserRepository` SQLite lewat `SqlExecutor` (tes Vitest via adapter `node:sqlite`); state sesi di Zustand `src/store/sesi.ts`; layar sebagai komponen `src/ui/components/` (Jest+RNTL) dengan route `app/` sebagai wrapper tipis.

**Tech Stack:** Expo SDK 58, `expo-router`, `expo-sqlite` (async API, sudah terpasang), `expo-secure-store` 58.0.3 (sudah terpasang), `expo-crypto` + `@noble/hashes` (baru, via `npx expo install`), `zod`, `zustand`, NativeWind v4.2.x, Reanimated 4, vitest (logika murni) + Jest + jest-expo (komponen + service), Context7 untuk dok library terbaru (DEC-36).

**Spec:** `docs/PRD.md` v1.1 §16 (Fase 2: T-201 s.d. T-207) + §6.4 (keamanan lokal), §7.1 (peta navigasi), §7.4 (sequence login + setup admin), §4.1 (matriks RBAC), §10.2 (DDL `users` + `riwayat` + `app_meta`) + `docs/DESIGN.md` v1.1 (§12 copy, §18.2 login/daftar) + `docs/AGENTS.md` (§4-§7). Design: `docs/superpowers/specs/2026-11-25-kardiologiku-expo-design.md`.

## Global Constraints

- Satu task = satu commit, pesan `T-xxx: ringkasan`; branch `fase-2-auth-role` dari `main`; jangan `--force`; jangan commit rahasia.
- Tiap task: TDD (tes gagal dulu, lihat gagal, implementasi minimal, tes hijau); `npm run typecheck`, `npm run lint`, `npm test` hijau; `npm run cek:kelas` hijau; `docs/PROGRESS.md` dicentang (tanggal + 1-2 baris + file); keputusan baru di `docs/DECISIONS.md`.
- Tidak ada hex/magic number visual di komponen (pakai token); teks UI dari `src/content/strings.ts` (tambah konstanta baru di sana, jangan inline di komponen); komponen interaktif punya `accessibilityLabel` dan target ≥ 48dp; 12 kasus emas tetap hijau.
- Dilarang: hard-code hex di komponen, kelas warna bawaan Tailwind, gradient, blur, `rounded-2xl` (DESIGN §15.4); LLM, Supabase/Firebase, target web, analitik; jangan ubah `docs/PRD.md`, seed (angka klinis), skema, atau keputusan terkunci tanpa izin pemilik.
- Domain terms Bahasa Indonesia (`pengguna`, `sandi`, `riwayat`, `sesi`); file `camelCase.ts`, komponen `PascalCase.tsx`; named export (kecuali halaman Expo Router).
- Pasang paket SELALU lewat `npx expo install` (versi ikut bundel SDK). `expo-crypto` + `@noble/hashes` sudah ada di PRD §6.3 — bukan library baru, tanpa DEC tambahan.
- `src/services/kataSandi.ts` dilarang meng-import `expo-*` (harus jalan di Node untuk Vitest); `AuthService` dites di Jest (pola mock DEC-40).
- SQL selalu parameterized; skema tidak berubah di Fase 2 (tabel `users`, `riwayat`, `app_meta` sudah ada di migrasi #1).
- Context7 (DEC-36) sudah dipakai untuk `pbkdf2Async` (T-202, terverifikasi di bawah); PRD/DESIGN tetap menang bila bertentangan.
- Jalankan perintah Expo/Metro dengan `TMPDIR=/home/hatch/workspace/.tmp` (DEC-31: /tmp tmpfs 512 MB).
- Aturan mock Jest (DEC-40): factory `jest.mock` modul ES wajib `__esModule: true` + TIDAK BOLEH membaca nilai variabel mock di luar (buat `jest.fn()` DI DALAM factory, ambil lewat modul ter-mock, atau tutup di closure); mock modul lokal pakai `jest.spyOn` pada namespace import; `setColorScheme` asli melempar di Jest — mock 'nativewind' bila ditekan.

## Pre-flight rulings

- **DEC-42 — Urutan eksekusi: T-202 dulu, baru T-201.** PRD mencantumkan T-201 (Dep: T-103, T-111) sebelum T-202, tapi Setup Admin (membuat admin pertama + hash) dan gerbang sesi (hitung pengguna + cek sesi) hanya bisa jalan di atas implementasi `UserRepository` + `AuthService` — output T-202. Menjalankan T-201 dulu berarti mock atau duplikasi. Maka eksekusi dibalik (T-202 → T-201 → T-203 → T-204 → T-205 → T-206 → T-207); penomoran PRD dan pesan commit tetap sesuai isi task. AGENTS §4 butir 1 ("ambil task yang dependensinya sudah selesai") yang dipakai sebagai dasar.
- **Hashing (terverifikasi Context7, 25 Nov):** `@noble/hashes/pbkdf2.js` `pbkdf2Async(sha256, sandi, salt, { c: 100000, dkLen: 32 })` → `Promise<Uint8Array>`; `sha256` dari `@noble/hashes/sha2.js`. Salt 16 byte via `expo-crypto` `getRandomBytesAsync(16)` (import statis di `AuthService`; di Jest di-mock pola DEC-40 — dynamic `import()` tidak jalan di Jest tanpa `--experimental-vm-modules`). Simpan salt + hash sebagai hex huruf kecil; kolom `kdf` berisi `pbkdf2-sha256:100000:32` (format `algoritma:iterasi:dkLen`, bisa diparse saat verifikasi). Bandingkan hash dengan loop XOR waktu-konstan lokal (tanpa early return; panjang berbeda ⇒ tetap loop sepanjang max lalu `false`).
- **`UserRepository` (T-103) ditambah 3 metode** di T-202: `hitung(): Promise<number>` (gerbang T-201: "users kosong?"), `hapus(id: string): Promise<void>` (T-206 hapus akun, T-207 hapus pengguna; cascade FK menghapus `riwayat` + `kuis_skor`), `perbaruiLoginTerakhir(id: string): Promise<void>` (isi `last_login_at` saat login berhasil).
- **Sesi:** SecureStore kunci `sesi`, nilai JSON `{ userId, expiresAt }` (ISO), kedaluwarsa 30 hari (PRD §6.4). `sesiAktif()` mengembalikan `null` bila kunci hilang/kedaluwarsa/pengguna tidak ada/nonaktif (dan menghapus kunci basi). Logout menghapus kunci + membersihkan `useSesi`. **Tamu = memori saja** (flag `tamu: true` di `useSesi`, tanpa SecureStore) — setelah restart aplikasi, tamu kembali ke gerbang (harus masuk lagi sebagai tamu); ini sesuai §7.1 (tamu bukan sesi).
- **Pembatasan percobaan (§6.4):** 5 gagal berturut-turut per email ⇒ kunci 30 detik. Penghitung di memori (`Map`), kunci tersimpan di `app_meta` kunci `kunci_login:<email>` (ISO akhir kunci) supaya restart tidak mereset kunci. `AuthService` menyediakan `sisaDetikKunci(email): Promise<number>` untuk UI.
- **Pesan galat tidak membocorkan email (T-203):** login dengan email tak dikenal tetap menjalankan satu `pbkdf2Async` dummy (biaya sama, anti-orakel waktu) lalu mengembalikan pesan generik yang SAMA dengan sandi salah. Akun nonaktif juga mendapat pesan generik saat login (status nonaktif hanya terlihat di daftar admin T-207). Daftar dengan email yang sudah ada BOLEH menjawab "Email sudah terdaftar" (standar pendaftaran).
- **Tombol Keluar ada di Profil (T-206);** T-203 membuktikan `logout()` di service + store, bukan tombolnya.
- **`<RequireRole>` + guard rute (T-204) vs sembunyikan menu:** T-204 menghasilkan komponen + guard `pakar/*` dan `admin/*`; penyembunyian menu dikonsumsi T-206 (tautan Profil) karena Profil belum ada sebelum T-206.
- **`Role` (DB) = `'user' | 'pakar' | 'admin'`; tamu bukan `Role`** — tamu diwakili `tamu: boolean` di `useSesi`; cek kemampuan memakai `Peran = Role | 'tamu'` + `can()` dari `src/lib/rbac.ts` (sudah ada, T-004/DEC-33).
- **Simpan riwayat otomatis (T-205):** `LayarHasil` menyimpan sekali saat tampil bila pengguna login (User+); tamu tidak menulis DB — Hasil tamu menampilkan catatan "Masuk untuk menyimpan riwayat". Detail riwayat merender dari `hasil_json` tersimpan (tanpa hitung ulang) + menampilkan `kb_versi`.
- **Penjaga admin terakhir (T-207):** larangan menurunkan/menghapus admin terakhir hidup di `src/services/admin.ts` (bukan di repository — repository tetap "bodoh"), dan UI T-207 menonaktifkan aksi itu. Tes membuktikan di kedua lapis (service + UI).

## Review Focus

1. Login dengan sandi BENAR selama jendela kunci 30 detik — harus tetap ditolak (tes T-202 membuktikan kunci diperiksa SEBELUM verifikasi sandi).
2. Sesi kedaluwarsa (`expiresAt` lewat) — harus dianggap tidak ada sesi, bukan error (tes T-202: kunci basi dihapus, `sesiAktif()` = `null`).
3. Setup Admin saat sudah ada pengguna (mis. admin dibuat lalu aplikasi di-restart) — gerbang tidak boleh menampilkan Setup Admin lagi (tes T-201: `hitung() > 0` ⇒ bukan setup).
4. Tamu menekan tombol kembali / restart aplikasi — status tamu hilang, gerbang mengarahkan ke login (tes T-201/T-203: tamu tidak ada di SecureStore).
5. Hapus akun (T-206) dan hapus pengguna (T-207) — riwayat + skor ikut terhapus via cascade FK, bukan lewat kode penghapus manual (tes T-205/T-206: `ON DELETE CASCADE` dibuktikan dengan baris riwayat yang hilang).

---

### Task 1: T-202 — AuthService + UserRepository + hashing

**Files:**
- Create: `src/services/kataSandi.ts`, `src/services/__tests__/kataSandi.test.ts` (vitest), `src/services/auth.ts`, `src/ui/__tests__/AuthService.test.tsx` (jest — cermin SetelanService T-111), `src/data/__tests__/userRepository.test.ts` (vitest), `src/store/sesi.ts`, `src/store/__tests__/sesi.test.ts` (vitest)
- Modify: `src/data/repositories/user.ts` (tambah `hitung`, `hapus`, `perbaruiLoginTerakhir` ke interface + implementasi), `src/content/strings.ts` (tambah `AUTH_*`), `package.json` + `package-lock.json` (`expo-crypto`, `@noble/hashes` via `npx expo install`)

**Interfaces:**
- Consumes: `UserRepository` (T-103: `buat`, `cariBerdasarkanEmail`, `cariBerdasarkanId`, `ubahRole`, `nonaktifkan`); `SqlExecutor` + `dapatkanDb` (T-102); `Role` dari `src/engine/types.ts`; SecureStore (via adapter, lihat bawah).
- Produces: `hashSandi(sandi: string, salt: Uint8Array): Promise<string>` (hex); `verifikasiSandi(sandi: string, saltHex: string, hashHex: string): Promise<boolean>`; `bandingkanWaktuKonstan(a: Uint8Array, b: Uint8Array): boolean`; `keHex(bytes: Uint8Array): string`; `dariHex(hex: string): Uint8Array`; `class AuthService` dengan `daftar(nama, email, sandi): Promise<Pengguna>`, `login(email, sandi): Promise<Pengguna>`, `logout(): Promise<void>`, `sesiAktif(): Promise<Pengguna | null>`, `setupAdmin(nama, email, sandi): Promise<Pengguna>`, `masukTamu(): void`, `sisaDetikKunci(email: string): Promise<number>`; konstruktor `new AuthService(repo: UserRepository, sesi: PenyimpananSesi, kunci: PenyimpananKunci)` (ketiga dependensi diinjeksikan; di tes semuanya palsu in-memory); `buatAuthService(): AuthService` (factory instance produksi: repo SQLite + adapter SecureStore + kunci app_meta); `interface PenyimpananSesi { baca(): Promise<string | null>; simpan(v: string): Promise<void>; hapus(): Promise<void> }` + `class SecureStoreSesi implements PenyimpananSesi` (kunci `sesi`); `interface PenyimpananKunci { bacaKunci(email): Promise<string | null>; tulisKunci(email, hinggaIso): Promise<void>; hapusKunci(email): Promise<void> }` + `class AppMetaKunci implements PenyimpananKunci` (tabel `app_meta`, kunci `kunci_login:<email>`); `useSesi` (zustand: `{ pengguna: Pengguna | null, tamu: boolean, aturSesi(p: Pengguna): void, aturTamu(): void, bersihkan(): void }`).

- [ ] **Step 1: Pasang paket**

Run: `npx expo install expo-crypto @noble/hashes`
Expected: kedua paket di `package.json`; `npx expo install --check` tetap hijau.

- [ ] **Step 2: Tulis tes gagal `src/services/__tests__/kataSandi.test.ts` (vitest)**

```ts
// hash/verify round-trip; salt unik (hash sama sandi + salt beda ⇒ beda);
// verifikasi salah ⇒ false; bandingkanWaktuKonstan: sama ⇒ true,
// beda satu byte ⇒ false, panjang beda ⇒ false (tanpa throw).
```

- [ ] **Step 3: Jalankan tes — harus GAGAL (modul belum ada)**

Run: `npx vitest run src/services/__tests__/kataSandi.test.ts`
Expected: FAIL (modul tidak ditemukan).

- [ ] **Step 4: Implementasi `src/services/kataSandi.ts`**

`hashSandi` = `pbkdf2Async(sha256, sandi, salt, { c: 100000, dkLen: 32 })` lalu `keHex`. `verifikasiSandi` = hash ulang lalu `bandingkanWaktuKonstan`. `bandingkanWaktuKonstan` = loop XOR tanpa early return (panjang beda ⇒ loop sepanjang max, hasil `false`). `keHex`/`dariHex` = konversi manual (tanpa dependensi baru). Modul ini TIDAK meng-import `expo-*`.

- [ ] **Step 5: Jalankan tes kata sandi — harus HIJAU**

Run: `npx vitest run src/services/__tests__/kataSandi.test.ts`
Expected: PASS.

- [ ] **Step 6: Tulis tes gagal `src/data/__tests__/userRepository.test.ts` (vitest, adapter `node:sqlite` ala T-102)**

```ts
// buat → cariBerdasarkanEmail menemukan; cariBerdasarkanId menemukan;
// hitung() = 1 lalu 2 setelah buat kedua; perbaruiLoginTerakhir mengisi
// last_login_at; nonaktifkan(true) ⇒ disabled true; hapus ⇒ cari = null;
// simpan riwayat lalu hapus pengguna ⇒ riwayat ikut hilang (cascade).
// TIDAK ADA plaintext: baca baris users mentah, assert tidak ada kolom
// yang mengandung string sandi.
```

- [ ] **Step 7: Jalankan tes — harus GAGAL (metode baru belum ada)**

Run: `npx vitest run src/data/__tests__/userRepository.test.ts`
Expected: FAIL.

- [ ] **Step 8: Implementasi `src/data/repositories/user.ts`**

Tambah `hitung`, `hapus`, `perbaruiLoginTerakhir` ke interface + implementasi SQL parameterized via `SqlExecutor` (`SELECT COUNT(*)`, `DELETE FROM users WHERE id = ?`, `UPDATE users SET last_login_at = ? WHERE id = ?`). `buat` menyimpan `password_hash`/`salt`/`kdf` apa adanya (hashing milik service, bukan repo).

- [ ] **Step 9: Jalankan tes repository — harus HIJAU**

Run: `npx vitest run src/data/__tests__/userRepository.test.ts`
Expected: PASS.

- [ ] **Step 10: Tulis tes gagal `src/ui/__tests__/AuthService.test.tsx` (jest)**

```tsx
// Repo palsu (in-memory) + PenyimpananSesi palsu (Map) + PenyimpananKunci
// palsu (Map) diinjeksikan ke `new AuthService(repo, sesi, kunci)`.
// daftar ⇒ pengguna tersimpan (hash ≠ sandi, salt unik per pengguna),
// login benar ⇒ sesi tersimpan (expiresAt ≈ +30 hari), sesiAktif ⇒ pengguna;
// login salah 5x ⇒ ke-6 (sandi BENAR) ⇒ galat terkunci; sisaDetikKunci > 0;
// kunci kedaluwarsa (tulis app_meta ke masa lalu) ⇒ login benar berhasil;
// login email tak dikenal ⇒ pesan generik SAMA dengan sandi salah;
// login pengguna nonaktif ⇒ gagal; logout ⇒ sesi terhapus + useSesi bersih;
// setupAdmin saat users kosong ⇒ admin + sesi; saat sudah ada ⇒ throw;
// masukTamu ⇒ useSesi.tamu true, PenyimpananSesi tetap kosong.
```

- [ ] **Step 11: Jalankan tes — harus GAGAL**

Run: `npx jest src/ui/__tests__/AuthService.test.tsx`
Expected: FAIL (modul belum ada).

- [ ] **Step 12: Implementasi `src/services/auth.ts` + `src/store/sesi.ts`**

`AuthService` menerima `(repo: UserRepository, sesi: PenyimpananSesi)` di konstruktor. `daftar`: zod (email, sandi ≥ 8 — skema di `src/services/auth.ts`, diekspor sebagai `skemaDaftar`/`skemaMasuk` untuk dipakai ulang T-203); email sudah ada ⇒ `Error(AUTH_EMAIL_SUDAH_ADA)`; salt via `expo-crypto` `getRandomBytesAsync(16)` (import statis; di Jest di-mock pola DEC-40); hash via `kataSandi`; simpan `kdf = 'pbkdf2-sha256:100000:32'`. `login`: cek kunci dulu (`kunci_login:<email>` di `app_meta` via `dapatkanDb` — baca langsung, bukan lewat repo); email tak dikenal ⇒ jalankan `pbkdf2Async` dummy lalu `Error(AUTH_GAGAL)`; cocok ⇒ reset kunci, `perbaruiLoginTerakhir`, tulis sesi `{ userId, expiresAt: now+30d }`, `useSesi.aturSesi`; tidak cocok ⇒ tambah hitungan gagal (di memori), hitungan ke-5 ⇒ tulis kunci 30 dtk ke `app_meta`, `Error(AUTH_GAGAL)`. `sesiAktif`: baca kunci `sesi`, parse JSON, kedaluwarsa/hilang ⇒ hapus kunci basi + `null`; pengguna hilang/nonaktif ⇒ `null`. `setupAdmin`: `hitung() > 0` ⇒ throw; selain itu buat role `'admin'` lalu login (tulis sesi). `logout`: hapus kunci + `useSesi.bersihkan()`. `masukTamu`: `useSesi.aturTamu()` saja. `buatAuthService()`: bangun repo SQLite + `SecureStoreSesi` (dipanggil call-site, BUKAN saat impor modul — supaya impor modul aman di Jest). String galat dari `src/content/strings.ts` (`AUTH_GAGAL = 'Email atau kata sandi salah.'`, `AUTH_TERKUNCI`, `AUTH_EMAIL_SUDAH_ADA`).

- [ ] **Step 13: Jalankan tes AuthService — harus HIJAU**

Run: `npx jest src/ui/__tests__/AuthService.test.tsx`
Expected: PASS.

- [ ] **Step 14: Verifikasi penuh + centang + commit**

Run: `npm run typecheck && npm run lint && npm test && npm run cek:kelas`
Expected: semua hijau (total tes bertambah: kataSandi + userRepository + AuthService + sesi).
Centang T-202 di `docs/PROGRESS.md` (tanggal + file). Commit rencana ini + DEC-42 + T-202 sekaligus:
```bash
git add docs/superpowers/plans/2026-11-25-fase-2-auth-role.md docs/DECISIONS.md docs/PROGRESS.md src/services/ src/data/ src/store/ src/content/strings.ts package.json package-lock.json src/ui/__tests__/AuthService.test.tsx
git commit -m "T-202: AuthService + UserRepository + hashing PBKDF2"
```

### Task 2: T-201 — Setup Admin dan gerbang sesi

**Files:**
- Create: `src/ui/components/SetupAdmin.tsx`, `src/ui/__tests__/SetupAdmin.test.tsx`
- Modify: `app/(setup)/setup-admin.tsx` (ganti placeholder), `app/index.tsx` (gerbang sesi), `app/(onboarding)/index.tsx` (tujuan selesai: sesi aktif ⇒ `/(tabs)`, tanpa sesi ⇒ `/(auth)/login`), `src/content/strings.ts` (tambah `SETUP_ADMIN_*`)

**Interfaces:**
- Consumes: `buatAuthService()` (T-202), `AuthService.setupAdmin` + `sesiAktif`; `bacaSetelan` (T-111); `useSesi` (T-202).
- Produces: `SetupAdmin` (komponen); gerbang `app/index.tsx` (urutan keputusan di bawah).

- [ ] **Step 1: Tulis tes gagal `src/ui/__tests__/SetupAdmin.test.tsx` (jest)**

```tsx
// Render SetupAdmin: ada field nama/email/sandi/konfirmasi; TIDAK ADA
// tombol/link "Lewati"/"Kembali" (Setup Admin tidak bisa dilewati);
// submit valid ⇒ setupAdmin dipanggil + navigasi; email tak valid ⇒
// pesan inline; konfirmasi ≠ sandi ⇒ pesan inline.
// Gerbang app/index.tsx (mock buatAuthService via jest.spyOn):
// hitung() = 0 ⇒ Redirect /(setup)/setup-admin; sesi aktif ⇒ /(tabs);
// tanpa sesi + onboarding selesai ⇒ /(auth)/login;
// tanpa sesi + onboarding belum selesai ⇒ /(onboarding).
```

- [ ] **Step 2: Jalankan tes — harus GAGAL**

Run: `npx jest src/ui/__tests__/SetupAdmin.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implementasi `SetupAdmin` + gerbang**

`SetupAdmin`: form nama + email + sandi + konfirmasi (validasi zod `skemaDaftar` dari T-202 + cek konfirmasi sama); submit ⇒ `setupAdmin` ⇒ `replace('/(onboarding)')`; galat tampil inline (tanpa membocorkan detail DB). Visual mengikuti bahasa DESIGN §18.2 (judul, TraceDraw statis di atas, fokus bercincin `trace`, tombol penuh). **Tanpa tombol Lewati/Kembali.** Gerbang `app/index.tsx` (urutan WAJIB): `hitung() === 0` ⇒ `/(setup)/setup-admin`; selain itu `sesiAktif()` ⇒ pengguna ⇒ `/(tabs)`; selain itu `onboardingSelesai` ? `/(auth)/login` : `/(onboarding)`; loading ⇒ `null` (tetap). `app/(onboarding)/index.tsx`: saat selesai, cek `sesiAktif()` ⇒ ada ⇒ `/(tabs)`, tidak ada ⇒ `/(auth)/login`.

- [ ] **Step 4: Jalankan tes — harus HIJAU**

Run: `npx jest src/ui/__tests__/SetupAdmin.test.tsx`
Expected: PASS.

- [ ] **Step 5: Verifikasi penuh + centang + commit**

Run: `npm run typecheck && npm run lint && npm test && npm run cek:kelas`
Expected: semua hijau.
Centang T-201 di `docs/PROGRESS.md`. Commit:
```bash
git add src/ui/components/SetupAdmin.tsx src/ui/__tests__/SetupAdmin.test.tsx "app/(setup)/setup-admin.tsx" app/index.tsx "app/(onboarding)/index.tsx" src/content/strings.ts docs/PROGRESS.md
git commit -m "T-201: Setup Admin dan gerbang sesi"
```

### Task 3: T-203 — UI Login/Daftar/Tamu/Logout

**Files:**
- Create: `src/ui/components/Login.tsx`, `src/ui/components/Daftar.tsx`, `src/ui/__tests__/Login.test.tsx`, `src/ui/__tests__/Daftar.test.tsx`
- Modify: `app/(auth)/login.tsx`, `app/(auth)/daftar.tsx` (ganti placeholder dengan wrapper tipis), `src/content/strings.ts` (tambah `AUTH_MASUK_*`, `AUTH_DAFTAR_*`, `AUTH_TAMU`)

**Interfaces:**
- Consumes: `buatAuthService()` + `skemaDaftar`/`skemaMasuk` (T-202); `useSesi` (T-202); `TraceDraw` (T-006); `usePengaturanGerak` (T-002); `expo-haptics` via komponen yang sudah ada (pola T-111).
- Produces: `Login`, `Daftar` (komponen); `logout()` service sudah ada (T-202) — tombolnya di T-206.

- [ ] **Step 1: Tulis tes gagal `Login.test.tsx` + `Daftar.test.tsx` (jest)**

```tsx
// Login: judul "Masuk ke Kardiologiku"; submit valid ⇒ login dipanggil ⇒
/// /(tabs); sandi salah ⇒ pesan generik tampil (teks SAMA dengan kasus
// email tak dikenal — assert kedua teks identik); terkunci ⇒ pesan hitung
// mundur tampil; tombol "Masuk sebagai Tamu" (ghost) ⇒ masukTamu ⇒ /(tabs);
// tautan "Belum punya akun? Daftar" ⇒ /(auth)/daftar; ada tombol
// tampil/sembunyi sandi; meter kekuatan 3 segmen tampil saat mengetik.
// Daftar: nama/email/sandi/konfirmasi; sandi < 8 ⇒ galat inline + tombol
// nonaktif; konfirmasi beda ⇒ galat inline; sukses ⇒ /(tabs) (auto-login).
```

- [ ] **Step 2: Jalankan tes — harus GAGAL**

Run: `npx jest src/ui/__tests__/Login.test.tsx src/ui/__tests__/Daftar.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implementasi `Login` + `Daftar` (DESIGN §18.2)**

`Login`: `TraceDraw` di atas (fokus input ⇒ alir pelan; input valid ⇒ satu denyut; galat ⇒ mendatar 300 ms + haptic galat ringan + pesan inline — hormat `reduceMotion`: bila aktif, jejak statis + tanpa haptic); validasi inline (format email; sandi ≥ 8 + meter 3 segmen); tampil/sembunyi sandi; keyboard-avoiding; fokus bercincin `trace`; tombol Masuk; tombol ghost "Masuk sebagai Tamu"; tautan Daftar. `Daftar`: nama + email + sandi + konfirmasi + meter yang sama; sukses ⇒ auto-login (service sudah menulis sesi) ⇒ `replace('/(tabs)')`. Semua teks dari `strings.ts`; target ≥ 48dp.

- [ ] **Step 4: Jalankan tes — harus HIJAU**

Run: `npx jest src/ui/__tests__/Login.test.tsx src/ui/__tests__/Daftar.test.tsx`
Expected: PASS.

- [ ] **Step 5: Verifikasi penuh + centang + commit**

Run: `npm run typecheck && npm run lint && npm test && npm run cek:kelas`
Expected: semua hijau.
Centang T-203 di `docs/PROGRESS.md`. Commit:
```bash
git add src/ui/components/Login.tsx src/ui/components/Daftar.tsx src/ui/__tests__/Login.test.tsx src/ui/__tests__/Daftar.test.tsx "app/(auth)/login.tsx" "app/(auth)/daftar.tsx" src/content/strings.ts docs/PROGRESS.md
git commit -m "T-203: UI Login/Daftar/Tamu"
```

### Task 4: T-204 — RBAC

**Files:**
- Create: `src/ui/components/RequireRole.tsx`, `src/ui/__tests__/RequireRole.test.tsx`
- Modify: `app/pakar/index.tsx`, `app/admin/pengguna.tsx` (guard di wrapper — layar T-207/T-506 mengisi isinya nanti), `src/content/strings.ts` (tambah `RBAC_*` bila perlu)

**Interfaces:**
- Consumes: `can(peran, kemampuan)` + `Peran` (T-004, `src/lib/rbac.ts`); `useSesi` (T-202); `<Redirect>` expo-router.
- Produces: `RequireRole({ peran: Peran[], children, ke?: string })` — render `children` bila `useSesi` memenuhi salah satu `peran` (tamu = `tamu: true` ⇒ peran `'tamu'`), selain itu `<Redirect href={ke ?? '/(tabs)'} />`.

- [ ] **Step 1: Tulis tes gagal `src/ui/__tests__/RequireRole.test.tsx` (jest)**

```tsx
// Matriks komponen: untuk tiap peran (tamu/user/pakar/admin) × tiap
// kemampuan penjaga (pakar, admin): render <RequireRole peran={['pakar']}>
// sebagai pakar ⇒ anak tampil; sebagai user ⇒ Redirect /(tabs);
// sebagai tamu ⇒ Redirect. Guard rute: render app/pakar/index sebagai
// user ⇒ Redirect; sebagai pakar ⇒ placeholder tampil.
```

- [ ] **Step 2: Jalankan tes — harus GAGAL**

Run: `npx jest src/ui/__tests__/RequireRole.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implementasi `RequireRole` + guard rute**

`RequireRole`: baca `useSesi` (pengguna?.role atau `'tamu'` bila `tamu`); cocok ⇒ `children`; tidak ⇒ `<Redirect>`. Pasang guard di `app/pakar/index.tsx` (peran `['pakar', 'admin']`) dan `app/admin/pengguna.tsx` (peran `['admin']`). Isi layar tetap placeholder sampai T-207/T-506.

- [ ] **Step 4: Jalankan tes — harus HIJAU**

Run: `npx jest src/ui/__tests__/RequireRole.test.tsx`
Expected: PASS.

- [ ] **Step 5: Verifikasi penuh + centang + commit**

Run: `npm run typecheck && npm run lint && npm test && npm run cek:kelas`
Expected: semua hijau.
Centang T-204 di `docs/PROGRESS.md`. Commit:
```bash
git add src/ui/components/RequireRole.tsx src/ui/__tests__/RequireRole.test.tsx app/pakar/index.tsx app/admin/pengguna.tsx src/content/strings.ts docs/PROGRESS.md
git commit -m "T-204: RBAC RequireRole + guard rute"
```

### Task 5: T-205 — Riwayat

**Files:**
- Create: `src/data/__tests__/riwayatRepository.test.ts` (vitest), `src/ui/__tests__/Riwayat.test.tsx` (jest), `app/riwayat/index.tsx`, `app/riwayat/[id].tsx`
- Modify: `src/data/repositories/riwayat.ts` (implementasi interface T-103), `src/ui/components/LayarHasil.tsx` (simpan otomatis + prop `hasilAwal?` + catatan tamu), `src/content/strings.ts` (tambah `RIWAYAT_*`)

**Interfaces:**
- Consumes: `RiwayatRepository` interface (T-103: `simpan`, `daftar`, `detail`, `hapus`); `HasilDeteksi` + `DeteksiService` (T-106); `useSesi` (T-202); `LayarHasil` (T-109).
- Produces: `RiwayatRepository` terimplementasi; `simpanRiwayatJikaLogin(hasil: HasilDeteksi, bukti: Bukti, mode: Mode): Promise<void>` (no-op bila tamu — diekspor untuk tes); daftar + detail riwayat.

- [ ] **Step 1: Tulis tes gagal `src/data/__tests__/riwayatRepository.test.ts` (vitest, adapter `node:sqlite`)**

```ts
// simpan (bukti G01) ⇒ daftar(user) = 1 baris; detail(id) deep-equal
// hasil_json + kb_versi '0.1.0' tersimpan; hapus ⇒ daftar kosong;
// daftar user lain ⇒ kosong (isolasi per pengguna).
```

- [ ] **Step 2: Jalankan tes — harus GAGAL**

Run: `npx vitest run src/data/__tests__/riwayatRepository.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementasi `src/data/repositories/riwayat.ts`**

`SimpanRiwayatInput` = `{ userId, mode, bukti, hasil, topHipotesisId, topPosterior, flags, kbVersi, statusData }`; `simpan` INSERT parameterized (JSON.stringify untuk `bukti_json`/`hasil_json`/`flags_json`); `daftar` ORDER BY `dibuat_pada DESC`; `detail` SELECT by id; `hapus` DELETE by id.

- [ ] **Step 4: Jalankan tes repository — harus HIJAU**

Run: `npx vitest run src/data/__tests__/riwayatRepository.test.ts`
Expected: PASS.

- [ ] **Step 5: Tulis tes gagal `src/ui/__tests__/Riwayat.test.tsx` (jest)**

```tsx
// LayarHasil dengan pengguna login ⇒ simpan dipanggil sekali (render ulang
// tidak menyimpan dua kali); dengan tamu ⇒ simpan TIDAK dipanggil +
// catatan "Masuk untuk menyimpan riwayat" tampil; daftar riwayat merender
// 2 baris (nama top + persen + tanggal); ketuk baris ⇒ navigasi detail;
// detail merender hasil tersimpan IDENTIK (nama top + persen sama dengan
// saat disimpan) + menampilkan kb_versi; hapus di detail ⇒ kembali ke
// daftar, baris hilang.
```

- [ ] **Step 6: Jalankan tes — harus GAGAL**

Run: `npx jest src/ui/__tests__/Riwayat.test.tsx`
Expected: FAIL.

- [ ] **Step 7: Implementasi simpan otomatis + daftar + detail**

`LayarHasil`: prop opsional `hasilAwal?: HasilDeteksi` (bila ada, pakai itu — untuk detail; tanpa hitung ulang); `useEffect` sekali (guard `ref`) — bila `useSesi.pengguna` ada ⇒ `simpanRiwayatJikaLogin(...)`; bila tamu ⇒ tampilkan catatan (string `RIWAYAT_TAMU`). `app/riwayat/index.tsx`: daftar dari `RiwayatRepository.daftar(userId)` (hanya bila login; tamu ⇒ ajakan daftar); `app/riwayat/[id].tsx`: `detail(id)` ⇒ parse `hasil_json` ⇒ render `LayarHasil hasilAwal={...}` + baris `kb_versi` + tombol Hapus (⇒ `hapus(id)` ⇒ kembali).

- [ ] **Step 8: Jalankan tes — harus HIJAU**

Run: `npx jest src/ui/__tests__/Riwayat.test.tsx`
Expected: PASS.

- [ ] **Step 9: Verifikasi penuh + centang + commit**

Run: `npm run typecheck && npm run lint && npm test && npm run cek:kelas`
Expected: semua hijau.
Centang T-205 di `docs/PROGRESS.md`. Commit:
```bash
git add src/data/repositories/riwayat.ts src/data/__tests__/riwayatRepository.test.ts src/ui/components/LayarHasil.tsx src/ui/__tests__/Riwayat.test.tsx app/riwayat/index.tsx "app/riwayat/[id].tsx" src/content/strings.ts docs/PROGRESS.md
git commit -m "T-205: Riwayat simpan otomatis + daftar + detail"
```

### Task 6: T-206 — Profil

**Files:**
- Create: `src/ui/components/Profil.tsx`, `src/ui/__tests__/Profil.test.tsx`
- Modify: `app/(tabs)/profil.tsx` (ganti placeholder), `src/services/auth.ts` (tambah `gantiSandi(sandiLama, sandiBaru): Promise<void>` + `hapusAkun(): Promise<void>` — pakai `UserRepository.hapus`), `src/content/strings.ts` (tambah `PROFIL_*`)

**Interfaces:**
- Consumes: `AuthService` (T-202: `logout`, `sesiAktif`); `UserRepository.hapus` (T-202); `verifikasiSandi` + `hashSandi` (T-202); `useSesi` (T-202); `RequireRole` (T-204) untuk tautan Mode Pakar / Kelola Pengguna.
- Produces: `Profil` (komponen); `AuthService.gantiSandi` + `hapusAkun`.

- [ ] **Step 1: Tulis tes gagal `src/ui/__tests__/Profil.test.tsx` (jest)**

```tsx
// Profil pengguna: nama + email + role tampil; ganti sandi dengan sandi
// lama SALAH ⇒ galat, sandi tidak berubah (login sandi lama tetap bisa);
// dengan sandi lama BENAR ⇒ login sandi baru bisa, sandi lama tidak bisa;
// hapus akun (konfirmasi) ⇒ riwayat pengguna hilang + sesi terhapus +
// navigasi /(auth)/login; tombol Keluar ⇒ logout + /(auth)/login;
// pintasan Riwayat/Pengaturan/Tentang ada; tautan Mode Pakar tampil hanya
// untuk pakar/admin, Kelola Pengguna hanya admin (RequireRole);
// Profil tamu: ajakan "Daftar" tampil, aksi akun (ganti sandi/hapus)
// TIDAK tampil.
```

- [ ] **Step 2: Jalankan tes — harus GAGAL**

Run: `npx jest src/ui/__tests__/Profil.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implementasi `gantiSandi` + `hapusAkun` di `AuthService`, lalu `Profil`**

`gantiSandi`: verifikasi sandi lama via `verifikasiSandi` (salah ⇒ `Error(AUTH_SANDI_LAMA_SALAH)`); hash baru + salt baru, UPDATE via repo (tambah metode repo `perbaruiSandi(id, hash, salt, kdf)` — catat sebagai tambahan interface di commit ini). `hapusAkun`: `repo.hapus(pengguna.id)` (cascade FK) ⇒ `logout()`. `Profil`: info akun; form ganti sandi (lama + baru + konfirmasi, meter T-203); hapus akun (Dialog konfirmasi, teks tegas); pintasan; tombol Keluar; tamu ⇒ CTA Daftar. Tautan Mode Pakar / Kelola Pengguna dibungkus `<RequireRole>`.

- [ ] **Step 4: Jalankan tes — harus HIJAU**

Run: `npx jest src/ui/__tests__/Profil.test.tsx`
Expected: PASS.

- [ ] **Step 5: Verifikasi penuh + centang + commit**

Run: `npm run typecheck && npm run lint && npm test && npm run cek:kelas`
Expected: semua hijau.
Centang T-206 di `docs/PROGRESS.md`. Commit:
```bash
git add src/ui/components/Profil.tsx src/ui/__tests__/Profil.test.tsx "app/(tabs)/profil.tsx" src/services/auth.ts src/data/repositories/user.ts src/content/strings.ts docs/PROGRESS.md
git commit -m "T-206: Profil akun, ganti sandi, hapus akun"
```

### Task 7: T-207 — Kelola pengguna (admin)

**Files:**
- Create: `src/services/admin.ts`, `src/services/__tests__/admin.test.ts` (vitest — logika murni atas repo palsu; tanpa expo), `src/ui/components/KelolaPengguna.tsx`, `src/ui/__tests__/KelolaPengguna.test.tsx` (jest)
- Modify: `app/admin/pengguna.tsx` (ganti guard-only wrapper T-204 dengan layar penuh), `src/content/strings.ts` (tambah `ADMIN_*`)

**Interfaces:**
- Consumes: `UserRepository` (T-202: `buat` tidak dipakai di sini; `cariBerdasarkanId`, `ubahRole`, `nonaktifkan`, `hapus`, `hitung`); `Role` (T-004); `RequireRole` (T-204, sudah di wrapper).
- Produces: `daftarPengguna(): Promise<Pengguna[]>`, `ubahRolePengguna(id, role): Promise<void>`, `nonaktifkanPengguna(id, nonaktif: boolean): Promise<void>`, `hapusPengguna(id: string): Promise<void>` (semua di `src/services/admin.ts`, dengan penjaga admin terakhir).

- [ ] **Step 1: Tulis tes gagal `src/services/__tests__/admin.test.ts` (vitest, repo palsu in-memory)**

```ts
// 2 admin + 1 user: turunkan role admin A ⇒ berhasil; turunkan admin
// TERAKHIR (setelah A turun, B satu-satunya admin) ⇒ throw; hapus admin
// terakhir ⇒ throw; hapus user biasa ⇒ berhasil; nonaktifkan user ⇒
// login user itu gagal (via AuthService palsu yang sama — atau assert
// flag disabled true + AuthService.login menolak; pilih yang kedua bila
// AuthService butuh expo di vitest — TIDAK: login ditolak dibuktikan di
// tes AuthService T-202, di sini cukup assert disabled tersimpan).
// Ubah role user ⇒ pakar ⇒ berhasil.
```

- [ ] **Step 2: Jalankan tes — harus GAGAL**

Run: `npx vitest run src/services/__tests__/admin.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementasi `src/services/admin.ts`**

Tiap fungsi yang mengubah admin menghitung dulu jumlah admin (`daftarPengguna` filter role admin — repo butuh metode `daftarSemua(): Promise<Pengguna[]>`; tambahkan ke interface + implementasi di commit ini): bila target adalah satu-satunya admin dan aksi akan menghilangkannya (turun role / hapus / nonaktifkan? — nonaktifkan admin terakhir JUGA dilarang: akun nonaktif tidak bisa login ⇒ sama dengan menghapus admin) ⇒ throw `Error(ADMIN_TERAKHIR)`. `nonaktifkanPengguna` untuk non-admin ⇒ teruskan ke repo.

- [ ] **Step 4: Jalankan tes admin — harus HIJAU**

Run: `npx vitest run src/services/__tests__/admin.test.ts`
Expected: PASS.

- [ ] **Step 5: Tulis tes gagal `src/ui/__tests__/KelolaPengguna.test.tsx` (jest)**

```tsx
// Daftar merender 3 pengguna (nama + email + role); ubah role user ⇒
// pakar berhasil; tombol turunkan/hapus pada admin TERAKHIR nonaktif
// (atau ketuk ⇒ galat ADMIN_TERAKHIR tampil); nonaktifkan user ⇒
// badge "Nonaktif" tampil; hapus user ⇒ baris hilang.
```

- [ ] **Step 6: Jalankan tes — harus GAGAL**

Run: `npx jest src/ui/__tests__/KelolaPengguna.test.tsx`
Expected: FAIL.

- [ ] **Step 7: Implementasi `KelolaPengguna` + layar `admin/pengguna.tsx`**

Daftar pengguna (FlatList, tiap baris: nama, email, Chip role, badge nonaktif); ubah role (Chip/picker); toggle nonaktif; hapus (Dialog konfirmasi). Aksi pada admin terakhir dinonaktifkan di UI (tombol `disabled` + keterangan) DAN ditolak service (pertahanan ganda). Wrapper `app/admin/pengguna.tsx` tetap di dalam `<RequireRole peran={['admin']}>` (T-204).

- [ ] **Step 8: Jalankan tes — harus HIJAU**

Run: `npx jest src/ui/__tests__/KelolaPengguna.test.tsx`
Expected: PASS.

- [ ] **Step 9: Verifikasi penuh + centang + commit**

Run: `npm run typecheck && npm run lint && npm test && npm run cek:kelas`
Expected: semua hijau.
Centang T-207 di `docs/PROGRESS.md`. Commit:
```bash
git add src/services/admin.ts src/services/__tests__/admin.test.ts src/ui/components/KelolaPengguna.tsx src/ui/__tests__/KelolaPengguna.test.tsx app/admin/pengguna.tsx src/data/repositories/user.ts src/content/strings.ts docs/PROGRESS.md
git commit -m "T-207: Kelola pengguna admin"
```

---

## Gerbang Fase 2 (§17.1)

- [ ] **Cek commit:** `git log --oneline main..HEAD` ⇒ satu commit per task (T-202, T-201, T-203, T-204, T-205, T-206, T-207 — urutan eksekusi T-202 dulu, DEC-42).
- [ ] **Perintah:** `npm run typecheck`, `npm run lint`, `npm run cek:kelas`, `npm test` — semua hijau.
- [ ] **E2E (Expo Go, HP pemilik):** (1) instalasi baru: Setup Admin muncul, tidak bisa dilewati; (2) login sandi benar/salah/kunci 30 dtk; (3) sesi bertahan setelah restart aplikasi; (4) tamu masuk tanpa akun, hasil tamu tidak tersimpan; (5) rute `pakar/*` + `admin/*` redirect bila tak berhak; (6) riwayat tersimpan + detail identik + hapus; (7) ganti sandi + hapus akun (cascade); (8) admin: ubah role, nonaktifkan, larangan admin terakhir.
- [ ] **Matriks DoD:** task × butir DoD PRD §16 Fase 2 + DoD global §16.0.
- [ ] Perbarui `PROGRESS.md` + `DECISIONS.md`, tulis `docs/superpowers/gates/2026-11-25-gerbang-fase-2.md`, lalu **berhenti** menunggu persetujuan pemilik.

## Self-review

1. **Spec coverage:** PRD §16 Fase 2 (T-201–T-207) semua punya task. §6.4 (PBKDF2 ≥ 100.000 iterasi, salt 16 byte, kunci 5 gagal/30 dtk, sesi 30 hari, parameterized SQL, zod) → T-202. §7.1 (peta navigasi) → T-201. §7.4 (sequence login/setup) → T-202/T-203. §4.1 (matriks) → T-204. §10.2 (DDL users/riwayat/app_meta — sudah ada, tanpa migrasi baru) → T-202/T-205. DESIGN §18.2 → T-203. §17.1 gerbang → bagian Gerbang di atas.
2. **Step scan:** tiap langkah menghasilkan satu hal yang bisa ditulis (nama tes + assertion, atau signature + nilai PRD). Tidak ada langkah "TBD"/"tangani edge case".
3. **Type consistency:** `Pengguna`/`PenggunaBaru` dari T-103 dipakai di T-202/T-205/T-207 tanpa definisi ulang; `Role`/`Peran`/`can()` dari T-004; `HasilDeteksi` dari T-106; `RiwayatRepository` dari T-103; `PenyimpananSesi`/`SecureStoreSesi` didefinisikan sekali di T-202 dan dipakai T-201/T-203/T-205.
4. **Review Focus:** kelima butir di atas masing-masing dipasangkan ke tes pemiliknya (T-202 butir 1–2, T-201 butir 3–4, T-205/T-206 butir 5).
5. **Proportion:** rencana ini (~430 baris) vs PRD §16 Fase 2 (~30 baris blok task) + §6.4/§7.1/§7.4/§10.2 (~200 baris acuan) — lebih panjang karena mengunci keputusan antar-task (urutan swap, hashing, sesi, kunci, tamu) yang tidak tertulis di PRD; badan kode tidak ditulis, hanya signature + assertion + nilai PRD.
