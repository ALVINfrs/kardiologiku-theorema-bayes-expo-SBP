# Fase 3: Deteksi Pintar Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Membuat deteksi lebih pintar dan lebih hidup: pertanyaan adaptif, what-if, Tap Nadi, tren riwayat, ekspor PDF, wizard visual (gambar + animasi EKG + ketuk-jawab), dan saran tindakan di Hasil.

**Architecture:** Engine murni (Vitest) untuk adaptif / what-if / tap-nadi / saran; komponen UI (Jest + RNTL) untuk wizard, Tap Nadi, tren, dan Hasil; service tipis untuk ekspor PDF (HTML builder murni + print/share). Wizard visual menempel pada langkah kelompok yang sudah ada (stabil di bawah urutan adaptif).

**Tech Stack:** Expo SDK 58, TypeScript strict, NativeWind v4.2.x, Zustand, expo-sqlite, @shopify/react-native-skia 2.14.0, react-native-svg 15.16.0, expo-haptics, expo-print + expo-sharing (baru, T-305).

**Spec:** `docs/PRD.md` §11.3 (adaptif), §11.4 (what-if), §11.5 (tap nadi), §11.7 (PDF), §17.1 (gerbang) + `docs/superpowers/specs/2026-11-25-wizard-visual-design.md` (T-306 + T-307, DISETUJUI pemilik 25 Nov ~16:27 WIB) + `docs/DECISIONS.md` DEC-51/DEC-52/DEC-53.

## Global Constraints

- Satu task = satu siklus (AGENTS §4): baca blok PRD → implementasi → DoD penuh → centang `docs/PROGRESS.md` → commit `T-xxx: ringkasan`. Urut PRD, jangan loncat fase. Akhir fase: Gerbang (§17.1), lalu BERHENTI.
- Perintah wajib hijau tiap task: `npm run typecheck`, `npm run lint`, `npm run cek:kelas`, `npm test` (vitest logika murni + jest UI). 12 kasus emas (T-104) tetap hijau.
- Test split (DEC-32): Vitest hanya logika murni (`engine/knowledge/sim/data/services/store/content/lib`, `globals: true`); Jest + jest-expo untuk `src/ui`. File tes TIDAK BOLEH `import { describe, expect, it } from 'vitest'`. Jest `expect` satu argumen. RNTL v14: `render` async, query di `screen`, pakai `findBy*` setelah render/interaksi. `jest.mock` factory untuk modul ES wajib `__esModule: true` dan TIDAK membaca variabel mock di awal (DEC-40); modul lokal di-spy via `jest.spyOn` pada namespace import (factory `jest.mock` untuk modul lokal TIDAK jalan). `setColorScheme` nativewind di-mock di tes yang menekannya. PBKDF2 tetap 100.000 iterasi (PRD §6.4) — JANGAN diturunkan.
- Token saja (tidak ada hex/magic number di komponen); teks UI dari `src/content/strings.ts`; `accessibilityLabel` + target ≥48dp; hormat `reduceMotion`; `cek:kelas` menolak nama token camelCase dan identifier `pbkdf2Async`/`getRandomBytesAsync` (DEC-44/DEC-47).
- Dilarang mengubah/mengarang angka klinis (DEC-06); 12 hipotesis + 24 variabel tetap; red flag deterministik terpisah dari Bayes; tanpa LLM/Supabase/web/analitik; SQL parameterized; tidak ada library di luar PRD §6.3 tanpa catatan DEC.
- Gambar: 0 gambar berlisensi baru (DEC-22, maks 12 — tidak terpakai); gambar generate dicatat di `docs/ATTRIBUTION.md` (preseden logo hero). Video TIDAK dipakai (DEC-51).
- Eksekusi inline oleh saya, TANPA subagent review (perintah pemilik 25 Nov 09:40 WIB + 16:27 WIB). Satu branch fase: `fase-3-deteksi-pintar` (dari `main`).

## Review Focus

- Adaptif dengan bukti kosong (posterior = prior): gain harus terdefinisi untuk semua variabel, tidak crash, dan memilih satu variabel (bukan null) — tes di T-301.
- What-if pada variabel yang merupakan SATU-SATUNYA bukti: menghapusnya mengembalikan posterior ke prior; tabel tetap tampil dan peringkat berubah tercatat — tes di T-302.
- Tap Nadi dengan < 8 ketukan atau semua interval terbuang (< 250 ms / > 2500 ms): tampil "ketukan belum cukup", BPM TIDAK NaN dan ritme TIDAK terisi — tes di T-303.
- Ekspor PDF saat nama pengguna kosong/tamu: tamu diblokir (role User+); user tanpa nama memakai fallback, bukan crash — tes di T-305.
- Ketuk-jawab `gelombang_p` di mode awam: variabel itu tidak ditanyakan di mode awam, jadi strip-nya TIDAK BOLEH tampil di sana — tes di T-306.

## File Structure

```
src/engine/adaptif.ts          # T-301: gain entropi + pilih variabel berikut
src/engine/whatif.ts           # T-302: hitung ulang infer per nilai alternatif
src/engine/tapNadi.ts          # T-303: analisis deret ketukan -> bpm/ritme
src/engine/saran.ts            # T-307: pemetaan keparahan+red flag -> saran (murni)
src/ui/components/WizardDeteksi.tsx   # T-301 (mode adaptif) + T-306 (visual)
src/ui/components/StripEkgMini.tsx    # T-306: strip mini Skia per pola
src/ui/components/StripEkgAnimasi.tsx # T-306: strip animasi langkah EKG
src/ui/components/TapNadi.tsx         # T-303: tombol ketuk + hitung mundur
src/ui/components/GrafikTren.tsx      # T-304: grafik svg tren riwayat
src/ui/components/LayarHasil.tsx      # T-307: kartu saran tindakan
src/services/export.ts         # T-305: builder HTML PDF + print/share
src/store/deteksi.ts           # T-301: flag adaptif
app/whatif.tsx                 # T-302: ganti placeholder
app/tap-nadi.tsx               # T-303: ganti placeholder
app/riwayat/index.tsx          # T-304: tambah tren
assets/wizard/*.webp           # T-306: 3 ilustrasi generate
```

---

### Task 0: T-201 follow-up — teks loading jujur saat hash (DEC-53)

**Files:**
- Modify: `src/ui/components/SetupAdmin.tsx`, `src/ui/components/Login.tsx`
- Modify: `src/content/strings.ts` (teks baru)
- Test: `src/ui/__tests__/SetupAdmin.test.tsx`, `src/ui/__tests__/Login.test.tsx` (tambah asersi)

**Interfaces:**
- Consumes: status `memuat` yang sudah ada di kedua komponen.
- Produces: teks loading jujur saat PBKDF2 berjalan (dipakai ulang di T-307 bila relevan).

- [ ] **Step 1: Tulis tes gagal** — SetupAdmin/Login saat `memuat`: teks status memuat frasa "Menghitung kunci keamanan" (bukan hanya spinner). Tes: tekan tombol dengan mock service lambat, `findByText` frasa tersebut.
- [ ] **Step 2: Jalankan tes, pastikan gagal** — `npx jest src/ui/__tests__/SetupAdmin.test.tsx src/ui/__tests__/Login.test.tsx`. Ekspektasi: FAIL (teks belum ada).
- [ ] **Step 3: Implementasi** — tambah string kanonik (mis. `AUTH_MEMPROSES_HASH = 'Menghitung kunci keamanan… (10–15 detik di perangkat ini)'`) di `strings.ts`; tampilkan di bawah tombol saat `memuat` di SetupAdmin + Login (mengganti/menambah status proses yang sudah ada). JANGAN ubah iterasi/hash. Log diagnosis DEC-46/DEC-50 dipertahankan (instrumen timing).
- [ ] **Step 4: Verifikasi** — `npm run typecheck && npm run lint && npm run cek:kelas && npx jest src/ui/__tests__/SetupAdmin.test.tsx src/ui/__tests__/Login.test.tsx`. Ekspektasi: hijau.
- [ ] **Step 5: Commit** — `git add src/ui/components/SetupAdmin.tsx src/ui/components/Login.tsx src/content/strings.ts src/ui/__tests__/SetupAdmin.test.tsx src/ui/__tests__/Login.test.tsx docs/PROGRESS.md` lalu `git commit -m "T-201: teks loading jujur saat hash (follow-up DEC-53)"`. Centang PROGRESS.md dulu (catatan 1–2 baris + daftar file).

---

### Task 1: T-301 — Pertanyaan adaptif

**Files:**
- Create: `src/engine/adaptif.ts`
- Create: `src/engine/__tests__/adaptif.test.ts`
- Modify: `src/store/deteksi.ts` (flag `adaptif`)
- Modify: `src/ui/components/WizardDeteksi.tsx` (tombol "Pertanyaan pintar" + mode satu pertanyaan + alasan + "Cukup, lihat hasil")
- Modify: `src/content/strings.ts` (`ADAPTIF_*`)
- Test: `src/ui/__tests__/WizardDeteksi.test.tsx` (tambah kasus adaptif)

**Interfaces:**
- Consumes: `KB` (`src/knowledge/seed.ts`), `infer` + `pendorong` (`src/engine/bayes.ts`), `Bukti`/`HasilDeteksi` (`src/engine/types.ts`).
- Produces: `pilihBerikutnya(kb, bukti, hasil: HasilDeteksi): { variabelId: string | null; alasan: string | null; gain: number }` — dipakai WizardDeteksi mode adaptif.

- [ ] **Step 1: Tulis tes gagal (Vitest)** — `adaptif.test.ts`: (a) gain ≥ 0 untuk tiap variabel belum terjawab; (b) kasus uji: bukti mengarah ke FA vs flutter ⇒ `pilihBerikutnya` memilih `gelombang_p` (variabel paling membedakan); (c) berhenti: posterior teratas ≥ 0,90 ⇒ `variabelId` null; gain maks < 0,01 ⇒ null; tak ada variabel tersisa ⇒ null; (d) seri ⇒ urutan KB; (e) bukti kosong (posterior = prior) ⇒ memilih satu variabel, tidak crash; (f) benchmark: `pilihBerikutnya` dengan KB penuh < 100 ms.
- [ ] **Step 2: Jalankan tes, pastikan gagal** — `npx vitest run src/engine/__tests__/adaptif.test.ts`. Ekspektasi: FAIL (modul belum ada).
- [ ] **Step 3: Implementasi `pilihBerikutnya` di `src/engine/adaptif.ts`** — entropi `H(p) = -Σ p·log2(p)`; untuk tiap variabel belum terjawab (sesuai mode): `P(a) = Σ posterior·P(a|H)`; `posterior'(a)`; `EH(v) = Σ P(a)·H(posterior'(a))`; `gain(v) = H(posterior) − EH(v)`; pilih gain terbesar (seri: urutan KB). H1/H2 di alasan = 2 hipotesis teratas menurut posterior saat ini; alasan memakai template string `ADAPTIF_ALASAN` ("Pertanyaan ini paling membantu membedakan {H1} dan {H2}").
- [ ] **Step 4: Jalankan tes, pastikan lulus** — `npx vitest run src/engine/__tests__/adaptif.test.ts`. Ekspektasi: PASS.
- [ ] **Step 5: Tulis tes UI gagal (Jest)** — WizardDeteksi: tombol "Pertanyaan pintar" ada; menekannya masuk mode adaptif (satu pertanyaan + alasan tampil); "Cukup, lihat hasil" ada dan mengarah ke Hasil. Pakai `findBy*` setelah interaksi; jangan `act()` sinkron di sekitar set store.
- [ ] **Step 6: Implementasi UI** — `useDeteksi` tambah `adaptif: boolean; setAdaptif(b: boolean)`; WizardDeteksi: tombol "Pertanyaan pintar" (string kanonik) mengaktifkan mode adaptif; mode adaptif menampilkan SATU variabel (hasil `pilihBerikutnya`, dihitung ulang tiap jawaban) + alasan + tombol "Cukup, lihat hasil" (selalu tersedia; ke Hasil). Mode adaptif tidak mengubah langkah kelompok (visual T-306 menempel di langkah kelompok, stabil di bawah urutan adaptif).
- [ ] **Step 7: Verifikasi penuh** — `npm run typecheck && npm run lint && npm run cek:kelas && npm test`. Ekspektasi: hijau.
- [ ] **Step 8: Commit** — `git add src/engine/adaptif.ts src/engine/__tests__/adaptif.test.ts src/store/deteksi.ts src/ui/components/WizardDeteksi.tsx src/content/strings.ts src/ui/__tests__/WizardDeteksi.test.tsx docs/PROGRESS.md` lalu `git commit -m "T-301: pertanyaan adaptif (information gain)"`. Centang PROGRESS.md dulu.

---

### Task 2: T-302 — Bagaimana kalau? (what-if)

**Files:**
- Create: `src/engine/whatif.ts`
- Create: `src/engine/__tests__/whatif.test.ts`
- Create: `src/ui/components/TabelWhatIf.tsx`
- Modify: `app/whatif.tsx` (ganti placeholder)
- Modify: `src/content/strings.ts` (`WHATIF_*`)
- Test: `src/ui/__tests__/WhatIf.test.tsx`

**Interfaces:**
- Consumes: `KB`, `infer` (`src/engine/bayes.ts`), `bukti` dari `useDeteksi`.
- Produces: `hitungWhatIf(kb, bukti, variabelId: string): Array<{ nilai: string | null; label: string; top3: Array<{ id: string; posterior: number }>; selisihPp: number; peringkatBerubah: boolean }>` — `nilai: null` berarti "tidak tahu" (hapus bukti).

- [ ] **Step 1: Tulis tes gagal (Vitest)** — `whatif.test.ts`: (a) tiap baris = `infer` manual dengan bukti diubah (nilai alternatif / dihapus) — top 3 sama persis; (b) `selisihPp` = posterior top-1 awal − posterior top-1 baru (dalam pp, tanda benar); (c) `peringkatBerubah` benar saat top-1 berganti; (d) variabel yang merupakan SATU-SATUNYA bukti: menghapusnya ⇒ posterior = prior, tabel tetap tampil; (e) tidak menulis riwayat (spy `RiwayatRepository.simpan` tidak dipanggil — what-if murni menghitung, tanpa service riwayat).
- [ ] **Step 2: Jalankan tes, pastikan gagal** — `npx vitest run src/engine/__tests__/whatif.test.ts`. Ekspektasi: FAIL.
- [ ] **Step 3: Implementasi `hitungWhatIf` di `src/engine/whatif.ts`** — untuk tiap nilai alternatif variabel (termasuk null): salin bukti, ganti/hapus nilai, `infer`, ambil top 3; hitung selisih + peringkat berubah terhadap hasil awal.
- [ ] **Step 4: Jalankan tes, pastikan lulus** — `npx vitest run src/engine/__tests__/whatif.test.ts`. Ekspektasi: PASS.
- [ ] **Step 5: Tulis tes UI gagal (Jest)** — WhatIf: pemilih variabel hanya menampilkan variabel TERJAWAB; tabel menampilkan tiap alternatif + selisih + penanda peringkat berubah; bukti kosong ⇒ state kosong (`WHATIF_KOSONG`); menekan baris tidak menulis riwayat.
- [ ] **Step 6: Implementasi UI** — `app/whatif.tsx`: baca `bukti` dari `useDeteksi`; `TabelWhatIf` menampilkan hasil `hitungWhatIf`; tautan dari Hasil ("Coba bagaimana kalau?") — tambah tombol di `LayarHasil` bila belum ada (string kanonik). JANGAN menulis ke riwayat di alur ini.
- [ ] **Step 7: Verifikasi penuh** — `npm run typecheck && npm run lint && npm run cek:kelas && npm test`. Ekspektasi: hijau.
- [ ] **Step 8: Commit** — `git commit -m "T-302: bagaimana kalau (what-if)"` (file-file di atas + PROGRESS.md dicentang dulu).

---

### Task 3: T-303 — Tap Nadi

**Files:**
- Create: `src/engine/tapNadi.ts`
- Create: `src/engine/__tests__/tapNadi.test.ts`
- Create: `src/ui/components/TapNadi.tsx`
- Create: `src/ui/__tests__/TapNadi.test.tsx`
- Modify: `app/tap-nadi.tsx` (ganti placeholder)
- Modify: `src/content/strings.ts` (string UI bila kurang; `TAP_NADI_NOTE` SUDAH ada — pakai itu)

**Interfaces:**
- Consumes: waktu ketukan (ms, monoton) dari UI; `useDeteksi` (`setBukti`) untuk mengisi hasil.
- Produces: `analisisKetukan(waktuMs: number[]): { bpm: number | null; bpmKategori: 'kurang_60' | 'normal_60_100' | 'lebih_100' | null; ritme: 'teratur' | 'loncat' | 'tidak_teratur' | null; ketukanValid: number }` — `null` bila ketukan belum cukup.

- [ ] **Step 1: Tulis tes gagal (Vitest)** — `tapNadi.test.ts` deret sintetis: (a) teratur (interval rata 800 ms) ⇒ BPM 75, kategori normal_60_100, ritme teratur; (b) loncat (satu pasangan interval pendek < 0,8·RR lalu panjang > 1,2·RR, sisanya CV ≤ 0,10) ⇒ ritme loncat; (c) kacau (interval acak, CV > 0,15) ⇒ ritme tidak_teratur; (d) < 8 ketukan ⇒ bpm null, ritme null; (e) semua interval terbuang (< 250 ms / > 2500 ms) ⇒ bpm null, ritme null, `ketukanValid` 0; (f) ketukan salah tunggal terbuang, hasil tetap benar.
- [ ] **Step 2: Jalankan tes, pastikan gagal** — `npx vitest run src/engine/__tests__/tapNadi.test.ts`. Ekspektasi: FAIL.
- [ ] **Step 3: Implementasi `analisisKetukan` di `src/engine/tapNadi.ts`** — PERSIS PRD §11.5: `interval[k] = t[k+1] − t[k]`; buang < 250 ms atau > 2500 ms; `RR = median(interval)`; `BPM = 60000 / RR`; kategori <60 | 60–100 | >100; `CV = SD/mean`; `loncat` = ada 1–2 interval < 0,8·RR diikuti > 1,2·RR dan sisanya CV ≤ 0,10; ritme teratur bila CV ≤ 0,10; loncat bila pola loncat; tidak_teratur bila CV > 0,15 (setelah hapus pasangan loncat); selain itu null (tidak yakin — JANGAN isi ritme).
- [ ] **Step 4: Jalankan tes, pastikan lulus** — `npx vitest run src/engine/__tests__/tapNadi.test.ts`. Ekspektasi: PASS.
- [ ] **Step 5: Tulis tes UI gagal (Jest)** — TapNadi: tombol ketuk besar; tiap ketukan ⇒ haptic (mock `expo-haptics` + enum `NotificationFeedbackType` di factory); hitung mundur ±15 detik tampil; < 8 ketukan ⇒ pesan "belum cukup" (bukan NaN); hasil ⇒ tombol "Isi ke wizard" mengisi `bpm` + `ritme` di store (bisa diedit setelahnya); `TAP_NADI_NOTE` tampil.
- [ ] **Step 6: Implementasi UI** — `TapNadi.tsx`: tombol ketuk (target besar, ≥48dp), haptic tiap ketukan, hitung mundur ±15 detik, progres jumlah ketukan (min 8), hasil + "Isi ke wizard" (set `bukti.bpm`/`bukti.ritme` via store; nilai tetap bisa diedit di wizard); tampilkan `TAP_NADI_NOTE`. Rute `app/tap-nadi.tsx` memakai komponen ini (tombol Beranda `BERANDA_TAP_NADI` sudah ada).
- [ ] **Step 7: Verifikasi penuh** — `npm run typecheck && npm run lint && npm run cek:kelas && npm test`. Ekspektasi: hijau.
- [ ] **Step 8: Commit** — `git commit -m "T-303: Tap Nadi"` (file-file di atas + PROGRESS.md dicentang dulu).

---

### Task 4: T-304 — Tren riwayat

**Files:**
- Create: `src/ui/components/GrafikTren.tsx`
- Create: `src/ui/__tests__/GrafikTren.test.tsx`
- Modify: `app/riwayat/index.tsx` (tambah tren di atas daftar)
- Modify: `src/content/strings.ts` (`TREN_*`)
- Test: `src/ui/__tests__/Riwayat.test.tsx` (tambah kasus tren)

**Interfaces:**
- Consumes: baris riwayat dari `RiwayatRepository.daftar()` (sudah dimuat layar ini di T-205: `hasil_json` + `dibuat_pada`).
- Produces: `GrafikTren({ baris }: { baris: RiwayatBaris[] })` — grafik + ringkasan teks.

- [ ] **Step 1: Tulis tes gagal (Jest)** — GrafikTren: (a) baris kosong ⇒ state kosong (bukan crash); (b) 3 baris ⇒ polyline tampil + ringkasan teks menyebut hitungan per hipotesis (mis. "Fibrilasi Atrium: 2×"); (c) ringkasan teks tersedia untuk pembaca layar (`accessibilityLabel`/`accessibilityRole`).
- [ ] **Step 2: Jalankan tes, pastikan gagal** — `npx jest src/ui/__tests__/GrafikTren.test.tsx`. Ekspektasi: FAIL.
- [ ] **Step 3: Implementasi `GrafikTren`** — gambar tangan dengan `react-native-svg` (Svg + Polyline + titik; TANPA library chart baru): sumbu-x waktu (`dibuat_pada`), sumbu-y posterior top-1; satu garis per urutan waktu; hitungan per hipotesis di bawah grafik; ringkasan teks aksesibel (kalimat, bukan hanya visual). Data kosong ⇒ state kosong.
- [ ] **Step 4: Jalankan tes, pastikan lulus** — `npx jest src/ui/__tests__/GrafikTren.test.tsx`. Ekspektasi: PASS.
- [ ] **Step 5: Implementasi di layar** — `app/riwayat/index.tsx`: tampilkan `GrafikTren` di atas daftar riwayat (data yang sama, tanpa query baru).
- [ ] **Step 6: Verifikasi penuh** — `npm run typecheck && npm run lint && npm run cek:kelas && npm test`. Ekspektasi: hijau.
- [ ] **Step 7: Commit** — `git commit -m "T-304: tren riwayat"` (file-file di atas + PROGRESS.md dicentang dulu).

---

### Task 5: T-305 — Ekspor PDF

**Files:**
- Install: `expo-print`, `expo-sharing` (`npx expo install expo-print expo-sharing`)
- Create: `src/services/export.ts`
- Create: `src/services/__tests__/export.test.ts` (Vitest: builder + nama file)
- Create: `src/ui/__tests__/EksporPdf.test.tsx` (Jest: tombol + gating role)
- Modify: `src/ui/components/LayarHasil.tsx` (tombol "Ekspor PDF") — atau `app/riwayat/[id].tsx` (pilih satu titik masuk; catat di PROGRESS)
- Modify: `src/content/strings.ts` (`PDF_*`)
- Modify: `docs/DECISIONS.md` (catat instalasi 2 paket PRD §6.3)

**Interfaces:**
- Consumes: `HasilDeteksi` + `bukti` + `pengguna` + `VERSI_KB` + `DISCLAIMER_LONG` (`strings.ts`).
- Produces: `buatHtmlPdf(input): string` (murni, Vitest) + `namaFilePdf(tanggal: Date): string` + `eksporPdf(input): Promise<void>` (print + share).

- [ ] **Step 1: Tulis tes gagal (Vitest)** — `export.test.ts`: (a) HTML memuat SEMUA bagian §11.7: judul, tanggal, nama pengguna, mode, tabel jawaban (pertanyaan → jawaban), top 3 + persentase, tanda bahaya, saran, status data + versi KB, `DISCLAIMER_LONG`, referensi (`hipotesis.acuan` teratas); (b) `namaFilePdf` berformat `kardiologiku-YYYYMMDD-HHmm.pdf`; (c) pengguna tanpa nama ⇒ fallback (bukan crash).
- [ ] **Step 2: Jalankan tes, pastikan gagal** — `npx vitest run src/services/__tests__/export.test.ts`. Ekspektasi: FAIL.
- [ ] **Step 3: Implementasi builder** — `buatHtmlPdf` + `namaFilePdf` di `src/services/export.ts`: HTML dengan token DESIGN (light); loloskan (escape) teks pengguna/jawaban; `eksporPdf` memanggil `Print.printToFileAsync` lalu `Sharing.shareAsync`.
- [ ] **Step 4: Jalankan tes, pastikan lulus** — `npx vitest run src/services/__tests__/export.test.ts`. Ekspektasi: PASS.
- [ ] **Step 5: Tulis tes UI gagal (Jest)** — tombol "Ekspor PDF" ada untuk role User+; tamu TIDAK melihat tombol (gating via `can()` rbac — pola DEC-43); menekan tombol memanggil service (spy namespace).
- [ ] **Step 6: Implementasi UI + gating** — tombol di Hasil/detail riwayat; hanya role User+ (`can(peran, 'eksporPdf')` — matriks rbac sudah ada: user/pakar/admin).
- [ ] **Step 7: Verifikasi penuh** — `npm run typecheck && npm run lint && npm run cek:kelas && npm test` + `npx expo export --platform android`. Ekspektasi: hijau.
- [ ] **Step 8: Commit** — `git commit -m "T-305: ekspor PDF"` (file-file di atas + `package.json` + PROGRESS.md dicentang dulu; catat instalasi di DECISIONS.md).

---

### Task 6: T-306 — Wizard Deteksi Visual

**Files:**
- Create: `src/ui/components/StripEkgMini.tsx` (+ `src/ui/__tests__/StripEkgMini.test.tsx`)
- Create: `src/ui/components/StripEkgAnimasi.tsx` (+ `src/ui/__tests__/StripEkgAnimasi.test.tsx`)
- Create: `assets/wizard/denyut.webp`, `assets/wizard/gejala.webp`, `assets/wizard/risiko.webp` (generate saat task berjalan)
- Modify: `src/ui/components/WizardDeteksi.tsx` (ilustrasi per langkah + strip + ketuk-jawab)
- Modify: `src/content/strings.ts` (`WIZARD_VISUAL_*`)
- Modify: `docs/ATTRIBUTION.md` (3 baris gambar generate)
- Test: `src/ui/__tests__/WizardDeteksi.test.tsx` (tambah kasus visual)

**Interfaces:**
- Consumes: `KB.variabel` (kelompok langkah), `polaStrip` (fungsi murni di bawah), `useDeteksi` (`bukti`, `setBukti`).
- Produces: `polaStrip(pola: 'teratur' | 'loncat' | 'tidak_teratur' | 'normal' | 'tidak_ada' | 'gergaji'): number[]` (nilai-y ternormalisasi, murni, Vitest) + komponen strip Skia.

**Spec:** `docs/superpowers/specs/2026-11-25-wizard-visual-design.md` (DISETUJUI).

- [ ] **Step 1: Tulis tes gagal (Vitest)** — pola strip: (a) `teratur` ⇒ jarak antar puncak seragam; (b) `loncat` ⇒ satu jeda pendek lalu panjang; (c) `tidak_teratur` ⇒ jarak tidak seragam; (d) `gergaji` ⇒ pola gigi gergaji (naik-turun cepat berulang); (e) `tidak_ada` ⇒ garis datar tanpa puncak P; (f) semua pola mengembalikan array tak kosong dalam rentang ternormalisasi.
- [ ] **Step 2: Jalankan tes, pastikan gagal** — `npx vitest run src/ui/__tests__/StripEkgMini.test.ts` (atau lokasi tes pola — letakkan tes pola di `src/sim/__tests__/` bila `polaStrip` tinggal di `src/sim/`; putuskan saat implementasi dan catat di PROGRESS). Ekspektasi: FAIL.
- [ ] **Step 3: Implementasi `polaStrip` + komponen strip** — fungsi murni penghasil titik pola; `StripEkgMini` menggambarnya dengan Skia (path + kisi tipis); `StripEkgAnimasi` = strip berjalan untuk langkah EKG (shared value; reduceMotion ⇒ statis). Ini irisan kecil komponen Skia Fase 4 (T-402) — dipakai ulang di sana, bukan dibangun ulang.
- [ ] **Step 4: Jalankan tes, pastikan lulus** — tes pola + tes komponen. Ekspektasi: PASS.
- [ ] **Step 5: Generate 3 ilustrasi** — generate WebP netral konsisten gaya aplikasi (tanpa teks di gambar): Denyut (orang cek nadi), Gejala (orang pegang dada), Risiko (gaya hidup: kopi/olahraga/stres). Simpan `assets/wizard/*.webp`; catat 3 baris di `docs/ATTRIBUTION.md` (preseden `logo-hero-gen-01`).
- [ ] **Step 6: Tulis tes UI gagal (Jest)** — WizardDeteksi: tiap langkah kelompok menampilkan ilustrasinya (denyut/gejala/risiko) atau strip animasi (ekg); menekan strip `ritme` memilih nilai (`teratur`/`loncat`/`tidak_teratur`); menekan strip `gelombang_p` memilih nilai; strip `gelombang_p` TIDAK tampil di mode awam (variabel ekg tidak ditanyakan di awam); tiap opsi strip disertai label teks + target ≥48dp.
- [ ] **Step 7: Implementasi UI** — WizardDeteksi: header langkah menampilkan ilustrasi (atau strip animasi di langkah EKG); untuk `ritme` dan `gelombang_p`, ganti chip opsi dengan kartu strip (tekan ⇒ `setBukti`); pertanyaan lain tetap kontrol lama. Visual menempel di LANGKAH KELOMPOK — stabil di bawah urutan adaptif T-301 (mode adaptif satu pertanyaan tetap memakai kartu strip bila variabelnya `ritme`/`gelombang_p`).
- [ ] **Step 8: Verifikasi penuh** — `npm run typecheck && npm run lint && npm run cek:kelas && npm test` + `npx expo export --platform android`. Ekspektasi: hijau.
- [ ] **Step 9: Commit** — `git commit -m "T-306: wizard deteksi visual"` (file-file di atas + `assets/wizard/*` + `docs/ATTRIBUTION.md` + PROGRESS.md dicentang dulu; sertakan juga `docs/superpowers/specs/2026-11-25-wizard-visual-design.md` + plan ini bila belum ter-commit).

---

### Task 7: T-307 — Saran tindakan di Hasil

**Files:**
- Create: `src/engine/saran.ts`
- Create: `src/engine/__tests__/saran.test.ts`
- Modify: `src/ui/components/LayarHasil.tsx` (kartu saran)
- Modify: `src/content/strings.ts` (`SARAN_*`)
- Test: `src/ui/__tests__/LayarHasil.test.tsx` (tambah kasus saran)

**Interfaces:**
- Consumes: `HasilDeteksi` (top hipotesis + `keparahan` + red flags) + `pendorong` (`src/engine/bayes.ts:85`, sudah ada — dipakai ulang, JANGAN duplikasi).
- Produces: `saranUntuk(hasil: HasilDeteksi): { tingkat: 'darurat' | 'tinggi' | 'sedang' | 'rendah'; judul: string; isi: string; teleponDarurat: boolean; pengingatObat: string }`.

**Spec:** design doc bagian T-307 (DISETUJUI) + DEC-52.

- [ ] **Step 1: Tulis tes gagal (Vitest)** — `saran.test.ts`: (a) keparahan darurat / red flag darurat ⇒ tingkat darurat + `teleponDarurat` true + isi menyebut IGD/119; (b) tinggi ⇒ dokter jantung segera; (c) sedang ⇒ konsultasi dokter; (d) rendah ⇒ pantau + konsultasi bila menetap; (e) pengingat obat SELALU umum ("sesuai resep dokter") — TIDAK ADA nama/jenis obat di string mana pun (tes memindai output: tidak ada nama obat); (f) ringkas kenapa = 1–2 pendorong teratas dari `pendorong()` (bukan hitungan baru).
- [ ] **Step 2: Jalankan tes, pastikan gagal** — `npx vitest run src/engine/__tests__/saran.test.ts`. Ekspektasi: FAIL.
- [ ] **Step 3: Implementasi `saranUntuk` di `src/engine/saran.ts`** — pemetaan deterministik dari `keparahan` + red flag (tanpa angka klinis baru); peringatan memakai teks kanonik DESIGN §12 (sudah ada di Hasil — dipertahankan, dibuat menonjol).
- [ ] **Step 4: Jalankan tes, pastikan lulus** — `npx vitest run src/engine/__tests__/saran.test.ts`. Ekspektasi: PASS.
- [ ] **Step 5: Tulis tes UI gagal (Jest)** — LayarHasil: kartu saran tampil dengan judul + isi sesuai tingkat; tombol telepon darurat tampil hanya bila `teleponDarurat` (menekan ⇒ `bukaDarurat`, spy namespace seperti T-109); peringatan tampil; tamu tetap melihat saran (saran bukan data tersimpan — tidak ada gating riwayat di sini).
- [ ] **Step 6: Implementasi UI** — `LayarHasil`: kartu saran di bawah hasil (di atas/bersama banner flag); ringkas kenapa (1–2 pendorong) + saran + peringatan. JANGAN ubah perhitungan Bayes/flag.
- [ ] **Step 7: Verifikasi penuh** — `npm run typecheck && npm run lint && npm run cek:kelas && npm test`. Ekspektasi: hijau.
- [ ] **Step 8: Commit** — `git commit -m "T-307: saran tindakan di Hasil"` (file-file di atas + PROGRESS.md dicentang dulu).

---

### Gerbang Fase 3

Setelah T-307: tulis `docs/superpowers/gates/2026-11-25-gerbang-fase-3.md` (template PRD §17.1 — ikuti format gerbang Fase 1/2): 8+ commit terverifikasi (`git log --oneline main..HEAD`, satu commit per task); perintah hijau (typecheck/lint/cek:kelas/test + `expo export --platform android`); E2E HP per butir PRD §17.1 Fase 3 ((4) adaptif, (5) what-if, (6) Tap Nadi, (7) tren, (8) PDF, (9) visual wizard, (11) saran tindakan — jalankan di HP pemilik, laporkan per butir dengan bukti, JANGAN tulis "lulus" untuk butir yang tidak dijalankan); matriks DoD; Temuan/risiko; Status TERBUKA. Lalu **BERHENTI** menunggu persetujuan pemilik. Jangan merge/tag tanpa persetujuan.

---

## Self-review (cek sebelum eksekusi)

- **Cakupan spec:** §11.3→T-301; §11.4→T-302; §11.5→T-303; tren (PRD Fase 3)→T-304; §11.7→T-305; design doc T-306→Task 6; design doc T-307→Task 7; follow-up login DEC-53→Tugas 0. Tidak ada yang tercecer.
- **Konsistensi tipe:** `pilihBerikutnya`/`hitungWhatIf`/`analisisKetukan`/`saranUntuk` memakai `Bukti`/`HasilDeteksi`/`KB` dari `src/engine/types.ts` + `seed.ts` yang sama; nama fungsi sama di semua task yang merujuknya. `polaStrip` didefinisikan sekali di Task 6.
- **Review Focus:** 5 butir di atas masing-masing punya tes yang dipinkan ke task pemiliknya.
- **Proporsi:** plan ini merinci keputusan (file, nama, nilai PRD, tes) tanpa menulis badan kode — badan hanya muncul untuk rumus PRD yang sudah dikutip (§11.3/§11.5) dan itu pun dirujuk, bukan ditulis ulang sebagai kode.
