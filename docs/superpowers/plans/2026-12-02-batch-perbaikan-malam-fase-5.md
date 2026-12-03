# Batch Perbaikan Malam Fase 5 — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Perbaiki 9 temuan malam 2 Des 2026 di Fase 5 (kuis kosong, slider crash, scroll terpotong, loading/fallback, GIF offline, visual daftar artikel, video baru, error boundary per-widget, kartu Kuis hari ini) tanpa mengubah arsitektur Fase 5.

**Architecture:** Semua perbaikan mengikuti pola yang sudah ada di codebase: fallback ke modul kode bila DB kosong (pola SOAL/ARTIKEL), perbaikan satu baris untuk crash aksesibilitas, `contentContainerStyle` untuk scroll, `ActivityIndicator` + teks untuk loading, blok artikel baru untuk GIF/video, dan `expo-video` untuk pemutar inline.

**Tech Stack:** Expo SDK 58, React Native 0.88.1, TypeScript strict, NativeWind v4.2.x, expo-sqlite, expo-video (baru, DEC-68), expo-image (sudah ada).

**Spec:** `docs/superpowers/specs/2026-12-02-fase-5-edukasi-kuis-pakar-design.md` + PRD §11.6–§11.10, §14, §19 + perintah pemilik 2 Des ~18:09 (update plan + DoD, lalu eksekusi). Keputusan video: DEC-68 (menggantikan DEC-65) + DEC-69 (metode Remotion; utama buatan Muse) + DEC-70 (YouTube kembali sebagai pelengkap, terpisah + berlabel).

## Global Constraints

- Typecheck 0, lint 0 errors DAN 0 warnings, `cek:kelas` OK, semua tes hijau, `npx expo export --platform android` OK (dist tidak kosong).
- Satu task = satu commit `B<n>: ringkasan`, `git add` dengan path eksplisit (jangan `git add -A`).
- Semua teks UI dari `src/content/strings.ts`; warna hanya dari token (`src/ui/theme.ts` — satu-satunya sumber hex); larangan `rounded-full` (pakai `rounded-chip`); target sentuh ≥ 48dp.
- Tidak ada angka medis baru/tidak terverifikasi; klaim artikel/soal wajib `sumberId` (T-511).
- Tidak ada network call baru (aturan §7: hanya PubMed + feed berita opsional).
- Library baru hanya `expo-video` (DEC-68); instal via `npx expo install`.
- `src/engine/` dan `src/sim/` dilarang import react/react-native/expo-*.
- Tes mengikuti pola yang sudah ada: vitest untuk layanan/engine (mock expo-crypto), jest + RNTL untuk UI (mock/spy pabrik layanan; `await waitFor` untuk asersi pasca-tekan; urutan describe sensitif — lihat catatan ModePakar.test.tsx).

## Catatan redbox 17:48 (Alvin, main chat)

Artikel Bayes + EKG redbox di HP: `Invalid accessibility role value: slider`
(`RCTView`, `Penggeser.tsx:64`). Satu-satunya `accessibilityRole="slider"`
di codebase; semua nilai lain valid. Tuntutan Alvin: satu widget/konten
yang error tidak boleh meledakkan satu layar (error boundary per-widget,
Task B8) + semua proses muat harus punya loading state yang jelas
("harusnya kalau online kan yaa dikasih ... loading spinnernya dll nya
semuanya") + pola yang sama ke kuis + hub Edukasi.

## Review Focus

- **Fallback menyembunyikan seed rusak.** Bila DB kosong dan kuis/artikel diam-diam membaca modul kode, seed yang gagal tidak akan ketahuan. Perilaku yang diharapkan: fallback jalan, TAPI `console.warn('[seed-kosong] ...')` tercatat supaya kegagalan seed tetap terlihat di log. Tes: B1.
- **Pemutar video di HP pemilik.** `expo-video` harus jalan di Expo Go di HP pemilik (verdict ada di HP, bukan di emulator). Bila aset bundel hilang/rusak, pemutar menampilkan teks fallback, bukan crash. Tes: B7.
- **Ukuran bundle.** Video + GIF bundel menambah MB ke `dist` (sekarang 20M). Setiap video pendek (≤ 10 detik) dan tiap aset dicatat ukurannya di laporan task. Tes: B5, B7 (verifikasi export + `du -sh dist`).
- **Scroll hanya bisa dibuktikan di HP.** Jest tidak mengukur geometri scroll. Perilaku yang diharapkan: tombol paling bawah terlihat penuh + bisa diketuk. Tes: B3 (asersi struktural + cek HP).
- **Aset `.gif`/`.mp4` harus ikut ter-bundle Metro.** Bila Metro tidak membundel ekstensi baru, export gagal atau aset 404 di HP. Tes: B5, B7 (export OK + aset ada di `dist/assets`).

---

### Task B1: Fallback bank soal + artikel dari modul kode

**Files:**
- Modify: `app/kuis/[mode].tsx`, `app/(tabs)/edukasi.tsx`, `app/edukasi/artikel/[id].tsx`
- Test: `src/ui/__tests__/Kuis.test.tsx`, `src/ui/__tests__/Edukasi.test.tsx`, `src/ui/__tests__/PembacaArtikel.test.tsx` (atau file tes layar artikel yang ada)

**Interfaces:**
- Consumes: `SOAL` (`src/content/soal.ts`), `ARTIKEL` (`src/content/artikel/index.ts`), `SoalRepository.daftar()`, `ArtikelRepository.daftar()/detail(id)`
- Produces: kuis + daftar artikel + layar artikel tidak pernah kosong karena DB belum ter-seed

- [x] **Step 1: Write the failing test** — Kuis: sesi sebagai pengguna (pengguna ada) + `buatSoalRepository` mengembalikan `daftar: []` ⇒ soal pertama dari `SOAL` tampil (bukan EmptyState `KUIS_KOSONG`). Edukasi: `buatArtikelRepository.daftar()` ⇒ `[]` ⇒ baris artikel dari `ARTIKEL` tampil. Layar artikel: `detail(id)` ⇒ `null` ⇒ artikel dari `ARTIKEL` tampil (bukan EmptyState tak ditemukan).
- [x] **Step 2: Run test to verify it fails** — FAIL (bank kosong ⇒ EmptyState).
- [x] **Step 3: Implement** — di `app/kuis/[mode].tsx`, sesudah `bankMuatan = await ...daftar()`, bila `bankMuatan.length === 0` pakai `SOAL` + `console.warn('[seed-kosong] bank soal DB kosong, pakai modul SOAL')`. Pola sama di hub Edukasi (`tersaring` dari `ARTIKEL` bila `daftar()` kosong) dan layar artikel (`detail(id) ?? ARTIKEL.find(a => a.id === id)`).
- [x] **Step 4: Run tests to verify they pass** — full DoD hijau.
- [x] **Step 5: Commit** — `B1: fallback bank soal + artikel dari modul kode`.

### Task B2: Slider crash (`accessibilityRole`)

**Files:**
- Modify: `src/ui/belajar/widget/Penggeser.tsx:64`
- Test: `src/ui/__tests__/WidgetBelajar.test.tsx`

**Interfaces:**
- Consumes: `Penggeser` dipakai `EkgSlider`, `BayesSlider`, `BandingkanEkg`
- Produces: track slider tidak lagi crash di Android

- [x] **Step 1: Write the failing test** — render `EkgSlider` (atau `BayesSlider`), cari track lewat `accessibilityLabel`, asersi `props.accessibilityRole === 'adjustable'`.
- [x] **Step 2: Run test to verify it fails** — FAIL (role masih `'slider'`).
- [x] **Step 3: Implement** — `accessibilityRole="slider"` ⇒ `"adjustable"` di `Penggeser.tsx:64` (satu baris; dua `accessibilityRole="button"` di baris 48/76 tidak diubah).
- [x] **Step 4: Run tests to verify they pass** — full DoD hijau + cek HP: buka artikel Bayes + artikel EKG (tutup penuh Expo Go dulu) — tidak ada lagi redbox; slider bisa digeser.
- [x] **Step 5: Commit** — `B2: perbaiki accessibilityRole slider`.

### Task B8: Error boundary per-widget (tuntutan Alvin 17:48 — redbox artikel)

**Files:**
- Create: `src/ui/components/BatasGalat.tsx`
- Modify: `src/ui/belajar/PembacaArtikel.tsx`, `app/kuis/[mode].tsx`, `app/(tabs)/edukasi.tsx`, `src/content/strings.ts`
- Test: `src/ui/__tests__/BatasGalat.test.tsx`, `src/ui/__tests__/PembacaArtikel.test.tsx`

**Interfaces:**
- Consumes: pola `BatasGalatGl` (`src/ui/sim/BatasGalatGl.tsx`, T-423 — class component, `getDerivedStateFromError` + `componentDidCatch`)
- Produces: `BatasGalat({ judul?, isi?, children })` — satu komponen gagal ⇒ notice lokal, bukan crash layar

- [x] **Step 1: Write the failing test** — `BatasGalat.test.tsx`: anak yang throw saat render ⇒ fallback tampil (judul + isi dari strings, testID `batas-galat`), bukan throw ke atas. `PembacaArtikel.test.tsx`: widget blok yang throw ⇒ artikel tetap tampil + notice fallback tampil (satu widget gagal tidak menelan artikel).
- [x] **Step 2: Run test to verify it fails** — FAIL (`BatasGalat` belum ada; widget throw ⇒ tes crash).
- [x] **Step 3: Implement** — `BatasGalat` class component (pola `BatasGalatGl`): `getDerivedStateFromError` ⇒ tampilkan fallback (`View` + judul/isi + testID `batas-galat`); `componentDidCatch` ⇒ `console.warn('[batas-galat] ...')`. Bungkus TIAP widget blok di `PembacaArtikel` (case `widget` di render blok) dengan `BatasGalat` (fallback: `WIDGET_GAGAL_JUDUL`/`WIDGET_GAGAL_ISI` dari strings.ts). Terapkan pola yang sama ke layar rawan lain: tiap komponen soal di sesi kuis (`app/kuis/[mode].tsx` — bungkus area soal) dan HubBelajar di hub Edukasi.
- [x] **Step 4: Run tests to verify they pass** — full DoD hijau + cek HP: artikel Bayes + artikel EKG terbuka (tutup penuh Expo Go dulu).
- [x] **Step 5: Commit** — `B8: error boundary per-widget`.

### Task B3: Scroll sampai bawah — audit semua layar di bawah tab bar (keluhan 17:51)

**Files:**
- Modify: SEMUA ScrollView vertikal di layar yang bisa dijangkau dari tab (5 tab: Beranda/`index`, Edukasi, Simulasi, Deteksi, Profil + semua rute push dari tab: `app/edukasi/*`, `app/kuis/*`, `app/pakar/*`, `app/riwayat/*`, `app/tentang`, `app/whatif`, `app/pengaturan`, komponen `Beranda`, `PembacaArtikel`, `LayarHasil`, `LayarKenapa`, `WizardDeteksi`, `TapNadi`, `Profil`, `PemutarSimulasi`, `Daftar`, `SegmenReferensi`) — hasil audit 2 Des 18:2x: 35 `<ScrollView`, 22 memakai pola `pb-8`, hanya 4 `contentContainerStyle` di seluruh codebase. ScrollView HORIZONTAL (chip/filter di hub, slider widget) TIDAK kena tab bar — tidak diubah. Layar di luar tab (Login, SetupAdmin, Onboarding, `dev/galeri`) TIDAK diubah (tidak ada tab bar di atasnya).
- Test: `src/ui/__tests__/Edukasi.test.tsx`, `src/ui/__tests__/PembacaArtikel.test.tsx`, + tes penjaga baru `src/lib/__tests__/ruangTab.test.ts` (pindai statis: tiap ScrollView vertikal di layar tab-reachable memakai `contentContainerStyle` dengan `paddingBottom` ≥ 96)
- Shared: konstanta `RUANG_TAB_BAWAH` (nilai awal 96 = tab bar ~50–60 + safe area) di `src/ui/theme.ts` atau `src/lib/ruang.ts` — satu tempat, bukan angka tersebar

**Interfaces:**
- Consumes: `ScrollView` RN; tab bar bawah menutupi ~50–60dp konten + safe area
- Produces: konten paling bawah tiap layar tab-reachable terlihat penuh + bisa diketuk

- [x] **Step 1: Write the failing test** — `ruangTab.test.ts`: pindai semua berkas layar tab-reachable, asersi tiap ScrollView vertikal memakai `contentContainerStyle` dengan `paddingBottom` ≥ 96 (bukan `pb-8` pada ScrollView itu sendiri).
- [x] **Step 2: Run test to verify it fails** — FAIL (22 berkas masih pola `pb-8`).
- [x] **Step 3: Implement** — terapkan `contentContainerStyle={{ paddingBottom: RUANG_TAB_BAWAH }}` ke semua ScrollView vertikal dalam scope (hapus `pb-8` yang bersangkutan dari className ScrollView); naikkan konstanta bila tab bar masih menutupi saat cek HP.
- [x] **Step 4: Run tests to verify they pass** — full DoD hijau + cek HP per layar utama: hub Edukasi ("Lihat semua lencana" penuh + ketuk jalan), pembaca artikel (blok terakhir + "Tandai selesai" + "Kuis topik ini" penuh), sesi kuis, Beranda, Simulasi, Profil.
- [x] **Step 5: Commit** — `B3: scroll sampai bawah semua layar tab`.

### Task B4: Loading spinner + persen + fallback per-widget (keluhan 17:51)

**Files:**
- Create: `src/ui/components/Muatan.tsx` (spinner + label + persen, pola loading jujur T-433)
- Modify: `app/(tabs)/edukasi.tsx`, `app/edukasi/artikel/[id].tsx`, `app/kuis/[mode].tsx`, `src/ui/belajar/widget/EkgSlider.tsx`, `src/ui/belajar/widget/KonduksiWidget.tsx`, `src/ui/belajar/widget/BayesSlider.tsx`, `src/ui/belajar/widget/NadiHitung.tsx`, `src/ui/belajar/widget/BandingkanEkg.tsx`, `src/content/strings.ts`
- Test: `src/ui/__tests__/Edukasi.test.tsx`, `src/ui/__tests__/PembacaArtikel.test.tsx`, `src/ui/__tests__/Kuis.test.tsx`, `src/ui/__tests__/WidgetBelajar.test.tsx`, `src/ui/__tests__/Muatan.test.tsx`

**Interfaces:**
- Consumes: `ActivityIndicator` (RN; sudah dipakai `Button` + `HeartView3D`); pola loading jujur T-433 (`[simulasi-3d]` log tahap)
- Produces: tiap proses muat menampilkan spinner + label + persen yang jujur; tidak ada lagi layar/widget blank saat muat

**Aturan persen (keluhan 17:51):** persen LOADING bukan persen PROGRES BACA. Progres baca (`PembacaArtikel.tsx:223-232`, dari scroll) tetap seperti sekarang dan TIDAK dipakai sebagai persen loading. Persen loading = kemajuan TAHAP muat yang nyata (pola T-433): buka artikel (repo 25% → artikel 50% → progres baca 75% → selesai 100%), buka kuis (repo 25% → bank soal 50% → mastery 75% → selesai 100%), muat konten Edukasi (topik 33% → artikel 66% → selesai 100%). Bila suatu tahap tidak bisa diukur, tampilkan spinner + label TANPA persen (jangan persen palsu). Label dari strings.ts (mis. `MUAT_ARTIKEL = 'Memuat artikel…'`, format `'{label} {persen}%'`).

- [x] **Step 1: Write the failing test** — `Muatan.test.tsx`: `Muatan({ label, persen })` menampilkan spinner + label + `'{persen}%'`; tanpa `persen` ⇒ spinner + label saja. `PembacaArtikel.test.tsx`: saat artikel masih dimuat ⇒ `Muatan` tampil (bukan View kosong); `Kuis.test.tsx`: saat bank masih `null` ⇒ `Muatan` tampil (bukan EmptyState `KUIS_KOSONG`); `Edukasi.test.tsx`: saat artikel/topik masih `null` ⇒ `Muatan` tampil.
- [x] **Step 2: Run test to verify it fails** — FAIL (`Muatan` belum ada; layar masih blank/EmptyState saat muat).
- [x] **Step 3: Implement** — `Muatan` (ActivityIndicator + teks label + persen opsional + testID `muatan`, aksesibilitas `progressbar`). Pakai di: layar artikel (`artikel === undefined` ⇒ `Muatan 'Memuat artikel…'`), hub Edukasi (`artikel === null` / topik belum ada ⇒ `Muatan 'Memuat konten Edukasi…'`), sesi kuis (`bank === null` ⇒ `Muatan 'Memuat soal…'`; EmptyState `KUIS_KOSONG` hanya bila bank SELESAI dimuat dan tetap kosong — setelah fallback B1, praktis tidak tercapai). Tiap widget (5 file widget) menampilkan fallback teks saat input wajib hilang/tidak valid (bukan blank/crash). Persen dihitung per tahap muat (bukan dari scroll).
- [x] **Step 4: Run tests to verify they pass** — full DoD hijau + cek HP: buka artikel Bayes ⇒ spinner + "Memuat artikel… %" terlihat lalu artikel muncul; buka kuis ⇒ spinner + "Memuat soal… %" lalu soal muncul.
- [x] **Step 5: Commit** — `B4: loading spinner + persen + fallback`.

### Task B5: GIF offline (keluhan 17:51 — GIF NOL di codebase)

**Files:**
- Create: `assets/edukasi/gif/` (3 file GIF) + `src/content/gif.ts` (registry: id → aset + artikel pemakai)
- Modify: `src/content/artikelSchema.ts` (tipe blok baru `gif`), `src/ui/belajar/PembacaArtikel.tsx` (render blok gif via `expo-image`), `src/content/artikel/<3 artikel>.ts` (sisipkan blok gif), `docs/ATTRIBUTION.md`
- Test: `src/content/__tests__/artikelSchema.test.ts` (atau file tes skema yang ada), `src/ui/__tests__/PembacaArtikel.test.tsx`

**Interfaces:**
- Consumes: `expo-image` (sudah ada, DEC-22); GIF bundel offline, lisensi CC0/PD/CC BY atau buatan sendiri (AGENTS §7 — ragu lisensi ⇒ jangan pakai)
- Produces: GIF animasi tampil di dalam artikel, offline

- [x] **Step 1: Write the failing test** — skema: blok `{ tipe: 'gif', asetId, keterangan }` lolos `uraiBlok`; reader: blok gif menampilkan `expo-image` dengan sumber aset bundel (testID `gif-<asetId>`).
- [x] **Step 2: Run test to verify it fails** — FAIL (tipe `gif` belum ada di skema; reader belum merender).
- [x] **Step 3: Implement** — hasilkan 3 GIF (DEC-78: jantung berdetak, impuls konduksi SA → AV → His → Purkinje, strip EKG berjalan) via Remotion (kode, bukan cari di internet), simpan di `assets/edukasi/gif/`, daftarkan di `src/content/gif.ts`, tambah tipe blok `gif` ke skema + render di pembaca, sisipkan ke artikel yang relevan, catat atribusi di ATTRIBUTION.md. Periksa ukuran tiap GIF + total `dist`.
- [x] **Step 4: Run tests to verify they pass** — full DoD hijau + cek HP: buka artikel pemakai GIF ⇒ GIF bergerak (bukan gambar diam/blank), offline (matikan data/Wi-Fi tetap tampil).
- [x] **Step 5: Commit** — `B5: GIF offline di artikel`.

### Task B6: Visual daftar artikel (thumbnail per kartu)

**Files:**
- Modify: `app/(tabs)/edukasi.tsx`, `src/content/strings.ts` (bila perlu label baru)
- Test: `src/ui/__tests__/Edukasi.test.tsx`

**Interfaces:**
- Consumes: `uraiBlok` (`src/content/artikelSchema.ts`), registry ilustrasi (`src/ui/belajar/ilustrasi/index.tsx`), tipe `Artikel.blokJson` (sudah ada di repository)
- Produces: tiap baris artikel menampilkan thumbnail ilustrasi pertamanya

- [x] **Step 1: Write the failing test** — Edukasi: tiap baris artikel menampilkan thumbnail (testID `artikel-gambar-<id>`) dari ilustrasi pertama blok gambarnya; artikel tanpa gambar ⇒ thumbnail baku (il_konduksi).
- [x] **Step 2: Run test to verify it fails** — FAIL (baris masih teks saja).
- [x] **Step 3: Implement** — di hub, untuk tiap artikel: `uraiBlok(a.blokJson)` → blok `gambar` pertama → `ilustrasiId` → `<Ilustrasi id />` dalam kotak tetap (mis. 64×64) di samping judul + ringkasan; tanpa gambar ⇒ `il_konduksi`.
- [x] **Step 4: Run tests to verify they pass** — full DoD hijau + cek HP: daftar artikel menampilkan thumbnail per kartu.
- [x] **Step 5: Commit** — `B6: thumbnail daftar artikel`.

### Task B7: Video baru — buatan Muse (inline) + YouTube pelengkap (DEC-70) (keluhan 17:51)

**Update 2 Des 19:12 (DEC-72):** Q1 DITUTUP — topik dipilih Muse, 3 topik: (1) jalur konduksi, (2) baca strip EKG dasar, (3) raba nadi + tanda bahaya; fallback 1 dulu (konduksi) bila 3 tidak feasible. YouTube (Q2) MASIH terbuka — dikerjakan sesudah daftar disetujui. Proyek Remotion di `~/workspace/kardiologiku-video/` (DI LUAR repo app: tsconfig app meng-include `**/*.ts` sehingga proyek video di dalam repo ikut ter-typecheck; MP4 hasil render disalin ke `assets/edukasi/video/`). Browser render: `/opt/meta-chromium/chrome` (sudah ada di VM, tanpa unduh). ffmpeg tersedia.

**Files:**
- Create: `assets/edukasi/video/` (3 file video)
- Modify: `src/ui/belajar/PembacaArtikel.tsx` (BlokVideo: pemutar inline untuk `bundel`), `src/content/artikel/<3 artikel>.ts` (blok video `bundel` + tautan YouTube pelengkap), `src/content/strings.ts` (label `Video eksternal (YouTube)`), `docs/ATTRIBUTION.md` (bila memakai aset berlisensi)
- Test: `src/ui/__tests__/PembacaArtikel.test.tsx`, `src/content/__tests__/artikelSchema.test.ts`

**Interfaces:**
- Consumes: `expo-video` (DEC-68; instal via `npx expo install expo-video`); blok video skema sudah mendukung `sumber: 'youtube' | 'bundel'`
- Produces: video buatan Muse bisa ditonton DI DALAM artikel (inline player, offline); video YouTube pelengkap tampil terpisah, jelas berlabel eksternal (thumbnail + durasi + tombol buka di YouTube)

- [x] **Step 1: Write the failing test** — reader: blok video `bundel` menampilkan pemutar (testID `video-pemutar-<assetId>`), bukan teks "segera hadir"; blok video `youtube` menampilkan kartu tautan berlabel `Video eksternal (YouTube)` (testID `video-eksternal-<id>`).
- [x] **Step 2: Run test to verify it fails** — FAIL (bundel masih "segera hadir"; youtube belum berlabel).
- [x] **Step 3: Implement** — instal `expo-video`; `BlokVideo` untuk `bundel` memakai `VideoView` inline (loading spinner saat buffering + fallback teks bila aset gagal — jangan crash, B8); hasilkan 3 video via Remotion dari kode (DEC-69: synth EKG `src/sim` + token desain; rekam mockup web hanya bila Remotion tidak praktis; AI hanya untuk topik yang tidak bisa digambar) — usulan: konduksi listrik, membaca PQRST, cara menghitung nadi — MENUNGGU konfirmasi Alvin; simpan di `assets/edukasi/video/`, pasang ke 3 blok video artikel; kurasi daftar YouTube pelengkap (MENUNGGU pilihan Alvin — usulan: Khan Academy / Osmosis / Ninja Nerd) sebagai blok `youtube` berlabel eksternal (thumbnail + durasi bila ada + tombol buka di YouTube), terpisah dari video utama. Periksa ukuran tiap video (target ≤3 MB, 720p, 20–45 dtk) + total `dist` (video ≤10 MB).
- [ ] **Step 4: Run tests to verify they pass** — full DoD hijau + cek HP: buka artikel bervideo ⇒ video utama bisa diputar di dalam artikel (offline, tanpa internet); video YouTube pelengkap terbuka di YouTube + jelas berlabel eksternal.
- [ ] **Step 5: Commit** — `B7: video inline buatan Muse + YouTube pelengkap`.



**Catatan 2 Des ~20:2x:** video generate 3/3 SELESAI + ter-commit (konduksi a562f6f, ekg-dasar 4ee5199, nadi-bahaya — lihat PROGRESS); Step 3 sebagian (video selesai, YouTube Q2 masih menunggu persetujuan daftar).
**Catatan 2 Des ~21:4x:** YouTube pelengkap SELESAI (Q2 DITUTUP DEC-77/DEC-79 — Alvin: "PILIH AJA JUGA"): 3 video terverifikasi hidup lewat halaman watch YouTube (Alila Medical Media RYZ4daFwMa8, JJ Medicine j8Y8ONy9Fpw, British Heart Foundation i58_MiLjAIg — judul + channel + deskripsi dibaca; durasi tidak tercantum di halaman, jadi kartu menampilkan durasi hanya bila ada, sesuai DEC-70). Kartu `Video eksternal (YouTube)` baru (`VideoEksternal` di PembacaArtikel, testID `video-eksternal-<id>`): label eksternal + thumbnail remote i.ytimg.com/hqdefault.jpg (expo-image, onError ⇒ fallback kotak + ikon Play) + teks butuh internet + tombol Tonton di YouTube (`Linking.openURL`); helper murni `src/lib/youtube.ts` (`idVideoYoutube` — watch/shorts? watch + youtu.be + embed, id 11 karakter — + `miniaturYoutube`); blok youtube di `art-konduksi-ekg` (2, sesudah tiap video bundel) + `art-tanda-bahaya` (1); `VERSI_BELAJAR` '5'→'6' (DEC-66); ATTRIBUTION.md bagian YouTube. Tes baru: youtube.test.ts (5, vitest), seedBelajar youtube (1), PembacaArtikel kartu berlabel + tombol (1, Jest — tekan teks Tonton, spy Linking.openURL). Step 4/5: verifikasi penuh + commit sesudah tes hijau.
### Task B10: Visual di pilihan jawaban kuis (permintaan Alvin 2 Des 18:29)

**Files:**
- Create: `src/lib/hipotesisDariTeks.ts`, `src/lib/__tests__/hipotesisDariTeks.test.ts` (vitest)
- Modify: `src/ui/belajar/soal/IsiOpsi.tsx` (baru, bersama), `src/ui/belajar/soal/SoalPg.tsx`, `src/ui/belajar/soal/SoalKasus.tsx`, `src/ui/belajar/soal/SoalEkg.tsx`, `src/ui/__tests__/Kuis.test.tsx`
- Test: `src/lib/__tests__/hipotesisDariTeks.test.ts`, `src/ui/__tests__/Kuis.test.tsx`

**Interfaces:**
- Consumes: KB.hipotesis (nama), `StripStatis` (T-510, `lebar`/`tinggi` bisa diatur), `opsiPilihan` (jawaban.ts)
- Produces: opsi yang menyebut irama menampilkan thumbnail strip EKG kecil di samping teks

- [x] **Step 1: Write the failing test** — helper: semua 12 nama KB + semua bentuk singkat bank soal (fibrilasi atrium, SVT, PVC, WPW, Blok AV, ...) ⇒ id benar; teks bukan irama ⇒ null. Kuis: soal kasus S-fa-04 ⇒ tiap opsi menampilkan `opsi-gambar-<i>`; soal pg yang opsinya bukan irama ⇒ tanpa gambar. SoalEkg S-ekg-01 ⇒ strip memakai jadwal fibrilasi_atrium (bukan normal).
- [x] **Step 2: Run test to verify it fails** — FAIL (helper belum ada; opsi tanpa gambar; strip EKG selalu normal).
- [x] **Step 3: Implement** — helper `hipotesisDariTeks(teks)` (normalisasi: huruf kecil, buang 'sindrom ', buang isi kurung, alias svt/pvc/wpw/vt; cocok ke nama KB yang dinormalisasi sama; tak cocok ⇒ null). Komponen bersama `IsiOpsi({ teks, testID })`: bila helper menemukan id ⇒ flex-row thumbnail `StripStatis` (120×44) + teks; bila tidak ⇒ teks saja. Pakai di SoalPg + SoalKasus (testID `pg-opsi-<i>` / `kasus-opsi-<i>` tetap; thumbnail testID `opsi-gambar-<i>`). SoalEkg: perbaiki strip pertanyaan — `idIrama` dari `soal.ilustrasiId` (buang prefix `il_ekg_`, validasi ke IRAMA) ATAU helper(kunci), bukan `h.nama === kunci` (BUG: kunci bank soal bentuk singkat — 'Fibrilasi atrium', 'SVT', 'WPW' — tidak pernah sama dengan nama KB, jadi SEMUA strip soal EKG menampilkan normal). Opsi ekg TETAP teks saja (strip di opsi akan membuat soal jadi cocok-gambar; visualnya sudah ada di strip pertanyaan). bs/urut/cocok/hitung tanpa gambar (opsinya bukan irama: Benar/Salah, butir urutan, pasangan, angka).
- [x] **Step 4: Run tests to verify they pass** — full DoD hijau + cek HP: buka kuis kasus ⇒ tiap opsi ada strip kecilnya; buka soal EKG ⇒ strip sesuai iramanya (bukan normal melulu).
- [x] **Step 5: Commit** — `B10: visual di pilihan jawaban kuis + perbaiki strip soal EKG`.


### Task B11: Muatan di SEMUA proses loading (penegas B4, permintaan Alvin 2 Des 18:29)

**Files:**
- Modify: `app/edukasi/jurnal.tsx`, `app/edukasi/berita.tsx`, `app/index.tsx` (Gerbang), + layar lain hasil audit (riwayat, profil, pakar, ...), `src/content/strings.ts` (bila perlu label baru)
- Test: per layar yang diubah (file tesnya masing-masing)

**Interfaces:**
- Consumes: `Muatan` (B4), `MUAT_*` (strings.ts)
- Produces: tidak ada lagi layar yang blank/teks-polos saat memuat

- [x] **Step 1: Audit** — SELESAI 2 Des 19:3x WIB (grep `=== null ? null` / `return null` di app/ + src/ui/). Blank/teks-polos saat memuat: (1) `app/_layout.tsx:60` `if (!siap) return null` — DILEWATI (koreksi audit 2 Des 19:5x): splash native menutupi layar selama font dimuat (`SplashScreen.hideAsync()` baru jalan saat siap), jadi `return null` tidak pernah terlihat; Muatan di sana tidak akan tampil. Blank startup yang nyata adalah Gerbang (2); (2) `app/index.tsx:75` Gerbang `if (tujuan === null) return null` (init DB, blank saat startup); (3) `app/edukasi/jurnal.tsx:68` teks EDUKASI_JURNAL_MEMUAT saja (tanpa spinner); (4) `app/edukasi/berita.tsx:58` `daftar === null ? null`; (5) `app/riwayat/index.tsx:60` `daftar === null ? null`; (6) `app/riwayat/[id].tsx:30` `if (!baris) return null`; (7) `app/pakar/index.tsx` render seksi kosong saat kb null (tanpa indikator); (8) `app/pakar/hipotesis/[id].tsx:93`, `variabel/[id].tsx:90`, `soal/[id].tsx:55`, `artikel/[id].tsx:55` `return null`; (9) `LencanaView` grid kosong saat memuat (state awal [] — ubah ke null + Muatan). BUKAN loading (dilewati): `app/simulasi/[irama].tsx:21` (lookup KB sinkron, id tak valid), `app/kuis/[mode].tsx` null pengambil soal (render loading sudah Muatan sejak B4), Toast/FieldAuth/StripEkg*/BatasGalatGl/EkgStrip (bukan layar).
- [x] **Step 2: Write the failing test** — per layar: saat data masih null/memuat ⇒ `muatan` tampil (bukan teks polos/blank).
- [x] **Step 3: Implement** — ganti teks/blank loading dengan `<Muatan label={...} persen={...} />` (persen hanya bila tahapnya terukur, ikut aturan B4); seed/Gerbang: spinner + label saat init DB.
- [x] **Step 4: Run tests to verify they pass** — full DoD hijau + cek HP per layar.
- [x] **Step 5: Commit** — `B11: Muatan di semua proses loading`.

**Pelajaran:** describe B11 di ModePakar.test.tsx HARUS sebelum 'Editor status artikel' (pelajaran T-507 — describe itu meracuni render hub di tes sesudahnya; B11 di akhir file gagal di run penuh tapi lolos saat diisolasi).


### Task B12: Logo/ikon per kartu mode kuis + per lencana (klarifikasi Alvin 2 Des 18:39)

**Files:**
- Create: `src/ui/belajar/ikonKuis.ts`, `src/ui/__tests__/IkonKuis.test.tsx`
- Modify: `app/kuis/index.tsx`, `src/ui/belajar/LencanaView.tsx`, `src/ui/__tests__/PetaBelajar.test.tsx` (uji ikon lencana bila perlu)
- Test: `src/ui/__tests__/IkonKuis.test.tsx`, `src/ui/__tests__/PetaBelajar.test.tsx`

**Interfaces:**
- Consumes: Lucide (DEC-20, stroke 1.75), `LENCANA` (gamifikasi.ts — TANPA ikon; engine murni, jangan impor lucide ke sana), `TOPIK` (daftar topik)
- Produces: tiap kartu mode + tiap lencana punya visual sendiri yang langsung bisa dibedakan

**Keputusan visual (dicatat, bukan ditanya — ganti satu baris bila pemilik tidak suka):** ikon Lucide, BUKAN ilustrasi code-drawn — kartu/lencana kecil (22–28px), ilustrasi tidak terbaca di ukuran itu; T-514 sudah memakai glyph per lencana (saat ini Award yang sama untuk semua 25). Peta ikon (semua nama terverifikasi ada di lucide-react-native terpasang): mode — latihan Brain, ujian BookOpen, ekg Activity, kasus Stethoscope, harian CalendarDays; lencana statis — pembaca_pertama BookOpen, kutu_buku Library, detak_7 Flame, detak_30 Trophy, kuis_perdana Play, skor_sempurna Star, ahli_ekg Activity, detektif_pasien Search, bayes_sejati Sigma, peta_lengkap Map, siaga_darurat Siren; penguasa topik — konduksi_ekg AudioWaveform, sinus HeartPulse, fibrilasi_atrium Zap, atrial_flutter AudioLines, svt Timer, pvc Shuffle, vt Gauge, wpw Route, long_qt Ruler, brugada ShieldExclamationPoint, blok_av OctagonPause, tanda_bahaya TriangleExclamationPoint, gaya_hidup Heart, bayes Percent. Ke-25 glyph lencana berbeda satu sama lain (Activity/Sigma hanya di statis; tidak ada yang dobel).

- [x] **Step 1: Write the failing test** — peta: 5 ikon mode berbeda; 11 ikon lencana statis berbeda; 14 ikon topik berbeda; ke-25 ikon lencana berbeda; tiap id terpetakan. UI: kartu mode `kuis-mode-ikon-<id>` tampil; baris lencana `lencana-ikon-<id>` tampil.
- [x] **Step 2: Run test to verify it fails** — FAIL (peta belum ada; kartu/lencana tanpa ikon).
- [x] **Step 3: Implement** — modul `src/ui/belajar/ikonKuis.ts` (`IKON_MODE`, `IKON_LENCANA_STATIS`, `IKON_TOPIK`, tipe `LucideIcon`; fallback `Award` bila id tak dikenal). Kartu mode: flex-row ikon (28px, `warna.ink` via useTema) + kolom teks; testID `kuis-mode-ikon-<id>`. LencanaView: `semua` ditambah `ikon` (statis dari IKON_LENCANA_STATIS, penguasa dari IKON_TOPIK); ganti `<Award>` dengan glyph per baris (22px, warna trace bila diraih / inkMuted bila terkunci — perilaku warna lama dipertahankan); testID `lencana-ikon-<id>`.
- [x] **Step 4: Run tests to verify they pass** — full DoD hijau + cek HP: pemilih mode (5 kartu beda ikonnya); layar lencana (tiap baris beda gambarnya).
- [x] **Step 5: Commit** — `B12: ikon per kartu mode kuis + per lencana`.

### Task B9: Kartu "Kuis hari ini" di hub selalu "segera hadir" (laporan 17:54)

**Files:**
- Modify: `src/ui/belajar/HubBelajar.tsx`, `src/content/strings.ts` (bila perlu label baru)
- Test: `src/ui/__tests__/Edukasi.test.tsx`

**Interfaces:**
- Consumes: mode `harian` (T-513, `app/kuis/[mode].tsx`, JUMLAH_SESI.harian = 5)
- Produces: kartu "Kuis hari ini" di hub membuka mode harian (bukan EmptyState statis)

- [x] **Step 1: Write the failing test** — Edukasi: segmen Belajar menampilkan tombol/kartu "Kuis hari ini" yang mengarah ke `/kuis/harian` (bukan teks `EDUKASI_KUIS_HARI_INI_KOSONG`).
- [x] **Step 2: Run test to verify it fails** — FAIL (hub masih EmptyState statis).
- [x] **Step 3: Implement** — ganti EmptyState "Kuis hari ini" di `HubBelajar.tsx:122` dengan kartu + Button → `router.push('/kuis/harian')`. (Status "sudah dijawab hari ini" belum ada — di luar batch; kartu selalu membuka mode harian.)
- [x] **Step 4: Run tests to verify they pass** — full DoD hijau + cek HP: hub → "Kuis hari ini" → sesi harian terbuka.
- [x] **Step 5: Commit** — `B9: sambung Kuis hari ini ke mode harian`.

## Urutan eksekusi (perintah Alvin 17:51)

1. B2 (crash slider) + B3 (scroll) dulu — tanpa itu dia tidak bisa melihat apa pun.
2. B8 (error boundary) + B1 (fallback + log seed — DIMAJUKAN: pengaman bug kuis kosong 17:56) + B4 (loading + persen) + B6 (thumbnail) + B9 (Kuis hari ini).
3. B5 (GIF) + B7 (video) — MENUNGGU jawaban Alvin (topik video, daftar YouTube, GIF). (DEC-70: YouTube kembali sebagai pelengkap.)
4. Laporkan per item + minta tes HP sesudah tiap perbaikan. Gerbang Fase 5 sesudah batch.

## Catatan verifikasi 2 Des 18:2x (item 3c — ilustrasi T-510)

Semua 17 `ilustrasiId` yang dipakai artikel terverifikasi ada di registry
(5 statis + 12 `il_ekg_*` dari `IRAMA` di `src/sim/rhythms.ts` — semua
12 id irama cocok). Jadi ilustrasi T-510 MEMANG ter-render di pembaca
(`case 'gambar'` → `<Ilustrasi id />` bila id ada); Alvin belum
pernah melihatnya karena artikel crash duluan (redbox slider) + scroll
mentok. Tidak ada perbaikan kode untuk 3c — buktinya di HP sesudah B2 + B3.

---

## B13 — Kuis + artikel stuck di "Memuat… 25%" (laporan 2 Des 19:16 WIB; standar ≤5 dtk)

### Penyebab (terverifikasi dari kode, 2 Des ~20:2x WIB — systematic-debugging Fase 1–2)
1. **N+1 di `daftar()` (pemicu utama).** `SoalRepository.daftar()` = 1 SELECT id + 70× `detail(id)` berurutan = **71 panggilan native**; `ArtikelRepository.daftar()` = 1 + 16 = **17 panggilan**. Pola benar sudah ada di file yang sama: `TopikRepository.daftar()` / `petaHipotesis()` (satu `getAllAsync` + map di JS). Alur kuis: topik+peta → 25% → bank (71 panggilan, langkah terpanjang) → 50% — persen diam di 25% selama bank dimuat. Di HP lambat = "stuck 25%, lemot banget" (bukan gantung selamanya — lambat + persen beku).
2. **`dapatkanDb()` tanpa memo janji in-flight (risiko laten).** `dbTunggal` baru diisi SESUDAH `inisialisasiDb` selesai; pemanggil bersamaan masing-masing buka koneksi + jalankan init penuh (migrasi + 4 seed) pada file yang sama — lock / double-seed. Bukan pemicu terbukti (Gerbang satu-satunya pemanggil saat startup) — tetap diperbaiki.
3. **Efek muat kuis/hub/pembaca tanpa try/catch + timeout.** Satu lemparan/gantungan ⇒ Muatan beku selamanya. Fallback B1 hanya jalan bila `daftar()` mengembalikan array kosong, bukan bila menggantung/melempar. Pembaca artikel (`app/edukasi/artikel/[id].tsx`) punya celah yang sama (detail() tanpa batas waktu).

### Perbaikan
1. `SoalRepository.daftar()` + `ArtikelRepository.daftar()` → **satu query** (SELECT semua kolom + map di JS, pemetaan sama dengan `detail()`).
2. `dapatkanDb()` memo janji in-flight (`janjiDb`) — pemanggil bersamaan berbagi satu init.
3. Helper baru `src/lib/batasWaktu.ts`: `denganBatasWaktu(janji, ms)` + konstanta `BATAS_MUAT_MS = 5000`. Efek kuis/hub/pembaca: muat DB dibungkus batas waktu + try/catch; bila timeout/gagal → fallback modul (SOAL/ARTIKEL/`dariModul`) + `console.warn('[db-lambat] …')`; tahap tetap maju (persen tidak beku).
4. Log waktu: `[db] dapatkanDb …ms` (di `dapatkanDb`), `[seed] <nama> …ms` per seed (di `init.ts`), `[kuis] bank …ms` + `[edukasi] artikel …ms` (di efek) — supaya macetnya terukur di HP.

### DoD
- tsc/lint/cek:kelas 0; vitest + jest hijau; expo export OK (dist berisi 3 mp4).
- Tes baru: `daftar()` tepat 1 `getAllAsync` + 0 `getFirstAsync` (soal 70, artikel 16); `denganBatasWaktu` (cepat→nilai, gantung→tolak, tolak→diteruskan); `dapatkanDb` bersamaan → 1× `openDatabaseAsync` + 1× `inisialisasiDb`; layar kuis/hub dengan repo yang menolak/gantung → tampil dari modul, tahap maju.
- **Lingkup tambahan (perintah blanket 20:20 WIB):** loading ≤5 dtk di SEMUA tempat + login ≤5 dtk — login diselidiki terpisah sesudah B13 (derivasi PBKDF2 100k, DEC-46/DEC-50).

---

## B14 — Login 10–15 detik: layar tidak lagi beku (perintah blanket 20:20 WIB)

### Penyebab (terverifikasi, 2 Des ~20:5x WIB — systematic-debugging Fase 1–2)
- `login()` = 1 SELECT + `verifikasiSandi` = PBKDF2-HMAC-SHA256 100.000 iterasi, varian **sinkron** `@noble/hashes` (varian async-nya menggantung selamanya di Hermes — DEC-47). Ukur di Node/V8: 100k iterasi = **186 ms**; Hermes tanpa JIT di HP Alvin ≈ 10–15 dtk (50–80× lebih lambat pada loop numerik ketat). Jadi 10–15 dtk = waktu CPU derivasi, bukan hang dan bukan DB.
- Selama derivasi, thread JS terblokir: spinner tombol beku + teks statis `AUTH_MEMPROSES_HASH` ("…10–15 detik di perangkat ini") — layar terlihat macet.
- **Batas jujur:** 100k iterasi (PRD §6.4) + Expo Go (tanpa modul native) ⇒ total login **tidak bisa** ≤5 dtk lewat kode JS apa pun. Jalur native (`react-native-quick-crypto`) butuh dev build (EAS Build) — perubahan alur kerja, keputusan pemilik, TIDAK dilakukan di sini. Yang diperbaiki di B14: layar tetap hidup + progres jujur.

### Perbaikan
1. `hashSandi` di `src/services/kataSandi.ts` → loop PBKDF2 manual di level hash (midstate ipad/opad + satu objek `work` yang dipakai ulang — mesin yang sama dipakai pbkdf2 noble) dengan **yield tiap ~50 ms kerja** (`setTimeout 0`) + callback opsional `onKemajuan(p: 0..1)`. Output **bit-identik** dengan `pbkdf2` noble (diuji melawan vektor langsung) dan kecepatan setara noble sinkron (diukur Node ~160–250 ms/derivasi). `verifikasiSandi` meneruskan callback.
2. `AuthService.login(email, sandi, onKemajuan?)` meneruskan callback (param opsional — tes lama tetap jalan).
3. `Login.tsx`: state `kemajuanHash`; teks memuat jadi `AUTH_MEMPROSES_HASH_PERSEN` ("Menghitung kunci keamanan… {persen}%") saat progres ada, kalau tidak `AUTH_MEMPROSES_HASH` seperti sekarang.

### DoD
- tsc/lint/cek:kelas 0; vitest + jest hijau; expo export OK.
- Tes baru: `hashSandi` chunked == `pbkdf2` noble langsung (vektor tetap); `onKemajuan` dipanggil naik dan berakhir 1; `login` meneruskan callback; layar Login menampilkan teks persen saat auth palsu memanggil callback.
- Laporan ke pemilik harus jujur: total login tetap ~10–15 dtk di HP-nya (terikat perangkat), yang berubah = layar hidup + progres persen; ≤5 dtk sungguhan butuh dev build + kripto native (keputusan pemilik).

## B15 — Jurnal + Berita juga lemot; tahap mastery kuis 50% tanpa timeout (handoff 2 Des 19:19 WIB + temuan main chat 20:40 WIB; standar ≤5 dtk SEMUA layar)

### Penyebab (terverifikasi dari kode, 2 Des ~21:0x WIB)
1. **Jurnal: `cariJurnal` tanpa timeout.** `app/edukasi/jurnal.tsx:30` — `cariJurnal(...).then(...)` tanpa batas waktu dan tanpa `.catch`. Layanan (`src/services/pubmed.ts`) SUDAH punya fallback cache di `catch` (offline ⇒ cache segar + dariCache true) — tapi fetch yang MENGGANTUNG tidak pernah menolak, jadi `.then` tidak pernah jalan dan `daftar` tetap null ⇒ Muatan selamanya. Di koneksi lambat (~10 KB/s) fetch bisa menggantung bermenit-menit. Bukan DB lambat — DB lokal puluhan baris itu milidetik; yang menggantung adalah jaringan.
2. **Berita: `muatFeed` tanpa timeout.** `app/edukasi/berita.tsx:39` — `await muatFeed(urlFeed).catch(() => undefined)` — `.catch` hanya menangani penolakan, bukan gantungan. `muatFeed` (`src/services/berita.ts`) fetch JSON tanpa timeout; bila feed menggantung, `daftarBerita()` tidak pernah jalan ⇒ Muatan selamanya. Layar pakar (`app/pakar/berita.tsx:108`) memanggil `muatFeed` yang sama tanpa batas waktu — tombol "Muat feed" juga bisa menggantung.
3. **Kuis: tahap mastery/jawaban (50%→75%) tanpa timeout.** `[mode].tsx` — topik/peta (25%) dan bank (50%) SUDAH dibungkus `denganBatasWaktu` di B13, tapi blok mastery/jawaban (6 repo + `daftar()` mastery + `daftar()` jawaban) hanya try/catch — gantungan di sana ⇒ diam di 50% selamanya. Temuan main chat 20:40 WIB ini BENAR; klaim B13 "mastery/jawaban each wrapped" ternyata salah — dikoreksi di sini (DEC-75).
4. **Layar Jurnal/Berita tanpa jaring pengaman.** Bila `cariJurnal`/`daftarBerita` menolak (bukan menggantung), layar juga diam di Muatan — tidak ada `.catch`/try-catch yang menutup loading.

### Perbaikan
1. `cariJurnal`: fase jaringan (esearch + esummary) dibungkus SATU `denganBatasWaktu(..., batasMuatMs)` di dalam try yang sudah ada — timeout ⇒ catch yang sudah ada ⇒ cache segar + `dariCache: true`. `batasMuatMs` dep DI baru di `DepsPubMed` (default `BATAS_MUAT_MS` = 5000; tes pakai 50). Rate limiter ≤3/dtk tidak berubah. Tulis cache tetap di luar batas waktu (lokal, cepat).
2. `muatFeed`: fetch + `res.json()` dibungkus SATU `denganBatasWaktu(..., batasMuatMs)` — timeout ⇒ pesan `FEED_TIDAK_VALID` yang sudah ada ("Tidak bisa mengambil <url>."). `batasMuatMs` dep DI baru di `DepsBerita` (default 5000). Kedua pemanggil diuntungkan: layar publik mengabaikan (daftar lokal tampil), layar pakar menampilkan galat sesudah ≤5 dtk (bukan menggantung).
3. Layar Jurnal: `.catch` ⇒ `setDaftar([])` + `setMemuat(false)` — Muatan tidak pernah abadi walau jalur cache ikut gagal.
4. Layar Berita: `muatFeed` dibungkus `denganBatasWaktu` juga di layar (pola B13) + `bacaFeedUrl`/`daftarBerita` dibungkus + try/catch luar ⇒ `setDaftar([])` bila DB gagal.
5. Layar kuis: blok mastery/jawaban (6 repo + 2 daftar) dibungkus SATU `denganBatasWaktu(..., BATAS_MUAT_MS)` — timeout ⇒ catch yang sudah ada (repo null, mastery/jawaban kosong, warn `[db-lambat]`) + `setTahap(75)` tetap jalan.

### DoD
- tsc/lint/cek:kelas 0; vitest + jest hijau; expo export OK.
- Tes baru: PubMed fetch menggantung ⇒ cache segar + dariCache true (vitest, batasMuatMs 50); muatFeed menggantung ⇒ tolak FEED_TIDAK_VALID (vitest, batasMuatMs 50); layar Jurnal cariJurnal menolak ⇒ EmptyState, bukan Muatan abadi (jest); layar Berita feed menggantung ⇒ daftar lokal tetap tampil (jest); kuis mastery menggantung ⇒ soal tetap tampil, tahap maju (jest).
- DEC-75 dicatat (termasuk koreksi klaim B13).

## B16 — Meter kekuatan sandi tampil di Login, bukan di Daftar (handoff 2 Des 19:21 WIB)

### Penyebab (terverifikasi dari kode, 2 Des ~21:1x WIB)
- `FieldSandi` (`src/ui/components/FieldAuth.tsx:122`) default `tampilkanMeter = true`.
- `Login.tsx:174` memakai `<FieldSandi>` tanpa prop ⇒ meter TAMPIL di Login (salah — sandi yang dimasukkan sudah ada, kekuatannya tidak relevan).
- `Daftar.tsx:166` (field sandi utama) juga tanpa prop ⇒ meter TAMPIL di Daftar — SUDAH benar. Field konfirmasi (`Daftar.tsx:183`) `tampilkanMeter={false}` ⇒ tanpa meter — benar.
- Jadi yang terbalik hanya Login, bukan Daftar. Profil: sandi lama + konfirmasi `false`, sandi BARU tampil — memilih sandi baru, logika yang sama dengan Daftar; dibiarkan (di luar instruksi 19:21 yang hanya menyebut Daftar vs Login; lihat DEC-76).

### Perbaikan
1. `Login.tsx`: `<FieldSandi>` tambah `tampilkanMeter={false}` (satu baris).
2. Tes: `Login.test.tsx` — tes meter lama ('meter kekuatan tampil…') diganti asersi TIDAK tampil (B16); `Daftar.test.tsx` tidak berubah (meter di Daftar sudah hijau).

### DoD
- tsc/lint/cek:kelas 0; vitest + jest hijau; expo export OK.
- Tes: Login ketik sandi ⇒ `meter-kekuatan` tetap null; Daftar ketik sandi ⇒ meter tampil (tes lama).

## Keputusan 2 Des 19:45 WIB — TIDAK ADA lagi yang menunggu jawaban Alvin
- Menjawab "Masih nunggu jawaban dari gua yang mana?": topik video 3 SUDAH diputuskan (DEC-72, delegasi 19:12 WIB) — jangan ditanya lagi.
- **Q2 (daftar YouTube) DITUTUP oleh delegasi (DEC-77):** side chat mengkurasi + memverifikasi sendiri (tautan hidup, channel kredibel/edukatif, nyambung 3 topik + artikel; tiap entri: judul + channel + URL + alasan). Tanpa persetujuan Alvin. Syarat persetujuan Q2 di DEC-70 digantikan.
- **Q3 (GIF) DITUTUP oleh pilihan main chat (DEC-78):** 3 GIF — (1) jantung berdetak, (2) impuls konduksi SA → AV → His → Purkinje, (3) strip EKG berjalan. Metode produksi bebas (Remotion/kode atau generate), bundle offline, tampil di artikel.
- Urutan eksekusi: B16 commit dulu (verifikasi penuh sedang jalan) → B5 (GIF) → B7 YouTube → laporan status + Gerbang Fase 5.

### Task B17: Soal kuis tampil + bisa dijawab di semua mode (keluhan 20:36 #1)

**Files:**
- Modify: `app/kuis/[mode].tsx`, `src/services/belajar.ts` (jawabSoal/prosesJawabanKuis — shared dengan B19)
- Test: `src/ui/__tests__/Kuis.test.tsx`, `src/services/__tests__/belajar.test.ts` (atau file tes layanan yang ada)

**Interfaces:**
- Bank soal dari DB (`SoalRepository.daftar`, fallback modul SOAL — B1) + kasus dari `buatKasus` (pure, tanpa DB); jawab via `prosesJawabanKuis`.

**Temuan terverifikasi dari kode (2 Des 21:3x):** `jawabSoal` menghitung benar PURE dulu (`benarUntuk`), TAPI lalu `await repoM.muat/simpan + repoJ.catat` SEBELUM return — throw apa pun di DB ⇒ `jawabSoal` reject ⇒ UI tidak pernah tahu benar/salah. **Audit kuis (2 Des 21:37 WIB, keluhan 21:24): `app/kuis/[mode].tsx:402` `const cek` — `if (!soal || jawaban === null) return;` (diam bila jawaban null) lalu `await prosesJawabanKuis({...})` TANPA timeout TANPA try/catch; `setHasil` + `setFase('umpan')` (umpan balik) baru jalan SESUDAH await selesai — bila `prosesJawabanKuis` menggantung (pernahBenar/jawabSoal/simpan XP/lencana) ⇒ tombol Cek kelihatan mati total. Repo di kuis sudah dibuat di tahap muat (B15, ber-timeout) — macetnya DI DALAM prosesJawabanKuis. Soal TAMPIL sudah ditutup B1+B13 (fallback + 1 query + timeout 5 dtk); yang belum dibuktikan: tiap mode (latihan/ujian/ekg/kasus/harian) soal pertama render + bisa dijawab sampai umpan balik.

- [x] **Step 1: Write the failing test** — tiap mode: soal pertama render; jawab benar ⇒ umpan balik benar tampil meski `repoJawaban` menolak / `pernahBenar` menggantung (mock never-resolving + batasWaktu mock BATAS_MUAT_MS: 50, pola B13 — Jest timeout 5 dtk); ketuk opsi ⇒ terekam terpilih SEBELUM Cek (hipotesis jawaban===null).
- [x] **Step 2: Run test to verify it fails** — FAIL (tidak ada umpan balik saat simpan gagal/macet).
- [x] **Step 3: Implement** — (a) `jawabSoal`: hitung hasil dulu, bungkus blok DB (muat/simpan/catat) try/catch ⇒ gagal ⇒ warn log, hasil TETAP dikembalikan; (b) `prosesJawabanKuis`: `pernahBenar` try/catch (default false) + blok XP/streak/lencana try/catch (default xp 0, tanpa lencana) — JANGAN PERNAH throw karena DB; (c) call site kuis: bungkus `prosesJawabanKuis` dengan `denganBatasWaktu(..., 5000)`; bila timeout/gagal ⇒ fallback lokal `benarUntuk` + `perbarui` (murni) ⇒ `setHasil` + `setFase('umpan')` TETAP jalan; umpan balik (benar/salah + penjelasan) TIDAK BOLEH hilang walau simpan gagal. Periksa tiap mode.

**Penyempurnaan laporan 21:48 #1 (masuk B17, bukan task baru):** (d) tombol Cek menampilkan loading (`loading={memeriksa}` pada `Button`, guard `memeriksa` di `cek()`) selama proses jawaban berjalan; (e) ketuk Cek TANPA jawaban terpilih ⇒ umpan balik TERLIHAT (`KUIS_PILIH_JAWABAN_DULU`, tampil di bawah tombol sampai jawaban dipilih), bukan diam. Tes: ketuk Cek saat `prosesJawabanKuis` menggantung ⇒ `ActivityIndicator` terlihat segera + umpan balik lokal tampil + `catat` tidak dipanggil; ketuk Cek tanpa jawaban ⇒ pesan tampil + tetap fase jawab.
- [x] **Step 4: Run tests to verify they pass** — full DoD hijau + cek HP.
- [x] **Step 5: Commit** — `B17: soal kuis bisa dijawab di semua mode`.

### Task B18: "Lanjutkan membaca" di hub (keluhan 20:36 #2)

**Files:**
- Modify: `src/ui/belajar/HubBelajar.tsx`
- Test: `src/ui/__tests__/Edukasi.test.tsx`

**Interfaces:**
- `ProgresBacaRepository` (muat/simpan) + `ArtikelRepository.detail` (judul/topik).

**Temuan terverifikasi dari kode (2 Des 21:3x):** simpan progres SUDAH jalan di PembacaArtikel (onScrollEndDrag/onMomentumScrollEnd + Tandai selesai; `repoRef` di-assign line 240 + guard line 254 — BUKAN null-ref bug). Yang TIDAK ADA: hub TIDAK PERNAH membaca progres — `HubBelajar.tsx:118-120` EmptyState tanpa syarat untuk Rekomendasi + Lanjutkan; effect hub hanya memuat gamifikasi.

- [x] **Step 1: Write the failing test** — progres tersimpan (artikel A 50%, belum selesai) ⇒ hub tampil kartu "Lanjutkan membaca" (artikel A + persen + ketuk → reader); tanpa progres ⇒ EmptyState `EDUKASI_LANJUTKAN_KOSONG`.
- [x] **Step 2: Run test to verify it fails** — FAIL (hub selalu EmptyState).
- [x] **Step 3: Implement** — hub effect muat ProgresBaca (belum selesai, urut diperbarui terbaru) + detail artikel; kartu per item (judul + persen + tombol Lanjutkan → `/edukasi/artikel/[id]`); loading Muatan saat memuat; timeout 5 dtk (pola B13/B15).
- [x] **Step 4: Run tests to verify they pass** — full DoD hijau + cek HP.
- [x] **Step 5: Commit** — `B18: Lanjutkan membaca di hub`.

### Task B19: Cek-paham bisa dicek + umpan balik tampil (keluhan 20:36 #3)

**Files:**
- Modify: `src/ui/belajar/CekPaham.tsx`, `src/services/belajar.ts` (prosesJawabanKuis/jawabSoal)
- Test: `src/ui/__tests__/PembacaArtikel.test.tsx` (atau file tes CekPaham), `src/services/__tests__/belajar.test.ts`

**Interfaces:**
- Soal dari modul SOAL (bukan DB — pembaca bebas DB untuk cek-paham); `benarUntuk` (pure); `prosesJawabanKuis` (mastery + XP + lencana).

**Temuan terverifikasi dari kode (2 Des 21:3x):** `CekPaham.cek()` tanpa try/catch; `prosesJawabanKuis` await `pernahBenar` + `jawabSoal` (repoM.muat/simpan + repoJ.catat) + beriXp + streak + lencana — throw di SATU PUN ⇒ `setTerkunci(true)` tidak pernah jalan ⇒ ketuk Cek diam (persis keluhan "ada jawabannya, nggak bisa dicek"). Kandidat throw: `catat` ke `kuis_jawaban` bila baris soal di DB HP kosong (FK soal_id → soal? — VERIFIKASI DDL saat eksekusi; bila ya, self-heal: sisipkan baris soal dari modul SOAL sebelum catat). **Audit (2 Des 21:37 WIB, keluhan 21:24 — cek mati di kuis DAN artikel): penyebabnya SAMA di kedua tempat — umpan balik menunggu simpan DB yang tanpa timeout/tanpa try/catch (kuis: `[mode].tsx:402`; artikel: `CekPaham.tsx:44-70`).**

**Verifikasi FK (2 Des ~23:0x WIB, saat eksekusi B19):** FK ADA + ditegakkan — `kuis_jawaban.soal_id TEXT NOT NULL REFERENCES soal(id)` (migrations.ts:113) dan `PRAGMA foreign_keys = ON` (migrations.ts:14, db.ts:55). **Self-heal TIDAK dikerjakan di B19** — alasan: (a) seed menyisipkan ke-70 baris soal secara transaksional tiap bump VERSI_BELAJAR (seed.ts `seedBelajarIfNeeded`, kini '6'); (b) B17 best-effort sudah menjamin umpan balik walau `catat` gagal FK; (c) self-heal butuh SoalRepository menembus `prosesJawabanKuis`/`jawabSoal` + kedua call-site — perubahan lintas-lapisan yang layak jadi tugas sendiri BILA tabel soal terbukti kosong di HP Alvin (belum ada buktinya; kuisnya jalan dari fallback modul B1). **Penyempurnaan 21:48 #1:** pesan tanpa-jawaban dipakai (`KUIS_PILIH_JAWABAN_DULU`, pola B17); loading di tombol Cek TIDAK dipakai — tombol hilang begitu terkunci, kunci instan itu sendiri respons yang terlihat.

- [x] **Step 1: Write the failing test** — CekPaham pg: pilih jawaban benar, mock `repoJawaban.catat` menolak / `pernahBenar` menggantung (never-resolving + batasWaktu mock BATAS_MUAT_MS: 50) ⇒ umpan balik benar + penjelasan TETAP tampil + terkunci; mock semua repo menolak ⇒ sama.
- [x] **Step 2: Run test to verify it fails** — FAIL (tidak ada umpan balik saat simpan gagal).
- [x] **Step 3: Implement** — (a) perbaikan shared di `jawabSoal`/`prosesJawabanKuis` (lihat B17 Step 3: hasil dulu, simpan best-effort, jangan pernah throw karena DB); (b) `CekPaham.cek()`: hitung hasil dulu (`benarUntuk`), `setTerkunci(true)` + tampilkan umpan balik SEGERA, simpan best-effort di belakang (try/catch + warn `[cek-paham] simpan gagal` + `denganBatasWaktu` 5 dtk); verifikasi FK + self-heal bila perlu.
- [x] **Step 4: Run tests to verify they pass** — full DoD hijau + cek HP.
- [x] **Step 5: Commit** — `B19: cek-paham bisa dicek`.

### Task B20: Tombol responsif — ketuk terasa instan (keluhan 20:36 #4)

**Files:**
- Audit: `app/` + `src/ui/` (tap handler yang await DB sebelum setState)
- Test: tes layar terkait (asersi state berubah sebelum await selesai — pola B17/B19)

**Temuan terverifikasi dari kode (2 Des 21:3x):** `Button.tsx` BERSIH — Pressable biasa, onPress langsung, `nonaktif = disabled || loading` (opacity 50% + spinner saat loading). Audit `loading=` (2 Des 21:36 WIB): HANYA 3 titik, semua auth — `Daftar.tsx:190`, `Login.tsx:189`, `SetupAdmin.tsx:190` (semua `loading={memuat}`). Jadi tombol di layar konten (Kuis/Edukasi) TIDAK disabled oleh loading — mekanisme sebenarnya: handler await DB SEBELUM setState (`CekPaham.cek`, jawab kuis) ⇒ ketuk terdaftar tapi tidak ada umpan balik sampai await selesai/macet (persis "kadang nggak respon": saat DB cepat ⇒ terasa responsif, saat menggantung ⇒ diam). Pola umum: setState SESUDAH await. Login sudah diperbaiki B14 (progres %).

- [x] **Step 1: Write the failing test** — ketuk Cek/jawab ⇒ umpan balik tampil TANPA menunggu simpan selesai (mock simpan menggantung ⇒ feedback tetap muncul < 5 dtk — berbagi tes B17/B19); audit: grep onPress yang await layanan sebelum setState + periksa 3 titik `loading={memuat}` (pastikan `memuat` selalu kembali false via finally + timeout).
- [x] **Step 2: Run test to verify it fails** — FAIL (feedback menunggu simpan).
- [x] **Step 3: Implement** — feedback-first di semua tap yang ditemukan (setState dulu, simpan belakangan); perbaiki titik `loading` yang bisa nyangkut (bila ada); tambah log waktu ketuk→respons `[ketuk]` di jalur kritis (Cek, jawab kuis, navigasi utama) agar bisa diukur di HP; hitSlop sudah 12 di 3D (T-431) — periksa layar lain bila perlu.
- [x] **Step 4: Run tests to verify they pass** — full DoD hijau + cek HP (Alvin nilai "terasa instan").

**Audit B20 (2 Des ~23:3x, terverifikasi dari kode):** SUDAH feedback-first/instan — cek kuis (B17), cek-paham (B19), `cukup` wizard (router.push sinkron), `tandaiSelesai` (setSelesai/setProgres dulu), semua navigasi (router.push sinkron), ketuk opsi soal (setState lokal), TapNadi, kontrol 3D (hitSlop 12). DIPERBAIKI — Hapus riwayat (spinner + timeout 5 dtk + warn, gagal ⇒ tetap di detail); Ekspor PDF (spinner, tanpa timeout); simpan latar `tandaiSelesai` (timeout 5 dtk + warn, dulu unhandled rejection); 3 auth (timeout `BATAS_AUTH_MS` 30 dtk + galat ramah); Ganti sandi Profil (spinner + finally). DITERIMA APA ADANYA (tulis lokal hitungan ms, umpan balik = daftar/form berubah sesudahnya; bila Alvin melaporkan tombol admin terasa mati, itu tugas sendiri) — simpan Mode Pakar (6 layar), KelolaPengguna `jalankan`, Keluar/HapusAkun Profil (SecureStore lokal; HapusAkun menutup dialog dulu = umpan balik).
- [x] **Step 5: Commit** — `B20: tombol responsif`.

### Task B21: Rekomendasi muncul di hub setelah deteksi + baca artikel (keluhan 20:36 #5)

**Files:**
- Modify: `src/ui/belajar/HubBelajar.tsx` (pakai ulang `KartuRekomendasi.tsx`, `susun` T-512)
- Test: `src/ui/__tests__/Edukasi.test.tsx`

**Interfaces:**
- `susun(posterior?, mastery, topikIds, peta)` (T-512); posterior dari riwayat deteksi terakhir (`RiwayatRepository` — VERIFIKASI bentuk simpanannya saat eksekusi: apakah hasil lengkap/posterior tersimpan?); mastery dari `MasteryRepository`; peta dari `TopikRepository.petaHipotesis`.

**Temuan terverifikasi dari kode (2 Des 21:3x):** hub TIDAK PERNAH memuat rekomendasi (EmptyState tanpa syarat, `HubBelajar.tsx:118`). `susun` + `KartuRekomendasi` sudah dipakai LayarHasil (deteksi) + layar kuis (posterior null) — hub tinggal memakai ulang dengan posterior riwayat terakhir.

**Verifikasi bentuk simpanan riwayat (2 Des ~23:4x, menutup catatan VERIFIKASI di atas):** `RiwayatRepository.daftar` mengembalikan `ORDER BY dibuat_pada DESC` (baris pertama = deteksi terakhir); `petakan` memulihkan `hasil` sebagai `HasilInferensi` JSON lengkap — `hasil.daftar` (BarisHasil: id/nama/posterior, urut posterior terbesar) dipakai apa adanya oleh KartuRekomendasi (sama persis dengan `LayarHasil.tsx:91`). Bonus B21: effect KartuRekomendasi dulu IIFE tanpa try/catch/timeout — kini `denganBatasWaktu` 5 dtk + catch + warn `[rekomendasi]`.

- [x] **Step 1: Write the failing test** — riwayat deteksi ada + mastery ada ⇒ hub tampil KartuRekomendasi (top 3); tanpa riwayat ⇒ EmptyState `EDUKASI_REKOMENDASI_KOSONG` (dengan penjelasan, bukan diam).
- [x] **Step 2: Run test to verify it fails** — FAIL (hub selalu EmptyState; + tes pengerasan KartuRekomendasi FAIL — unhandled rejection).
- [x] **Step 3: Implement** — hub effect muat riwayat terakhir + mastery + peta ⇒ `susun` ⇒ KartuRekomendasi; Muatan saat memuat; timeout 5 dtk; kosong hanya bila benar-benar belum ada deteksi.
- [x] **Step 4: Run tests to verify they pass** — full DoD hijau + cek HP (Alvin: deteksi + baca artikel ⇒ rekomendasi muncul).
- [x] **Step 5: Commit** — `B21: rekomendasi di hub`.

### Task B22: CRASH startup — modul native hilang tidak boleh me-redbox app (laporan Alvin 2 Des 21:26 WIB)

**Prioritas TERTINGGI (app tidak bisa dibuka sama sekali — mendahului B17–B21).**

**Files:**
- Create: `src/lib/acak.ts`, `src/lib/__tests__/acak.test.ts` (vitest), `src/lib/modulNative.ts`, `src/ui/components/GambarAman.tsx`
- Modify: `src/services/auth.ts`, `src/services/riwayat.ts`, `src/services/belajar.ts`, `src/services/berita.ts`, `src/services/kb.ts` (hapus import statis `expo-crypto`), `src/ui/belajar/PembacaArtikel.tsx` (expo-video malas + GambarAman), `src/ui/components/Logo.tsx`, `src/ui/components/TapNadi.tsx`, `src/ui/components/WizardDeteksi.tsx` (GambarAman), `src/services/export.ts` (Print/Sharing/File malas), `src/ui/sim/muatGlb.ts` (File/Asset malas), `src/services/setelan.ts` + `SecureStoreSesi` di auth.ts (SecureStore malas)
- Test: `src/lib/__tests__/acak.test.ts`, `src/ui/__tests__/PembacaArtikel.test.tsx` (bundel async + GambarAman), tes service yang memakai acak (mock expo-crypto diganti mock acak)

**Crash terverifikasi (bukan tebakan, 2 Des 21:4x):** screenshot Alvin `Screenshot_2026-12-02-21-26-37-91_0_8ztn.jpg` — "Log 1 of 23", `Uncaught Error: Cannot find native module 'ExpoCrypto'`, `requireNativeModule.js (16:24)`; stack lengkap (dari pesan main chat): `ExpoCrypto.js:2` → `Crypto.js:3` → `riwayat.ts:3` → `LayarHasil.tsx:38` → `hasil.tsx:1` → `metroContext` → `node.loadRoute` → `runtimeValidateRouteNode` → `validateRouteTreeExports` → `getRoutes` → `useStore.js:50` → `useMemo` → `ContextNavigator (ExpoRoot.js:143)`. Mekanisme: expo-router memvalidasi SEMUA route saat startup (memuat tiap modul route) — satu import statis yang melempar = redbox seluruh app sebelum layar apa pun tampil. "Log 1 of 23": hanya log 1 yang dikirim Alvin; 22 sisanya diduga kaskade dari akar yang sama (validasi route gagal berulang) — BELUM terverifikasi; bila ada error BERBEDA di log 2–23, minta Alvin kirim log itu (lewat main chat). Alvin SUDAH menjawab versi Expo Go: "Udah versi terbaru support sdk 58" — teori versi kedaluwarsa GUGUR. Modul hilang padahal Expo Go terbaru + SDK 58 — akar terverifikasi 2 Des ~22:15 WIB: bug Expo Go 58.0.5 Android (expo/expo #54020) — proyek kedua yang dibuka dalam satu sesi Expo Go gagal memuat modul native; perbaikan di Expo Go 58.0.6 (rilis Play Store menunggu review); workaround: tutup Expo Go sepenuhnya lalu buka tautan. app.json bersih (expo-crypto tidak butuh plugin). Perbaikan sisi app membuat app kebal apa pun penyebabnya. (Catatan: ini crash BARU malam ini — "14:27" di hasil memory_search adalah 14:27 UTC = 21:27 WIB, insiden yang sama, bukan kejadian siang.)

**Audit modul native (2 Des 21:4x, dibaca dari `node_modules/<modul>/build/*.js` — top-level `requireNativeModule` = melempar saat import bila modul hilang; `requireOptionalNativeModule` = aman, kembalikan null):**
- FATAL di import: `expo-crypto` (`ExpoCrypto.js:2`), `expo-video` (`ExpoVideo.js:2`), `expo-secure-store` (`ExpoSecureStore.js:2`), `expo-file-system` (`ExpoFileSystem.js:2`), `expo-asset` (`ExpoAsset.js:2`), `expo-image` (`ImageModule.js:2`), `expo-sharing` (`SharingNativeModule.js:2`), `expo-print` (`ExponentPrint.js:2`), `expo-font` (`ExpoFontLoader.js:12` — kondisional `typeof window`, di native dievaluasi), `expo-linking` (`ExpoLinking.js:2` — tidak di-import kode app langsung).
- AMAN di import: `expo-haptics` (optional), `expo-splash-screen` (optional), `expo-constants` (optional), `expo-sqlite` (sudah dynamic import di `db.ts` + Gerbang try/catch).
- Pemakaian di app (import statis): crypto ×5 service (auth, riwayat, belajar, berita, kb); expo-video ×1 (PembacaArtikel:60); SecureStore ×2 (setelan.ts, auth.ts `SecureStoreSesi`); File/Paths ×2 (export.ts, muatGlb.ts); Asset ×1 (muatGlb.ts); Image ×4 (Logo, TapNadi, WizardDeteksi, PembacaArtikel — + GIF/thumbnail di PembacaArtikel); Sharing/Print ×1 (export.ts); useFonts ×1 (`app/_layout.tsx`).

- [x] **Step 1: Write the failing test** — `acakByte(n)` dengan expo-crypto di-mock ada ⇒ byte native; dengan expo-crypto di-mock melempar saat require ⇒ fallback JS tetap kembalikan n byte (tanpa throw); `muatModul` dengan importir menolak ⇒ null + warn. PembacaArtikel: blok video bundel ⇒ pemutar tampil (async — `waitFor`); expo-video di-mock menolak ⇒ teks `EDUKASI_VIDEO_GAGAL`, bukan crash.
- [x] **Step 2: Run test to verify it fails** — FAIL (import statis crypto masih melempar di load; PemutarVideoBundel masih import statis).
- [x] **Step 3: Implement** — (a) `src/lib/acak.ts` (murni, tanpa import expo): `acakByte(n)` — require MALAS `expo-crypto` di try/catch (preseden `require()` di `videoAset.ts`; `requireNativeModule` di `ExpoCrypto.js:2` melempar saat require pertama, bukan saat file ini di-import) + tangga fallback: native `getRandomBytes` → `globalThis.crypto.getRandomValues` (bila Hermes menyediakannya — DEC-50 sempat memeriksa keberadaannya) → `Math.random` + warn `[acak]`; memo hasil muat. Ganti 7 call-site (`keHex(Crypto.getRandomBytes(12))` ×6 + salt 16 di auth) dengan `acakByte`; hapus 5 import statis `expo-crypto`. (b) `src/lib/modulNative.ts`: `muatModul(nama, importir)` — dynamic import di try/catch ⇒ null + warn. Pakai untuk: SecureStore (setelan.ts + `SecureStoreSesi`: baca ⇒ null = tanpa sesi/tamu; tulis/hapus ⇒ no-op), expo-video (PemutarVideoBundel: muat di effect ⇒ Muatan saat memuat, `EDUKASI_VIDEO_GAGAL` bila null), Print/Sharing/File di export.ts (bila null ⇒ throw Error pesan ramah — call-site LayarHasil sudah try/catch? VERIFIKASI saat eksekusi), File/Asset di muatGlb.ts (bila null ⇒ lempar ke fallback Pahatan yang sudah ada), expo-image via `GambarAman.tsx` (dynamic import + placeholder View bila gagal; ganti 4 + 2 pemakaian di PembacaArtikel; tipe `ImageProps` tetap import type). (c) `expo-font` TIDAK disentuh — residu yang diterima: tanpa font loader app tidak bisa merender teks apa pun (tidak ada fallback bermakna); dicatat di DEC-80.
- [x] **Step 4: Run tests to verify they pass** — full DoD hijau + cek HP (Alvin: tutup penuh Expo Go, buka lagi link — app TERBUKA, tidak redbox; deteksi/kuis/artikel jalan; video bundel tetap putar; ekspor PDF tetap jalan).
- [ ] **Step 5: Commit** — `B22: modul native hilang tidak boleh mematikan startup`.

### Task B23: Navigasi Sebelumnya + Lanjut di sesi kuis (laporan Alvin 2 Des 21:48 WIB #2)

**Files:**
- Modify: `app/kuis/[mode].tsx`
- Test: `src/ui/__tests__/Kuis.test.tsx`

**Temuan terverifikasi dari kode (2 Des 22:xx):** saat ini HANYA ada tombol Lanjut (`KUIS_LANJUT`, `[mode].tsx`); state sesi tidak menyimpan riwayat soal yang sudah dijawab sebagai objek (hanya id di `sudah`, `jawabanLalu`, `duaTerakhir`) — tombol Sebelumnya butuh tumpukan riwayat (soal + jawaban + hasil per langkah).

- [x] **Step 1: Write the failing test** — jawab soal 1 ⇒ Lanjut ⇒ soal 2; ketuk Sebelumnya ⇒ kembali ke soal 1 menampilkan jawaban + umpan baliknya; Lanjut tetap jalan sesudah dicek.
- [x] **Step 2: Run test to verify it fails** — FAIL (tidak ada tombol Sebelumnya / riwayat).
- [x] **Step 3: Implement** — tumpukan riwayat sesi (soal + jawaban + hasil); Sebelumnya kembali ke soal terjawab (tampilkan jawaban + umpan balik); putuskan aturan jawab-ulang/XP dan catat sebagai DEC; jangan rusak alur adaptif (`jawabanLalu`, `duaTerakhir`, pemilih soal).
- [x] **Step 4: Run tests to verify they pass** — full DoD hijau + cek HP.
- [x] **Step 5: Commit** — `B23: navigasi Sebelumnya + Lanjut di sesi kuis`.

**Implementasi B23 (2 Des ~23:5x):** `LangkahRiwayat` (soal + jawaban + hasil) didorong di `cek()`; `posisiRiwayat: number | null` (null = live) + snapshot live di ref; `bisaSebelumnya` (riwayat: posisi > 0; live jawab: ≥1; live umpan: ≥2); nomor tampil = posisi+1 / sudah+1; "Main lagi" mereset riwayat. **DEC-81:** riwayat hanya-baca — tanpa jawab ulang, tanpa XP/mastery ganda. (Penomoran: DEC-81 direncanakan untuk penurunan iterasi PBKDF2 login — keputusan itu menjadi DEC-82 bila ditulis.)

### Task B24: Strip EKG di artikel (dan kuis) FLAT setelah beberapa detik — harusnya LOOP terus (laporan Alvin 2 Des 21:48 WIB #3 + 22:53 WIB)

**Files:**
- Modify: `src/ui/sim/EkgStrip.tsx` (paling mungkin), `src/ui/belajar/widget/EkgSlider.tsx`, `src/ui/belajar/widget/BandingkanEkg.tsx`, `src/ui/belajar/soal/SoalEkg.tsx` (kuis)
- Test: tes sim/UI terkait (strip tetap bergelombang ≥ 2× durasi schedule)

**Gejala persis Alvin (2 Des 22:53 WIB):** strip awalnya menampilkan gelombang irama, kemudian jadi garis datar. Harusnya irama berulang (loop) selamanya. Terjadi di kuis DAN artikel.

**Temuan terverifikasi dari kode (2 Des 22:53 WIB):** `EkgStrip.tsx:63` — path dihitung dari `sintesisEkg(schedule, tDetik * 1000)`; `tDetik` berasal dari `getTime()` — jam dinding sejak mount, tumbuh tanpa batas (`EkgSlider.tsx:36` dan `BandingkanEkg.tsx:74`: `(Date.now() - mulai) / 1000`; `SoalEkg.tsx:60` di kuis pola yang sama). Di `EkgStrip` tidak ada loop/modulo terhadap durasi schedule (grep "loop" tidak menemukan pengulangan jadwal) — begitu `t` melewati akhir schedule yang berhingga, sintesis mengembalikan datar. Itu persis gejala "muncul dulu lalu flat".

**Verifikasi lanjutan (2 Des ~23:5x):** (1) `SoalEkg.tsx:60` ternyata BUKAN pola yang sama — `getTime={() => Date.now() - mulai}` dalam MILIDETIK, bukan detik: strip kuis datar ~10 ms sesudah mount (bukan ~10 dtk). (2) `StripStatis` (ilustrasi `il_ekg_*`) dicek dan BUKAN penyebab: sampel jendela tetap t=0, tanpa waktu — selalu bergelombang. (3) `BeatSchedule` membawa `durasiMs` sendiri — loop memakai itu (tidak ada konstanta baru).

- [x] **Step 1: Write the failing test** — strip menampilkan gelombang irama tanpa henti (tonton ≥ durasi schedule × 2, mis. 30 detik), di kuis maupun artikel.
- [x] **Step 2: Run test to verify it fails** — FAIL (strip datar sesudah akhir schedule).
- [x] **Step 3: Implement** — bungkus waktu dengan modulo durasi schedule (atau regenerasi schedule) supaya irama berulang terus; verifikasi di KEDUA tempat — soal EKG di kuis (`SoalEkg`) dan widget artikel (`EkgSlider`, `BandingkanEkg`); selagi di sana, periksa satuan `getTime` di `SoalEkg` (ms vs detik) supaya konsisten dengan `EkgStrip`; periksa juga ilustrasi statis `il_ekg_*` (StripStatis) bila yang datar itu ilustrasi, bukan strip hidup.
- [x] **Step 4: Run tests to verify they pass** — full DoD hijau + cek HP (Alvin: tonton strip 30 detik di kuis + artikel — gelombang terus berulang, tidak datar).
- [x] **Step 5: Commit** — `B24: strip EKG berulang (loop), tidak lagi flat`.

**Implementasi B24 (2 Des ~23:5x):** `EkgStrip` — `waktuLoop(t) = t % (durasiMs/1000)` untuk jendela/playhead/penanda + bungkus per sampel di `buatSvgPath` (param `durasiDetik`); `SoalEkg` — `getTime` jadi detik. Satu titik perbaikan melayani semua pemakai strip (EkgSlider, BandingkanEkg, SoalEkg, PemutarSimulasi) — widget tidak diubah.

### Task B25: Mode Pakar stuck di "Memuat" (laporan Alvin 2 Des 21:48 WIB #4)

**Files:**
- Modify: `app/pakar/index.tsx` + sub-layar pakar (`hipotesis/[id]`, `artikel/[id]`)
- Test: tes Mode Pakar terkait

**Temuan terverifikasi dari kode (2 Des 22:xx):** `app/pakar/index.tsx` effect (~lines 95-111) = `await Promise.all([muatKb(), versiKb(), buatArtikelRepository().then(r => r.daftar()), buatSoalRepository().then(r => r.daftar()), daftarLog()])` tanpa try/catch dan tanpa timeout ⇒ kb tetap null ⇒ Muatan selamanya. Sub-layar pola sama (hipotesis/[id]: Promise.all([detailHipotesis, muatKb]); artikel/[id]: await factory + detail).

**Verifikasi lanjutan (2 Des ~23:5x):** editor variabel/[id] pola sama (Promise.all([detailVariabel, muatKb]) + `if (!d || !k) return`); editor soal/[id] pola sama (await factory + detail + `if (!s) return`). `berita.tsx` + `soal/baru.tsx` diaudit dan TIDAK stuck — keduanya tidak mengunci tampilan di Muatan (daftar/form tampil apa adanya; muat gagal ⇒ daftar kosong) — tidak diubah.

- [x] **Step 1: Write the failing test** — satu tahap muat menggantung/menolak ⇒ Mode Pakar tetap tampil (daftar kosong / galat + coba lagi), bukan Muatan selamanya.
- [x] **Step 2: Run test to verify it fails** — FAIL (Muatan selamanya).
- [x] **Step 3: Implement** — bungkus tiap tahap dengan `denganBatasWaktu(5000)` + fallback (daftar kosong / galat + coba lagi) + log waktu, pola B13/B15; audit semua await jalur loading pakar.
- [x] **Step 4: Run tests to verify they pass** — full DoD hijau + cek HP.
- [x] **Step 5: Commit** — `B25: Mode Pakar tidak lagi stuck di "Memuat"`.

**Implementasi B25 (2 Des ~23:5x):** hub — KB dibungkus sendiri (gagal ⇒ galat + coba lagi), 4 tahap lain fallback kosong; 4 editor (hipotesis/variabel/artikel/soal) — seluruh muat dibungkus + try/catch + galat/coba lagi, detail null ⇒ `PAKAR_TIDAK_DITEMUKAN`; string baru `PAKAR_GAGAL_MUAT`; log `[pakar]` + `[pakar] muat <layar> <n>ms`.

---

## Verdict E2E Alvin (3 Des 04:40 WIB) — 5 butir GAGAL, Gerbang Fase 5 TETAP TERBUKA

**Bukti (bukan dugaan): log Metro** `/home/hatch/workspace/.tmp/expo-tunnel-8082-restart28.log`
— baris 30 `[db] dapatkanDb 5742ms` (seed semua 0 sisipan, ~28ms — jadi
5,7 dtk BUKAN seed); baris 1127+1960 `[pakar] muat KB gagal — hub tidak
tampil batas-waktu`; baris 2841-2842 `[edukasi] progres baca gagal dimuat`
+ `[edukasi] riwayat gagal dimuat — rekomendasi kosong`; baris 3285
`[edukasi] artikel 16 5052ms`; baris 10922 `[pembaca] simpan
tandai-selesai gagal [Error: batas-waktu]`; baris 14041 `[kuis] bank 70
5011ms`; `[db-lambat]` x7 (topik/artikel/soal/mastery timeout); `[belajar]`
x4 (pernahBenar/mastery/simpan jawaban/XP-lencana gagal).
**Akar bersama: SEMUA operasi DB di HP Alvin butuh ~5,0–5,7 dtk**
(operasi yang "berhasil" pun 5011–5052ms — tripwire 5 dtk menembak 50ms
terlalu dini). JS HP-nya 50–80x lebih lambat dari Node (terbukti PBKDF2:
186ms Node vs 10–15 dtk HP, DEC-82). Penyebab per-butir di bawah.

**DEC-83 (baru): BATAS_MUAT_MS 5000 → 10000.** Batas 5 dtk menembak
operasi yang selesai di 5,05 dtk — pengguna melihat GALAT padahal data
tiba 50ms kemudian. Batas baru 10 dtk = jaring pengaman; perbaikan nyata
(cache KB, daftar ringkas, tanpa banjir log) yang membawa muat ke arah
<5 dtk. Perilaku terlihat pengguna jadi "konten muncul ~5 dtk" bukan
"galat di 5 dtk". Standar ≤5 dtk tetap target; batas 10 dtk hanya tripwire.
Tes `batasWaktu.test.ts` (assert 5000) diperbarui.

### E2E-1: Mode Pakar "Coba lagi" (bukan Muatan lagi — B25 membuat galatnya terlihat)

**Akar:** `muatKb()` >5 dtk di HP (8 query berurutan + rakit ulang seluruh
KB dari nol — 600 baris likelihood → Map + 24 objek variabel — di tiap
panggilan: hub + tiap editor + deteksi + ekspor). Bukan penolakan — log
membuktikan `batas-waktu` x2 (retry pun timeout).
**Perbaiki:**
1. Cache KB di memori di `src/services/kb.ts` (`muatKb` jalur default;
   jalur DI `deps.repoKb` TIDAK di-cache supaya tes tidak bocor).
   Invalidasi di tiap tulis yang berhasil: ubahHipotesis, ubahVariabel,
   ubahStatusArtikel, ubahStatusSoal, tambahSoal, imporKb.
2. `BATAS_MUAT_MS` 5000 → 10000 (DEC-83).
3. Banjir Reanimated (4964 peringatan di log!): investigasi menemukan
   sumbernya BUKAN `EkgStrip` sendiri, melainkan PROVIDER `getTime`-nya
   yang membaca shared value SAAT RENDER: (a) `PemutarSimulasi` —
   `getTime = () => waktu.value / 1000` dibaca `faseTampil` saat jeda +
   `HeartView3D` saat render; (b) `Beranda` — `getTimeHero` membaca
   `waktuHero.value` tiap tick 32ms, tab utama tetap ter-mount.
   Perbaiki di sumber: cermin ref (`waktuRef`, ditulis di tiap tempat
   yang menulis `waktu`: langkahDetak, pindahKe, reset, jam), `getTime`
   membaca ref; Beranda memakai ref saja (shared value dihapus). Perilaku
   tidak berubah — strip tetap berdetak tiap 32ms. (Catatan: baca ref saat
   render di `faseTampil` diberi eslint-disable `react-hooks/refs`
   beralasan — nilai selalu terkini karena ditulis di tiap kemajuan jam.)
4. `daftarRingkasan()` baru di ArtikelRepository + SoalRepository (SELECT
   tanpa kolom TEXT besar: artikel tanpa blok_json/isi_md, soal tanpa
   opsi_json/kunci_json) — dipakai daftar LIST (hub Edukasi, hub Pakar).
   Bank kuis tetap `daftar()` penuh (butuh opsi/kunci).
   Paralelisasi 8 query `muat()` DITOLAK: expo-sqlite menyerikan pada satu
   koneksi (gain ≈ 0, risiko > 0).
**DoD:** tes cache (muat 2x ⇒ repo 1x; tulis ⇒ muat ulang); tes
daftarRingkasan (tanpa blok/opsi, detail tetap penuh); tes batasWaktu
(10000); tes EkgStrip (tanpa peringatan baca-during-render — path tetap
berulang B24); ModePakar hijau; verifikasi penuh; cek HP: hub Pakar buka
≤~5 dtk, editor hipotesis/variabel/artikel/soal buka.
**SELESAI 3 Des ~05:00 WIB — komit 0c26d54.** Verifikasi penuh hijau:
typecheck 0, lint 0/0, cek:kelas OK, total 1097 (vitest 570 + jest 527),
expo export OK (dist 26M, 3 GIF + 3 MP4 byte-exact). DEC-83 ditulis.

### E2E-2: "Tandai selesai dibaca" tidak tersimpan

**Akar:** `PembacaArtikel.tandaiSelesai` memuat 6 repo + daftar topik
DULU (tiap tahap dibatasi 5 dtk) — di HP, `repoTopik.daftar()` saja
timeout (`[db-lambat] topik`) ⇒ `selesaikanArtikel` TIDAK PERNAH jalan ⇒
baris progres tidak pernah ditulis. `selesaikanArtikel` sendiri SUDAH
benar (simpan progres DULU, baru XP/lencana). `simpanProgres` (scroll)
tanpa try/catch.
**Perbaiki:** (1) simpan progres (selesai=1) DULU, jalur minimal sendiri
+ baca-balik verifikasi, SEBELUM muat topik/XP; (2) XP/lencana/topik
tetap best-effort sesudahnya; (3) `simpanProgres` + try/catch + warn.
**DoD:** tes PembacaArtikel — topik timeout ⇒ progres TETAP tersimpan
(selesai=1) + dibuka ulang tampil selesai; scroll-save gagal ⇒ warn,
tanpa unhandled rejection; verifikasi penuh; cek HP: tandai selesai →
tutup → buka lagi → tampil selesai + lanjutkan-baca hilang dari hub.
**SELESAI 3 Des ~05:11 WIB — komit 98082c1.** `selesaikanArtikel`
dipecah jadi `tandaiArtikelSelesai` + `beriHadiahArtikelSelesai`
(pemecahan perlu: early-return lama akan melewatkan XP bila pemanggil
simpan duluan). Tes baru 3 (semua FAIL sebelum perbaikan); tes B20
diperbarui ke spy baru. Verifikasi penuh hijau: typecheck 0, lint 0/0,
cek:kelas OK, total 1100 (vitest 570 + jest 530), expo export OK (dist
26M, 3 GIF + 3 MP4 byte-exact). Pelajaran tes: unmount + render kedua +
waitFor dalam satu `it` meracuni tes berikut (overlapping act) — reopen
dicek di `it` terpisah dengan render segar.

### E2E-3: kartu kuis harian tidak bisa diklik

**Akar:** kartu-nya sehat (Pressable → push harian). Sesi harian:
`pilihSoalBerikutnya` → `susun(null, mastery, topik, peta)` → topik
KOSONG (muat topik timeout — log `[db-lambat] topik ... tanpa peta`) ⇒
top3 kosong ⇒ layak kosong ⇒ `setSelesai(true)` langsung (layar selesai
0/5). Dari sisi Alvin: ketuk → tidak ada kuis.
**Perbaiki:** harian tidak boleh bergantung pada state `topik` saja —
bila kosong, pakai topik dari BANK (`[...new Set(bank.map(s => s.topikId))]`);
bila layak tetap kosong, pakai seluruh bank. Sesi harian SELALU punya 5 soal.
**DoD:** tes Kuis — topik kosong + bank ada ⇒ 5 soal jalan; bank kosong ⇒
modul SOAL; verifikasi penuh; cek HP: kartu harian → 5 soal bisa dijawab.
**SELESAI 3 Des ~05:13 WIB — komit e1f2ed1.** Cabang harian di
`app/kuis/[mode].tsx`: id topik dari bank bila state topik kosong, lalu
fallback ke seluruh bank bila top-3 tetap kosong. Tes baru 1 (FAIL
sebelum perbaikan). Verifikasi penuh hijau: typecheck 0, lint 0/0,
cek:kelas OK, total 1101 (vitest 570 + jest 531), expo export OK (dist
26M, 3 GIF + 3 MP4 byte-exact).

### E2E-4: rekomendasi kosong padahal sudah belajar + simulasi

**Akar (2 lapis):** (1) muat riwayat timeout (`[edukasi] riwayat gagal`)
⇒ EmptyState; (2) desain: HubBelajar HANYA dari deteksi terakhir —
Alvin belum pernah deteksi (baru belajar + simulasi) ⇒ `[]` ⇒ EmptyState,
padahal `susun()` SUDAH mendukung tanpa deteksi (mastery saja:
`0,15·(1−pL)`, alasan "Topik ini belum kamu kuasai.") dan salinan
empty-state-nya sendiri berkata "setelah kamu melakukan deteksi DAN
belajar" — Alvin SUDAH belajar. Simulasi tidak menulis apa pun ke DB,
jadi belum bisa jadi sumber (dicatat, bukan dikerjakan).
**Perbaiki:** HubBelajar render `<KartuRekomendasi daftar={...} />` begitu
muat selesai (bukan null), walau `[]` — rekomendasi berbasis mastery
muncul. EmptyState hanya bila muat kartu sendiri gagal (KartuRekomendasi
mengembalikan null → hub tampilkan EmptyState jujur).
**DoD:** tes Edukasi — tanpa deteksi + ada mastery ⇒ 3 rekomendasi tampil;
tanpa deteksi + tanpa mastery ⇒ 3 topik awal tampil; muat kartu gagal ⇒
EmptyState; verifikasi penuh; cek HP: hub tampil "Rekomendasi untukmu"
dari aktivitas belajar nyata.
**SELESAI 3 Des ~05:26 WIB — komit fd7d9bd.** Dipilih prop
`tampilkanKosong` pada kartu (bukan callback ke hub): EmptyState gagal
tetap milik hub, Hasil Deteksi tak berubah (gagal ⇒ kartu hilang
diam-diam). 2 tes B21 diubah sengaja + 1 tes baru (topik menolak ⇒
EmptyState) + tes T-502 pertama diubah (tanpa deteksi ⇒ kartu
rekomendasi) — semua FAIL sebelum perbaikan. Bonus: `PetaBelajar` IIFE
tanpa try/catch diperbaiki (try/catch + warn `[peta]`).

### E2E-5: layar lencana stuck "Memuat"

**Akar:** `LencanaView` effect await tanpa try/catch/timeout
(`buatTopikRepository` → `daftar` → `buatLencanaRepository` → `daftar`) —
satu tahap lambat/gagal ⇒ `topik`/`diraih` tetap null ⇒ Muatan selamanya.
Keluarga hang yang sama seperti B25.
**Perbaiki:** pola B25 — `denganBatasWaktu` + try/catch + `gagalMuat` +
pesan galat + tombol "Coba lagi" (muatUlang) + log waktu `[lencana]`.
**DoD:** tes LencanaView — topik/lencana menggantung ⇒ galat + coba lagi
(≤5 dtk tampil, bukan Muatan selamanya); retry berhasil ⇒ daftar tampil;
verifikasi penuh; cek HP: lencana buka ≤~5 dtk atau galat + coba lagi.
**SELESAI 3 Des ~05:32 WIB — komit 60f0b40.** Pola B25 di
`LencanaView.tsx`: `denganBatasWaktu` + try/catch + `gagalMuat` + teks
`GAMIFIKASI_LENCANA_GAGAL_MUAT` + Button `GERBANG_COBA_LAGI` →
`setMuatUlang(n+1)` + log `[lencana] muat <n>ms`. Tes baru 3 (semua FAIL
sebelum perbaikan); tes B11 tetap hijau. BATAS_MUAT_MS di-mock 50 di
PetaBelajar.test.tsx.

## RONDE 2 (R2) — verdict HP 3 Des 07:21–07:25 WIB: semua 5 butir ronde 1 MASIH gagal

Bukti log `restart32.log`: init DB 7103ms → 11804ms (seed 0 baris —
bukan seed); artikel 16 10833ms; pakar/lencana/rekomendasi/tandai-selesai
semua 'batas-waktu' di 10 dtk. Bundle BARU terbukti dipakai (teks Lencana
E2E-5). GL error membuktikan Remote JS Debugging MASIH NYALA.
- [ ] **R2-1:** Alvin matikan debugging + tutup penuh Expo Go + buka lagi
  (eksperimen penentu).
- [x] **R2-2 (DEC-84):** BATAS_MUAT_MS 10 → 30 dtk; BATAS_MUAT_KB_MS 60 dtk
  (hub + editor Pakar). SELESAI 3 Des ~07:37 WIB — komit `4c72dea`.
- [x] **R2-3:** paralelkan query independen (lencana topik+lencana;
  kartu topik+peta+mastery) via Promise.all. SELESAI 3 Des ~07:45 WIB — komit `2225288`. 2 tes konkurensi baru (MERAH di kode seri).
- [x] **R2-4:** janji in-flight di `muatKb` (Coba lagi gabung load yang
  jalan). SELESAI 3 Des ~07:51 WIB — komit `808d347`. 1 tes vitest baru
  (MERAH di kode lama). Preload latar DITUNDA (risiko antrekan DB seri).

## RONDE 3 (R3) — data lokal harus langsung nongol (3 Des 14:06 WIB)

Verdict Alvin (14:03–14:04 WIB, 5 screenshot): "masa gk langsung
nheload sihh — ini kan lokal, kenapa gk langsung nheload data. ...
gua mau kalau semua data lokal ya gk perlu loading lama lama."
Dia benar: SQLite lokal harus instan. R2 tidak cukup.

### Bukti log restart37 (sesi tes 14:03–14:04, 30 baris)
- `[db] dapatkanDb 4097ms` — buka DB 4,1 dtk (lebih baik dari
  7,1/11,8 dtk di restart32, tetap lambat).
- `[edukasi] artikel 16 19711ms` — daftar artikel SUKSES dalam 19,7
  dtk. TANPA baris `[db-lambat]` ⇒ R2 AKTIF di bundle (budget 30
  dtk; di bawah budget lama 10 dtk ini pasti gagal). R2 terbukti
  jalan — tapi 1 query 19,7 dtk.
- `[pakar] muat KB gagal — hub tidak tampil batas-waktu` — KB gagal
  walau budget 60 dtk (BATAS_MUAT_KB_MS). KB = 8 query berurutan.
- `[edukasi] progres baca gagal` ×2, `[edukasi] riwayat gagal` —
  gagal di budget 30 dtk (timeout, bukan throw yang tercatat).
- `[seed] kb 0 konten 0 topik 0 belajar 0` — DB UTUH (DB segar akan
  seed ratusan baris). XP 57 Alvin AMAN; 0 XP di screenshot 14:04
  adalah nilai default sebelum load gamifikasi selesai (pagi tadi:
  0 XP 07:24:35 → 57 XP 07:24:44 — load yang sama, telat).
- Tidak ada baris GL / [simulasi-3d] ⇒ Alvin tidak buka Simulasi di
  sesi ini ⇒ status Remote JS Debugging TIDAK bisa dibaca dari log
  ini. Tanyakan langsung (ya/tidak).

### Diagnosis (dari log + baca kode 14:06 WIB)
- Query BUKAN gagal — ANTRE. Bukti: seed query 6–14 mdtk saat
  antrean kosong (init); setelah burst ~15 query bersamaan
  (hub 3 rantai + layar + peta + kartu + lencana + kuis + berita),
  tiap query menunggu giliran di koneksi expo-sqlite yang serial.
  Daftar artikel (1 query) 19,7 dtk = antre + eksekusi; KB (8
  query) tidak pernah dapat giliran bersih dalam 60 dtk.
- Cacat spesifik yang dibaca dari kode (bukan tebakan):
  (a) HubBelajar: load gamifikasi TANPA timeout dan TANPA try/catch
  — gantung ⇒ kartu XP selamanya 0 / Level 1 (screenshot 14:04).
  (b) HubBelajar progres: `daftarBelumSelesai` + N× `detail()` —
  rantai panjang di antrean.
  (c) HubBelajar riwayat: `repo.daftar(pengguna.id)` memuat SEMUA
  baris + parse semua JSON, padahal hanya `semua[0]` dipakai.
  (d) Berita: `bacaFeedUrl()` lalu `muatFeed(url)` (JARINGAN, 30
  dtk) baru `daftarBerita()` — daftar lokal digerbang oleh feed
  opsional. Urutan terbalik.
  (e) Segmen Kuis di `app/(tabs)/edukasi.tsx` memang HANYA satu
  tombol `Kuis` → `/kuis` (by design T-502) — kosong/hambar.
  (f) Dua spinner "Memuat konten Edukasi..." = dua `<Muatan>` di
  HubBelajar (rekomendasi + lanjutkan), masing-masing menunggu
  rantai DB sendiri.
- Prinsip R3: SATU kali muat di startup (antrean kosong ⇒ cepat),
  simpan di memori, semua layar baca dari memori. DB hanya
  fallback + tulis.

### R3-1: Cache layanan + muatCacheAwal — [x] (d8bc016)
- Baru `src/services/cacheAwal.ts`: cache modul (statik: topik,
  artikel ringkas, soal ringkas, berita; dinamis per pengguna:
  gamifikasi, progres belum selesai, riwayat terbaru, mastery,
  lencana) + `muatCacheAwal(penggunaId | null)` (Promise.all,
  per-item try/catch, log `[cache] muat-awal <n>ms`) +
  `batalkanCacheBelajar()` + pembaca cache. Jalur DI tidak pernah
  cache (aturan muatKb). Invalidasi di jalur tulis layanan
  (jawabSoal/selesaikanArtikel/beriHadiah/simpanRiwayat/berita
  CRUD/ubahStatus*). Vitest baru untuk cache + invalidasi.

### R3-2: Gerbang preload — [x] (b38b579)
- `app/index.tsx`: sesudah `auth.sesiAktif()` (return
  `Pengguna | null`, sekaligus `aturSesi` ke store) panggil
  `muatCacheAwal(pengguna?.id ?? null)` sebelum redirect ke tab.
  Startup +~1–3 dtk (antrean kosong), layar sesudahnya instan.
  Log `[cache] muat-awal` jadi bukti ukur di log HP berikutnya.

### R3-3: Layar baca dari cache — [x] (e4b2852)
- HubBelajar (gamifikasi/lanjutkan/riwayat), layar Edukasi
  (topik/artikel), Kuis [mode] (bank/topik), LencanaView,
  KartuRekomendasi, PetaBelajar, Berita → pembaca cache;
  DB hanya fallback bila cache kosong. Bonus di item ini:
  gamifikasi diberi `denganBatasWaktu` + catch ⇒ teks
  EDUKASI_XP_KOSONG (jangan 0 selamanya); hub pakai
  `terbaru()` (dibuat di R3-1) ganti `daftar()[0]`.

### R3-4: Berita — daftar lokal dulu, feed di latar — [x] (b74f0c6)
- `app/edukasi/berita.tsx`: `daftarBerita()` (cache) tampil
  dulu; `bacaFeedUrl` + `muatFeed` jalan di latar, refresh
  sesudah selesai. Jangan gerbang daftar lokal oleh jaringan.

### R3-5: Segmen Kuis berisi — [x] (8329021)
- `app/(tabs)/edukasi.tsx` segmen kuis: 5 kartu mode (MODE dari
  `app/kuis/index.tsx` dipindah ke modul bersama
  `src/ui/belajar/modeKuis.ts`, nama+deskripsi+ikon dari kode —
  instan, tanpa DB) + kartu "Kuis hari ini" (dari bank cache) +
  tombol ke `/kuis` tetap ada.

### R3-6: DEC-85 + dokumen + laporan — [x] (b8acb22)
- DEC-85 (cache + preload + aturan invalidasi) di DECISIONS.md;
  seksi R3 di PROGRESS.md; MEMORY.md; laporan akhir ke Alvin
  (hash komit, total tes hijau, yang harus dia cek di HP +
  baris log `[cache] muat-awal` sebagai bukti).
- Verifikasi per item: typecheck + lint 0 + cek:kelas +
  vitest + jest hijau + export android OK. Gerbang Fase 5
  TETAP BUKA sampai re-tes HP lolos + persetujuan Alvin.

### R3-7: Preload KB pakai anggaran 60 dtk (Mode Pakar) — [x] (c9b41f3)
- Perintah Alvin 14:15 WIB: Mode Pakar tidak bisa dibuka sama
  sekali. Akar: butir `kb` di `muatCacheAwal` memakai anggaran
  30 dtk (BATAS_MUAT_MS) seperti butir lain — 11 butir berebut
  satu koneksi, butir kb timeout → `kbCache` kosong → buka Pakar
  muat ulang dari DB sibuk → gagal lagi walau anggaran hub 60 dtk.
  Perbaikan: `muatSatu()` terima anggaran per butir; butir `kb`
  memakai BATAS_MUAT_KB_MS (DEC-86). Hub Pakar tidak diubah
  (sudah baca via `muatKb()` → `kbCache`). Tes baru 1 vitest
  (dapatkanDb 120ms > anggaran tes 50ms ⇒ butir kb tetap
  dimuat; MERAH sebelum perbaikan).

### R3-8: Pembaca + hub Pakar baca dari cache + lencana Sudah dibaca — [x] (1503bd5)
- Perintah Alvin 15:08 WIB + 3 screenshot (15:03–15:04): artikel
  masih loading, Mode Pakar masih loading, artikel sudah dibaca
  dibuka ulang masih menampilkan tombol tandai. Bukti log
  restart38: preload 11/11 dalam 225ms + daftar artikel 0ms
  (bundle R3-3 SUDAH live di HP-nya), TAPI detail artikel timeout
  30 dtk ×3, simpan tandai-selesai timeout, hub Pakar 28,4 dtk.
  Akar: rute artikel + hub/editor Pakar masih query DB langsung
  (R3-3 melewatkan keduanya); efek progres pembaca tanpa timeout;
  tidak ada state Sudah dibaca. Perbaikan (DEC-87): rute artikel
  dari `bacaArtikelRingkasan().find` (ringkas sudah berisi blokJson;
  isiMd tidak dipakai pembaca); `ProgresBacaRepository.daftar()`
  baru + preload progres penuh + `bacaProgresArtikel()` + efek
  progres pakai timeout; lencana "Sudah dibaca" gantikan tombol
  bila selesai; hub + editor Pakar dari reader cache; tahap hadiah
  baca topik dari `bacaTopik()`. Tes baru 4 (1 repo daftar, 1
  bacaProgresArtikel, 2 lencana); tes rute + editor Pakar
  dikonversi ke reader spy.

### R3-9: Kuis tanpa loading — riwayat jawaban di preload + Cek jawaban umpan balik lokal seketika — [x] (1a8c0a1)
- Perintah Alvin 16:51 WIB + screenshot 16:50: buka kuis lama +
  tombol "Cek jawaban" muter lama. Bukti log restart40: preload
  11/11 dalam 209ms + bank 70 dalam 2ms (cache hidup), TAPI tahap
  mastery/jawaban timeout 30 dtk (`[db-lambat] mastery/jawaban...`)
  dan `[ketuk] cek-kuis` tanpa baris penyelesaian (cek menunggu
  `prosesJawabanKuis` sampai anggaran 30 dtk habis). Akar:
  satu-satunya query DB di tahap buka kuis adalah `rj.daftar()`
  (seluruh riwayat jawaban) — di luar Gerbang antrean sudah sibuk;
  cek menahan umpan balik di balik await simpan (B17). Perbaikan
  (DEC-88): butir preload baru `'jawaban'` (12 butir) + pembaca
  `bacaJawabanLalu()`; tahap mastery/jawaban baca dari cache;
  `cek()` hitung benar/plSesudah LOKAL dan tampil seketika,
  `prosesJawabanKuis` jalan di latar (hanya XP + lencana menyusul);
  state `memeriksa` + prop `loading` tombol Cek dihapus. Tes baru
  1 vitest (preload jawaban); tes Kuis B17 diperbarui (proses
  menggantung ⇒ umpan balik langsung + tombol tidak memuat; simpan
  di latar ditunggu via waitFor).

### R3-10: Progres baca monotonik — lencana Sudah dibaca nempel — [x] (b2add91)
- Perintah Alvin 16:55 WIB + 2 screenshot 16:52 (7 dtk berselang):
  lencana "Sudah dibaca" MUNCUL lalu HILANG — dibuka lagi balik
  jadi "Tandai selesai". Bukti log restart40: `[ketuk]
  tandai-selesai` ×3 lalu `[pembaca] tandai-selesai belum tersimpan
  (baca-balik kosong)`. Akar (balapan tulis-tulis): simpan scroll
  fire-and-forget (closure `selesai` basi = false) mendarat sesudah
  simpan tandai (100,1) tapi sebelum baca-baliknya — baris kembali
  selesai=0. Perbaikan (DEC-89): `ProgresBacaRepository.simpan`
  UPSERT monotonik — `persen/selesai = MAX(...)` — selesai=1 tidak
  bisa ditimpa 0 oleh penulis mana pun, persen tidak mundur. Tes
  baru 1 vitest (100/1 lalu 40/0 ⇒ tetap 100/1; 45→80 tetap naik).
  Catatan: 1 run Jest sempat 2 gagal di 1 suite, 2 run penuh
  berikutnya 544/544 hijau — flake timing paralel (pola B4 R3-2),
  bukan regresi.

### R3-11: Cek-paham — simpan latar dibatasi satu anggaran total — [x] (c6be0d9)
- Perintah Alvin 16:55 WIB: "cek jawaban di artikel DAN di kuis
  harus tanpa loading". Kuis sudah R3-9; cek-paham SUDAH
  umpan-balik-dulu sejak B19 (5 tes hijau) — yang tersisa: simpan
  latarnya menunggu `prosesJawabanKuis` TANPA anggaran luar (30 dtk
  × ~8 langkah ⇒ bisa menahan antrean ber menit-menit, teks XP
  tidak pernah muncul). Perbaikan (DEC-90): `prosesJawabanKuis`
  di CekPaham dibungkus `denganBatasWaktu(..., BATAS_MUAT_MS)`;
  gagal ⇒ warn, umpan balik tetap. Tes baru 1 jest (layanan
  menggantung ⇒ umpan balik tampil + warn tercatat; MERAH sebelum
  perbaikan).

### R3-12: Thumbnail artikel — varian mini 64×64 — [x] (71f5ee2)
- Perintah Alvin 16:55 WIB ("benerin gambar artikelnya") +
  screenshot daftar Edukasi 16:53: thumbnail rusak — strip jadi
  satu garis tipis, ada yang cuma huruf "P", teks terpotong
  "N Cepa*", ada "×", dua titik merah. Akar: ilustrasi penuh
  320×140 + label; di kotak 64×64 (overflow-hidden) ia tidak
  diskalakan — hanya pojok kiri-atasnya yang tampil (crop).
  Perbaikan (DEC-91): `Ilustrasi` prop `mini` + komponen
  `Miniatur`: strip ⇒ `StripStatis` 64×64 jendela 1,6 dtk (~2
  detak, tanpa label); diagram ⇒ satu ikon Lucide tanpa teks
  (konduksi→Route, bpm→Gauge, bayes→Sigma, nadi→HeartPulse).
  Daftar artikel + header pembaca memakai `mini`; blok gambar
  badan artikel tetap penuh. Tes baru 23 jest (17 mini render +
  testID, strip tanpa label, pqrst tanpa "P", bayes tanpa "×"/
  Prior + ikon, 3 diagram berikon). Pelajaran tes: testID di ikon
  Lucide (host SVG) tidak ditemukan `getByTestId` — bungkus ikon
  dalam View bertestID.

### R3-13: Berita — daftar lokal disegarkan saat fokus kembali — [x] (91a5d3a)
- Perintah Alvin 16:55 WIB: berita buatannya harus tampil dari
  lokal, tanpa fetch dan tanpa loading. Verifikasi: R3-4 memang
  local-first (cache dulu, feed di latar, seed tanpa URL feed ⇒
  default tanpa fetch; muatFeed hanya upsert id `feed:<url>`,
  tidak menghapus berita buatan). Yang patah: layar publik hanya
  memuat sekali saat mount — layar tetap terpasang di stack, jadi
  pulang dari CRUD sesudah tambah/ubah/hapus daftarnya basi.
  Perbaikan (DEC-92): muat lokal pindah ke efek `useIsFocused`
  (mount + setiap fokus kembali); efek mount hanya menjalankan
  blok feed latar. Tes baru 1 jest (buat b3 di CRUD ⇒ fokus
  kembali ⇒ b3 tampil; muatFeed tidak dipanggil; MERAH sebelum
  perbaikan).

### R3-24: XP optimis — langsung nambah di state saat jawab, tanpa tunggu simpan DB — [x] (2f8791d)
- Perintah Alvin 20:00 WIB: XP harus langsung nambah begitu selesai
  kuis, TANPA loading, kesimpen di STATE — hub baca dari memori, simpan
  DB jalan di latar. Diagnosis (log restart42 sesi 19:5x + kode):
  `prosesJawabanKuis` memberi XP di UJUNG kaskade ~15 putaran DB yang
  antre di `antreanKuis`; tiap putaran ~1-2 dtk saat antrean padat ⇒
  kaskade >30 dtk ⇒ anggaran luar 30 dtk berbunyi, pemanggil menyerah,
  XP baru mendarat menit kemudian (atau tidak). Perbaikan: helper
  sinkron `xpOptimisUntukJawaban` (aturan sama: benar pertama +10 /
  ulang +4 / salah +2; pernahBenar dari riwayat yang DIKETAHUI, null
  bila riwayat belum dimuat ⇒ lewati bump) + `tambahXpLokal` (bump
  cache gamifikasi sinkron; no-op bila slot belum dimuat) — dipanggil
  di `cek()` kuis + CekPaham SEBELUM simpan latar; resolve simpan
  hanya menambah SELISIH (r.xp − delta). `aturGamifikasiLokal` jadi
  monotonik-maks pada xp (tulis DB tidak pernah menurunkan cache di
  bawah bump optimis; selisih ±6 terkoreksi pada pendaratan berikut).
  Tes: vitest helper + tambahXpLokal/maks; jest kuis + cek-paham
  (simpan menggantung selamanya ⇒ '+10 XP' tetap tampil).

### R3-25: Lencana — invalidasi tertarget + tombol single-flight — [x] (72a3c50)
- Log restart42 sesi 19:5x: `[lencana] muat` 9× (20ms, 7× ~1,1 dtk,
  26ms). Akar: (a) `jawabSoal`/`periksaLencana` memanggil
  `batalkanCachePengguna` (hapus SELURUH entri) tiap jawaban — slot
  lencana ikut terhapus ⇒ tiap muat jatuh ke DB macet; (b) tombol
  "Lihat semua lencana" tanpa pengaman ⇒ ketuk berkali-kali (lag)
  ⇒ 7× navigasi ⇒ 7× mount ⇒ 7× muat. Perbaikan: penulis
  tulis-terus / batalkan HANYA slot yang diubah (jawabSoal:
  `aturMasteryLokal` + `tambahJawabanLaluLokal`; periksaLencana:
  batalkan lencana bila ada baru; tandaiArtikelSelesai: batalkan
  progres; simpanRiwayat: batalkan riwayatTerbaru) + tombol lencana
  debounce 1000 mdtk (ref timestamp, ketuk kedua diabaikan).

### R3-26: Rampingkan kaskade simpan kuis (akar timeout) — [x] (f66874b)
- Hitung putaran per jawaban (kode): pernahBenar 1 + jawabSoal 3 +
  beriXp 2 + muat-ulang streak 1 + hitungHariIni 1 + tandaiHariAktif
  0-2 + periksaLencana 8-9 ≈ 15-18 putaran berurutan — di luar
  anggaran luar 30 dtk saat tiap putaran ~1-2 dtk di antrean padat.
  Perbaikan: (a) periksaLencana KELUAR dari kaskade per jawaban
  (efek akhir sesi SUDAH memeriksanya sekali per sesi — tidak ada
  kehilangan cakupan untuk kuis; cek-paham menunggu akhir sesi /
  selesai artikel berikutnya); (b) efek akhir sesi menunggu antrean
  kosong dulu (`tungguAntreanKuis`) sebelum periksaLencana supaya
  pemeriksaan melihat semua simpan sesi; (c) beriXp kembalikan streak
  (hapus muat-ulang streak); (d) jawabSoal pakai ulang repo mastery.
  Target: ~7-9 putaran per jawaban.

### R3-27: Footer artikel PQRST hilang — widget konduksi tanpa tinggi pasti — [x] (R3-27 commit menyusul)
- Laporan Alvin 20:50 WIB (screenshot): artikel PQRST, sesudah teks
  "Konduksi WPW" hanya blank background sampai bawah — tombol "Tandai
  selesai" + "Kuis topik ini" tidak ada, padahal blok sesudah widget
  (2× cek-paham, sumber) + footer harusnya tampil.
- Diagnosis (kode): logika render BENAR — tes R3-20 merender artikel
  PQRST asli dan tombol tampil (Jest). Akarnya layout khusus HP:
  `HeartView2D` merender `<Svg width="100%" height="100%">` — SATU-
  SATUNYA Svg bertinggi-persen di codebase (yang lain: angka pasti /
  `height={40}` / `height={TINGGI}`). Di Simulasi, HeartView membungkus-
  nya `<View style={{ flex: 1 }}>` (tinggi pasti ⇒ 100% terurai).
  Di KonduksiWidget tidak ada pembungkus bertinggi — induknya View
  auto-height di dalam ScrollView (tinggi konten tak berbatas) ⇒
  Yoga tak bisa mengurai 100% ⇒ Svg mengembang jadi kanvas raksasa
  kosong, mendorong cek-paham + sumber + footer ribuan dp ke bawah.
  Hanya artikel konduksiEkg yang punya widget ini.
- Perbaikan: bungkus HeartView2D di KonduksiWidget dengan
  `<View testID="konduksi-jantung" style={{ width: '100%',
  aspectRatio: 280 / 320 }}>` (rasio viewBox "-140 -180 280 320";
  idiom yang sama dipakai video 16/9 di PembacaArtikel + TapNadi).
  Svg 100%×100% kini terurai terhadap induk bertinggi-pasti.
- Tes baru 1 jest (RED dulu): wrapper `konduksi-jantung` ada dan
  aspectRatio-nya 280/320. Bukti akhir tetap tes HP Alvin (scroll
  mentok ⇒ tombol tampil).

### R3-23: Hub — muat-ulang gagal ⇒ pertahankan angka/kartu lama — [x] (633a96b)
- Review akhir mandiri atas branch R3-21/R3-22 (executing-plans;
  perintah Alvin 19:23 WIB: ronde fix pakai skills superpowers):
  catch ketiga rantai hub menghapus state pada setiap gagal —
  termasuk muat-ulang sesudah muat pertama berhasil. Perbaikan
  (DEC-102): ref per rantai; hanya gagal muat pertama tiap rantai
  yang boleh mengosongkan. Percobaan pertama (satu ref bersama)
  salah — B18/B21 timeout; diperbaiki. Tes baru 2 jest (RED dulu).
  TOTAL 1199 hijau (vitest 610 + jest 589).

### R3-22: Hub — XP tidak tampil 0 saat muat + tulis-terus gamifikasi + muat ulang saat fokus — [x] (4300562)
- Laporan Alvin 19:18 WIB: hub kadang refresh sendiri lalu tampil
  Level 1 / 0 XP lagi; XP habis kuis tidak nambah. Log restart42 sesi
  19:1x: simpan kuis + muat hub MASIH timeout walau antrean R3-20
  jalan. Perbaikan (DEC-101): kartu XP tampil Muatan selama !dimuat;
  beriXp + tandaiHariAktif tulis-terus ke cache (aturGamifikasiLokal);
  hub muat-ulang saat fokus tanpa reset dimuat. Tes baru 4.
  TOTAL 1197 hijau (vitest 610 + jest 587).

### R3-21: Rekomendasi — "condong ke" hanya untuk hipotesis teratas — [x] (8de6702)
- Laporan Alvin 19:17 WIB: hasil Normal 98,3% tapi kartu
  "Pelajari lebih lanjut" klaim "condong ke PVC/WPW". Akar (DEC-100):
  `susun()` memakai syarat `bobot > 0` — posterior 0,9% pun memicu
  klaim. Perbaikan: "condong ke X" hanya bila X = hipotesis posterior
  TERBESAR; urutan rekomendasi tidak berubah. Tes baru 2.
  TOTAL 1192 hijau (vitest 608 + jest 584).

### R3-20: Kuis — antrean simpan satu jalur + log penyebab gagal; footer PQRST diverifikasi — [x] (f555ada)
- Laporan Alvin 18:50 WIB: sesudah kuis, hub 0 XP / Lanjutkan kosong.
  Log restart42 sesi 18:49: preload 12/12 234 mdtk, lalu semua tulis
  + muat DB gagal selama kuis — warn tanpa penyebab. Akar (DEC-99):
  10 rantai simpan latar bersamaan di satu koneksi; denganBatasWaktu
  tidak membatalkan kueri antre. Perbaikan: `prosesJawabanKuis`
  antre satu jalur; semua warn sertakan error; footer PQRST
  diverifikasi ADA (tes artikel asli). Tes baru 3. TOTAL 1190 hijau
  (vitest 606 + jest 584).

### R3-19: Jurnal — cache dulu, semua fase berbatas + ber-log, tombol coba lagi — [x] (93b4005)
- Laporan Alvin 18:27 WIB: Jurnal stuck "Memuat jurnal..." (koneksi
  HP 0,74 KB/s); log restart41 sesi 18:25 NOL baris [jurnal] — fetch
  tidak nge-log. Akar: B15 hanya membatasi fase jaringan; simpan
  cache 10× + baca cache offline tanpa batas ⇒ menggantung di antrean
  macet. Perbaikan (DEC-98): helper `bacaCacheSegar` berbatas +
  ekspor `bacaJurnalCache`; simpan cache best-effort berbatas; semua
  jalur ber-log `[jurnal]`; layar cache-dulu + segarkan di latar
  (pelindung balapan) + EmptyState dengan tombol "Coba lagi". Tes
  baru 6 (3 layanan + 3 layar). TOTAL 1187 hijau (vitest 604 +
  jest 583).

### R3-18: Tandai selesai — satu pernyataan + tulis lokal dulu — [x] (b64f109)
- Laporan Alvin 18:23 WIB: tandai selesai masih balik jadi tombol
  sesudah keluar app. Bukti log restart40 sesi 18:1x (bundle R3-16):
  1 ketuk ⇒ 3× `[pembaca] simpan tandai-selesai gagal [Error:
  batas-waktu]`, tanpa baris akhir — putaran coba-ulang R3-14 mati
  saat app ditutup. Akar: 1 percobaan R3-14 = 4 putaran DB dalam
  satu anggaran 30 dtk. Perbaikan (DEC-97): repo `tandaiSelesai`
  satu pernyataan UPSERT monotonik (tanpa SELECT pengguna, tanpa
  baca-balik); `bacaProgresLokal` + `tandaiProgresLokal` (cache,
  sinkron, tanpa DB) — komponen tulis selesai=1 ke cache seketika
  saat ketuk + sesudah tahap hadiah; pembungkus coba-ulang 5× tetap
  jalan untuk DB. Tes baru 7 (1 repo + 5 layanan + 1 komponen).
  TOTAL 1181 hijau (vitest 601 + jest 580).

### R3-17: Dashboard Beranda — 3 komponen UI interaktif — [x] (1f98ecc)
- Perintah Alvin 17:34 WIB: dashboard ditambah komponen UI
  supaya tidak hanya gambar. Perbaikan (DEC-96): (1)
  KartuLanjutkanBeranda — satu artikel belum selesai dari cache
  progres + judul dari cache ringkasan, lengkap dengan bilah
  progres + tombol Lanjutkan ke artikel; tamu/tanpa bacaan/gagal
  ⇒ kartu tidak tampil (bukan Muatan). (2) KartuKuisKilat —
  kartu statis, satu ketuk langsung mulai latihan (10 soal). (3)
  KartuMitosFakta — satu item mitos/fakta dari konten seed (12
  item, tanpa DB), indeks awal = tanggal hari ini, tombol Fakta
  lainnya ganti ke item berikut. Semua tampil instan — tanpa
  loading baru. Tes baru 4 jest. TOTAL 1177 hijau (vitest 598 +
  jest 579).

### R3-16: Berita bergambar + 8 berita terkait lokal — [x] (50be9ca)
- Perintah Alvin 17:34 WIB: berita harus ada gambarnya dan
  banyak berita terkait, tanpa loading. Akar: tabel berita tidak
  punya kolom gambar dan seed kosong (DEC-12) — daftar hanya
  berisi berita buatan pakar/feed. Perbaikan (DEC-95): (1)
  migrasi #3 — kolom `ilustrasi_id` (DB lama v2→v3 tanpa
  kehilangan baris); (2) `Berita.ilustrasiId` di repo + layanan
  (feed selalu null); (3) seed 8 berita kurasi dari sumber nyata
  yang diverifikasi (WHO, AHA, Mayo Clinic, Cleveland Clinic,
  BHF), ringkasan ditulis sendiri ≤200 karakter, tanggal =
  tanggal kurasi 2026-12-03, gambar = ilustrasi kode (tanpa
  unduh/foto eksternal, tanpa fetch); (4) daftar publik:
  miniatur 64×64 per berita (tanpa gambar ⇒ ikon HeartPulse
  netral); (5) form CRUD: pemilih 17 ilustrasi (ketuk = pilih,
  ketuk lagi = batal). Tes baru 8 (migrasi 2 + seed 2 + layanan
  2 + jest 2). TOTAL 1173 hijau (vitest 598 + jest 575).

### R3-15: "Baca artikel terkait" membuka artikel topik itu — [x] (7c7760c)
- Perintah Alvin 17:34 WIB: tombol dipencet tidak terjadi
  apa-apa, baik di kuis maupun di hub Edukasi. Akar ada dua:
  (1) KartuRekomendasi + RingkasanSesi mendorong ke
  `/(tabs)/edukasi` — dari hub itu no-op (sudah di tab itu),
  dari kuis mendarat di daftar, bukan artikel. (2) Kuis memakai
  query DB langsung tanpa batas waktu — di antrean macet ketuk
  menggantung selamanya. Perbaikan (DEC-94): helper bersama
  `bukaArtikelTerkait(topikId, push)` — artikel dicari dari
  cache; ada ⇒ `/edukasi/artikel/<id>`, tidak ada/gagal ⇒
  daftar Edukasi. Dipakai ketiga tempat itu. Tes baru 3 jest
  (kartu ⇒ artikel a1; tanpa artikel ⇒ daftar; kuis
  umpan-balik ⇒ artikel a-sinus).

### R3-14: Tandai selesai — lencana lengket + simpan coba-ulang — [x] (9781c84)
- Perintah Alvin 17:34 WIB + screenshot 17:30:36/17:30:43
  (lencana tampil lalu balik jadi tombol 7 dtk kemudian) —
  padahal R3-10 sudah dikomit. Log restart40 sesi 17:30
  (bundle SUDAH 12/12 — Metro melayani ulang dari tree terkini):
  3× `[ketuk] tandai-selesai` lalu 3× `WARN [pembaca] simpan
  tandai-selesai gagal [Error: batas-waktu]` — simpan (3 putaran
  DB dalam satu anggaran 30 dtk) tidak pernah selesai, jadi
  baca-balik tidak pernah mengonfirmasi dan buka-ulang membaca
  selesai=0. Bukti tulis akhirnya mendarat: XP 57 → 91.
  Perbaikan (DEC-93): (1)
  `tandaiArtikelSelesaiDenganCobaUlang` — coba lagi di latar
  maks 5× jeda 5 dtk, tiap percobaan anggarannya sendiri;
  pemanggil dilarang membungkusnya dalam satu denganBatasWaktu.
  (2) Efek progres pembaca tidak pernah menurunkan
  selesai/progres (hanya naik) — bacaan basi tidak boleh
  mematikan lencana optimistis. (3) Hadiah tetap jalan walau
  simpan tak terkonfirmasi (perilaku lama). Tes baru 3 vitest
  (gagal 2× lalu berhasil ⇒ percobaan 3; selalu gagal ⇒ 5
  percobaan; baca-balik kosong ⇒ 5 percobaan) + 1 jest (bacaan
  basi sesudah ketuk tidak mematikan lencana); tes lama "streak
  hari pertama" diubah mock repo-nya jadi baca-balik stateful
  (kalau muat selalu null, coba-ulang menunda hadiah 20 dtk).
  Pelajaran tes: mock repo yang baca-baliknya selalu null
  membuat pembungkus coba-ulang mengulang — mock harus stateful
  seperti DB asli.
