# Fase 5 — Edukasi, Kuis, Mode Pakar Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
>
> **Metode eksekusi yang dipakai di proyek ini (menimpa saran di atas):**
> inline oleh Muse, tanpa subagent review, fase berurutan, satu task =
> satu siklus TDD + satu commit `T-xxx:` (perintah pemilik 25 Nov 2026
> + "gas kerjakan fase 5" 2 Des 2026; AGENTS.md §4/§4a). Plan ini
> dibaca dan dieksekusi langsung, bukan didelegasikan.

**Goal:** Membangun sisi belajar Kardiologiku — artikel interaktif
(+video), kuis adaptif berbasis Bayes, gamifikasi, dan Mode Pakar —
di atas mesin Bayes Fase 1 yang sudah ada.

**Architecture:** Konten sebagai data TypeScript berversi (`src/content/*`)
+ validator zod; engine belajar murni dan teruji (`src/engine/bkt.ts`,
`pemilihSoal.ts`, `rekomendasi.ts`, `kuis.ts`, `gamifikasi.ts`, tanpa
impor react/react-native/expo-*); persistensi SQLite lewat migrasi #2 +
repository (`src/data/repositories/belajar.ts`); UI mengikuti DESIGN
§18.4/§19 dan memakai kembali komponen Fase 3–4 (`EkgStrip`,
`HeartView2D`, Tap Nadi).

**Tech Stack:** Expo SDK 58 / React Native 0.88 / TypeScript strict;
NativeWind v4.2.x (Tailwind v3); zustand; zod; expo-sqlite (async API);
vitest + jest + @testing-library/react-native; eslint + prettier.

**Spec:** `docs/superpowers/specs/2026-12-02-fase-5-edukasi-kuis-pakar-design.md`
(pendekatan A dipilih Alvin 2 Des 2026 13:56 WIB; DEC-64 video).
PRD acuan: §9.5, §10.2b, §11.6, §11.8–§11.11, §14, §16 (T-501 s.d.
T-514), §17.1 (gerbang Fase 5); DESIGN §18.4, §19; DEC-21.

## Global Constraints

- TypeScript `strict`; UI Bahasa Indonesia; Teorema Bayes, tanpa LLM di
  mana pun; SQLite lokal via lapisan Repository; auth/role lokal.
- KB dari `kb-seed.v0.1.json`, status `estimasi`; dilarang mengubah /
  mengarang angka klinis; 12 hipotesis dan 24 variabel tetap.
- Red flag = IF-THEN deterministik, terpisah dari Bayes; simulasi =
  sintetis, selalu berlabel "simulasi edukasi, bukan EKG pasien".
- Warna/spasi/font hanya dari token (`src/ui/theme.ts` = satu-satunya
  sumber hex); teks UI dari `src/content/strings.ts`; target sentuh
  ≥ 48dp; patuh `reduceMotion`; `npm run cek:kelas` hijau.
- 12 kasus emas (PRD Lampiran B) harus selalu hijau.
- BKT: `pL0 = 0,20`; `pL` dijepit ke `[0,01; 0,99]`; tes emas
  (pL 0,20; g 0,25; s 0,10; t 0,15): benar ⇒ `0,5526`, salah ⇒ `0,1774`
  (±0,0005). Parameter BKT adalah estimasi.
- Bank soal ≥ 70 soal (≥ 5 per topik); tiap soal wajib `sumber_id` +
  `penjelasan`; soal tanpa sumber dilarang.
- Artikel seed ≥ 16; tiap artikel ≥ 1 gambar dan 1–3 `cek-paham`;
  tiap klaim wajib `sumber_id`; artikel `draf` tampil dengan badge
  "Draf, belum divalidasi".
- Gambar berlisensi: hanya CC0 / Public Domain / CC BY, maksimal 12,
  WebP ≤ 150 KB, lebar 1080, atribusi tampil + baris di
  `docs/ATTRIBUTION.md`; lisensi tak terverifikasi ⇒ jangan dipakai.
- PubMed: ≤ 3 permintaan/detik; cache `jurnal_cache` 7 hari; tanpa
  abstrak (DEC-13); offline ⇒ tampilkan cache + label "data tersimpan".
- Berita: seed kosong (DEC-12); nama sumber + tanggal selalu tampil.
- Gamifikasi lembut: tanpa leaderboard, nyawa, notifikasi dorong,
  timer yang menekan, animasi perayaan berlebihan.
- Video: diizinkan (DEC-64, membatalkan sebagian DEC-51); sumber bebas
  (bikin sendiri / internet / YouTube); pengiriman default streaming
  untuk YouTube, bundle untuk buatan sendiri bila ukuran masuk akal.
- Tamu: progres/penguasaan/XP hanya di memori sesi; User+ tersimpan
  lokal; hapus akun menghapus semua data belajar.
- Satu task = satu commit `T-xxx: ringkasan`; `git add` dengan path
  eksplisit (jangan `git add -A`); satu branch per fase
  (`fase-5-edukasi-kuis-pakar`, dari `main`); tanpa force-push.

## Review Focus

Lima kegagalan yang paling mungkin menggigit pengguna, dan tes yang
menguncinya (ditambahkan ke task pemiliknya):

1. Video YouTube dibuka saat offline ⇒ pemutar harus menampilkan pesan
   offline + artikel tetap bisa dibaca, bukan layar kosong/crash.
   Tes di T-509 (`blok video offline → pesan + artikel tetap tampil`).
2. Artikel dengan blok tak valid (mis. gambar tanpa `alt`, klaim tanpa
   `sumber_id`) lolos ke pembaca ⇒ validator zod harus menolaknya
   saat seed. Tes di T-509/T-511 (`artikel tak valid ditolak`).
3. Soal tanpa `sumber_id` atau tanpa `penjelasan` masuk bank soal ⇒
   validator menolak. Tes di T-511 (`soal tanpa sumber ditolak`).
4. Jawaban kuis membuat `pL` keluar dari `[0,01; 0,99]` atau NaN ⇒
   `perbarui` harus menjepit. Tes di T-512 (`pL dijepit`).
5. Pakar mengubah KB tanpa alasan ⇒ `KbService` harus menolak
   (alasan wajib) dan tidak menulis log. Tes di T-506
   (`ubah tanpa alasan ditolak`).

## File Structure

Baru:
- `src/content/glosarium.ts`, `src/content/mitos.ts`,
  `src/content/sumberTambahan.ts` (T-501)
- `src/data/repositories/belajar.ts` (T-508)
- `src/content/artikelSchema.ts`, `src/ui/belajar/PembacaArtikel.tsx`,
  `src/ui/belajar/widget/*.tsx`, `app/edukasi/artikel/[id].tsx` (T-509)
- `src/ui/belajar/ilustrasi/*.tsx` + `index.ts` (registry),
  `assets/edukasi/*` (T-510)
- `src/content/artikel/<id>.ts` + `index.ts`, `src/content/soal.ts` (T-511)
- `src/engine/kuis.ts` (T-505)
- `src/engine/bkt.ts`, `src/engine/pemilihSoal.ts`,
  `src/engine/rekomendasi.ts` (T-512)
- `src/ui/belajar/soal/*.tsx`, `app/kuis/*.tsx` (T-513)
- `src/engine/gamifikasi.ts`, `src/ui/belajar/PetaBelajar.tsx`,
  `src/ui/belajar/LencanaView.tsx`, `app/edukasi/lencana.tsx` (T-514)
- `src/services/pubmed.ts` (T-503)
- `src/services/berita.ts` (T-504)
- `src/services/kb.ts` (`KbService`) (T-506/T-507)

Diubah:
- `src/data/migrations.ts` (tambah migrasi #2, JANGAN ubah #1) (T-508)
- `src/data/seed.ts` (seed topik + sumber tambahan + konten) (T-501/T-508/T-511)
- `app/(tabs)/edukasi.tsx` (placeholder → hub) (T-502)
- `app/kuis.tsx` (placeholder → router mode kuis) (T-513)
- `app/hasil.tsx` (kartu rekomendasi) (T-513)
- `app/pakar/index.tsx`, `app/pakar/hipotesis/[id].tsx`,
  `app/pakar/variabel/[id].tsx`, `app/pakar/berita.tsx`
  (placeholder → Mode Pakar) (T-506/T-504)
- `app/edukasi/berita.tsx`, `app/edukasi/jurnal.tsx` (placeholder → isi)
  (T-503/T-504)
- `src/content/strings.ts` (string kanonik baru) (tiap task UI)
- `docs/PROGRESS.md`, `docs/DECISIONS.md`, `docs/ATTRIBUTION.md`
  (tiap task)

Dipakai kembali tanpa diubah: `src/sim/ekgSynth.ts`,
`src/ui/sim/EkgStrip.tsx`, `src/ui/sim/HeartView2D.tsx`,
`src/engine/bayes.ts` (+ `infer`), `src/engine/tapNadi.ts`,
`src/ui/components/*` (Button, Chip, Card, EmptyState).

---

### Task 1: T-501 Konten seed

**Files:**
- Create: `src/content/glosarium.ts`, `src/content/mitos.ts`,
  `src/content/sumberTambahan.ts`
- Test: `src/content/__tests__/glosarium.test.ts`,
  `src/content/__tests__/mitos.test.ts`,
  `src/content/__tests__/sumberTambahan.test.ts`
- Modify: `src/data/seed.ts` (seed sumber tambahan; JANGAN ubah seed KB)

**Interfaces:**
- Consumes: `docs/kb-seed.v0.1.json` (istilah + sumber yang sudah ada)
- Produces: `GLOSARIUM: IstilahGlosarium[]`
  (`{id, istilah, definisi}`); `MITOS_FAKTA: MitosFakta[]`
  (`{id, pernyataan, benar, penjelasan, sumberId}`); `SUMBER_TAMBAHAN:
  SumberBaru[]` (`{id, jenis, judul, penulis?, tahun?, url?}`)

- [ ] **Step 1: Write the failing test**
  `glosarium.test.ts`: `GLOSARIUM` berisi ≥ 20 istilah, mencakup
  ke-21 istilah PRD §14 (P, QRS, T, PR, QT/QTc, RR, BPM, nodus SA,
  nodus AV, His, Purkinje, depolarisasi, repolarisasi, atrium,
  ventrikel, takikardia, bradikardia, aritmia, EKG, prior, likelihood,
  posterior); tiap istilah punya `definisi` tak kosong.
  `mitos.test.ts`: `MITOS_FAKTA` ≥ 10 item; tiap item punya
  `sumberId` yang ada di `SUMBER_TAMBAHAN` atau seed; `benar` boolean.
  `sumberTambahan.test.ts`: tiap sumber punya `id` unik + `jenis`
  salah satu `guideline|jurnal|buku|lainnya`.
- [ ] **Step 2: Run test to verify it fails** — `npx vitest run
  src/content/__tests__/glosarium.test.ts` → FAIL (modul belum ada).
- [ ] **Step 3: Implement** isi ketiga modul dari KB/glosarium +
  sumber terverifikasi (PRD §14; T-501 DoD: setiap klaim punya
  `sumberId`; tidak ada klaim medis di luar KB tanpa sumber). Definisi
  glosarium 1–2 kalimat Bahasa Indonesia, dari seed + PRD §20.
  Seed-kan ke tabel `glosarium` + `mitos_fakta` yang sudah ada
  (migrasi #1) lewat `src/data/seed.ts`; sumber tambahan ke tabel
  `sumber`.
- [ ] **Step 4: Run tests to verify they pass** — `npm test` hijau;
  `npx tsc --noEmit`, `npx expo lint`, `npm run cek:kelas` hijau.
- [ ] **Step 5: Commit** — `git add <path eksplisit>` +
  `git commit -m "T-501: konten seed (glosarium, mitos, sumber)"`.

### Task 2: T-508 Migrasi #2 dan repository belajar

**Files:**
- Create: `src/data/repositories/belajar.ts`
- Test: `src/data/__tests__/belajar.test.ts`,
  `src/data/__tests__/migrasi2.test.ts`
- Modify: `src/data/migrations.ts` (tambah `{versi: 2, sql}`,
  JANGAN ubah versi 1), `src/data/seed.ts` (seed `topik` +
  `topik_hipotesis` Lampiran F.1 + sumber internal `aturan_aplikasi`)

**Interfaces:**
- Consumes: `MIGRASI` (`src/data/migrations.ts`), `SqlExecutor`
  (`src/data/db.ts`), `jalankanMigrasi`
- Produces: `ArtikelRepository`, `SoalRepository`,
  `MasteryRepository`, `ProgresBacaRepository`, `KuisJawabanRepository`,
  `GamifikasiRepository` (CRUD per tabel §10.2b; hapus akun ⇒ cascade)

- [ ] **Step 1: Write the failing test** — `migrasi2.test.ts`:
  jalankan migrasi #1 lalu #2 di DB kosong ⇒ `user_version = 2`,
  ke-14 topik terseed, data migrasi #1 utuh (1 user + 1 riwayat tetap
  ada). `belajar.test.ts`: CRUD tiap repository; hapus user ⇒
  baris mastery/kuis/progres ikut terhapus (cascade); tamu tidak
  menulis DB (repository menolak bila `userId` tamu).
- [ ] **Step 2: Run test to verify it fails** — FAIL (migrasi #2 dan
  repository belum ada).
- [ ] **Step 3: Implement** — salin DDL §10.2b verbatim sebagai
  migrasi #2; seed 14 topik + pemetaan hipotesis (Lampiran F.1);
  repository mengikuti pola `src/data/repositories/kb.ts`
  (parameterized SQL, tanpa impor react-native).
- [ ] **Step 4: Run tests to verify they pass** — full DoD hijau.
- [ ] **Step 5: Commit** — `T-508: migrasi #2 + repository belajar`.

### Task 3: T-502 UI Edukasi (hub dan Referensi)

**Files:**
- Create: `src/ui/belajar/HubBelajar.tsx` (opsional, bila
  `(tabs)/edukasi.tsx` > 300 baris), `src/ui/belajar/SegmenReferensi.tsx`
- Test: `src/ui/__tests__/Edukasi.test.tsx`
- Modify: `app/(tabs)/edukasi.tsx` (placeholder → hub),
  `src/content/strings.ts`

**Interfaces:**
- Consumes: `MasteryRepository` (T-508), `rekomendasi.ts` (T-512,
  belum ada saat T-502 — hub memakai data kosong + EmptyState
  sampai T-512; JANGAN mock permanen), `GLOSARIUM`/`MITOS_FAKTA` (T-501)
- Produces: segmen Belajar/Artikel/Kuis/Referensi (§14.1, DESIGN
  §18.4); kartu XP, rekomendasi, lanjutkan membaca, kuis hari ini,
  placeholder Peta Belajar (diisi T-514)

- [ ] **Step 1: Write the failing test** — `Edukasi.test.tsx`:
  keempat segmen tampil; pencarian + filter topik memfilter daftar
  artikel; segmen yang tasknya belum selesai (Kuis, Jurnal, Berita)
  menampilkan EmptyState, bukan crash; Peta Belajar placeholder tampil.
- [ ] **Step 2: Run test to verify it fails** — FAIL (hub masih
  placeholder).
- [ ] **Step 3: Implement** hub sesuai DESIGN §18.4 (sapaan, kartu
  XP/level/streak, "Rekomendasi untukmu", "Lanjutkan membaca",
  "Kuis hari ini"); Referensi: kartu swipe mitos, glosarium + tooltip;
  Jurnal/Berita didelegasikan ke T-503/T-504 (EmptyState dulu).
- [ ] **Step 4: Run tests to verify they pass** — full DoD hijau.
- [ ] **Step 5: Commit** — `T-502: UI Edukasi (hub dan Referensi)`.

### Task 4: T-509 Model blok artikel + pembaca interaktif

**Files:**
- Create: `src/content/artikelSchema.ts`,
  `src/ui/belajar/PembacaArtikel.tsx`,
  `src/ui/belajar/widget/EkgSlider.tsx`,
  `src/ui/belajar/widget/KonduksiWidget.tsx`,
  `src/ui/belajar/widget/BayesSlider.tsx`,
  `src/ui/belajar/widget/NadiHitung.tsx`,
  `src/ui/belajar/widget/BandingkanEkg.tsx`,
  `app/edukasi/artikel/[id].tsx`
- Test: `src/content/__tests__/artikelSchema.test.ts`,
  `src/ui/__tests__/PembacaArtikel.test.tsx`,
  `src/ui/__tests__/WidgetBelajar.test.tsx`

**Interfaces:**
- Consumes: `EkgStrip` + `ekgSynth` (T-402), `HeartView2D` (T-404),
  `tapNadi` (Fase 3), `infer` (`src/engine/bayes.ts`), `GLOSARIUM`
  (T-501), `MasteryRepository` (T-508; `cek-paham` memperbarui
  penguasaan lewat T-512 saat tersedia — sampai T-512, cek-paham
  hanya menampilkan umpan balik, tanpa tulis mastery)
- Produces: `BlokArtikel` (zod schema + tipe; tipe blok: judul,
  paragraf, gambar, callout, daftar, sumber, `cek-paham`, `video`
  `{sumber: 'youtube' | 'bundel', url | assetId, judul, durasi}`);
  `PembacaArtikel` (progres baca, `[[istilah:...]]` ⇒ bottom sheet,
  "Tandai selesai", "Kuis topik ini")

- [ ] **Step 1: Write the failing test** — `artikelSchema.test.ts`:
  artikel valid lolos; artikel tanpa `alt` gambar ditolak; klaim
  tanpa `sumber_id` ditolak; blok `video` tanpa `url`/`assetId`
  ditolak. `PembacaArtikel.test.tsx`: progres baca naik saat
  gulir; ketuk `[[istilah:qrs]]` ⇒ bottom sheet definisi;
  "Tandai selesai" tampil; blok video offline ⇒ pesan offline +
  artikel tetap tampil (Review Focus 1). `WidgetBelajar.test.tsx`:
  kelima widget render; `bayes-slider` prior 0,30 + likelihood
  0,8/0,2 ⇒ posterior 0,63 (rumus sama dengan engine).
- [ ] **Step 2: Run test to verify it fails** — FAIL (modul belum ada).
- [ ] **Step 3: Implement** — tipe `BlokArtikel` (§9.5) + validator
  zod; renderer blok; 5 widget (§14.2); `cek-paham` inline; patuh
  `reduceMotion`; terang/gelap; video: `expo-video` bila dipilih di
  planning (bila belum dipilih, pakai tautan YouTube + pesan offline —
  JANGAN menebak library; catat pilihan di DECISIONS.md).
- [ ] **Step 4: Run tests to verify they pass** — full DoD hijau.
- [ ] **Step 5: Commit** — `T-509: model blok artikel + pembaca`.

### Task 5: T-510 Ilustrasi kode + gambar berlisensi

**Files:**
- Create: `src/ui/belajar/ilustrasi/*.tsx` (Lampiran F.5:
  `il_konduksi`, `il_gelombang_pqrst`, `il_ekg_<irama>` × 12,
  `il_bpm_kategori`, `il_bayes_alur`, `il_nadi_cara`),
  `src/ui/belajar/ilustrasi/index.ts` (registry
  `ilustrasiId → komponen`), `assets/edukasi/*` (0–12 WebP)
- Test: `src/ui/__tests__/IlustrasiBelajar.test.tsx`
- Modify: `docs/ATTRIBUTION.md`

**Interfaces:**
- Consumes: `ekgSynth` (strip statis `il_ekg_<irama>`),
  `BlokArtikel` tipe gambar (T-509)
- Produces: `ILUSTRASI: Record<string, ComponentType>`; tiap gambar
  berlisensi tercatat di `gambar_aset` + `ATTRIBUTION.md`

- [ ] **Step 1: Write the failing test** — registry memuat semua id
  Lampiran F.5; tiap ilustrasi render terang + gelap; gambar
  berlisensi tanpa baris `ATTRIBUTION.md` ⇒ tes gagal (cek
  referensial).
- [ ] **Step 2: Run test to verify it fails** — FAIL (registry belum ada).
- [ ] **Step 3: Implement** — komponen ilustrasi sesuai token DESIGN;
  `il_ekg_<irama>` dari `ekgSynth` (strip statis); gambar berlisensi
  hanya CC0/PD/CC BY, WebP ≤ 150 KB, atribusi tampil di bawah gambar;
  lisensi tak terverifikasi ⇒ tidak dipakai (laporkan di PROGRESS).
- [ ] **Step 4: Run tests to verify they pass** — full DoD hijau.
- [ ] **Step 5: Commit** — `T-510: ilustrasi kode + gambar`.

### Task 6: T-511 Artikel seed + bank soal seed

**Files:**
- Create: `src/content/artikel/<id>.ts` (≥ 16 artikel) +
  `src/content/artikel/index.ts` (`ARTIKEL: Artikel[]`),
  `src/content/soal.ts` (`SOAL: Soal[]`, ≥ 70)
- Test: `src/content/__tests__/artikel.test.ts`,
  `src/content/__tests__/soal.test.ts`
- Modify: `src/data/seed.ts` (seed artikel + soal + sumber baru ke
  tabel `sumber`), `docs/ATTRIBUTION.md` (bila ada gambar baru)

**Interfaces:**
- Consumes: `BlokArtikel` + validator (T-509), `ILUSTRASI` (T-510),
  `GLOSARIUM`/`MITOS_FAKTA` (T-501), repository (T-508)
- Produces: `ARTIKEL`, `SOAL` (tiap soal: `sumber_id` + `penjelasan`
  wajib; ≥ 5 soal per topik, campur tipe dan tingkat)

- [ ] **Step 1: Write the failing test** — `artikel.test.ts`: ≥ 16
  artikel (§14.2: 12 aritmia + 4 umum); tiap artikel ≥ 1 gambar dan
  1–3 `cek-paham`; semua `ilustrasiId` valid; semua klaim punya
  `sumber_id` yang ada di tabel `sumber` (cek referensial).
  `soal.test.ts`: ≥ 70 soal; ≥ 5 per topik; tiap soal punya
  `sumber_id` + `penjelasan` (validator menolak yang tidak —
  Review Focus 3); tipe campur (`pg`, `bs`, `urut`, `cocok`, `ekg`,
  `hitung`, `kasus`).
- [ ] **Step 2: Run test to verify it fails** — FAIL (konten belum ada).
- [ ] **Step 3: Implement** — tulis artikel dari KB/glosarium +
  sumber tercatat (Lampiran F.3 untuk contoh soal); sumber baru yang
  dipakai ditambahkan ke tabel `sumber` dan diverifikasi; yang tak
  terverifikasi berstatus `draf`.
- [ ] **Step 4: Run tests to verify they pass** — full DoD hijau.
- [ ] **Step 5: Commit** — `T-511: artikel seed + bank soal seed`.

### Task 7: T-505 Kasus pasien virtual (mesin)

**Files:**
- Create: `src/engine/kuis.ts`
- Test: `src/engine/__tests__/kuis.test.ts`
- Modify: `src/content/strings.ts` (`KUIS_NOTE`)

**Interfaces:**
- Consumes: `infer` + tipe KB (`src/engine/bayes.ts`, `types.ts`),
  `Rng` (`src/lib/rng.ts`, seed)
- Produces: `buatKasus(kb, rng, mode: 'awam' | 'lanjutan'):
  KasusPasien` (`{bukti, opsi[4], kunci, pembanding, ambigu}`);
  `KUIS_NOTE: string`

- [ ] **Step 1: Write the failing test** — `kuis.test.ts` (§11.6):
  RNG ber-seed ⇒ kasus sama; opsi unik 4 (kunci + 3 distraktor dari
  posterior terbesar); kunci ada di opsi; mode awam tanpa variabel
  ekg; `pembanding` = `infer(kb, bukti).daftar[0]`.
- [ ] **Step 2: Run test to verify it fails** — FAIL (modul belum ada).
- [ ] **Step 3: Implement** — `buatKasus` sesuai pseudocode §11.6
  (H* ~ kategorikal(prior); 6–10 variabel; nilai ~ P(nilai | H*));
  UI digabung ke layar Kuis di T-513 (task ini mesin saja).
- [ ] **Step 4: Run tests to verify they pass** — full DoD hijau.
- [ ] **Step 5: Commit** — `T-505: kasus pasien virtual (mesin)`.

### Task 8: T-512 Mesin BKT, pemilih soal, rekomendasi

**Files:**
- Create: `src/engine/bkt.ts`, `src/engine/pemilihSoal.ts`,
  `src/engine/rekomendasi.ts`
- Test: `src/engine/__tests__/bkt.test.ts`,
  `src/engine/__tests__/pemilihSoal.test.ts`,
  `src/engine/__tests__/rekomendasi.test.ts`

**Interfaces:**
- Consumes: `MasteryRepository` (T-508), `SOAL` (T-511),
  posterior deteksi terakhir (riwayat, ≤ 7 hari)
- Produces: `peluangBenar(pL, param)`, `perbarui(pL, benar, param):
  number` (BKT §11.8); `gainInformasi(pL, g, s)`,
  `pilihBerikutnya(mastery, bank, boostDeteksi): Soal` (§11.9);
  `susun(posteriorDeteksi, mastery): Rekomendasi[]` (§11.10)

- [ ] **Step 1: Write the failing test** — `bkt.test.ts` (tes emas):
  pL 0,20; g 0,25; s 0,10; t 0,15 ⇒ benar `0,5526`, salah `0,1774`
  (±0,0005); `pL` dijepit [0,01; 0,99] (Review Focus 4).
  `pemilihSoal.test.ts`: IG ≥ 0 dan terbesar dekat pL ≈ 0,5;
  pemilih menghindari soal 7 hari terakhir; tingkat menyesuaikan
  pL (<0,40 → 1; 0,40–0,75 → 2; >0,75 → 3); pemilihan < 100 ms.
  `rekomendasi.test.ts`: topik posterior tinggi + pL rendah naik
  ke atas; tanpa deteksi ≤ 7 hari ⇒ bobot 0.
- [ ] **Step 2: Run test to verify it fails** — FAIL (modul belum ada).
- [ ] **Step 3: Implement** — fungsi murni (§11.8–§11.10), tanpa
  impor RN; parameter BKT konstanta estimasi di `bkt.ts`.
- [ ] **Step 4: Run tests to verify they pass** — full DoD hijau.
- [ ] **Step 5: Commit** — `T-512: mesin BKT + pemilih + rekomendasi`.

### Task 9: T-513 UI Kuis + rekomendasi di Hasil Deteksi

**Files:**
- Create: `src/ui/belajar/soal/SoalPg.tsx`, `SoalBs.tsx`,
  `SoalUrut.tsx`, `SoalCocok.tsx`, `SoalEkg.tsx`, `SoalHitung.tsx`,
  `SoalKasus.tsx`, `src/ui/belajar/RingkasanSesi.tsx`,
  `app/kuis/index.tsx`, `app/kuis/[mode].tsx`
- Test: `src/ui/__tests__/Kuis.test.tsx`
- Modify: `app/kuis.tsx` (placeholder → router), `app/hasil.tsx`
  (kartu "Pelajari lebih lanjut"), `src/content/strings.ts`

**Interfaces:**
- Consumes: `pilihBerikutnya` + `perbarui` (T-512), `buatKasus`
  (T-505), `SOAL` (T-511), repository (T-508), `EkgStrip` (soal `ekg`),
  `PembacaArtikel` (tautan "Baca artikel terkait")
- Produces: 5 mode kuis (§14.4); alur per soal (tampil ⇒ pilih ⇒
  Cek ⇒ umpan balik + penjelasan + sumber + perubahan `pL`
  hitung-naik ⇒ lanjut); ringkasan sesi (skor, XP, lencana baru,
  perubahan penguasaan, rekomendasi bacaan)

- [ ] **Step 1: Write the failing test** — `Kuis.test.tsx`: ketujuh
  tipe soal bisa dijawab (pg/bs/hitung juga lewat pembaca layar);
  tiap jawaban memperbarui `mastery` + `kuis_jawaban` (User+),
  Tamu di memori; soal `ekg` dibangkitkan dari `IramaSpec` (seed);
  Hasil Deteksi menampilkan rekomendasi tanpa persentase diagnosis
  tanpa disclaimer; gambar soal bisa diketuk (GIF/animasi tampil).
- [ ] **Step 2: Run test to verify it fails** — FAIL (UI kuis masih
  placeholder).
- [ ] **Step 3: Implement** — 5 mode + 7 komponen soal (§14.4,
  DESIGN §18.4/§19); `urut` dengan geser + aksesibel; umpan balik
  benar (`CircleCheck`, bar penguasaan hitung-naik) / salah
  (`CircleAlert` + penjelasan, bukan merah menyala); haptic ringan.
- [ ] **Step 4: Run tests to verify they pass** — full DoD hijau.
- [ ] **Step 5: Commit** — `T-513: UI Kuis + rekomendasi di Hasil`.

### Task 10: T-514 Gamifikasi dan Peta Belajar

**Files:**
- Create: `src/engine/gamifikasi.ts`,
  `src/ui/belajar/PetaBelajar.tsx`,
  `src/ui/belajar/LencanaView.tsx`, `app/edukasi/lencana.tsx`
- Test: `src/engine/__tests__/gamifikasi.test.ts`,
  `src/ui/__tests__/PetaBelajar.test.tsx`
- Modify: `app/(tabs)/edukasi.tsx` (placeholder Peta Belajar → isi),
  `src/content/strings.ts`

**Interfaces:**
- Consumes: `MasteryRepository` + `GamifikasiRepository` (T-508),
  `perbarui` (T-512), ringkasan sesi (T-513)
- Produces: `hitungXp(kejadian): number`, `level(xp): number`,
  `perbaruiStreak(state, hari)`, `cekLencana(state): string[]`;
  Peta Belajar 14 simpul (warna menurut status penguasaan)

- [ ] **Step 1: Write the failing test** — `gamifikasi.test.ts`:
  XP per kejadian; `level(49)=1, level(50)=2, level(200)=3,
  level(450)=4`; streak naik/reset/pembekuan 1× per pekan; tiap
  lencana terpicu syarat yang benar. `PetaBelajar.test.tsx`: 14
  simpul sesuai `mastery`; warna + ikon + label per status (§19.2).
- [ ] **Step 2: Run test to verify it fails** — FAIL (modul belum ada).
- [ ] **Step 3: Implement** — §11.11 (XP, level, streak +
  pembekuan mingguan, 12 lencana); animasi XP/lencana patuh
  `reduceMotion`; tanpa leaderboard/nyawa/notifikasi dorong.
- [ ] **Step 4: Run tests to verify they pass** — full DoD hijau.
- [ ] **Step 5: Commit** — `T-514: gamifikasi + Peta Belajar`.

### Task 11: T-503 Klien PubMed

**Files:**
- Create: `src/services/pubmed.ts`
- Test: `src/services/__tests__/pubmed.test.ts`
- Modify: `app/edukasi/jurnal.tsx` (placeholder → daftar jurnal)

**Interfaces:**
- Consumes: `fetch` (di-mock di tes), `jurnal_cache` (tabel sudah ada,
  migrasi #1)
- Produces: `cariJurnal(query): Promise<Jurnal[]>`,
  `ringkasanJurnal(pmids): Promise<Jurnal[]>` (`{pmid, judul,
  penulis, jurnal, tahun, url}` — tanpa abstrak)

- [ ] **Step 1: Write the failing test** — `fetch` ter-mock:
  esearch lalu esummary mengembalikan judul/penulis/jurnal/tahun/
  tautan; offline ⇒ cache 7 hari + label "data tersimpan";
  batas laju ≤ 3/detik; query per hipotesis sesuai §14
  (`"<kata kunci>"[Title] AND review[pt]`).
- [ ] **Step 2: Run test to verify it fails** — FAIL (modul belum ada).
- [ ] **Step 3: Implement** — §14 (esearch + esummary, retmax 10,
  sort relevance); tanpa abstrak (DEC-13).
- [ ] **Step 4: Run tests to verify they pass** — full DoD hijau.
- [ ] **Step 5: Commit** — `T-503: klien PubMed`.

### Task 12: T-504 Berita

**Files:**
- Create: `src/services/berita.ts`
- Test: `src/services/__tests__/berita.test.ts`,
  `src/ui/__tests__/Berita.test.tsx`
- Modify: `app/edukasi/berita.tsx` (placeholder → daftar + CRUD),
  `app/pakar/berita.tsx` (placeholder → CRUD Pakar/Admin)

**Interfaces:**
- Consumes: `can(peran, kemampuan)` (`src/lib/rbac.ts`), tabel
  `berita` (sudah ada, migrasi #1)
- Produces: `tambahBerita/ubahBerita/hapusBerita` (Pakar/Admin saja),
  `daftarBerita()`; feed JSON opsional (`feed_berita_url`)

- [ ] **Step 1: Write the failing test** — RBAC: User biasa
  ditolak tambah/ubah/hapus; Pakar/Admin bisa; seed kosong; nama
  sumber + tanggal selalu tampil; feed JSON tak valid ⇒ ditolak
  dengan pesan jelas.
- [ ] **Step 2: Run test to verify it fails** — FAIL (modul belum ada).
- [ ] **Step 3: Implement** — CRUD + UI daftar; ringkasan ≤ 200
  karakter; cache setelah dibuka.
- [ ] **Step 4: Run tests to verify they pass** — full DoD hijau.
- [ ] **Step 5: Commit** — `T-504: berita`.

### Task 13: T-506 Mode Pakar

**Files:**
- Create: `src/services/kb.ts` (`KbService`)
- Test: `src/services/__tests__/kb.test.ts`,
  `src/ui/__tests__/ModePakar.test.tsx`
- Modify: `app/pakar/index.tsx`, `app/pakar/hipotesis/[id].tsx`,
  `app/pakar/variabel/[id].tsx` (placeholder → editor),
  `src/content/strings.ts`

**Interfaces:**
- Consumes: `KbRepository` (`src/data/repositories/kb.ts`),
  `can(peran, 'ubahKb' | 'validasiKonten')`, `ARTIKEL`/`SOAL`
  (T-511, untuk perluasan status)
- Produces: `ubahHipotesis(id, patch, alasan, userId)`,
  `ubahVariabel(id, patch, alasan, userId)`,
  `ubahStatusArtikel(id, status, alasan, userId)`,
  `ubahStatusSoal(id, status, alasan, userId)`,
  `tambahSoal(soal, alasan, userId)` — semua menulis
  `log_perubahan_kb` + menaikkan versi KB + menandai `diubah_pakar`

- [x] **Step 1: Write the failing test** — `kb.test.ts`: validasi
  0 < p < 1 dan jumlah baris = 1; ubah tanpa alasan ditolak
  (Review Focus 5); log tercatat (siapa, kapan, lama→baru, alasan);
  seed ulang tidak menimpa baris `diubah_pakar = 1`; pakar dapat
  mengubah status artikel dan soal (tercatat di log).
  `ModePakar.test.tsx`: rute terlindungi RequireRole (tamu/user
  dialihkan); editor tampil untuk pakar/admin.
- [x] **Step 2: Run test to verify it fails** — FAIL (KbService
  belum ada).
- [x] **Step 3: Implement** — editor hipotesis/variabel + validasi +
  status + sumber + alasan wajib + log + versi naik (PRD T-506);
  perluasan status artikel/soal (setelah T-511).
- [x] **Step 4: Run tests to verify they pass** — full DoD hijau.
- [x] **Step 5: Commit** — `T-506: Mode Pakar`.

### Task 14: T-507 Ekspor/impor KB JSON

**Files:**
- Test: `src/services/__tests__/kb.test.ts` (tambah kasus
  ekspor/impor di file yang sama)
- Modify: `src/services/kb.ts` (tambah `eksporKb`/`imporKb`),
  `app/pakar/index.tsx` (tombol ekspor/impor + konfirmasi)

**Interfaces:**
- Consumes: `KbService` (T-506), skema seed (`kb-seed.v0.1.json`),
  zod
- Produces: `eksporKb(): string` (JSON), `imporKb(json, userId):
  {ok} | {galat}` — impor menaikkan versi KB

- [x] **Step 1: Write the failing test** — ekspor→impor
  menghasilkan KB identik; data rusak ditolak dengan pesan jelas;
  impor tanpa konfirmasi tidak berjalan (UI meminta konfirmasi dulu).
- [x] **Step 2: Run test to verify it fails** — FAIL (fungsi belum ada).
- [x] **Step 3: Implement** — skema = seed; validasi zod; konfirmasi
  di UI sebelum impor; impor menaikkan versi.
- [x] **Step 4: Run tests to verify they pass** — full DoD hijau.
- [x] **Step 5: Commit** — `T-507: ekspor/impor KB JSON`.

---

## E2E Gerbang Fase 5 (PRD §17.1)

Checklist untuk HP Alvin di akhir fase (butir (9) + tambahan khusus):

| # | Butir | Kriteria lulus |
|---|---|---|
| 1 | Artikel interaktif terbuka dan 5 widget jalan | Buka 1 artikel: progres baca jalan; kelima widget (`ekg-slider`, `konduksi`, `bayes-slider`, `nadi-hitung`, `bandingkan-ekg`) merespons |
| 2 | `cek-paham` memperbarui penguasaan | Jawab 1 cek-paham ⇒ `pL` topik naik (lihat di Peta Belajar) |
| 3 | Kuis adaptif memilih topik paling tak pasti | Main latihan adaptif: soal yang keluar dari topik dengan `pL` ≈ 0,5 |
| 4 | Hasil Deteksi menampilkan rekomendasi | Selesai deteksi ⇒ kartu "Pelajari lebih lanjut" tampil dengan 3 topik |
| 5 | XP/streak/lencana benar | Selesai 1 artikel (+20 XP) + 1 sesi kuis ⇒ XP/level/streak/lencana berubah sesuai aturan |
| 6 | 7 tipe soal bisa dijawab | Satu soal tiap tipe (`pg`, `bs`, `urut`, `cocok`, `ekg`, `hitung`, `kasus`) bisa dijawab sampai umpan balik |
| 7 | PubMed offline memakai cache | Buka jurnal sekali (online), matikan internet, buka lagi ⇒ cache tampil + label "data tersimpan" |
| 8 | Berita CRUD sesuai RBAC | Pakar bisa tambah berita; User biasa tidak bisa (tombol tidak ada / ditolak) |
| 9 | Ekspor→impor KB identik | Mode Pakar: ekspor KB, impor kembali ⇒ KB identik, versi naik |
| 10 | Video + gambar interaktif | Artikel dengan video: video bisa diputar; gambar kuis bisa diketuk; GIF/animasi tampil |

## Self-Review

1. **Spec coverage:** §14 (hub/artikel/kuis/jurnal/berita/mitos/
   glosarium) → T-502/T-503/T-504/T-509/T-510/T-511/T-513;
   §11.6 → T-505; §11.8–§11.10 → T-512/T-513; §11.11 → T-514;
   §9.5 → T-508/T-509/T-511/T-512; §10.2b → T-508; T-506/T-507 →
   Mode Pakar. DEC-64 (video) → T-509 (blok `video`) + daftar video
   diputuskan di T-509/T-511 (planning task, bukan task baru).
   Tidak ada gap.
2. **Step scan:** tiap langkah menamai tes/fungsi/perintah persis;
   tidak ada langkah "TBD". Pilihan library video didelegasikan
   eksplisit ke T-509 dengan aturan (catat di DECISIONS.md), bukan
   dibiarkan kosong.
3. **Type consistency:** nama yang dipakai antar-task sama:
   `BlokArtikel`, `GLOSARIUM`, `MITOS_FAKTA`, `SUMBER_TAMBAHAN`,
   `ARTIKEL`, `SOAL`, `perbarui`, `pilihBerikutnya`, `susun`,
   `buatKasus`, `KbService` (+ `ubahHipotesis`/`ubahVariabel`/
   `eksporKb`/`imporKb`), enam repository `*Repository` dari T-508.
4. **Review Focus:** kelima baris punya tes di task pemiliknya
   (T-509, T-509/T-511, T-511, T-512, T-506).
5. **Proportion:** plan ini ~500 baris untuk 14 task; tiap task
   ~30 baris (keputusan + tes + signature), bukan transkrip kode.
   Isi konten (artikel/soal/glosarium) ditulis saat eksekusi task,
   bukan di plan.

## Catatan eksekusi

- Branch: `fase-5-edukasi-kuis-pakar` (dari `main`).
- Urutan eksekusi = urutan task di plan ini (pendekatan A).
- Setelah task terakhir: gerbang fase (§4a AGENTS.md) lalu BERHENTI
  menunggu persetujuan Alvin. Merge + tag `fase-5-selesai` hanya atas
  persetujuan Alvin.
- Ledger progres (bukan di git): `.superpowers/sdd/2026-12-02-fase-5-edukasi-kuis-pakar/progress.md`.

## Batch perbaikan malam (2 Des 2026, perintah Alvin ~18:09)

Plan + DoD batch ada di `docs/superpowers/plans/2026-12-02-batch-perbaikan-malam-fase-5.md`
(task B1–B7, komit `B<n>: ...`). Gerbang Fase 5 jalan SESUDAH batch.
Keputusan video berubah: DEC-68 (menggantikan DEC-65), DEC-69 (metode
Remotion), DEC-70 (YouTube kembali sebagai pelengkap).

## Backlog pasca-Fase 5: Dashboard (Beranda) lebih interaktif + edukatif

Perintah Alvin 2 Des 18:01 WIB — UNTUK SESUDAH Fase 5 selesai, JANGAN
dikerjakan sebelum gerbang Fase 5 ditutup. Keadaan sekarang (verifikasi
dari `src/ui/components/Beranda.tsx`): sapaan + tombol pengaturan, strip
hero EKG (irama normal 10 detik), 4 tombol (Deteksi, Simulasi, Kuis,
Tap Nadi), satu kartu info, tombol darurat. Sisanya statis.

Ide komponen (diajukan ke Alvin di main chat 2 Des 18:01; DIA yang
pilih — jawabannya jadi spek; kalau dia bilang "semuanya"/"bebas",
catat itu sebagai keputusan):
1. **Irama hari ini** — strip EKG mini interaktif: ketuk ganti irama
   (12 irama), strip + keterangan edukasi tiap irama ikut berubah
   (pakai EkgStrip + ekgSynth yang sudah ada).
2. **Kuis kilat** — satu soal harian di dashboard (dari bank 70 soal),
   jawab langsung di tempat + umpan balik + XP.
3. **Tahukah kamu? / Mitos atau Fakta?** — kartu harian bergilir dari
   glosarium (22 istilah) + mitos (12 item), ketuk buat buka jawabannya.
4. **Jantung mini ketuk** — jantung kecil yang bisa diketuk di
   dashboard, ketuk bagian → lompat ke Simulasi di bagian itu.
5. **Lanjutkan belajarmu** — cincin progres penguasaan per topik (dari
   mesin BKT) + streak/XP ringkas di dashboard.
6. **Cek denyut cepat** — widget Tap Nadi nempel di dashboard (sekarang
   layarnya terpisah di /tap-nadi).

Kandidat Fase 6 / task terpisah. Pilihan Alvin belum ada (per 2 Des
~19:09 WIB).
