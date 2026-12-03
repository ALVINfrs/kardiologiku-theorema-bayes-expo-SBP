# Kardiologiku

Aplikasi mobile (Expo, React Native, TypeScript) untuk deteksi dini dan edukasi **12 jenis irama jantung** memakai **Teorema Bayes**. Dibangun sebagai tugas mata kuliah **Sistem Berbasis Pengetahuan (SBP)** — Kelompok 4, kelas R7L, Universitas Indraprasta PGRI.

> **Bukan alat diagnosis medis.** Kardiologiku adalah aplikasi edukasi dan skrining awal: hasilnya berupa estimasi kemungkinan, bukan diagnosis pasti. Keluhan berat atau tanda bahaya tetap harus ditangani tenaga medis.

## Status

Fase 0–5 selesai dan sudah di-merge ke `main` (tag `fase-0-selesai` s.d. `fase-5-selesai`). Saat ini **Fase 6: Pengujian dan finalisasi** (deadline 15 Desember 2026), scope: T-601 evaluasi akurasi + T-604 build dan dokumentasi.

- 1233 tes hijau (vitest 639 + jest 594), typecheck + lint + cek-kelas hijau, export Android 26 MB.
- Evaluasi akurasi T-601: top-1 29/30 (96,7%), top-3 30/30 (100,0%) — lihat [Hasil evaluasi T-601](#hasil-evaluasi-t-601).

## Cara jalanin dari nol

Prasyarat: **Node.js 24**, npm, dan HP Android dengan aplikasi **Expo Go**.

```bash
git clone https://github.com/ALVINfrs/kardiologiku-theorema-bayes-expo-SBP.git
cd kardiologiku-theorema-bayes-expo-SBP
npm install
npm start
```

Lalu pindai kode QR dari terminal dengan Expo Go di HP. Data tersimpan lokal di HP (SQLite) — tidak butuh server dan tidak butuh akun untuk mode tamu.

Perintah yang sering dipakai:

```bash
npm run typecheck   # tsc --noEmit
npm run lint        # expo lint
npm test            # vitest (logika) + jest (komponen UI)
npm run cek:kelas   # pemindai kelas Tailwind terlarang (DESIGN §15.4)
node scripts/evaluasi.ts   # evaluasi akurasi T-601 → docs/eval/HASIL.md
```

### APK (EAS build)

Build preview APK memakai EAS, terhubung ke akun Expo pemilik proyek:

```bash
npx eas build --platform android --profile preview --non-interactive
```

Profil `preview` di `eas.json` menghasilkan APK (`buildType: apk`, `distribution: internal`). Login akun Expo dulu (`npx eas login`) sebelum build; build gratis di tier free — bila Expo meminta pembayaran, berhenti dan tanyakan pemilik.

**Download APK preview (build 79e7eaf0, selesai 4 Des 2026 00:10 WIB, commit 41a3f24):** https://expo.dev/artifacts/eas/2oK-qwGBECcQQms6AowPaXNNP2ZmMNMtnamXs8riiDI.apk — instal langsung di HP Android (tanpa Expo Go). Halaman build: https://expo.dev/accounts/alvinfrss/projects/kardiologiku/builds/79e7eaf0-5bf5-4689-adbc-00d19317a96c

## Alur pengguna

Lima tab: **Beranda, Simulasi, Deteksi, Edukasi, Profil.**

1. **Deteksi** — wizard 3–4 langkah: Denyut (berapa nadi, keteraturan, onset mendadak) → Gejala (berdebar, pusing, sesak, nyeri dada, pingsan, lemas) → Risiko (kafein/stres, pemicu, riwayat, usia, obat, keluarga) → EKG lanjutan (gelombang P, QRS, PR, QTc, ST, delta, P tanpa QRS, detak prematur lebar). Mode Awam melewati langkah EKG; Mode Lanjutan memakai semua 24 variabel.
2. **Hasil** — tiga hipotesis teratas dengan persentase posterior, tombol "Kenapa hasilnya begini?" (pendorong bukti per hipotesis), dan tanda bahaya (red flag) bila ada.
3. **Simulasi** — jantung 3D prosedural (SA → AV → His → Purkinje) dengan strip EKG sintetis yang sinkron dengan irama pemenang. Simulasi selalu berlabel "simulasi edukasi, bukan EKG pasien".
4. **Edukasi** — 14 topik artikel (konduksi, gelombang PQRST, tiap irama), kuis adaptif, mitos & fakta harian, dan jurnal (PubMed). Penguasaan topik dihitung dengan Bayesian Knowledge Tracing; soal dipilih berdasarkan information gain; rekomendasi belajar = posterior deteksi × (1 − pL).
5. **Mode Pakar** — tambah/ubah artikel, berita, dan soal kuis. Peran: tamu < user < pakar < admin.

## Teorema Bayes

Mesin inferensi (`src/engine/bayes.ts`) menghitung posterior tiap hipotesis dari bukti yang diisi pengguna:

```
P(H | E) ∝ P(H) · ∏ P(Eⱼ | H)
```

- `P(H)` = prior tiap irama (lihat [tabel Prior](#prior)).
- `P(Eⱼ | H)` = likelihood tiap bukti untuk hipotesis itu (dari `docs/kb-seed.v0.1.json`).
- Bukti yang **tidak diisi dilewati**, bukan dianggap "tidak".
- Hitungan dilakukan di ruang log (`log-sum-exp`), `EPS = 1e-6`, prior dinormalisasi di awal.
- Hasil diurutkan dari posterior terbesar; layar menampilkan top 3.
- **Tanpa LLM di mana pun.** Bayes di sini adalah mesin inferensi sistem berbasis pengetahuan: prior dan likelihood berasal dari pakar, guideline klinis, dan jurnal — bukan dari dataset latih.
- Tanda bahaya (red flag) **bukan** bagian Bayes: aturan IF-THEN deterministik yang terpisah (PRD §11.2).

### Contoh hitung (kasus emas G01)

Bukti: denyut **lebih dari 100**/menit, ritme **tidak teratur**, **berdebar** ya.

| Hipotesis | Prior P(H) | P(bpm>100\|H) | P(tidak teratur\|H) | P(berdebar\|H) | Skor ∝ |
| --- | --- | --- | --- | --- | --- |
| fibrilasi_atrium | 0.14 | 0.60 | 0.85 | 0.80 | 0.05712 |
| svt | 0.09 | 0.95 | 0.03 | 0.90 | 0.00231 |
| sinus_takikardia | 0.15 | 0.97 | 0.02 | 0.75 | 0.00218 |

Jumlah skor ke-12 hipotesis ≈ 0.06971. Normalisasi:

- fibrilasi_atrium: 0.05712 / 0.06971 ≈ **81,9%**
- atrial_flutter: ≈ 6,8%
- svt: ≈ 3,3%

Jadi untuk bukti itu engine menjawab fibrilasi_atrium 81,9% — sama dengan yang dihitung `infer()` dan sama dengan kasus emas G01 di PRD Lampiran B. Angka likelihood di atas diambil langsung dari `docs/kb-seed.v0.1.json`; tidak ada angka yang dikarang di README ini.

## Basis pengetahuan

Satu sumber kebenaran: `docs/kb-seed.v0.1.json` (versi `0.1.0`, status **`estimasi`** — belum tervalidasi pakar). 12 hipotesis, 24 variabel. Mengubah isi seed wajib menaikkan kunci versi konten di `src/data/seed.ts` (DEC-66).

## Prior

| id | prior |
| --- | --- |
| normal | 0.3 |
| sinus_takikardia | 0.15 |
| sinus_bradikardia | 0.07 |
| fibrilasi_atrium | 0.14 |
| atrial_flutter | 0.03 |
| svt | 0.09 |
| pvc | 0.15 |
| vt | 0.02 |
| wpw | 0.01 |
| long_qt | 0.01 |
| brugada | 0.005 |
| blok_av | 0.025 |

Jumlah prior = 1.0. Nama lengkap dan deskripsi tiap hipotesis ada di seed (`nama`, `ringkas`, `deskripsi`, `saran`, `keparahan`).

## Variabel (24)

| Kelompok | id | Pertanyaan |
| --- | --- | --- |
| denyut | bpm | Berapa kira-kira denyut jantung (nadi) per menit? |
| denyut | ritme | Bagaimana keteraturan denyutnya? |
| denyut | onset_mendadak | Apakah debarannya mulai dan berhenti secara tiba-tiba? |
| gejala | berdebar | Merasa jantung berdebar? |
| gejala | pusing | Pusing atau kepala terasa ringan? |
| gejala | sesak | Sesak napas? |
| gejala | nyeri_dada | Nyeri atau rasa tertekan di dada? |
| gejala | pingsan | Pernah pingsan atau hampir pingsan? |
| gejala | lemas | Mudah lelah atau lemas? |
| risiko | kafein_stres | Banyak minum kafein, atau sedang stres/kurang tidur? |
| risiko | pemicu_emosi_olahraga | Keluhan muncul saat emosi kuat, olahraga, atau suara mengagetkan? |
| risiko | pemicu_demam_tidur | Keluhan muncul saat demam atau saat tidur malam? |
| risiko | riwayat_jantung | Punya riwayat penyakit jantung, hipertensi, atau gagal jantung? |
| risiko | usia_lanjut | Usia 65 tahun atau lebih? |
| risiko | obat_elektrolit | Sedang minum obat tertentu, atau kalium rendah (muntah/diare berkepanjangan)? |
| risiko | riwayat_keluarga | Ada keluarga yang meninggal mendadak di usia muda atau punya kelainan irama jantung? |
| ekg | gelombang_p | Gelombang P pada EKG |
| ekg | qrs | Lebar kompleks QRS |
| ekg | pr | Interval PR |
| ekg | qtc | Interval QTc |
| ekg | st_coved | Ada elevasi ST berpola melengkung (coved) di V1-V2? |
| ekg | delta | Ada gelombang delta (awal QRS melandai)? |
| ekg | p_tanpa_qrs | Ada gelombang P yang tidak diikuti QRS? |
| ekg | detak_prematur_lebar | Ada detak prematur dengan QRS lebar? |

Nilai kategori: `bpm` = kurang_60 / normal_60_100 / lebih_100; `ritme` = teratur / loncat / tidak_teratur; `gelombang_p` = normal / tidak_ada / gergaji; `qrs` = sempit / lebar; `pr` = pendek / normal / panjang; `qtc` = normal / memanjang. Sisanya biner (ya/tidak).

## Arsitektur

Expo 58 (React Native 0.88, React 19), TypeScript strict, NativeWind v4.2.x (Tailwind v3), Reanimated 4 + Skia, SQLite lokal (`expo-sqlite`) lewat lapisan Repository. Tanpa server, tanpa analitik, tanpa LLM.

```
app/            # Expo Router — hanya routing + komposisi layar
src/engine/     # Domain murni: Bayes, adaptif, red flag, tap nadi, kuis
src/sim/        # Simulasi murni: beatSchedule, ekgSynth, konduksi, rhythms
src/data/       # SQLite, migrasi bernomor, repository
src/services/   # auth, deteksi, export pdf, pubmed
src/store/      # Zustand
src/ui/         # theme + komponen (token DESIGN, tanpa hex di komponen)
src/content/    # string kanonik, artikel, glosarium, mitos
src/lib/        # rng ber-seed, format, rbac
docs/           # AGENTS, PRD, DESIGN, kb-seed, PROGRESS, DECISIONS, ATTRIBUTION
scripts/        # cek-kelas.ts, evaluasi.ts (T-601)
```

Aturan yang dijaga tes dan tooling:

- `src/engine/` dan `src/sim/` dilarang mengimpor `react`, `react-native`, atau `expo-*` — fungsi murni, deterministik, bisa dites di Node.
- Angka acak hanya lewat `src/lib/rng.ts` (RNG ber-seed) supaya tes stabil.
- Semua teks UI dari `src/content/strings.ts`; warna/spasi/font hanya dari token (`src/ui/theme.ts` satu-satunya sumber hex — `npm run cek:kelas` memindai `src/` dan `app/` termasuk komentar).
- SQL selalu parameterized; skema berubah hanya lewat migrasi bernomor.
- Dokumen kerja: `docs/AGENTS.md` (proses), `docs/PRD.md` (perilaku/data/algoritma), `docs/DESIGN.md` (tampilan), `docs/PROGRESS.md` (status), `docs/DECISIONS.md` (keputusan DEC-01 s.d. DEC-108). Diagram PRD yang terekspor ke SVG ada di `docs/diagram/` (17 berkas, sumber Mermaid di `docs/diagram/src/`).

## Pengujian

- **Vitest** — logika murni (engine, sim, data, services, store, content, lib, scripts): 639 tes, termasuk 12 kasus emas PRD Lampiran B yang wajib selalu hijau.
- **Jest + jest-expo** — komponen UI (`src/ui`): 594 tes.
- **T-601** — evaluasi akurasi vs 30 kasus rujukan (di bawah).
- Jaringan yang diizinkan hanya PubMed (jurnal) dan feed berita opsional; sisanya lokal.

## Hasil evaluasi T-601

Engine `infer()` diuji terhadap 30 kasus rujukan (`docs/eval/kasus-rujukan.csv`): 12 kasus emas PRD Lampiran B + 18 kasus literatur bersumber (guideline ESC/AHA dan buku teks Hampton dan Marriott). Detail lengkap: `docs/eval/HASIL.md`; skrip: `node scripts/evaluasi.ts`.

- top-1: 29/30 (96,7%)
- top-3: 30/30 (100,0%)

Satu-satunya meleset di top-1: L26 (sinus takikardia + sesak diprediksi SVT; sinus takikardia tetap peringkat ke-2). Kasus itu memang ambigu — denyut di atas 100 yang teratur + sesak bisa SVT bisa sinus takikardia — dan dibiarkan apa adanya, tidak diubah supaya angkanya bulat. Matriks kebingungan selain itu diagonal bersih. Angka ini mengukur engine terhadap kasus rujukan literatur, bukan akurasi diagnosis klinis; basis pengetahuan berstatus `estimasi`.

## Peran dan keamanan

Peran: **tamu < user < pakar < admin**. Peran membatasi tampilan, bukan keamanan server (tidak ada server).

- Kata sandi: PBKDF2-HMAC-SHA256, salt 16 byte, perbandingan constant-time (DEC-82: 25 ribu iterasi + migrasi latar untuk akun lama; login pertama akun lama pasca-update masih bisa 10–15 detik sekali).
- 5 kali gagal login → jeda 30 detik. Sesi di `expo-secure-store`, kedaluwarsa 30 hari.
- Validasi input dengan zod; SQL parameterized.
- Data kesehatan tidak keluar dari perangkat kecuali pengguna sendiri mengekspor PDF.
- Tanpa analitik, tanpa pelacakan.

## Batasan

- Bukan alat diagnosis; hasil adalah estimasi kemungkinan dari basis pengetahuan berstatus `estimasi`.
- Tidak menggantikan EKG 12-lead, pemeriksaan dokter, atau penanganan gawat darurat. Tanda bahaya (mis. nyeri dada + sesak, pingsan, denyut sangat cepat dengan gejala berat) harus segera ke fasilitas kesehatan.
- Kasus rujukan T-601 memakai bukti yang tersedia di 24 variabel KB; gambaran klinis lengkap (gambaran EKG penuh, hasil lab) tidak tercakup.
- Jurnal memakai PubMed (butuh internet); sisanya offline-first. Berita memakai kurasi manual + feed JSON opsional.
- Simulasi jantung 3D dan strip EKG adalah sintetis dari rumus, bukan rekaman pasien.

## Keputusan penting

- **DEC-17** — jantung 3D prosedural dari primitif (elipsoid, tube, bola), tanpa GLB/aset eksternal.
- **DEC-19** — gerak Reanimated 4; strip EKG dan glow memakai Skia.
- **DEC-21** — penguasaan topik = Bayesian Knowledge Tracing; soal adaptif = information gain; rekomendasi = posterior deteksi × (1 − pL).
- **DEC-82** — PBKDF2 100 ribu → 25 ribu iterasi + verifikasi per-hash + migrasi latar (penyimpangan dari PRD §6.4, atas perintah blanket order).
- **DEC-85** — cache belajar in-memory + preload di gerbang; layar membaca dari cache, data lokal tampil praktis tanpa loading.
- **DEC-107** — gerbang Fase 5 ditutup 3 Des 2026 (merge ke main + tag `fase-5-selesai`).
- **DEC-108** — scope Fase 6: hanya T-601 + T-604. T-602 (SUS, tanpa responden), T-603 (QA a11y/performa), T-605 (adapter server), dan backlog Beranda dilewati karena deadline 15 Desember 2026.
- Daftar lengkap: `docs/DECISIONS.md`.

## Atribusi

- Logo dan ilustrasi langkah dibuat AI (Muse) — bukan karya berlisensi pihak ketiga; daftar aset di `docs/ATTRIBUTION.md` (hanya CC0 / Public Domain / CC BY yang boleh dipakai). Ikon aplikasi beda: jantung solid merah + garis EKG putih, vektor buatan sendiri (sumber di `docs/assets/logo/icon-1024.svg`, dibuat `scripts/buat-ikon-app.py`, DEC-109).
- Jantung 3D dan strip EKG dibuat prosedural dari kode — tanpa aset eksternal.
- Berita kurasi dari WHO, AHA, Mayo Clinic, Cleveland Clinic, dan British Heart Foundation (ringkasan ditulis sendiri).
- Sumber basis pengetahuan dan kasus rujukan: 2019 ESC Guidelines for SVT (Brugada dkk.), 2015 ESC Guidelines for VA (Priori dkk.), 2023 ACC/AHA/ACCP/HRS AF Guideline (Joglar dkk.), 2018 ACC/AHA/HRS Bradycardia Guideline (Kusumoto dkk.), Hampton *The ECG Made Easy* ed. 9, Marriott & Wagner *Marriott's Practical Electrocardiography* ed. 12.

## Lisensi

Tugas kuliah — bukan untuk distribusi komersial. Lihat `docs/ATTRIBUTION.md` untuk lisensi tiap aset.
