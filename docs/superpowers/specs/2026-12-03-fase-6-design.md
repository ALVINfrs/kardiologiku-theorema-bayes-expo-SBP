# Fase 6 — Design (T-601 + T-604 saja)

Tanggal: 2026-12-03. Status: menunggu persetujuan Alvin sebelum implementasi.
PRD: `docs/PRD.md` §16 (Fase 6), §17.1 (gerbang). Branch: `fase-6-pengujian` (dari `main`).

## Intent dan kenapa

Fase 5 sudah ketutup (gerbang 3 Des ~21:18 WIB, tag `fase-5-selesai`, 1220 tes
hijau). Fase 6 menutup proyek Kardiologiku sebagai tugas SBP yang bisa
diserahkan dan didemokan ke dosen: bukti mesin Bayes-nya akurat lawan kasus
rujukan literatur (T-601), dan paket penyerahan yang lengkap — README yang
menjelaskan semuanya, diagram buat laporan, dan APK yang bisa di-install
(T-604). Deadline Alvin: **15 Desember 2026**.

## Goals

- T-601: akurasi engine terukur lawan ≥ 30 kasus rujukan bersumber
  (top-1/top-3, confusion matrix, per kelas), dilaporkan apa adanya +
  analisis kesalahan di `docs/eval/HASIL.md`.
- T-604: README super-lengkap (alur, Teorema Bayes, isi kb-seed.json,
  arsitektur, cara jalanin, pengujian, batasan) + diagram Mermaid
  terekspor + `ATTRIBUTION.md` lengkap + APK preview via EAS build
  memakai akun Expo Alvin (bisa di-install dan didemo di HP).
- Gerbang Fase 6 lulus: verifikasi hijau + vonis HP Alvin, lalu merge +
  tag `fase-6-selesai` (hanya atas persetujuan Alvin, seperti Fase 5).

## Non-goals (diputuskan Alvin 3 Des 21:23 WIB)

- T-602 (SUS, ≥ 10 responden): TIDAK — Alvin tidak bisa mengumpulkan
  orang sebelum deadline 15 Des.
- T-603 (QA aksesibilitas + performa, fallback, tes 2 ukuran layar): TIDAK.
- T-605 (adapter server): TIDAK — PRD sendiri bilang opsional, hanya bila
  diminta; app ini memang lokal + offline-first.
- Backlog interaktivitas Beranda: TIDAK — nice-to-have, bukan penghalang nilai.

## Anti-goals

- Fase 6 bukan alasan menambah fitur baru ke app (tidak ada perubahan
  perilaku Fase 0–5; yang berubah hanya evaluasi, dokumen, dan build).
- Bukan klaim akurasi yang tidak didukung data: hasil T-601 dilaporkan apa
  adanya, termasuk bila top-1 rendah; angka KB tetap status `estimasi`,
  tidak boleh "dinaikkan" supaya hasil bagus.
- Bukan build produksi (Play Store): targetnya APK preview buat demo/dosen.

## Constraints

- Deadline 15 Des 2026; KKP Alvin juga jalan paralel (Januari) — scope
  tidak boleh mengembang.
- TypeScript strict; `src/engine/` dan `src/sim/` tanpa impor
  react/react-native/expo-*; skrip evaluasi jalan di Node (tsx), tanpa
  impor RN.
- Angka klinis HANYA dari `docs/kb-seed.v0.1.json` — dilarang mengarang;
  README mengutip prior/likelihood dari seed, bukan dari ingatan.
- Satu task = satu commit, pesan `T-601:` / `T-604:`; `git add` dengan path
  eksplisit; verifikasi tanpa pipe (tangkap exit code langsung);
  `TMPDIR=/home/hatch/workspace/.tmp`.
- EAS build butuh login akun Expo Alvin — langkah itu dikerjakan saat
  Alvin hadir (login via browser/secure entry); tanpa login, build tidak
  bisa jalan.

## Approaches

### T-601: dari mana 30 kasus rujukan

- (a) **Ditulis tangan dari literatur** (DIPILIH): 12 kasus emas Lampiran B
  + minimal 18 kasus baru dari guideline/jurnal/buku teks, tiap baris
  mencantumkan sumber. Paling defensif buat dosen: tiap kasus bisa
  dilacak ke sumbernya.
- (b) Turunan/variasi 12 kasus emas (DITOLAK): bukan kasus literatur
  independen — menggelembungkan akurasi secara artifisial.
- (c) Dataset ECG publik (DITOLAK): dosen melarang Kaggle; PhysioNet
  adalah kerja skripsi, dan memetakan ECG mentah ke 24 variabel KB
  adalah proyek lain.

Format CSV: kolom `id, sumber, bukti, label`. `bukti` = JSON object dengan
kunci dari 24 variabel KB; `label` = satu dari 12 hipotesis. Skrip menolak
keras (gagal + sebut id kasus) bila kunci bukti tak dikenal atau label di
luar 12 hipotesis — tidak boleh diam-diam dilewati.

### T-601: cara menghitung

Skrip `scripts/evaluasi.ts` (Node + tsx) memakai `infer()` dari
`src/engine` apa adanya — tidak ada logika Bayes kedua. Per kasus:
infer → bandingkan top-1 dan top-3 dengan label → kumpulkan confusion
matrix 12×12 + presisi/recall per kelas. Output `docs/eval/HASIL.md`
berisi angka + analisis kesalahan (kasus mana yang meleset dan kenapa,
menurut bukti yang ada).

### T-604: build

- (a) **EAS preview APK** (DIPILIH — Alvin minta): `eas.json` profil
  `preview` (Android, APK), `projectId` dari akun Expo Alvin.
- (b) Expo Go saja (DITOLAK): Alvin eksplisit minta EAS.
- (c) Build lokal Android (DITOLAK): butuh setup Android SDK di VM,
  lebih berat tanpa manfaat buat demo dosen.

### T-604: README

- (a) **Satu README.md super-lengkap** (DIPILIH — Alvin minta "semuanya
  masukin ke readme"): gambaran, alur pengguna, Teorema Bayes (rumus,
  prior, likelihood, cara `infer` bekerja + contoh hitung), isi
  kb-seed.json (12 hipotesis + tabel prior, 24 variabel, status
  estimasi), arsitektur + struktur folder, cara jalanin (Expo Go + APK),
  pengujian (1220 tes + evaluasi T-601), **hasil evaluasi T-601
  (top-1/top-3 + ringkasan HASIL.md — perintah Alvin 21:28 WIB, biar
  lengkap)**, peran + keamanan + batasan (bukan alat diagnosis, data
  lokal), keputusan penting, atribusi.
- (b) README ringkas + dokumen terpisah (DITOLAK): melawan permintaan
  Alvin.

Angka prior/likelihood di README WAJIB dicek terhadap
`docs/kb-seed.v0.1.json` oleh tes (bukan salin tangan): tes membaca
README dan seed, lalu menegaskan nilai yang dikutip sama.

### T-604: diagram

Diagram Mermaid yang sudah ada di PRD diekspor ke PNG/SVG
(`docs/diagram/`) memakai mermaid-cli (`npx @mermaid-js/mermaid-cli`);
bila tool tidak tersedia, dicatat sebagai langkah manual yang eksplisit,
bukan placeholder. `ATTRIBUTION.md` (sudah ada) diverifikasi lengkap
untuk semua aset pihak ketiga.

## Yang sudah diputuskan (Alvin)

- Scope: T-601 + T-604 saja; T-602/T-603/T-605 + backlog TIDAK.
- README: super-lengkap, semuanya di README.
- Build: EAS, sambung ke akun Expo Alvin.
- Deadline: 15 Desember 2026.
- Eksekusi: inline berurutan (executing-plans), satu commit per task,
  self-review akhir — tanpa subagent review (standing rule).

## Yang diserahkan ke builder (plan)

- Daftar sumber literatur konkret tiap kasus baru T-601 (nama
  guideline/jurnal/buku + pasal/halaman) — plan hanya menetapkan format
  dan validasinya.
- Isi analisis kesalahan di HASIL.md (mengikuti hasil jalan skrip).
- Kalimat final tiap bagian README (mengikuti struktur di atas).

## Builder check (dilakukan sendiri, tanpa subagent — standing rule)

- Apakah 12 kasus emas bisa dipakai langsung sebagai 12 dari 30 baris?
  Ya — format CSV-nya harus memuat bukti tiap kasus emas (variabel +
  nilai) persis seperti di Lampiran B; plan Task 1 menetapkan itu.
- Apakah EAS butuh kartu kredit? Tidak untuk build preview di free tier;
  bila Expo meminta pembayaran, BERHENTI dan tanya Alvin (bukan
  lanjut dengan akun lain).
- Apakah README yang super-panjang merusak "README bisa diikuti dari
  nol" (DoD T-604)? Tidak — struktur di atas menaruh cara jalanin di
  awal bagian setup; penjelasan Bayes/KB sesudahnya. Plan Task 3
  menetapkan urutan itu.
