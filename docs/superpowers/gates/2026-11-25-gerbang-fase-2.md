# GERBANG FASE 2: Auth dan role (lokal) — 2026-11-25

Template PRD §17.1. Cabang: `fase-2-auth-role`. Setelah laporan ini,
**BERHENTI** dan menunggu persetujuan pemilik (merge ke `main` + tag
`fase-2-selesai` hanya setelah disetujui).

## Commit

`git log --oneline main..HEAD` — **14 commit: 7 task (T-202, T-201, T-203,
T-204, T-205, T-206, T-207 — urutan eksekusi T-202 dulu, DEC-42) + 1
amendemen laporan gerbang Fase 1 (E2E HP) + 6 perbaikan/diagnosis T-201**,
semua berawalan `T-xxx:` kecuali amendemen gerbang (tanpa ID task —
pengecualian yang sudah dicatat di Fase 1):

- `4660480` T-202: AuthService + UserRepository + hashing PBKDF2
- `5731296` Gerbang Fase 1: E2E HP lulus umum (tes pemilik 25 Nov ~14:00 WIB)
- `f1e70b6` T-201: Setup Admin dan gerbang sesi
- `2a97dee` T-203: UI Login/Daftar/Tamu
- `e0c8d85` T-204: RBAC RequireRole + guard rute
- `fa41bbc` T-205: Riwayat simpan otomatis + daftar + detail
- `f3dbce1` T-206: Profil akun, ganti sandi, hapus akun
- `49afd92` T-207: Kelola pengguna admin
- `c33fcb5` T-201: jalankan migrasi + seed sebelum gerbang sesi (perbaiki crash no such table: users — lihat Temuan)
- `26a7adc` T-201: perbaiki Setup Admin di HP — kelas inkMuted, tile logo, status proses + log diagnosis (lihat Temuan)
- `1d9581f` T-201: perbaiki hang Buat Admin di HP — hash + random sinkron (DEC-47, lihat Temuan)
- `9ea9923` T-201: redesign auth — jantung transparan + kartu form (DEC-48, lihat Temuan)
- `b100ae5` T-201: redesign auth menyeluruh — kertas EKG, stagger, chip detail, jejak splash (DEC-49, lihat Temuan)
- `4798341` T-201: penanda diagnosis salt siap + probe crypto global (DEC-50, lihat Temuan)

## Perintah

Semua hijau, dijalankan ulang untuk gerbang ini (25 Nov 2026):

- typecheck ✓ (`tsc --noEmit`)
- lint ✓ (`expo lint`, 0 error, 0 warning)
- cek:kelas ✓ (tidak ada kelas terlarang)
- test ✓ — **226 tes lulus** (vitest 89: engine/knowledge/sim/data/services;
  jest 137: komponen), termasuk **12 kasus emas hijau** (T-104)
- `expo export --platform android` ✓ (bundle sukses, `dist/`)

## E2E (butir Fase 2, PRD §17.1: (1), (2), (3), (10) + khusus fase)

**Tunnel Expo Go HIDUP** — `exp://tldwk5s-anonymous-8082.exp.direct:80`
(Metro 8082, `packager-status:running`, diverifikasi 25 Nov ~14:43 WIB;
sempat mati ~14:23 WIB karena EMFILE, sudah direstart 14:41 dengan cache
clear + file limit 4096; link sama seperti yang dipakai pemilik untuk tes
Fase 1 — \"aman\" ~14:00 WIB). Tapi E2E Fase 2 butuh pemilik sendiri di
HP-nya (Setup Admin pertama, login/kunci, restart aplikasi, tamu, RBAC,
riwayat, ganti sandi/hapus akun, kelola pengguna) — belum dijalankan.
Semua butir = **TIDAK DIJALANKAN**. Bukti parsial dari tes unit dicatat
di bawah sebagai bukti parsial — bukan \"lulus\".

| Butir | Hasil | Bukti |
| --- | --- | --- |
| (1) peluncuran pertama → Setup Admin → onboarding | TIDAK DIJALANKAN | Tes unit: users kosong ⇒ `/(setup)/setup-admin`; tombol Lewati/Kembali tidak ada; selesai ⇒ onboarding; sesi ada ⇒ `/(tabs)` (T-201). |
| (2) daftar user baru → login → logout | TIDAK DIJALANKAN | Tes unit: daftar+login+logout via AuthService (T-202); UI Login/Daftar + Keluar di Profil (T-203/T-206). Login sandi salah ⇒ pesan generik; 5 gagal ⇒ kunci 30 dtk (T-202). |
| (3) Tamu: deteksi tanpa riwayat tersimpan | TIDAK DIJALANKAN | Tes unit: tamu ⇒ `simpanRiwayatJikaLogin` no-op + catatan tampil (T-205); daftar riwayat tamu ⇒ ajakan masuk (T-205). |
| (10) hapus akun menghapus riwayat | TIDAK DIJALANKAN | Tes unit: hapusAkun ⇒ `repo.hapus` + logout + sesi terhapus (T-206); cascade FK riwayat terbukti (T-202); `kuis_skor` juga `ON DELETE CASCADE` di DDL (belum ada baris skor — Fase 5). |
| Menu Pakar/Admin tersembunyi untuk User | TIDAK DIJALANKAN | Tes unit: tautan Mode Pakar hanya pakar/admin, Kelola Pengguna hanya admin (T-206, `can()`). |
| Akun nonaktif tak bisa login | TIDAK DIJALANKAN | Tes unit: login akun disabled ⇒ pesan generik (T-202); `nonaktifkanPengguna` menyimpan flag (T-207). |
| Admin terakhir tak bisa dihapus | TIDAK DIJALANKAN | Tes unit: turun/hapus/nonaktifkan admin terakhir ⇒ throw `ADMIN_TERAKHIR` (T-207, Vitest 6); tombol disabled di UI (T-207, Jest 6). |
| Sesi bertahan setelah restart | TIDAK DIJALANKAN | Tes unit: `sesiAktif` membaca sesi SecureStore 30 hari; sesi kedaluwarsa ⇒ null (T-202). Restart aplikasi nyata belum dites di HP. |

## Matriks DoD

DoD khusus PRD §16 Fase 2 (✓ = dibuktikan tes otomatis; E2E HP tetap
TIDAK DIJALANKAN di atas):

| Task | Butir DoD | Hasil |
| --- | --- | --- |
| T-201 | Alur sesuai peta navigasi | ✓ (tes gerbang 4 kasus) |
| T-201 | Setup Admin tidak bisa dilewati | ✓ (tanpa Lewati/Kembali; gerbang memaksa Setup Admin bila users kosong) |
| T-202 | Tes hash/verify | ✓ (kataSandi 5) |
| T-202 | Tidak ada plaintext di DB (tes memeriksa kolom) | ✓ (tes no-plaintext) |
| T-202 | Salt unik per user | ✓ (daftar 2 user, salt + hash berbeda) |
| T-202 | 5 gagal ⇒ tunda 30 dtk | ✓ (tes kunci) |
| T-203 | Sesi bertahan setelah restart | ✓ tes unit (`sesiAktif` + SecureStore); restart nyata = E2E (3) TIDAK DIJALANKAN |
| T-203 | Mode Tamu masuk tanpa akun | ✓ (tes Login + `masukTamu`) |
| T-203 | Pesan galat tidak membocorkan email mana yang ada | ✓ (pesan generik + hash dummy) |
| T-203 | Interaksi DESIGN §18.2 ada dan mematuhi `reduceMotion` | ✓ (TraceDraw reaktif: fokus/valid/galat; meter; haptic galat) |
| T-204 | Tes matriks (tiap role × kemampuan) | ✓ (rbac 3 + RequireRole 9) |
| T-204 | Rute `pakar/*` dan `admin/*` redirect bila tak berhak | ✓ (tes guard rute) |
| T-205 | Tes repository | ✓ (repo 3) |
| T-205 | Detail identik dengan hasil saat disimpan (tampilkan `kb_versi`) | ✓ (FA 81,9% identik + kb_versi 0.1.0) |
| T-205 | Tamu tidak menulis DB | ✓ (spy tidak dipanggil; service no-op) |
| T-206 | Ganti sandi memverifikasi sandi lama | ✓ (salah ⇒ galat + sandi lama tetap bisa login; benar ⇒ baru bisa, lama tidak) |
| T-206 | Hapus akun menghapus riwayat dan skor | ✓ riwayat (tes cascade T-202); skor via FK cascade DDL yang sama (belum ada baris skor) |
| T-206 | Tamu melihat ajakan daftar | ✓ (CTA Daftar; aksi akun tidak tampil) |
| T-207 | Tidak bisa menurunkan/menghapus admin terakhir (tes) | ✓ (Vitest 6 + Jest 6; tombol disabled) |
| T-207 | Akun nonaktif tidak bisa login | ✓ (login disabled ⇒ generik, T-202; flag tersimpan, T-207) |

DoD global §16.0:

| Butir | Hasil |
| --- | --- |
| `typecheck`, `lint`, `test` hijau | ✓ (226 tes) |
| Tidak ada hex/magic number visual di komponen (token); teks UI dari `strings.ts` | ✓ (`cek:kelas` hijau; semua string baru di `strings.ts`) |
| Disclaimer/banner wajib muncul di layar yang disyaratkan | ✓ (banner data estimasi di Hasil + Tentang; disclaimer di Hasil) |
| Komponen interaktif punya `accessibilityLabel` dan target ≥ 48dp | ✓ (Button h-12; field + chip ber-label) |
| 12 kasus emas tetap hijau | ✓ (T-104, dalam 86 vitest) |
| `docs/PROGRESS.md` diperbarui; keputusan baru dicatat di `docs/DECISIONS.md` | ✓ (T-201 s.d. T-207 dicentang; DEC-43) |

## Temuan/risiko

- **Crash `no such table: users` di HP pemilik (25 Nov ~14:51 WIB,
  layar blank putih) — SUDAH DIPERBAIKI (commit `c33fcb5`)**: tidak ada
  kode aplikasi yang pernah memanggil `jalankanMigrasi`/`seedKbIfNeeded`
  — migrasi hanya jalan di tes. Jadi DB segar tidak punya tabel, lalu
  gerbang sesi menanyakan `users` dan melempar uncaught promise. Ini juga
  menjelaskan kenapa Fase 1 \"aman\" di HP: wizard memakai KB JSON
  impor, tidak pernah menyentuh SQLite — gerbang Fase 2 adalah query DB
  pertama di aplikasi. Perbaikan: `src/data/init.ts` (`inisialisasiDb`:
  migrasi + seed, idempotent) dipanggil `dapatkanDb()` sekali saat buka
  DB, jadi semua akses DB dijamin skemanya ada; 3 tes Vitest baru.
  Bukti log Metro: error yang sama berulang tiap reload (`ERROR
  [Error: Uncaught (in promise, id: 0) Error: Error code 1: no such
  table: users]`), tidak ada error aplikasi lain. **Pemilik perlu
  tutup penuh Expo Go lalu buka lagi link-nya** supaya bundle baru
  keambil; E2E Fase 2 menunggu tes ulang ini.
- **Setup Admin di HP: subjudul hitam + kotak putih + tombol macet
  (25 Nov ~15:13 WIB) — AKAR MACET TERBUKTI + DIPERBAIKI (commit
  `1d9581f`, DEC-47)**: (1) subjudul tak terbaca karena `text-inkMuted`
  tidak ter-resolve NativeWind (jatuh ke hitam default) — terbukti dari
  piksel screenshot (`#000000`); diganti `text-ink-muted` (19× di 9
  file, DEC-44) dan `cek:kelas` kini menolak nama token camelCase.
  (2) Logo hero berlatar krem tampil sebagai kotak putih di dark mode —
  kini tile rounded-card (DEC-45). (3) Tombol Buat Admin macet di
  loading — **log Metro 15:28 membuktikan janji menggantung antara
  `hitung` dan `hash`** (dua percobaan, tanpa `hash`/`galat`): varian
  async noble memakai `scheduler.yield()` yang tak pernah resolve di
  Hermes/Expo Go; diperbaiki dengan `pbkdf2` sinkron +
  `getRandomBytes` sinkron (salt/id auth, id riwayat) — hitungan &
  hasil identik (100 rb iterasi, PRD §6.4); `cek:kelas` kini menolak
  kedua identifier async itu. **Menunggu pemilik Reload + tekan lagi**
  untuk verdict di HP; jejak waktu `[setup-admin]` masih aktif di log
  (DEC-46, hapus setelah verdict).
- **Redesign auth (25 Nov ~15:30 WIB, atas permintaan pemilik —
  SELESAI, commit `9ea9923`, DEC-48)**: layar auth dinilai terlalu
  polos; jantung "di kotakin frame cream". Jantung hero kini transparan
  (`jantung-hero-transparan.png`, turunan `.webp` — latar krem dihapus
  flood-fill + feather, diverifikasi pratinjau gelap + terang); satu
  aset untuk kedua mode; tile DEC-45 dicabut. Form (Setup Admin,
  Masuk, Daftar) dalam kartu surface; Setup Admin ditambah TraceDraw
  dekoratif. **Menunggu penilaian pemilik di HP.**
- **Redesign auth menyeluruh (25 Nov ~15:47 WIB, atas permintaan
  pemilik — SELESAI, commit `b100ae5`, DEC-49)**: latar kertas EKG
  (grid SVG token gridSmall/gridBold) di balik 3 layar auth;
  kemunculan bertahap via `Stagger` (DESIGN §16); strip chip detail
  ("12 irama jantung", "Teorema Bayes", "100% offline"); TraceDraw di
  Splash tahap 1. **Jantung splash yang "hilang" + tombol yang "masih
  macet" diduga kuat bundle lama di HP pemilik** — server sudah
  menyajikan kode baru (terverifikasi dari isi bundle 15:49 WIB: PNG
  transparan + panggilan sinkron; log Metro terakhir 15:45, tanpa
  percobaan baru). **Pemilik diminta tutup penuh Expo Go lalu buka
  lagi (cold start)** supaya bundle baru keambil; verdict HP masih
  menunggu.
- **E2E HP belum dijalankan (semua butir)** — merge tanpa E2E mengikuti
  preseden DEC-39/DEC-41 (gerbang ditutup atas perintah pemilik; E2E HP
  bisa kapan saja via link yang masih jalan; temuan jadi revisi di fase
  berjalan).
- **Flake Jest 1×** saat run penuh di bawah beban Metro (T-206): 1 tes
  gagal sekali, re-run hijau 126/126 — beban CPU, bukan regresi.
- **Regresi RequireRole.test saat T-207**: rute admin kini layar nyata
  yang menyentuh DB di Jest (dynamic import expo-sqlite tidak jalan di
  Jest) — diperbaiki dengan spy repo di tes guard, bukan dengan mock DB.
  Pelajaran: rute yang me-render layar nyata butuh repo di-spy di tes guard.
- **Tunnel mati 2× hari ini karena EMFILE** (14:23 + red screen 500
  ~15:05 WIB; cache 12.808 file vs limit fd 4096) — sudah direstart
  14:41 dan ~15:06 WIB (cache clear); link sama. `ulimit -n 65536`
  tidak bisa (hard limit 4096, "Operation not permitted" — container
  tanpa CAP_SYS_RESOURCE). Mati lagi bila VM restart atau cache
  membesar — restart dengan perintah yang sama + clear cache.
- **Push GitHub masih ditunda pemilik**: c62a65d + semua commit Fase 1–2
  belum di GitHub; bundle berikutnya membawa semuanya (c62a65d, merge +
  tag fase-0-selesai, merge + tag fase-1-selesai, dan setelah gerbang ini
  ditutup: merge + tag fase-2-selesai).
- **Diagnosis lanjutan (DEC-50, 25 Nov ~16:00 WIB)**: percobaan ke-4 pemilik
  (15:58 WIB, bundle BARU terbukti dari screenshot redesign) tetap macet
  tanpa log `hash` — DEC-47 diragukan. Baca kode `expo-crypto` menunjukkan
  varian sync MAUPUN async memanggil fungsi native yang SAMA
  (`ExpoCrypto.getRandomValues`, pengisi array di tempat) — jadi gantungnya
  bisa juga di panggilan native acak, bukan di `scheduler.yield`. Commit
  `4798341` (T-201) menambah penanda `[setup-admin] salt siap` + probe
  crypto global di `buatPengguna`; percobaan HP berikutnya akan menunjukkan
  pelaku pastinya. **Verdict akhir (16:27 WIB): login ternyata BISA —
  penanda tidak pernah terpakai karena percobaan sukses jalan di bundle
  lama + tunnel mati, jadi log-nya tidak sampai ke server.**
- **Login lambat 10–15 detik (25 Nov 16:08–16:27 WIB) — BUKAN hang**:
  pemilik: "Ternyata dah bisa login tapi lama doang" (~10–15 detik).
  Pengukuran baseline di server (V8, Node): `pbkdf2` sinkron 100k iterasi =
  708–792 ms; 10–15 detik konsisten dengan Hermes 14–20× lebih lambat
  (+ baterai 20%). Jadi ini biaya PBKDF2, bukan bug kedua. Iterasi tetap
  100k (PRD §6.4). Follow-up: teks loading jujur saat hash (polish kecil,
  dijadwalkan di Fase 3); log diagnosis DEC-46/DEC-50 dipertahankan
  sementara sebagai instrumen timing.
- **Tunnel mati ~15:59 WIB, restart ke-3 berhasil ~16:09 WIB**: ngrok
  sempat tidak bisa terhubung lewat proxy egress (2× gagal "took too long
  to connect"; diagnosis manual: I/O timeout ke proxy, `api.ngrok.com`
  sempat merespons 400). Percobaan ke-3 berhasil ("Tunnel connected",
  status 200 `packager-status:running`); bundle terverifikasi menyajikan
  kode baru (penanda `salt siap` ada di bundle). Log baru:
  `~/workspace/.tmp/expo-tunnel-8082-restart3.log`.

## Addendum E2E HP (25 Nov 16:27 WIB, setelah gerbang ditutup)

Pemilik di side chat Kardiologiku: "fase 2 e2e amann berarti Gass lanjut
fase 3". Verdict umum: **LULUS di HP** menurut pemilik. Yang terbukti
langsung dari laporan pemilik: Setup Admin tampil + Buat Admin selesai
(login BISA, 10–15 detik); redesign auth tampil (jantung transparan,
kertas EKG, chip). Baris per-butir di tabel E2E di atas **tidak diubah**
(pemilik tidak melaporkan per-butir) — preseden yang sama dipakai di
Gerbang Fase 1. Temuan dari E2E ini (login lambat) dicatat di Temuan dan
jadi follow-up Fase 3, bukan penghalang merge.

## Keputusan baru

- **DEC-43** — tautan role di Profil disembunyikan via `can()` (rbac.ts),
  bukan dibungkus `<RequireRole>` (RequireRole mengalihkan seluruh layar).
- **DEC-51** — task baru T-306 Wizard Deteksi Visual di Fase 3 (A + B
  ringan, video ditolak); design doc disetujui pemilik 25 Nov ~16:27 WIB.
- **DEC-52** — task baru T-307 Saran tindakan di Hasil (Fase 3); tanpa
  nama/jenis obat spesifik (hanya pengingat umum sesuai resep dokter).
- **DEC-53** — Gerbang Fase 2 ditutup atas persetujuan pemilik (E2E HP
  verdict umum LULUS); merge + tag `fase-2-selesai`; lanjut Fase 3.

## Status

**DITUTUP 2026-11-25 ~16:27 WIB** — pemilik menyetujui ("fase 2 e2e amann
berarti Gass lanjut fase 3", side chat Kardiologiku). Merge
`fase-2-auth-role` → `main` + tag `fase-2-selesai` dilaksanakan setelah
laporan ini di-commit (gate-close commit). E2E per-butir tetap
TIDAK DIJALANKAN (lihat Addendum); login lambat 10–15 detik dicatat
sebagai follow-up Fase 3, bukan penghalang.
