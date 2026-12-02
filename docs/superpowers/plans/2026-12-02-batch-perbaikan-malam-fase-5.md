# Batch Perbaikan Malam Fase 5 — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Perbaiki 8 temuan malam 2 Des 2026 di Fase 5 (kuis kosong, slider crash, scroll terpotong, loading/fallback, GIF offline, visual daftar artikel, video baru, error boundary per-widget) tanpa mengubah arsitektur Fase 5.

**Architecture:** Semua perbaikan mengikuti pola yang sudah ada di codebase: fallback ke modul kode bila DB kosong (pola SOAL/ARTIKEL), perbaikan satu baris untuk crash aksesibilitas, `contentContainerStyle` untuk scroll, `ActivityIndicator` + teks untuk loading, blok artikel baru untuk GIF/video, dan `expo-video` untuk pemutar inline.

**Tech Stack:** Expo SDK 58, React Native 0.88.1, TypeScript strict, NativeWind v4.2.x, expo-sqlite, expo-video (baru, DEC-68), expo-image (sudah ada).

**Spec:** `docs/superpowers/specs/2026-12-02-fase-5-edukasi-kuis-pakar-design.md` + PRD §11.6–§11.10, §14, §19 + perintah pemilik 2 Des ~18:09 (update plan + DoD, lalu eksekusi). Keputusan video: DEC-68 (menggantikan DEC-65).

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

- [ ] **Step 1: Write the failing test** — Kuis: sesi sebagai pengguna (pengguna ada) + `buatSoalRepository` mengembalikan `daftar: []` ⇒ soal pertama dari `SOAL` tampil (bukan EmptyState `KUIS_KOSONG`). Edukasi: `buatArtikelRepository.daftar()` ⇒ `[]` ⇒ baris artikel dari `ARTIKEL` tampil. Layar artikel: `detail(id)` ⇒ `null` ⇒ artikel dari `ARTIKEL` tampil (bukan EmptyState tak ditemukan).
- [ ] **Step 2: Run test to verify it fails** — FAIL (bank kosong ⇒ EmptyState).
- [ ] **Step 3: Implement** — di `app/kuis/[mode].tsx`, sesudah `bankMuatan = await ...daftar()`, bila `bankMuatan.length === 0` pakai `SOAL` + `console.warn('[seed-kosong] bank soal DB kosong, pakai modul SOAL')`. Pola sama di hub Edukasi (`tersaring` dari `ARTIKEL` bila `daftar()` kosong) dan layar artikel (`detail(id) ?? ARTIKEL.find(a => a.id === id)`).
- [ ] **Step 4: Run tests to verify they pass** — full DoD hijau.
- [ ] **Step 5: Commit** — `B1: fallback bank soal + artikel dari modul kode`.

### Task B2: Slider crash (`accessibilityRole`)

**Files:**
- Modify: `src/ui/belajar/widget/Penggeser.tsx:64`
- Test: `src/ui/__tests__/WidgetBelajar.test.tsx`

**Interfaces:**
- Consumes: `Penggeser` dipakai `EkgSlider`, `BayesSlider`, `BandingkanEkg`
- Produces: track slider tidak lagi crash di Android

- [ ] **Step 1: Write the failing test** — render `EkgSlider` (atau `BayesSlider`), cari track lewat `accessibilityLabel`, asersi `props.accessibilityRole === 'adjustable'`.
- [ ] **Step 2: Run test to verify it fails** — FAIL (role masih `'slider'`).
- [ ] **Step 3: Implement** — `accessibilityRole="slider"` ⇒ `"adjustable"` di `Penggeser.tsx:64` (satu baris; dua `accessibilityRole="button"` di baris 48/76 tidak diubah).
- [ ] **Step 4: Run tests to verify they pass** — full DoD hijau + cek HP: buka artikel Bayes + artikel EKG (tutup penuh Expo Go dulu) — tidak ada lagi redbox; slider bisa digeser.
- [ ] **Step 5: Commit** — `B2: perbaiki accessibilityRole slider`.

### Task B8: Error boundary per-widget (tuntutan Alvin 17:48 — redbox artikel)

**Files:**
- Create: `src/ui/components/BatasGalat.tsx`
- Modify: `src/ui/belajar/PembacaArtikel.tsx`, `app/kuis/[mode].tsx`, `app/(tabs)/edukasi.tsx`, `src/content/strings.ts`
- Test: `src/ui/__tests__/BatasGalat.test.tsx`, `src/ui/__tests__/PembacaArtikel.test.tsx`

**Interfaces:**
- Consumes: pola `BatasGalatGl` (`src/ui/sim/BatasGalatGl.tsx`, T-423 — class component, `getDerivedStateFromError` + `componentDidCatch`)
- Produces: `BatasGalat({ judul?, isi?, children })` — satu komponen gagal ⇒ notice lokal, bukan crash layar

- [ ] **Step 1: Write the failing test** — `BatasGalat.test.tsx`: anak yang throw saat render ⇒ fallback tampil (judul + isi dari strings, testID `batas-galat`), bukan throw ke atas. `PembacaArtikel.test.tsx`: widget blok yang throw ⇒ artikel tetap tampil + notice fallback tampil (satu widget gagal tidak menelan artikel).
- [ ] **Step 2: Run test to verify it fails** — FAIL (`BatasGalat` belum ada; widget throw ⇒ tes crash).
- [ ] **Step 3: Implement** — `BatasGalat` class component (pola `BatasGalatGl`): `getDerivedStateFromError` ⇒ tampilkan fallback (`View` + judul/isi + testID `batas-galat`); `componentDidCatch` ⇒ `console.warn('[batas-galat] ...')`. Bungkus TIAP widget blok di `PembacaArtikel` (case `widget` di render blok) dengan `BatasGalat` (fallback: `WIDGET_GAGAL_JUDUL`/`WIDGET_GAGAL_ISI` dari strings.ts). Terapkan pola yang sama ke layar rawan lain: tiap komponen soal di sesi kuis (`app/kuis/[mode].tsx` — bungkus area soal) dan HubBelajar di hub Edukasi.
- [ ] **Step 4: Run tests to verify they pass** — full DoD hijau + cek HP: artikel Bayes + artikel EKG terbuka (tutup penuh Expo Go dulu).
- [ ] **Step 5: Commit** — `B8: error boundary per-widget`.

### Task B3: Scroll sampai bawah (hub Edukasi + pembaca artikel)

**Files:**
- Modify: `app/(tabs)/edukasi.tsx:73`, `src/ui/belajar/PembacaArtikel.tsx:220-222`
- Test: `src/ui/__tests__/Edukasi.test.tsx`, `src/ui/__tests__/PembacaArtikel.test.tsx`

**Interfaces:**
- Consumes: `ScrollView` RN; tab bar bawah menutupi ~50–60dp konten
- Produces: konten paling bawah (tombol "Lihat semua lencana", "Tandai selesai") terlihat penuh + bisa diketuk

- [ ] **Step 1: Write the failing test** — asersi struktural: `ScrollView` hub + pembaca memakai `contentContainerStyle={{ paddingBottom: <nilai> }}` dengan nilai ≥ 32 (bukan `pb-8` pada ScrollView itu sendiri).
- [ ] **Step 2: Run test to verify it fails** — FAIL (padding masih di className ScrollView).
- [ ] **Step 3: Implement** — pindahkan `pb-8` dari `className` ScrollView ke `contentContainerStyle={{ paddingBottom: 32 }}` (naikkan bila tab bar masih menutupi saat cek HP); pola yang sama di kedua file. Layar lain dengan pola `ScrollView className="flex-1 bg-paper px-6 pb-8 pt-14"` TIDAK diubah (di luar batch; dicatat sebagai tindak lanjut).
- [ ] **Step 4: Run tests to verify they pass** — full DoD hijau + cek HP: gulir hub sampai bawah (tombol "Lihat semua lencana" penuh + ketuk jalan), gulir pembaca sampai bawah (blok terakhir + "Tandai selesai" penuh).
- [ ] **Step 5: Commit** — `B3: scroll sampai bawah hub + pembaca`.

### Task B4: Loading + fallback per-widget

**Files:**
- Modify: `app/(tabs)/edukasi.tsx`, `app/edukasi/artikel/[id].tsx`, `app/kuis/[mode].tsx`, `src/ui/belajar/widget/EkgSlider.tsx`, `src/ui/belajar/widget/KonduksiWidget.tsx`, `src/ui/belajar/widget/BayesSlider.tsx`, `src/ui/belajar/widget/NadiHitung.tsx`, `src/ui/belajar/widget/BandingkanEkg.tsx`, `src/content/strings.ts`
- Test: `src/ui/__tests__/Edukasi.test.tsx`, `src/ui/__tests__/PembacaArtikel.test.tsx`, `src/ui/__tests__/Kuis.test.tsx`, `src/ui/__tests__/WidgetBelajar.test.tsx`

**Interfaces:**
- Consumes: `ActivityIndicator` (RN; sudah dipakai `Button` + `HeartView3D`), `EmptyState`
- Produces: tidak ada lagi layar/wid
...[truncated 6556 chars]