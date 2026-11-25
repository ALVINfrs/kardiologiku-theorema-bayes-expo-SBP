# PROGRESS.md

Centang saat task **selesai dan DoD terpenuhi**. Format catatan: `YYYY-MM-DD, 1-2 baris, file utama`.

## FASE 0: Setup dan fondasi

- [x] **T-001** Inisialisasi proyek — 2026-11-25, scaffold Expo SDK 58 + TS strict + eslint/prettier/vitest, typecheck/lint/test hijau, bundle Android sukses (2.8 MB). File: package.json, app.json, app/, src/lib/**tests**/smoke.test.ts, vitest.config.mts, eslint.config.js. (Cek tampil di HP pemilik menyusul di gerbang Fase 0.)
- [x] **T-002** Tema, NativeWind, dan UI kit — 2026-11-25, NativeWind 4.2.7 + Tailwind 3.4.19, 13 komponen DESIGN §6 + galeri dev, typecheck/lint/test hijau (12 tes), cek:kelas hijau + tes negatif lolos, bundle Android 6.6 MB. File: src/ui/theme.ts, themeVars.ts, fonts.ts, components/, app/dev/galeri.tsx, tailwind.config.js, scripts/cek-kelas.ts. (Tes komponen di Jest+jest-expo, DEC-32; tes logika murni tetap Vitest.)
- [x] **T-003** Skeleton navigasi — 2026-11-25, semua rute §6.2 sebagai placeholder + tab 5 (ikon DESIGN §11), gerbang stub redirect ke tabs, typecheck/lint/test hijau, bundle Android sukses. File: app/(tabs)/_layout.tsx, app/index.tsx, app/**/… (31 berkas rute), src/ui/components/LayarPlaceholder.tsx. (Cek tiap rute terbuka tanpa crash menyusul di gerbang Fase 0 via Expo Go.)
- [x] **T-004** Tipe dan utilitas — 2026-11-25, kontrak §9.4 di `src/engine/types.ts`, rng mulberry32, format id-ID, rbac.can + matriks (DEC-33), strings kanonik §12; 24 tes hijau total. File: src/engine/types.ts, src/lib/{rng,format,rbac}.ts, src/content/strings.ts.
- [x] **T-005** Motion kit — 2026-11-25, preset DESIGN §16 (durasi ≤400 ms, jejak 600–900, hitung-naik 700, pegas bar 18/160), TraceDraw/CountUp/PressScale/Stagger + useReduceMotion (sistem + override manual); galeri menampilkan tiap gerak + saklar reduceMotion; 34 tes hijau total. File: src/ui/motion.ts, src/ui/useReduceMotion.ts, src/ui/components/motion.tsx, jest.setup.js, jest.resolver.js.
- [x] **T-006** Logo, splash, dan ikon aplikasi — 2026-11-25, LogoMark (terang/gelap/mono, 24/72), LogoHero (satu gambar AI statis: jantung + EKG nyatu, + denyut), LogoLockup, Splash §17.5 (≤1,6 dtk / 600 ms statis), ikon app + adaptive + monochrome di app.json; ATTRIBUTION.md lengkap (gambar dilabeli AI); 39 tes hijau total. Revisi 11:04 WIB (DEC-37): gambar hero diganti ke satu gambar jadi ber-EKG, JejakEkgSkia dihapus. Revisi 11:10 WIB (DEC-38): splash pakai jantung realistis + wordmark saja tanpa tanda kecil; app.json splash image → assets/splash-hero.png. File: src/ui/components/Logo.tsx, assets/logo/jantung-hero.webp, assets/splash-hero.png, assets/icon-*.png, app.json, app/_layout.tsx.

**Gerbang Fase 0: DITUTUP 2026-11-25 11:43 WIB** atas perintah pemilik ("Oke aman, Gass fase selanjutnya") — merge `fase-0-setup` → `main` + tag `fase-0-selesai`; E2E HP **belum dijalankan** (dicatat jujur di laporan gerbang; cek HP tetap bisa via link Expo Go yang masih jalan). Laporan: `docs/superpowers/gates/2026-11-25-gerbang-fase-0.md`. Keputusan: DEC-39.

## FASE 1: Deteksi inti

- [x] **T-101** Modul seed KB + validator — 2026-11-25, `KB`/`VERSI_KB` dari `docs/kb-seed.v0.1.json` (satu sumber, tanpa salinan) + skema zod v4 + `validasiBasisPengetahuan` (port acuan + zod); validator `[]` untuk seed, 12 hipotesis/24 variabel, prior = 1; 45 tes hijau total (vitest 18 + jest 27), export Android sukses (Metro membundel JSON seed). File: src/knowledge/{seed,validate}.ts, src/knowledge/__tests__/seed.test.ts, vitest.config.mts.
- [x] **T-102** SQLite, migrasi, seeding — 2026-11-25, `SqlExecutor` + `dapatkanDb` (dynamic import expo-sqlite 58.0.18) + migrasi #1 (DDL §10.2 verbatim, `user_version` = 1) + `seedKbIfNeeded` (upsert, hormat `diubah_pakar`, `kb_versi` tercatat); tes via adapter `node:sqlite` in-memory; 49 tes hijau total (vitest 22 + jest 27). File: src/data/{db,migrations,seed}.ts, src/data/__tests__/{bantuanNode,migrasi.test}.ts.
- [x] **T-103** Repository — 2026-11-25, `KbRepository.muat()` deep-equal seed (round-trip SQLite eksak) + `SetelanRepository` baca/tulis + antarmuka `RiwayatRepository`/`UserRepository` (implementasi T-205/T-202); 51 tes hijau total (vitest 24 + jest 27). File: src/data/repositories/{kb,setelan,riwayat,user}.ts, src/data/__tests__/repositories.test.ts.
- [x] **T-104** Mesin inferensi Bayes — 2026-11-25, `infer`/`kemungkinanBukti`/`normalisasi`/`pendorong` (port acuan; validator tetap di T-101); **12 kasus emas hijau** (±0,1 pp), Σ posterior = 1, tanpa bukti = prior, benchmark < 20 ms; 71 tes hijau total (vitest 44 + jest 27). File: src/engine/bayes.ts, src/engine/__tests__/bayes.test.ts.
- [x] **T-105** Evaluator red flag — 2026-11-25, `evaluasiRedFlag` R1–R7 (port acuan, verbatim §11.2; R5 mengecualikan R6; urut darurat > segera > waspada); 80 tes hijau total (vitest 53 + jest 27). File: src/engine/redflag.ts, src/engine/__tests__/redflag.test.ts.
- [x] **T-106** Store deteksi + DeteksiService — 2026-11-25, `useDeteksi` (zustand murni; setMode awam menghapus bukti ekg, hasil dihitung ulang otomatis, reset ke state awal) + `DeteksiService.hitung` (infer + red flag, memoized kunci JSON.stringify(bukti)); 86 tes hijau total (vitest 59 + jest 27). File: src/store/deteksi.ts, src/services/deteksi.ts + tes.
- [x] **T-107** Wizard Deteksi — 2026-11-25, `WizardDeteksi` (mode awam/lanjutan, langkah denyut→gejala→risiko→ekg, 24 variabel data-driven, TriToggle/Chip, validasi min 1 jawaban → /hasil) + wrapper `app/(tabs)/deteksi.tsx`; 91 tes hijau total (vitest 59 + jest 32), export Android sukses. Catatan: jest.config.js ditambah transform `.mjs` + `lucide-react-native` di transformIgnorePatterns (ikon lucide hanya ada build ESM); tes komponen zustand pakai query async findBy* + re-query elemen setelah render ulang (hindari overlapping act). File: src/ui/components/WizardDeteksi.tsx, src/ui/__tests__/WizardDeteksi.test.tsx, app/(tabs)/deteksi.tsx, src/content/strings.ts, jest.config.js.
- [x] **T-108** Panel probabilitas live — 2026-11-25, `PeluangLive` (top 3 posterior + ProbBar, bisa dilipat, header `peluang-live-header` 48dp) dipasang di `WizardDeteksi`; `ProbBar` kini menganimasikan lebar via `useAnimatedStyle` + `withSpring(PEGAS_BAR)`, hormat reduceMotion. 95 tes hijau total (vitest 59 + jest 36), export Android sukses. Catatan: `getByRole('progressbar')` tidak cocok di RNTL v14 (0 hasil) — hitung bar lewat testID `probbar-isi`; `act()` sinkron di sekitar update store merusak tes berikut (render kosong) — panggil setBukti langsung + findByText async. File: src/ui/components/PeluangLive.tsx, src/ui/__tests__/PeluangLive.test.tsx, src/ui/components/WizardDeteksi.tsx, src/ui/components/ProbBar.tsx, src/content/strings.ts.
- [x] **T-109** Layar Hasil — 2026-11-25, `LayarHasil` (hero top-1 uppercase + persen + SeverityBadge + saran; top 3 / "Lihat semua 12"; banner red flag urut prioritas; banner data estimasi; disclaimer; Kenapa → /kenapa; 3 tombol fase berikut nonaktif berlabel "segera"; Darurat → `bukaDarurat()` tel:119; Ulangi reset + replace; Dialog otomatis bila flag darurat) + `src/lib/tautan.ts` (`bukaTautan`, `bukaDarurat`). 103 tes hijau total (vitest 59 + jest 44), export Android sukses. Catatan: `jest.mock` factory untuk modul lokal TIDAK jalan di repo ini (named import jadi `undefined`, terbukti di probe — mock paket CJS seperti expo-router jalan); mock modul lokal pakai `jest.spyOn` pada namespace import. `jest.mock('@/lib/tautan')` dari rencana juga tidak mencegat import relatif — mapper sudah dihapus dari jest.config.js. File: src/ui/components/LayarHasil.tsx, src/ui/__tests__/LayarHasil.test.tsx, src/lib/tautan.ts, app/hasil.tsx, src/content/strings.ts.
- [x] **T-110** Layar "Kenapa hasilnya begini?" — 2026-11-25, `LayarKenapa` (5 bagian: rumus, tabel prior 12 hipotesis, bukti→kecocokan per langkah untuk top 3, kali + normalisasi, pendorong utama) + `formatSkor` (notasi ilmiah bila |n| < 1e-4, desimal 4 angka bila lebih besar, 0 ⇒ '0', koma Indonesia). 109 tes hijau total (vitest 62 + jest 47), export Android sukses. Catatan: rencana menulis prior normal '30,0%', tapi formatPersen (toLocaleString) menampilkan '30%' — tes memakai nilai sebenarnya. Pendorong: tampil 3 teratas + 2 terbawah (tanpa duplikat, urutan pendorong() dipertahankan), tanda dari nilai rasio (≥ 1 → '+', < 1 → '−'). Tes notasi ilmiah memakai bukti G10 (skor top-2 '4,5e-6'). File: src/ui/components/LayarKenapa.tsx, src/ui/__tests__/LayarKenapa.test.tsx, app/kenapa.tsx, src/lib/format.ts, src/lib/__tests__/format.test.ts, src/content/strings.ts.
- [x] **T-111** Onboarding, Beranda, Pengaturan dasar, Tentang — 2026-11-25, `SetelanService` (`src/services/setelan.ts`: SecureStore `tema`/`haptic`/`reduce_motion`/`onboarding_selesai`, default tema sistem + haptic nyala + gerak sistem + onboarding belum selesai) + `Onboarding` (3 slide: logo, ketuk jantung → TraceDraw digambar ulang, disclaimer + persetujuan wajib; "Lewati" hanya slide 1–2; Lanjut slide 3 nonaktif sampai dicentang → simpan + replace /(tabs)) + `Beranda` (Halo + gear Pengaturan, strip TraceDraw, 4 tombol aksi, "Hasil terakhir" hanya bila ada bukti, Darurat → tel:119, disclaimer) + `app/pengaturan.tsx` (Chip tema Sistem/Terang/Gelap → setColorScheme light/dark/system; Switch haptic; Chip gerak Sistem/Penuh/Kurangi → usePengaturanGerak.setManual null/false/true) + `app/tentang.tsx` (versi KB 0.1.0, status estimasi + banner, 10 acuan, disclaimer panjang, atribusi jantung) + gerbang `app/index.tsx` (bacaSetelan → onboarding ? /(tabs) : /(onboarding); T-201 menambah cek sesi) + `app/_layout.tsx` (terapkan tema + gerak tersimpan begitu font siap; setColorScheme dari useColorScheme nativewind, bukan useTema — koreksi atas rencana). 124 tes hijau total (vitest 62 + jest 62), export Android sukses. Catatan: factory `jest.mock` modul ES (a) wajib `__esModule: true`, (b) TIDAK BOLEH membaca nilai variabel mock di luar — factory jalan sebelum `const` dievaluasi (import di-hoist), jadi buat `jest.fn()` DI DALAM factory lalu ambil lewat modul ter-mock (atau tutup variabel di dalam closure seperti mock expo-router). `setColorScheme` asli nativewind melempar di Jest ("Unable to manually set color scheme without using darkMode: class") — mock 'nativewind' di Pengaturan.test.tsx. Button: `nonaktif = disabled || loading` jadi `undefined` (bukan `false`) saat aktif — tes memakai `toBeFalsy()`. Tambahan string: ONBOARDING_PERSETUJUAN. File: src/services/setelan.ts, src/ui/components/Onboarding.tsx, src/ui/components/Beranda.tsx, app/pengaturan.tsx, app/tentang.tsx, app/index.tsx, app/_layout.tsx, app/(onboarding)/index.tsx, app/(tabs)/index.tsx, src/ui/__tests__/{SetelanService,Onboarding,Beranda,Pengaturan,Tentang}.test.*, src/content/strings.ts, app.json + package.json + package-lock.json (expo-secure-store 58.0.3).

**Gerbang Fase 1: DITUTUP 2026-11-25 13:45 WIB** atas perintah pemilik ("Oke aman setuju merge Dan lanjut fase 2") — merge `fase-1-deteksi-inti` → `main` + tag `fase-1-selesai`; E2E HP belum dijalankan saat penutupan, lalu pemilik mengetes di HP ~14:00 WIB dan menyatakan "aman" (verdict umum; hasil per butir tidak dilaporkan — lihat addendum di laporan gerbang). Laporan: `docs/superpowers/gates/2026-11-25-gerbang-fase-1.md`. Keputusan: DEC-40, DEC-41.

## FASE 2: Auth dan role (lokal)

- [x] **T-201** Setup Admin dan gerbang sesi — 2026-11-25 — `SetupAdmin` (LogoHero + 4 field + validasi skemaDaftar + galat inline + tanpa Lewati/Kembali) + route `app/(setup)/setup-admin.tsx` + gerbang `app/index.tsx` (urutan WAJIB: users 0 ⇒ Setup Admin; sesi aktif ⇒ tabs; tanpa sesi ⇒ onboarding/login) + `AuthService.hitungPengguna()` (gerbang butuh jumlah pengguna; sketsa tes di plan memang menyiratkan hitung lewat service) + akhir Onboarding jadi bergantung sesi (sesi ⇒ tabs, tanpa sesi ⇒ login). Penyimpangan plan: file tujuan-selesai bukan `app/(onboarding)/index.tsx` (pembungkus tipis) melainkan komponen `Onboarding` (tempat `router.replace` berada); tes T-111-nya diperbarui + 1 kasus baru (tanpa sesi ⇒ login). Catatan: 4 tes gerbang mencetak peringatan act() di konsol (setState di useEffect async di luar act) — tes hijau via waitFor, tidak berbahaya. String: SETUP_ADMIN_* + AUTH_NAMA_KOSONG/AUTH_EMAIL_TIDAK_VALID/AUTH_SANDI_PENDEK (dipakai ulang T-203). Tes: SetupAdmin 9 (5 komponen + 4 gerbang), Onboarding +1. Total suite: 158 (vitest 76 + jest 82). File: src/ui/components/SetupAdmin.tsx, src/ui/__tests__/SetupAdmin.test.tsx, app/index.tsx, app/(setup)/setup-admin.tsx, src/ui/components/Onboarding.tsx, src/ui/__tests__/Onboarding.test.tsx, src/services/auth.ts, src/content/strings.ts.
- [x] **T-202** AuthService + UserRepository + hashing — 2026-11-25, dieksekusi PERTAMA (DEC-42: T-201 butuh implementasi repo+service ini) — `kataSandi.ts` (PBKDF2-HMAC-SHA256 via @noble/hashes `pbkdf2Async`, 100.000 iterasi, dkLen 32, salt 16 byte expo-crypto, hex, `kdf` = `pbkdf2-sha256:100000:32`, banding waktu-konstan loop XOR) + `AuthService` (daftar/login/logout/sesiAktif/setupAdmin/masukTamu, sesi SecureStore 30 hari, kunci 5 gagal ⇒ 30 dtk di `app_meta`, pesan galat generik + hash dummy untuk email tak dikenal/nonaktif, `useSesi` zustand, tamu = memori saja) + `UserRepositorySqlite` (interface T-103 + `hitung`/`hapus`/`perbaruiLoginTerakhir`; cascade FK terbukti: hapus pengguna ⇒ riwayat hilang) + `PenyimpananSesi`/`SecureStoreSesi` + `PenyimpananKunci`/`AppMetaKunci` (injeksi untuk tes). Tes: kataSandi 5, userRepository 6, AuthService 10 (Jest), sesi 3. Catatan: @noble/hashes ESM-only ⇒ tambah ke allowlist `transformIgnorePatterns` jest.config.js (pola T-107); dynamic `import()` tidak jalan di Jest (tanpa `--experimental-vm-modules`) ⇒ expo-crypto di-import statis + di-mock DEC-40; import harus di ATAS `jest.mock` (lint `import/first`, pola T-111). File: src/services/{kataSandi,auth}.ts, src/services/__tests__/kataSandi.test.ts, src/data/repositories/user.ts, src/data/__tests__/userRepository.test.ts, src/store/{sesi.ts,__tests__/sesi.test.ts}, src/ui/__tests__/AuthService.test.tsx, src/content/strings.ts (AUTH_*), jest.config.js, package.json + package-lock.json (expo-crypto ~58.0.8, @noble/hashes ^2.4.0).
- [x] **T-203** UI Login/Daftar/Tamu/Logout — 2026-11-25 — `Login` + `Daftar` (DESIGN §18.2: judul, TraceDraw reaktif — fokus ⇒ alir pelan 1500 ms, valid ⇒ satu denyut, galat ⇒ mendatar 300 ms + haptic galat + pesan inline; validasi inline email + sandi ≥ 8; tampil/sembunyi sandi; meter kekuatan 3 segmen; keyboard-avoiding; fokus cincin trace; Tamu ghost ⇒ /(tabs); tautan silang login⇄daftar) + `FieldAuth` bersama (FieldTeks/FieldSandi/MeterKekuatan + `kekuatanSandi` murni) + perluasan `TraceDraw` (`mode` normal/datar, `ulangi`, `durasiMs`) + route `app/(auth)/login.tsx` + `daftar.tsx`. Catatan: `FieldAuth.tsx` + perluasan `TraceDraw` tidak ada di daftar file plan — dibuat karena jejak reaktif butuh API komponen dan field dipakai dua layar; `AUTH_KONFIRMASI_BEDA` generik menggantikan `SETUP_ADMIN_KONFIRMASI_BEDA` (SetupAdmin + tesnya ikut diubah, teks sama); `AUTH_TAMU` tidak ditambah terpisah (sudah tercakup `AUTH_MASUK_TAMU`); Login memvalidasi sandi ≥ 8 inline (DESIGN §18.2) di atas `skemaMasuk` service (min 1). Tes: Login 9, Daftar 7. Total suite: 174 (vitest 76 + jest 98). Catatan flake: run `npm test` pertama 1 suite gagal (beban CPU, seperti flake timeout T-202); re-run hijau 19/19. File: src/ui/components/{Login,Daftar,FieldAuth}.tsx, src/ui/components/motion.tsx (TraceDraw), src/ui/__tests__/{Login,Daftar}.test.tsx, app/(auth)/{login,daftar}.tsx, src/content/strings.ts, src/ui/components/SetupAdmin.tsx + src/ui/__tests__/SetupAdmin.test.tsx (unifikasi string).
- [x] **T-204** RBAC — 2026-11-25 — `RequireRole({ peran, ke = '/(tabs)', children })` (baca `useSesi`: pengguna?.role, tamu/tanpa-sesi ⇒ 'tamu'; cocok ⇒ children, tidak ⇒ `<Redirect>`) + guard `app/pakar/index.tsx` (['pakar', 'admin']) + `app/admin/pengguna.tsx` (['admin']); isi layar tetap placeholder sampai T-207/T-506. Catatan: allowlist eksplisit — admin TIDAK otomatis lolos penjaga pakar saja (pemanggil mencantumkan semua peran yang diizinkan); `ke` bertipe `Href` expo-router (bukan `string`, typecheck menolak). Tes: 9. Total suite: 183 (vitest 76 + jest 107). File: src/ui/components/RequireRole.tsx, src/ui/__tests__/RequireRole.test.tsx, app/pakar/index.tsx, app/admin/pengguna.tsx.
- [ ] **T-205** Riwayat
- [ ] **T-206** Profil
- [ ] **T-207** Kelola pengguna (admin)

## FASE 3: Deteksi pintar

- [ ] **T-301** Pertanyaan adaptif
- [ ] **T-302** Bagaimana kalau?
- [ ] **T-303** Tap Nadi
- [ ] **T-304** Tren riwayat
- [ ] **T-305** Ekspor PDF

## FASE 4: Simulasi jantung 3D + EKG

- [ ] **T-400** Spike 3D (go/no-go)
- [ ] **T-401** Irama, BeatScheduler
- [ ] **T-402** EkgSynth + EkgStrip
- [ ] **T-403** Geometri jantung + KonduksiModel
- [ ] **T-404** HeartView 2D (fallback permanen)
- [ ] **T-405** HeartView 3D
- [ ] **T-406** Layar Simulasi
- [ ] **T-407** Mode khusus
- [ ] **T-408** Haptic, reduceMotion, pengaturan 3D/2D
- [ ] **T-409** Validasi morfologi dan performa

## FASE 5: Edukasi, kuis, gamifikasi, mode pakar

- [ ] **T-501** Konten seed
- [ ] **T-502** UI Edukasi (hub dan Referensi)
- [ ] **T-503** Klien PubMed
- [ ] **T-504** Berita
- [ ] **T-505** Kasus pasien virtual (mesin)
- [ ] **T-506** Mode Pakar
- [ ] **T-507** Ekspor/impor KB JSON
- [ ] **T-508** Migrasi #2 dan repository belajar
- [ ] **T-509** Model blok artikel + pembaca interaktif
- [ ] **T-510** Ilustrasi kode + gambar berlisensi
- [ ] **T-511** Artikel seed + bank soal seed
- [ ] **T-512** Mesin BKT, pemilih soal, rekomendasi
- [ ] **T-513** UI Kuis + rekomendasi di Hasil Deteksi
- [ ] **T-514** Gamifikasi dan Peta Belajar

## FASE 6: Pengujian dan finalisasi

- [ ] **T-601** Evaluasi akurasi vs kasus rujukan
- [ ] **T-602** Uji usability (SUS)
- [ ] **T-603** QA aksesibilitas dan performa
- [ ] **T-604** Build dan dokumentasi
- [ ] **T-605** (Opsional) Adapter server

## Catatan sesi

- (kosong)
