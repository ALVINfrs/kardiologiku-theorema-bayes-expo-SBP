# Fase 3 Ekstensi: Deteksi Super Interaktif Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Membuat Deteksi super interaktif (T-308 s.d. T-312) di atas Fase 3 yang gerbangnya ditahan — Tap Nadi divisualkan + bercerita, semua pertanyaan kategori bisa dijawab lewat strip EKG, Hasil menampilkan strip 12 irama yang bisa dibuka, Kenapa bercerita lengkap bahasa biasa, What-if bernarasi + bisa dibandingkan.

**Architecture:** Semua visual baru digambar langsung (Skia/Reanimated) atau gambar generate statis — tanpa video, tanpa library baru. Cerita/narasi dibangun engine murni dari angka Bayes + seed + 10 acuan, tanpa klaim medis baru. Satu task = satu commit `T-xxx:` di branch `fase-3-deteksi-pintar` (lanjutan, bukan branch baru), TDD RED→GREEN, inline tanpa subagent review (perintah pemilik 25 Nov).

**Tech Stack:** Expo SDK 58, TypeScript strict, NativeWind v4.2.x, Reanimated 4, Skia, Vitest (engine/sim murni) + Jest + RNTL (komponen).

**Spec:** `docs/superpowers/specs/2026-11-25-deteksi-super-interaktif-design.md` (DISETUJUI pemilik 25 Nov 2026 ~18:05 WIB) + DEC-55 (gerbang ditahan) + DEC-56 (ekstensi B + C, condong ke C). Plan ini melanjutkan plan Fase 3 (`docs/superpowers/plans/2026-11-25-fase-3-deteksi-pintar.md`, Task 0 s.d. Task 7 selesai, 297 tes hijau); nomor task di sini Task 1 s.d. Task 6.

## Global Constraints

- Offline penuh; tanpa video; tanpa gambar jaringan; tanpa library baru (di luar PRD §6.3).
- Gambar generate baru: 7 file WebP (1 Tap Nadi + 6 gejala), masing-masing ≤ 150 KB, total ≤ ~1 MB; baris ATTRIBUTION di `docs/ATTRIBUTION.md` mengikuti preseden `wizard-*-gen-01`; 0 gambar berlisensi baru (DEC-22).
- Strip EKG digambar dari pola (`src/sim/polaStrip.ts`), bukan file gambar; pola irama selalu berlabel "ilustrasi pola, bukan EKG pasien".
- Penjelasan baru hanya dari: (a) angka Bayes yang dihitung ulang dari seed, (b) `saran` + `keparahan` + red flag seed, (c) 10 acuan seed. Tanpa nama/jenis obat spesifik (DEC-52).
- 24 variabel + mesin Bayes tidak disentuh; jawaban visual memetakan persis ke nilai kb-seed.
- Teks UI dari `src/content/strings.ts`; token warna saja (`cek:kelas` hijau); `accessibilityLabel` + target sentuh ≥ 48dp; hormat `reduceMotion`; DESIGN §15.5: maks 2 animasi bersamaan di luar simulasi.
- Per task: `npm run typecheck && npm run lint && npm run cek:kelas && npm test` hijau; 12 kasus emas hijau selalu; commit `T-xxx: ringkasan`.
- Tes UI: pola mock yang sudah terbukti — Skia via `__mocks__/@shopify/react-native-skia.js` (T-306); `jest.mock` factory modul ES wajib `__esModule: true` (DEC-40); mock modul lokal pakai `jest.spyOn` namespace (T-109); jam diinjeksikan via prop, jangan mock jam global (T-303); `vi` tidak bertipe di repo — spy manual (T-302).

## Review Focus

1. Tap Nadi dengan < 8 ketukan / semua interval terbuang → cerita harus bilang "belum cukup", tanpa bpm khayalan. Test di Task 1.
2. What-if: baris yang TIDAK mengubah top-1 → narasi tidak boleh menyebut top-1 baru yang salah. Test di Task 5.
3. Top-1 = normal (seed `acuan: []`) → blok "Tentang irama" tidak boleh mencantumkan sumber yang tidak ada. Test di Task 4.
4. `reduceMotion` aktif → semua strip statis tapi tetap bisa ditekan; animasi denyut mati. Test di Task 1 + Task 3.
5. Strip qrs lebar vs sempit / pr panjang vs pendek harus benar-benar berbeda bentuknya, bukan cuma label. Test di Task 2.

## File Structure

- `src/sim/polaStrip.ts` — SATU-SATUNYA rumah pola strip (fungsi murni). Task 1 (+`stripKetukan`), Task 2 (+10 pola nilai), Task 3 (+12 pola irama + `polaIrama`). Jangan buat modul pola kedua.
- `src/engine/tapNadi.ts` — Task 1 (+`ceritaTapNadi`). `src/engine/cerita.ts` (baru) — Task 4. `src/engine/whatif.ts` — Task 5 (+narasi). `src/engine/saran.ts` + `pendorong()` dipakai ulang, JANGAN duplikasi.
- `src/content/penjelasanIrama.ts` (baru) — Task 4: data `apa` per irama + acuan.
- `src/ui/components/`: `StripEkgKetukan.tsx` (baru, Task 1); `TapNadi.tsx`, `WizardDeteksi.tsx`, `LayarHasil.tsx`, `LayarKenapa.tsx`, `TabelWhatIf.tsx` (ubah); `StripEkgMini.tsx` + `StripEkgAnimasi.tsx` (ubah minor — prop `pola` untuk Animasi).
- `assets/wizard/`: `tap-nadi.webp` (Task 1) + `gejala-{berdebar,pusing,sesak,nyeri_dada,pingsan,lemas}.webp` (Task 2).

---

### Task 1: T-308 — Tap Nadi visual + cerita penilaian

**Files:**
- Create: `src/ui/components/StripEkgKetukan.tsx`
- Create: `src/ui/__tests__/StripEkgKetukan.test.tsx`
- Modify: `src/sim/polaStrip.ts` (+`stripKetukan`), `src/sim/__tests__/polaStrip.test.ts`
- Modify: `src/engine/tapNadi.ts` (+`ceritaTapNadi`), `src/engine/__tests__/tapNadi.test.ts`
- Modify: `src/ui/components/TapNadi.tsx`, `src/ui/__tests__/TapNadi.test.tsx`, `src/content/strings.ts`, `docs/ATTRIBUTION.md`
- Generate: `assets/wizard/tap-nadi.webp`

**Interfaces:**
- Consumes: `analisisKetukan(waktuMs: number[]): HasilTapNadi { bpm: number | null; bpmKategori: 'kurang_60' | 'normal_60_100' | 'lebih_100' | null; ritme: 'teratur' | 'loncat' | 'tidak_teratur' | null; ketukanValid: number }` (sudah ada); `buatSvgStrip` (sudah ada).
- Produces: `stripKetukan(waktuMs: number[]): number[]` — waktu ketukan dinormalisasi ke 120 sampel, satu puncak QRS (Gaussian sigma 1,5, amplitudo 1) per ketukan, TANPA gelombang P/T (strip ini memvisualkan ritme/timing, bukan morfologi); < 2 ketukan ⇒ `[]`. `ceritaTapNadi(hasil: HasilTapNadi, waktuMs: number[]): string[]` — baris cerita dari output engine saja: bpm + kategori (bila `bpm !== null`), ritme + alasan (CV kecil ⇒ teratur; pasangan loncat ⇒ loncat; CV > 0,15 ⇒ tidak_teratur; ritme null ⇒ `TAP_NADI_RITME_TAK_TENTU`), jumlah ketukan terbuang (interval < 250 ms / > 2500 ms) bila > 0; bila `bpm === null` ⇒ hanya baris `TAP_NADI_BELUM_CUKUP`, tanpa angka bpm.

**Spec:** design doc bagian T-308.

- [ ] **Step 1: Tulis tes gagal (Vitest)** — `stripKetukan`: 10 ketukan 800 ms ⇒ 10 puncak, jarak antar puncak seragam (±1 sampel); < 2 ketukan ⇒ `[]`; ketukan 100 ms di tengah deret 800 ms tetap menghasilkan puncak di posisinya (tidak digeser). `ceritaTapNadi`: deret teratur 800 ms ×9 ⇒ baris menyebut "75" + "teratur"; deret < 8 ketukan ⇒ baris `TAP_NADI_BELUM_CUKUP` dan TIDAK ada baris berisi angka bpm; deret dengan 1 interval 100 ms ⇒ baris menyebut 1 ketukan terbuang.
- [ ] **Step 2: Jalankan tes, pastikan gagal** — `npx vitest run src/sim/__tests__/polaStrip.test.ts src/engine/__tests__/tapNadi.test.ts`. Ekspektasi: FAIL.
- [ ] **Step 3: Implementasi `stripKetukan` + `ceritaTapNadi`** — sesuai Interfaces; string baru di `strings.ts` (`TAP_NADI_CERITA_JUDUL`, dst.), bukan hard-code di engine.
- [ ] **Step 4: Jalankan tes, pastikan lulus** — perintah Step 2. Ekspektasi: PASS.
- [ ] **Step 5: Generate ilustrasi** — 1 gambar: orang mengecek nadi di pergelangan tangan, gaya vektor datar sama dengan 3 ilustrasi wizard (rose/navy/merah), tanpa teks di dalam gambar; simpan `assets/wizard/tap-nadi.webp`, verifikasi visual + ukuran ≤ 150 KB (bila lebih, turunkan kualitas — jangan commit file besar); baris ATTRIBUTION `tapnadi-gen-01`.
- [ ] **Step 6: Tulis tes UI gagal (Jest)** — `StripEkgKetukan.test.tsx`: `waktu` 10 ketukan ⇒ Canvas `skia-path` tampil; `waktu` kosong ⇒ tidak crash. `TapNadi.test.tsx` (tambah): ilustrasi `tap-nadi-ilustrasi` tampil; titik denyut `tap-nadi-denyut` tampil + tiap ketuk memicu animasi (shared value berubah — bila `reduceMotion` dipaksa, titik tetap tampil tanpa animasi); setelah selesai, kartu cerita tampil berisi bpm + ritme; < 8 ketukan ⇒ `TAP_NADI_BELUM_CUKUP` tampil dan kartu cerita tanpa angka bpm.
- [ ] **Step 7: Implementasi UI** — `StripEkgKetukan({ waktuMs }: { waktuMs: number[] })`: Canvas + Path dari `buatSvgStrip(stripKetukan(waktuMs), lebar, tinggi)` (statis — tidak dianimasikan; yang beranimasi hanya titik denyut). `TapNadi`: ilustrasi di atas tombol ketuk; titik denyut Reanimated (scale 1 → 1,35 → 1 dalam 300 ms per ketukan via `withTiming`; `reduceMotion` ⇒ tanpa animasi skala); kartu cerita setelah `selesai` memakai `ceritaTapNadi(hasil, waktu)`; alur `isiKeWizard` + haptic tidak berubah.
- [ ] **Step 8: Verifikasi penuh** — `npm run typecheck && npm run lint && npm run cek:kelas && npm test`. Ekspektasi: hijau.
- [ ] **Step 9: Commit** — `git commit -m "T-308: Tap Nadi visual + cerita penilaian"` (file-file di atas + PROGRESS.md dicentang dulu).

---

### Task 2: T-309 — Wizard interaktif maksimal

**Files:**
- Modify: `src/sim/polaStrip.ts` (+10 pola nilai), `src/sim/__tests__/polaStrip.test.ts`
- Modify: `src/ui/components/WizardDeteksi.tsx`, `src/ui/__tests__/WizardDeteksi.test.tsx`, `src/content/strings.ts`, `docs/ATTRIBUTION.md`
- Generate: `assets/wizard/gejala-{berdebar,pusing,sesak,nyeri_dada,pingsan,lemas}.webp`

**Interfaces:**
- Consumes: `StripEkgMini({ pola, lebar?, tinggi?, testID? })` (sudah ada; `testID` default `strip-mini-<pola>`); `blokPertanyaan(v)` + `VisualLangkah` (sudah ada di `WizardDeteksi.tsx`).
- Produces: `PolaStrip` bertambah 10 nilai: `'bpm_lambat' | 'bpm_normal' | 'bpm_cepat' | 'qrs_sempit' | 'qrs_lebar' | 'pr_pendek' | 'pr_normal' | 'pr_panjang' | 'qtc_normal' | 'qtc_memanjang'`; pemetaan di `WizardDeteksi.tsx` sebagai `POLA_NILAI: Record<string, PolaStrip>` berkunci `${variabelId}:${nilaiId}`: `bpm:kurang_60 → bpm_lambat`, `bpm:normal_60_100 → bpm_normal`, `bpm:lebih_100 → bpm_cepat`, `qrs:sempit → qrs_sempit`, `qrs:lebar → qrs_lebar`, `pr:pendek → pr_pendek`, `pr:normal → pr_normal`, `pr:panjang → pr_panjang`, `qtc:normal → qtc_normal`, `qtc:memanjang → qtc_memanjang` (`ritme:*` + `gelombang_p:*` tetap memakai id nilai langsung, seperti T-306).

**Spec:** design doc bagian T-309. Ruling plan: kontrol jawaban biner TETAP `TriToggle` (sudah ada + sudah dites) — "kartu besar Ya/Tidak" di design doc berarti jawaban tetap berbasis teks+ikon, bukan foto; yang baru untuk biner adalah header ilustrasi pada 6 pertanyaan gejala. Mode adaptif: tampilkan `VisualLangkah` untuk kelompok variabel yang disarankan (dulu tidak ada ilustrasi di mode adaptif).

- [ ] **Step 1: Tulis tes gagal (Vitest)** — `polaStrip.test.ts` (tambah): `bpm_cepat` punya 4 puncak R vs `bpm_lambat` 2 puncak; `qrs_lebar` lebih lebar dari `qrs_sempit` (lebar paruh-maksimum puncak R lebih besar); `pr_panjang` jarak P–QRS lebih jauh dari `pr_pendek` (posisi puncak P relatif terhadap R); `qtc_memanjang` puncak T lebih jauh dari R dibanding `qtc_normal`.
- [ ] **Step 2: Jalankan tes, pastikan gagal** — `npx vitest run src/sim/__tests__/polaStrip.test.ts`. Ekspektasi: FAIL.
- [ ] **Step 3: Implementasi 10 pola** — di `polaStrip.ts` (konfigurasi per pola: posisi denyut, sigma QRS, offset P, offset T); `polaStrip` lama + `buatSvgStrip` tidak berubah perilakunya untuk 6 pola lama (tes lama tetap hijau).
- [ ] **Step 4: Jalankan tes, pastikan lulus** — perintah Step 2. Ekspektasi: PASS.
- [ ] **Step 5: Generate 6 ilustrasi gejala** — satu per gejala (orang netral mengalami gejala, gaya sama dengan ilustrasi wizard, tanpa teks, bukan contoh diagnosis); simpan `assets/wizard/gejala-<id>.webp`, masing-masing ≤ 150 KB; baris ATTRIBUTION `wizard-gejala-<id>-gen-01`.
- [ ] **Step 6: Tulis tes UI gagal (Jest)** — `WizardDeteksi.test.tsx` (tambah): langkah Denyut mode lanjutan menampilkan kartu strip `bpm:lebih_100` (tekan ⇒ `bukti.bpm === 'lebih_100'`); langkah EKG menampilkan kartu strip `qrs:lebar` dan `pr:panjang` (tekan ⇒ bukti terisi); pertanyaan `sesak` menampilkan ilustrasi `wizard-gejala-sesak` + TriToggle tetap ada (jawaban biner TIDAK berubah jadi foto); mode adaptif yang menyarankan `qrs` menampilkan `VisualLangkah` EKG (strip animasi) + kartu strip `qrs`.
- [ ] **Step 7: Implementasi UI** — `WizardDeteksi.blokPertanyaan`: semua 6 variabel kategori (`bpm`, `ritme`, `gelombang_p`, `qrs`, `pr`, `qtc`) memakai kartu strip seperti pola T-306 (Pressable `min-h-[48px]`, label teks seed, chip "Tidak tahu" dipertahankan); 6 variabel gejala biner mendapat header ilustrasi (`ILUSTRASI_GEJALA` map, `testID` `wizard-gejala-<id>`); tampilan adaptif merender `VisualLangkah(kelompok)` di atas `blokPertanyaan` bila saran ada.
- [ ] **Step 8: Verifikasi penuh** — `npm run typecheck && npm run lint && npm run cek:kelas && npm test`. Ekspektasi: hijau.
- [ ] **Step 9: Commit** — `git commit -m "T-309: wizard interaktif maksimal"` (file-file di atas + PROGRESS.md dicentang dulu).

---

### Task 3: T-310 — Hasil visual interaktif (strip 12 irama)

**Files:**
- Modify: `src/sim/polaStrip.ts` (+12 pola irama + `polaIrama`), `src/sim/__tests__/polaStrip.test.ts`
- Modify: `src/ui/components/StripEkgAnimasi.tsx` (prop `pola`), `src/ui/__tests__/StripEkgAnimasi.test.tsx`
- Modify: `src/ui/components/LayarHasil.tsx`, `src/ui/__tests__/LayarHasil.test.tsx`, `src/content/strings.ts`

**Interfaces:**
- Consumes: `StripEkgMini` (sudah ada); `KB.hipotesis[].saran` + `keparahan` (sudah ada).
- Produces: `PolaStrip` bertambah 12 nilai `'irama_normal' | 'irama_sinus_takikardia' | 'irama_sinus_bradikardia' | 'irama_fa' | 'irama_flutter' | 'irama_svt' | 'irama_pvc' | 'irama_vt' | 'irama_wpw' | 'irama_long_qt' | 'irama_brugada' | 'irama_blok_av'`; `polaIrama(hipotesisId: string): PolaStrip` — pemetaan 12 id hipotesis ke 12 pola di atas (id tak dikenal ⇒ `'irama_normal'`).

**Spec:** design doc bagian T-310. Ruling plan: baris top-3 yang dibuka menampilkan strip + `saran` seed + badge keparahan (sudah ada) — blok "Tentang irama" panjang baru masuk di Task 4 (T-311); baris yang dibuka juga mendapat tombol ke `/kenapa`.

- [ ] **Step 1: Tulis tes gagal (Vitest)** — `polaStrip.test.ts` (tambah, satu sifat pembeda per pola): `irama_sinus_takikardia` 4 puncak vs `irama_sinus_bradikardia` 2 puncak; `irama_fa` tanpa gelombang P + jarak denyut tak seragam; `irama_flutter` gigi gergaji (maksima lokal > 15 di atas 0,08, seperti tes gergaji T-306); `irama_vt` 4 puncak + QRS lebar; `irama_blok_av` ada gelombang P tanpa QRS pada denyut tengah; `irama_long_qt` puncak T lebih jauh dari R dibanding `irama_normal`; `polaIrama('vt') === 'irama_vt'`; `polaIrama('tak_ada') === 'irama_normal'`.
- [ ] **Step 2: Jalankan tes, pastikan gagal** — `npx vitest run src/sim/__tests__/polaStrip.test.ts`. Ekspektasi: FAIL.
- [ ] **Step 3: Implementasi 12 pola + `polaIrama`** — di `polaStrip.ts`; semua pola adalah **ilustrasi pola edukasi** (pendekatan visual mengikuti rencana Fase 5 `il_ekg_<irama>`); 6 pola lama + 10 pola Task 2 tidak berubah (tes lama tetap hijau).
- [ ] **Step 4: Jalankan tes, pastikan lulus** — perintah Step 2. Ekspektasi: PASS.
- [ ] **Step 5: Tulis tes UI gagal (Jest)** — `StripEkgAnimasi.test.tsx` (tambah): prop `pola="irama_fa"` ⇒ path berbeda dari `pola="teratur"`; `reduceMotion` dipaksa ⇒ `end` = 1 (statis). `LayarHasil.test.tsx` (tambah): hasil G01 menampilkan strip hero `strip-animasi` + teks `HASIL_ILUSTRASI_POLA` ("Ilustrasi pola, bukan EKG pasien."); menekan baris top-3 `atrial_flutter` membuka strip + `saran` seed-nya; top-1 terbuka default; detail riwayat (`hasilAwal`) tetap menampilkan strip hero dari hasil tersimpan.
- [ ] **Step 6: Implementasi UI** — `StripEkgAnimasi` mendapat prop `pola?: PolaStrip` (default `'teratur'`); `LayarHasil`: hero top-1 memakai `StripEkgAnimasi pola={polaIrama(teratas.id)}` + label ilustrasi pola; tiap baris ProbBar top-3 jadi Pressable (`accessibilityLabel` `hasil-irama:<id>`, state buka lokal `useState<string | null>` default id top-1); baris terbuka menampilkan strip + saran seed + tombol ke `/kenapa`. Kartu Saran (T-307) + tombol lain tidak berubah.
- [ ] **Step 7: Verifikasi penuh** — `npm run typecheck && npm run lint && npm run cek:kelas && npm test`. Ekspektasi: hijau.
- [ ] **Step 8: Commit** — `git commit -m "T-310: Hasil visual interaktif"` (file-file di atas + PROGRESS.md dicentang dulu).

---

### Task 4: T-311 — Kenapa: cerita lengkap

**Files:**
- Create: `src/content/penjelasanIrama.ts`
- Create: `src/engine/cerita.ts`
- Create: `src/engine/__tests__/cerita.test.ts`
- Modify: `src/ui/components/LayarKenapa.tsx`, `src/ui/__tests__/LayarKenapa.test.tsx`, `src/content/strings.ts`

**Interfaces:**
- Consumes: `KB` (hipotesis: `nama`, `saran`, `keparahan`, `acuan`); `pendorong(hasil, kb, topId, lawanId)` (sudah ada); `saranUntuk(kb, deteksi)` (sudah ada — dipakai untuk bagian "Apa artinya", JANGAN duplikasi pemetaan tingkat).
- Produces: `ceritaHasil(kb: BasisPengetahuan, deteksi: HasilDeteksi): CeritaHasil` dengan `CeritaHasil = { judulUtama: string; kalimatPendorong: { variabelId: string; kalimat: string }[]; kalimatPelemah: { variabelId: string; kalimat: string }[]; artiJudul: string; artiIsi: string; tentang: { judul: string; isi: string; acuan: string[] }; hidupSehat: { teks: string; sumberId: string }[] }`. `PENJELASAN_IRAMA: Record<string, { apa: string; acuan: string[] }>` di `src/content/penjelasanIrama.ts` — 12 entri; `apa` ≤ 2 kalimat dari acuan yang dikutip; `acuan` HARUS sama persis dengan `KB.hipotesis[].acuan` (untuk `normal`: `[]` — `apa`-nya hanya parafrasa `saran` seed, tanpa klaim guideline).

**Spec:** design doc bagian T-311.

- [ ] **Step 1: Tulis tes gagal (Vitest)** — `cerita.test.ts`: (a) G01 ⇒ `judulUtama` menyebut "Fibrilasi Atrium" + "81,9%"; `kalimatPendorong[0]` menyebut ritme + "Fibrilasi Atrium" + kata "menaikkan"/"sangat menaikkan"; `kalimatPelemah` tidak kosong bila ada rasio < 1; (b) `tentang.acuan` untuk tiap hipotesis SAMA PERSIS dengan seed (`normal` ⇒ `[]`); (c) `hidupSehat` selalu memuat "Jaga pola hidup sehat." bersumber `normal`, dan tiap item adalah kalimat dari `saran` seed suatu hipotesis (bukan karangan); (d) pindai output G01 + G07 + bukti kosong terhadap 21 nama obat pola T-307 — tidak ada; (e) bukti kosong ⇒ `judulUtama` menyebut "Irama Sinus Normal" + "30%".
- [ ] **Step 2: Jalankan tes, pastikan gagal** — `npx vitest run src/engine/__tests__/cerita.test.ts`. Ekspektasi: FAIL.
- [ ] **Step 3: Implementasi `PENJELASAN_IRAMA` + `ceritaHasil`** — kalimat pendorong dari `pendorong()`: rasio ≥ 2 ⇒ "sangat menaikkan", 1–2 ⇒ "menaikkan"; pelemah: rasio ≤ 0,5 ⇒ "sangat menurunkan", < 1 ⇒ "menurunkan" (template di `strings.ts`: `CERITA_*`); `artiJudul`/`artiIsi` dari `saranUntuk()`; `tentang` dari `PENJELASAN_IRAMA[top1]`; `hidupSehat` dari kalimat `saran` seed yang mengandung "pola hidup sehat" / "kafein" / "stres" / "istirahat" / "cairan" / "pemicu" + selalu "Jaga pola hidup sehat." (sumber `normal`).
- [ ] **Step 4: Jalankan tes, pastikan lulus** — perintah Step 2. Ekspektasi: PASS.
- [ ] **Step 5: Tulis tes UI gagal (Jest)** — `LayarKenapa.test.tsx` (tambah): seksi "Cerita hasilnya" tampil DI ATAS seksi rumus (urutan DOM: cerita sebelum rumus); memuat judulUtama + 2 kalimat pendorong + tentang + hidup sehat; 5 seksi hitungan lama tetap tampil (tes lama tidak diubah); hasil G07 ⇒ bagian arti menyebut IGD/119.
- [ ] **Step 6: Implementasi UI** — `LayarKenapa`: seksi baru "Cerita hasilnya" di atas 5 seksi hitungan (judulUtama, daftar kalimatPendorong, daftar kalimatPelemah, arti, kartu tentang + label acuan yang di-resolve via `KB.acuan`, daftar hidupSehat); seksi hitungan TIDAK diubah.
- [ ] **Step 7: Verifikasi penuh** — `npm run typecheck && npm run lint && npm run cek:kelas && npm test`. Ekspektasi: hijau.
- [ ] **Step 8: Commit** — `git commit -m "T-311: Kenapa cerita lengkap"` (file-file di atas + PROGRESS.md dicentang dulu).

---

### Task 5: T-312 — What-if diperdetail

**Files:**
- Modify: `src/engine/whatif.ts` (+narasi, +`palingBerpengaruh`), `src/engine/__tests__/whatif.test.ts`
- Modify: `src/ui/components/TabelWhatIf.tsx`, `src/ui/__tests__/WhatIf.test.tsx`, `app/whatif.tsx`, `src/content/strings.ts`

**Interfaces:**
- Consumes: `hitungWhatIf(kb, bukti, variabelId): BarisWhatIf[]` (sudah ada); `infer(kb, bukti)` (sudah ada); `POLA_NILAI` (Task 2); `StripEkgMini` (sudah ada).
- Produces: `BarisWhatIf` bertambah field `narasi: string`; `palingBerpengaruh(baris: BarisWhatIf[]): BarisWhatIf | null` — baris dengan |selisihPp| terbesar (seri ⇒ baris pertama; baris kosong ⇒ null). Template narasi di `strings.ts`: `WHATIF_NARASI_BERUBAH` = "Kalau {pertanyaan} jadi {label}, {topBaru} {arah} dari {x}% ke {y}% (selisih {z} pp), karena jawaban ini {menaikkan/menurunkan} {topAwal}." (dipakai bila top-1 berubah; x = posterior top-1 baru pada bukti awal, y = posteriornya pada alternatif); `WHATIF_NARASI_SAMA` = "Kalau {pertanyaan} jadi {label}, {topAwal} tetap di peringkat 1, dari {x}% ke {y}%." (dipakai bila top-1 tidak berubah). `selisihPp > 0` ⇒ "menurunkan" top-1 awal; `< 0` ⇒ "menaikkan"; `= 0` ⇒ "tidak mengubah" (pakai template SAMA dengan y = x bila top-1 tidak berubah).

**Spec:** design doc bagian T-312.

- [ ] **Step 1: Tulis tes gagal (Vitest)** — `whatif.test.ts` (tambah): G01, variabel `ritme`, baris `teratur` ⇒ `narasi` menyebut "Sinus Takikardia" + "Fibrilasi Atrium" + "pp"; baris `bpm:kurang_60` ⇒ narasi template SAMA (top-1 tetap FA) + menyebut "tetap di peringkat 1"; baris "Tidak tahu" pada bukti satu-satunya (`{berdebar: true}`) ⇒ top-3 kembali ke prior (normal 30%) + narasi menyebut "Irama Sinus Normal"; `palingBerpengaruh` untuk G01/`ritme` ⇒ baris `teratur` (flip + selisih terbesar); baris kosong ⇒ null.
- [ ] **Step 2: Jalankan tes, pastikan gagal** — `npx vitest run src/engine/__tests__/whatif.test.ts`. Ekspektasi: FAIL.
- [ ] **Step 3: Implementasi narasi + `palingBerpengaruh`** — di `whatif.ts`; `hitungWhatIf` menghitung `infer` bukti awal sekali untuk top-1 awal + posterior tiap kandidat top-1 baru; format % memakai `formatPersen` / `formatPersenAngka` yang sudah ada (jangan format manual).
- [ ] **Step 4: Jalankan tes, pastikan lulus** — perintah Step 2. Ekspektasi: PASS.
- [ ] **Step 5: Tulis tes UI gagal (Jest)** — `WhatIf.test.tsx` (tambah): tiap baris menampilkan narasi; baris kategori berpola (`ritme:teratur`) menampilkan `strip-mini-teratur`; baris biner tanpa strip; menekan baris membuka perbandingan top-3 sebelum vs sesudah (dua kolom teks); ringkasan di atas tabel menyebut variabel paling berpengaruh; state kosong (`WHATIF_KOSONG`) tidak berubah.
- [ ] **Step 6: Implementasi UI** — `TabelWhatIf` mendapat prop baru `top3Awal: { id: string; posterior: number }[]`; tiap baris jadi Pressable yang bisa dibuka (state lokal `useState<string | null>`, `accessibilityLabel` `whatif-baris:<kunci>` dipertahankan); baris terbuka menampilkan strip mini (hanya bila `POLA_NILAI[`${variabelId}:${nilai}`]` ada) + dua kolom top-3 sebelum/sesudah; `app/whatif.tsx` menghitung `top3Awal` dari `infer(KB, bukti)` + menampilkan ringkasan `WHATIF_RINGKASAN` dari `palingBerpengaruh(baris)`.
- [ ] **Step 7: Verifikasi penuh** — `npm run typecheck && npm run lint && npm run cek:kelas && npm test`. Ekspektasi: hijau.
- [ ] **Step 8: Commit** — `git commit -m "T-312: what-if diperdetail"` (file-file di atas + PROGRESS.md dicentang dulu).

---

### Task 6: Gerbang Fase 3 (ulang, setelah ekstensi)

Setelah T-312: **perbarui** `docs/superpowers/gates/2026-11-25-gerbang-fase-3.md` (masih uncommitted — jangan commit terpisah): tambah 5 commit ekstensi (`git log --oneline main..HEAD`, satu commit per task T-308 s.d. T-312); perintah hijau (typecheck/lint/cek:kelas/test + `expo export --platform android`); E2E HP per butir baru (Tap Nadi visual + cerita; wizard strip semua kategori + ilustrasi gejala; Hasil strip 12 irama + top-3 bisa ditekan; Kenapa cerita; What-if narasi + banding) — jalankan di HP pemilik, laporkan per butir dengan bukti, JANGAN tulis "lulus" untuk butir yang tidak dijalankan; matriks DoD ekstensi; Temuan/risiko; Status tetap **TERBUKA**. Perbarui baris gerbang di PROGRESS.md. Lalu **BERHENTI** menunggu persetujuan pemilik. Jangan merge/tag tanpa persetujuan.

---

## Self-review (cek sebelum eksekusi)

- **Cakupan spec:** T-308→Task 1 (ilustrasi + denyut + strip ketukan + cerita); T-309→Task 2 (6 kategori strip + 6 ilustrasi gejala + adaptif visual); T-310→Task 3 (12 pola irama + top-3 bisa ditekan); T-311→Task 4 (cerita + tentang + hidup sehat); T-312→Task 5 (narasi + strip mini + banding + ringkasan); gerbang ditahan→DEC-55/DEC-56 sudah dicatat + Task 6. Tidak ada yang tercecer. Batas spec dijaga: artikel panjang 12 irama tetap Fase 5 (Task 4 hanya blok ≤ 2 kalimat per irama); biner tetap TriToggle (Task 2 ruling).
- **Konsistensi tipe:** `stripKetukan`/`ceritaTapNadi`/`ceritaHasil`/`palingBerpengaruh` memakai `Bukti`/`HasilDeteksi`/`HasilTapNadi`/`KB` yang sama; `PolaStrip` didefinisikan sekali di `polaStrip.ts` dan dipakai Task 1–3 + Task 5 (via `POLA_NILAI` Task 2); `polaIrama` dipakai Task 3; `saranUntuk`/`pendorong` dipakai ulang Task 4 (tidak diduplikasi).
- **Review Focus:** 5 butir masing-masing punya tes yang dipinkan ke task pemiliknya (Task 1, 5, 4, 1+3, 2).
- **Proporsi:** plan ini merinci keputusan (file, nama, nilai, tes) tanpa menulis badan kode — badan hanya muncul sebagai spesifikasi pola (sifat pembeda yang dites), bukan implementasi.
