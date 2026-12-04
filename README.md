# Kardiologiku

Aplikasi mobile (Expo, React Native, TypeScript) untuk deteksi dini dan edukasi **12 jenis irama jantung** memakai **Teorema Bayes**. Dibangun sebagai tugas mata kuliah **Sistem Berbasis Pengetahuan (SBP)** — Kelompok 4, kelas R7L, Universitas Indraprasta PGRI.

> **Bukan alat diagnosis medis.** Kardiologiku adalah aplikasi edukasi dan skrining awal: hasilnya berupa estimasi kemungkinan, bukan diagnosis pasti. Keluhan berat atau tanda bahaya tetap harus ditangani tenaga medis.

## Daftar isi

- [Status](#status)
- [Cara jalanin dari nol](#cara-jalanin-dari-nol)
- [Alur pengguna](#alur-pengguna)
- [Arsitektur](#arsitektur)
- [Teorema Bayes](#teorema-bayes)
- [Basis pengetahuan](#basis-pengetahuan)
- [Hipotesis (12)](#hipotesis-12)
- [Prior](#prior)
- [Variabel (24)](#variabel-24)
- [Simulasi](#simulasi)
- [Belajar dan gamifikasi](#belajar-dan-gamifikasi)
- [Pengujian](#pengujian)
- [Hasil evaluasi T-601](#hasil-evaluasi-t-601)
- [Peran dan keamanan](#peran-dan-keamanan)
- [Batasan](#batasan)
- [Keputusan penting](#keputusan-penting)
- [Dokumen](#dokumen)
- [Atribusi](#atribusi)
- [Lisensi](#lisensi)

## Status

Fase 0–6 selesai dan sudah di-merge ke `main` (tag `fase-0-selesai` s.d. `fase-6-selesai`, 4 Desember 2026). Scope Fase 6: T-601 evaluasi akurasi + T-604 build dan dokumentasi (deadline 15 Desember 2026 — selesai lebih awal).

- 1241 tes hijau (vitest 647 + jest 594), typecheck + lint + cek-kelas hijau, export Android 26 MB.
- Evaluasi akurasi T-601: top-1 29/30 (96,7%), top-3 30/30 (100,0%) — lihat [Hasil evaluasi T-601](#hasil-evaluasi-t-601).
- APK preview EAS sudah jadi — lihat [APK (EAS build)](#apk-eas-build).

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

**Diagram: Peta navigasi.** Dari splash sampai lima tab utama, lalu ke hasil, simulasi, dan hub belajar:

```mermaid
flowchart TD
  A["Splash"] --> B{"Sudah ada admin?"}
  B -->|Belum| C["Setup Admin"]
  C --> D["Onboarding + disclaimer"]
  B -->|Sudah| E{"Sesi aktif?"}
  E -->|Ya| T
  E -->|Tidak| D
  D --> F["Login / Daftar / Masuk Tamu"]
  F --> T
  subgraph T["Tab utama"]
    T1["Beranda"]
    T2["Simulasi"]
    T3["Deteksi"]
    T4["Edukasi"]
    T5["Profil"]
  end
  T3 --> H["Hasil"]
  H --> K["Kenapa hasilnya begini?"]
  H --> W["Bagaimana kalau?"]
  H --> SD["Simulasi irama hasil"]
  H --> P["Ekspor PDF"]
  T2 --> SD
  T4 --> BH["Hub Belajar"]
  BH --> AR["Daftar artikel"]
  AR --> RD2["Pembaca artikel interaktif"]
  BH --> KZ["Kuis: pilih mode"]
  KZ --> Q["Kuis Pasien Virtual"]
  KZ --> KS["Sesi kuis + ringkasan"]
  BH --> PB["Peta Belajar + lencana"]
  BH --> RF["Referensi: jurnal, berita, mitos, glosarium"]
  H --> RK["Rekomendasi belajar"]
  RK --> RD2
  T1 --> TN["Tap Nadi"]
  T5 --> R["Riwayat"]
  R --> RD["Detail riwayat"]
  T5 --> PK["Mode Pakar"]
  T5 --> AD["Kelola Pengguna"]
```

**Diagram: Alur deteksi.** Wizard, evaluasi red flag, lalu hitung Bayes — red flag dievaluasi dulu dan tampil terpisah dari posterior:

```mermaid
flowchart TD
  S(["Mulai Deteksi"]) --> M{"Pilih mode"}
  M -->|Awam| W1["Denyut"]
  M -->|Lanjutan| W1
  W1 --> W2["Gejala"]
  W2 --> W3["Faktor risiko"]
  W3 --> L{"Mode Lanjutan?"}
  L -->|Ya| W4["Data EKG"]
  L -->|Tidak| CK
  W4 --> CK{"Minimal 1 jawaban?"}
  CK -->|Tidak| ER["Tampilkan: isi minimal satu data"]
  ER --> W1
  CK -->|Ya| RF["Evaluasi red flag"]
  RF --> BY["Hitung Bayes"]
  BY --> HS["Layar Hasil: top 3 + saran + banner"]
  HS --> SV{"Login?"}
  SV -->|Ya| DB[("Simpan riwayat")]
  SV -->|Tamu| MEM["Simpan di memori sesi saja"]
  HS --> X["Kenapa / What-if / Simulasi / PDF"]
```

## Arsitektur

Expo 58 (React Native 0.88, React 19), TypeScript strict, NativeWind v4.2.x (Tailwind v3), Reanimated 4 + Skia, SQLite lokal (`expo-sqlite`) lewat lapisan Repository. Tanpa server, tanpa analitik, tanpa LLM.

**Diagram: Arsitektur aplikasi.** Lapisan presentasi di atas, domain murni di tengah (tanpa React Native — bisa dites di Node), data di bawah:

```mermaid
flowchart TB
  subgraph UI["Presentasi: Expo Router + React Native"]
    SC["Screens"]
    CM["Komponen UI + Tema"]
  end
  subgraph APP["Aplikasi"]
    ST["Store (Zustand)"]
    SV["Services: Auth, Deteksi, Export, PubMed"]
  end
  subgraph DOM["Domain murni (tanpa React Native)"]
    EN["engine: bayes, adaptif, whatif, redflag, tapNadi, kuis"]
    SM["sim: rhythms, beatSchedule, ekgSynth, konduksi"]
  end
  subgraph DATA["Data"]
    RP["Repository (interface)"]
    SQ[("SQLite: expo-sqlite")]
    SS[("SecureStore: sesi")]
    EXT["PubMed E-utilities / feed berita opsional"]
  end
  SC --> ST
  SC --> CM
  ST --> SV
  SV --> EN
  SV --> RP
  RP --> SQ
  SV --> SS
  SV --> EXT
  SC --> SM
```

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
- Dokumen kerja: `docs/AGENTS.md` (proses), `docs/PRD.md` (perilaku/data/algoritma), `docs/DESIGN.md` (tampilan), `docs/PROGRESS.md` (status), `docs/DECISIONS.md` (keputusan DEC-01 s.d. DEC-110). Diagram PRD yang terekspor ke SVG ada di `docs/diagram/` (17 berkas, sumber Mermaid di `docs/diagram/src/`).

## Teorema Bayes

Mesin inferensi (`src/engine/bayes.ts`, fungsi `infer()`) menghitung posterior tiap hipotesis dari bukti yang diisi pengguna:

```
P(H | E) ∝ P(H) · ∏ P(Eⱼ | H)
```

Dibaca: peluang hipotesis H sesudah melihat bukti E sebanding dengan peluang awal H dikali peluang tiap bukti bila H benar. Tanda ∝ (sebanding) berarti: hitung skor tiap hipotesis dengan rumus di atas, lalu bagi tiap skor dengan jumlah semua skor supaya totalnya 1 — itulah normalisasi, dan hasil normalisasi itulah persentase yang tampil di layar.

### Membaca rumus

- **P(H) — prior.** Peluang awal tiap irama sebelum ada bukti. Prior di sini bukan tebakan: angkanya dari `docs/kb-seed.v0.1.json` (lihat [tabel Prior](#prior)) dan jumlah ke-12 prior = 1,0. Contoh: irama normal 0,3 (paling umum), fibrilasi atrium 0,14, Brugada 0,005 (langka). Prior yang kecil bukan berarti mustahil — bukti yang kuat bisa mengangkat hipotesis berprior kecil ke puncak (lihat contoh G08 WPW 98,5% di kasus emas, padahal prior WPW hanya 0,01).
- **P(Eⱼ | H) — likelihood.** Peluang munculnya satu bukti bila hipotesisnya benar. Contoh: P(denyut > 100 | fibrilasi atrium) = 0,60; P(ritme tidak teratur | fibrilasi atrium) = 0,85. Likelihood juga dari seed — bukan dari data pasien dan bukan dari latihan model.
- **E — bukti.** Jawaban pengguna di wizard: 24 variabel (denyut, gejala, risiko, EKG). Bukti yang **tidak diisi dilewati**, bukan dianggap "tidak". Jadi pengguna yang hanya mengisi 3 jawaban tetap mendapat hasil — dari 3 bukti itu saja.
- **P(H | E) — posterior.** Peluang tiap hipotesis sesudah bukti diperhitungkan. Hasil diurutkan dari posterior terbesar; layar menampilkan top 3.

### Kenapa Naive Bayes

Kata "naive" di Naive Bayes artinya satu asumsi penyederhana: tiap bukti dianggap **independen bersyarat** terhadap hipotesis — peluang gabungan bukti dihitung sebagai hasil kali peluang tiap bukti. Di dunia nyata gejala tidak sepenuhnya independen (berdebar dan denyut cepat saling terkait), tapi asumsi ini yang membuat:

1. Basis pengetahuan cukup disimpan sebagai tabel prior + likelihood per variabel (tidak perlu tabel gabungan semua kombinasi bukti — 24 variabel akan butuh tabel raksasa).
2. Perhitungan jadi perkalian sederhana yang bisa dijelaskan baris demi baris (lihat contoh hitung di bawah) — penting untuk aplikasi edukasi.
3. Bukti yang kosong bisa dilewati begitu saja: tidak ada faktor pengali untuk variabel yang tidak diisi.

Harga asumsi ini: posterior bukan peluang klinis sejati, melainkan **estimasi** dari basis pengetahuan berstatus `estimasi`. Itu sebabnya hasil selalu ditulis "kemungkinan" dan bukan "diagnosis", dan ada banner "Data estimasi" selama seed belum tervalidasi pakar.

### Cara kerja infer() langkah demi langkah

Fungsi `infer(kb, bukti)` di `src/engine/bayes.ts` bekerja seperti ini:

1. **Normalisasi prior.** Ke-12 prior dinormalisasi supaya jumlahnya tepat 1 (`normalisasi()`).
2. **Untuk tiap variabel yang diisi**, ambil likelihood-nya (`kemungkinanBukti()`): variabel biner memakai `pYa` (peluang "ya") atau `1 − pYa` (peluang "tidak"); variabel kategori memakai baris `p` pada kolom nilai yang dipilih. Nilai yang tidak valid untuk variabel itu dilewati.
3. **Hitung di ruang log.** Skor dihitung sebagai jumlah logaritma (`log prior + Σ log likelihood`), bukan perkalian langsung — supaya angka yang sangat kecil tidak underflow ke nol. Konstanta `EPS = 1e-6` mencegah `log(0)` bila ada likelihood nol.
4. **Kembalikan ke skor biasa** (`exp`) lalu **normalisasi**: tiap skor dibagi jumlah semua skor (`penyebut`) → posterior.
5. **Urutkan** dari posterior terbesar → `daftar` top 3 tampil di layar Hasil. `langkah` (likelihood tiap bukti) disimpan untuk penjelasan "Kenapa hasilnya begini?".

**Diagram: Sequence inferensi.** Dari jawaban pengguna sampai bar probabilitas live di layar:

```mermaid
sequenceDiagram
  actor U as Pengguna
  participant UI as Wizard UI
  participant ST as Store Deteksi
  participant DS as DeteksiService
  participant EN as Engine Bayes
  participant RF as RedFlag
  participant DB as RiwayatRepository
  U->>UI: jawab pertanyaan
  UI->>ST: setBukti(id, nilai)
  ST->>DS: hitung(bukti)
  DS->>EN: infer(kb, bukti)
  EN-->>DS: HasilInferensi
  DS->>RF: evaluasiRedFlag(kb, bukti, hasil)
  RF-->>DS: daftar RedFlag
  DS-->>ST: hasil + flags
  ST-->>UI: render bar probabilitas live
  U->>UI: Lihat Hasil
  UI->>DS: simpanRiwayat()
  DS->>DB: insert(riwayat)
```

### Kenapa hasilnya begini?

Tombol "Kenapa hasilnya begini?" di layar Hasil memakai fungsi `pendorong()`: untuk hipotesis pemenang vs tiap pesaing, engine menghitung **rasio likelihood** tiap bukti — bukti mana yang paling menguatkan pemenang dibanding pesaingnya. Contoh: pada G01, bukti "ritme tidak teratur" punya P(·|fibrilasi atrium) = 0,85 melawan P(·|svt) = 0,03 — rasio ≈ 28×. Satu baris itu saja sudah menjelaskan kenapa AF menang jauh atas SVT. Fitur "Bagaimana kalau?" (what-if) memakai `infer()` yang sama dengan bukti yang diubah pengguna, supaya terlihat bagaimana satu jawaban mengubah hasil.

### Tanda bahaya bukan Bayes

Tanda bahaya (red flag) **bukan** bagian Bayes: aturan IF-THEN deterministik yang terpisah (PRD §11.2, `src/engine/redflag.ts`). Contoh: nyeri dada + sesak, atau pingsan, langsung menaikkan tingkat `darurat`/`segera` apa pun posterior-nya. Pemisahan ini sengaja: keputusan gawat darurat tidak boleh "kalah voting" oleh posterior.

### Tanpa LLM, bukan machine learning

Bayes di sini adalah mesin inferensi sistem berbasis pengetahuan: prior dan likelihood berasal dari pakar, guideline klinis, dan jurnal — **bukan dari dataset latih**. Tidak ada model yang dilatih, tidak ada bobot yang dipelajari dari data, dan **tanpa LLM di mana pun**. Semua angka di seed bisa dilacak ke sumbernya (lihat [Basis pengetahuan](#basis-pengetahuan)).

### Contoh hitung G01

Bukti: denyut **lebih dari 100**/menit, ritme **tidak teratur**, **berdebar** ya. Skor tiap hipotesis = prior × P(bpm>100|H) × P(tidak teratur|H) × P(berdebar|H); posterior = skor ÷ jumlah skor ke-12 hipotesis (0,069708525).

| id | prior | P(bpm>100\|H) | P(tidak teratur\|H) | P(berdebar\|H) | skor | posterior |
| --- | --- | --- | --- | --- | --- | --- |
| normal | 0.3 | 0.10 | 0.03 | 0.35 | 0.000315 | 0.5 |
| sinus_takikardia | 0.15 | 0.97 | 0.02 | 0.75 | 0.0021825 | 3.1 |
| sinus_bradikardia | 0.07 | 0.01 | 0.03 | 0.15 | 0.00000315 | 0.0 |
| fibrilasi_atrium | 0.14 | 0.60 | 0.85 | 0.80 | 0.05712 | 81.9 |
| atrial_flutter | 0.03 | 0.70 | 0.30 | 0.75 | 0.004725 | 6.8 |
| svt | 0.09 | 0.95 | 0.03 | 0.90 | 0.0023085 | 3.3 |
| pvc | 0.15 | 0.15 | 0.08 | 0.80 | 0.00144 | 2.1 |
| vt | 0.02 | 0.90 | 0.10 | 0.70 | 0.00126 | 1.8 |
| wpw | 0.01 | 0.35 | 0.10 | 0.75 | 0.0002625 | 0.4 |
| long_qt | 0.01 | 0.20 | 0.10 | 0.30 | 0.00006 | 0.1 |
| brugada | 0.005 | 0.15 | 0.15 | 0.15 | 0.000016875 | 0.0 |
| blok_av | 0.025 | 0.03 | 0.10 | 0.20 | 0.000015 | 0.0 |

Normalisasi: fibrilasi_atrium 0,05712 / 0,06971 ≈ **81,9%**, atrial_flutter ≈ 6,8%, svt ≈ 3,3%. Jadi untuk bukti itu engine menjawab fibrilasi_atrium 81,9% — sama dengan yang dihitung `infer()` dan sama dengan kasus emas G01 di PRD Lampiran B. Perhatikan kenapa AF menang telak: hanya AF dan flutter yang punya likelihood tinggi untuk "ritme tidak teratur" (0,85 dan 0,30); SVT dan sinus takikardia hampir selalu teratur (0,03 dan 0,02), jadi buktinya menenggelamkan mereka walau prior SVT lebih kecil dan likelihood denyutnya tinggi. Angka likelihood di atas diambil langsung dari `docs/kb-seed.v0.1.json`; tidak ada angka yang dikarang di README ini.

### Contoh hitung G02

Bukti: denyut **lebih dari 100**/menit, ritme **teratur**, onset **mendadak** ya. Jumlah skor = 0,0899981.

Pemenang G02: **svt 79,5%**.

| peringkat | hipotesis | skor | posterior |
| --- | --- | --- | --- |
| 1 | svt | 0.0715635 | 79.5 |
| 2 | sinus_takikardia | 0.00676575 | 7.5 |
| 3 | vt | 0.00504 | 5.6 |
| 4 | atrial_flutter | 0.0028875 | 3.2 |
| 5 | wpw | 0.002009 | 2.2 |

Kunci kemenangan SVT di sini adalah onset mendadak: P(onset mendadak|svt) = 0,90, jauh di atas sinus takikardia (0,05). Bukti yang sama — denyut cepat + teratur — tanpa onset mendadak akan mengarah ke tempat lain (lihat G04).

### Contoh hitung G04

Bukti: denyut **lebih dari 100**/menit, ritme **teratur**, **kafein/stres** ya. Jumlah skor = 0,12405525.

Pemenang G04: **sinus_takikardia 65,4%**.

| peringkat | hipotesis | skor | posterior |
| --- | --- | --- | --- |
| 1 | sinus_takikardia | 0.081189 | 65.4 |
| 2 | svt | 0.02783025 | 22.4 |
| 3 | normal | 0.00792 | 6.4 |
| 4 | atrial_flutter | 0.00231 | 1.9 |
| 5 | vt | 0.00144 | 1.2 |

### Membaca perbandingan G02 vs G04

G02 dan G04 berbagi dua bukti yang sama (denyut > 100, ritme teratur) dan hanya berbeda di bukti ketiga — tapi pemenangnya berbalik. Inilah Teorema Bayes yang bekerja: satu bukti mengubah seluruh peringkat karena likelihood-nya sangat berbeda antar hipotesis.

| Bukti | P(·\|sinus_takikardia) | P(·\|svt) | Rasio |
| --- | --- | --- | --- |
| onset mendadak = ya | 0.05 | 0.90 | 18× untuk SVT |
| kafein/stres = ya | 0.60 | 0.35 | 1,7× untuk sinus takikardia |

Di G02, onset mendadak mengalikan skor SVT dengan 0,90 tapi skor sinus takikardia hanya dengan 0,05 — selisih 18× itu yang mengangkat SVT ke 79,5%. Di G04, kafein/stres justru menguntungkan sinus takikardia (0,60 vs 0,35), sehingga sinus takikardia menang 65,4% dan SVT tertahan di 22,4%. Pelajaran untuk pengguna wizard: **satu jawaban tambahan bisa membalikkan hasil** — karena itu wizard selalu menampilkan posterior live yang berubah tiap jawaban, dan tombol "Bagaimana kalau?" ada untuk mencoba skenario lain.

### Bayes di luar deteksi

Teorema Bayes dipakai di tiga tempat lain, bukan cuma deteksi:

- **Kuis adaptif (information gain).** Soal berikutnya dipilih dari yang information gain-nya paling besar: gain(v) = H(posterior) − E[H(posterior | v)], dengan H entropi dalam bit (log basis 2). Artinya: soal yang paling mengurangi ketidakpastian tentang penguasaan pengguna. Di wizard deteksi, pertanyaan adaptif memakai rumus yang sama untuk memilih variabel berikutnya; berhenti bila posterior ≥ 0,90, gain maksimum < 0,01, atau tidak ada variabel tersisa.
- **Bayesian Knowledge Tracing (BKT).** Penguasaan tiap topik (pL) diperbarui dengan Bayes setiap jawaban: pL awal 0,20; sesudah jawaban benar/salah, pL dihitung ulang dari peluang tebak (g), slip (s), lalu ditambah transisi belajar (t). Parameter per tipe soal: pilihan ganda (g 0,25; s 0,10; t 0,15), benar/salah (0,50; 0,10; 0,15), urut (0,10; 0,10; 0,15), cocok (0,10; 0,10; 0,15), EKG (0,25; 0,15; 0,15), hitung (0,05; 0,10; 0,15), kasus (0,25; 0,10; 0,15). Contoh terverifikasi dari kode (`src/engine/bkt.ts`): pL 0,20 dengan parameter pilihan ganda → jawaban benar ⇒ pL 0,5526; jawaban salah ⇒ pL 0,1774. Selesai membaca satu artikel: pL' = pL + (1 − pL) × 0,10. pL dijepit ke [0,01; 0,99]. Status: < 0,3 "Mulai", < 0,6 "Belajar", < 0,85 "Hampir", sisanya "Dikuasai".
- **Rekomendasi belajar.** Urutan topik yang disarankan = posterior deteksi × (1 − pL): topik yang kemungkinan besar terkait hasil deteksi pengguna DAN belum dikuasai mendapat prioritas tertinggi (DEC-21).

## Basis pengetahuan

Satu sumber kebenaran: `docs/kb-seed.v0.1.json` (versi `0.1.0`, status **`estimasi`** — belum tervalidasi pakar). 12 hipotesis, 24 variabel. Mengubah isi seed wajib menaikkan kunci versi konten di `src/data/seed.ts` (DEC-66).

### Struktur file kb-seed.json

```json
{
  "versi": "0.1.0",
  "status": "estimasi",
  "catatan": "...",
  "hipotesis": [
    {
      "id": "fibrilasi_atrium",
      "nama": "Fibrilasi Atrium",
      "prior": 0.14,
      "ringkas": "Denyut tidak beraturan, gelombang P tidak jelas",
      "deskripsi": "...",
      "saran": "...",
      "keparahan": "tinggi"
    }
  ],
  "variabel": [
    {
      "id": "bpm",
      "kelompok": "denyut",
      "pertanyaan": "Berapa kira-kira denyut jantung (nadi) per menit?",
      "tipe": "kategori",
      "nilai": [
        { "id": "kurang_60", "label": "Kurang dari 60" },
        { "id": "normal_60_100", "label": "60–100" },
        { "id": "lebih_100", "label": "Lebih dari 100" }
      ],
      "p": [[0.05, 0.85, 0.10], "..."]
    },
    {
      "id": "berdebar",
      "kelompok": "gejala",
      "pertanyaan": "Merasa jantung berdebar?",
      "tipe": "biner",
      "pYa": [0.35, 0.75, 0.15, 0.80, 0.75, 0.90, 0.80, 0.70, 0.75, 0.30, 0.15, 0.20]
    }
  ]
}
```

Cara membaca likelihood di seed:

- **Variabel biner** (`tipe: "biner"`) punya satu larik `pYa` berisi 12 angka — P("ya" | H) untuk ke-12 hipotesis **dalam urutan hipotesis di atas**. P("tidak" | H) = 1 − pYa. Contoh `berdebar`: P(berdebar | svt) = 0,90 (angka ke-6), P(berdebar | sinus_bradikardia) = 0,15 (angka ke-3).
- **Variabel kategori** (`tipe: "kategori"`) punya matriks `p`: 12 baris (satu per hipotesis, urutan yang sama) × N kolom (satu per nilai). Contoh `bpm`: baris fibrilasi_atrium = [0,05; 0,35; 0,60] untuk kurang_60 / normal_60_100 / lebih_100.
- **Sumber angka.** Prior dan likelihood disusun dari guideline klinis (ESC SVT 2019, ESC VA 2015, AF Guideline 2023, Bradycardia Guideline 2018) dan buku teks (Hampton ed. 9, Marriott ed. 12) — statusnya tetap `estimasi` karena belum ada validasi pakar formal atas angka-angka ini. Menambah atau mengubah satu angka berarti mengubah hasil deteksi; karena itu setiap perubahan konten seed wajib menaikkan kunci versi konten (DEC-66) supaya HP yang sudah terinstal menerima seed baru.

Contoh isi likelihood — P(berdebar = ya | H) untuk ke-12 hipotesis:

| hipotesis | P(berdebar\|H) |
| --- | --- |
| normal | 0.35 |
| sinus_takikardia | 0.75 |
| sinus_bradikardia | 0.15 |
| fibrilasi_atrium | 0.80 |
| atrial_flutter | 0.75 |
| svt | 0.90 |
| pvc | 0.80 |
| vt | 0.70 |
| wpw | 0.75 |
| long_qt | 0.30 |
| brugada | 0.15 |
| blok_av | 0.20 |

## Hipotesis (12)

| id | nama | prior | keparahan | ringkas |
| --- | --- | --- | --- | --- |
| normal | Irama Sinus Normal | 0.3 | rendah | Irama teratur 60-100 kali/menit |
| sinus_takikardia | Sinus Takikardia | 0.15 | rendah | Denyut di atas 100/menit, teratur, asal impuls normal |
| sinus_bradikardia | Sinus Bradikardia | 0.07 | sedang | Denyut di bawah 60/menit, teratur |
| fibrilasi_atrium | Fibrilasi Atrium | 0.14 | tinggi | Denyut tidak beraturan, gelombang P tidak jelas |
| atrial_flutter | Atrial Flutter | 0.03 | tinggi | Pola gergaji, sering cepat dan teratur |
| svt | Takikardia Supraventrikular (SVT) | 0.09 | sedang | Sangat cepat, teratur, mulai dan berhenti mendadak |
| pvc | Kontraksi Prematur Ventrikel (PVC) | 0.15 | rendah | Detak ekstra dini, terasa jantung loncat |
| vt | Takikardia Ventrikel (VT) | 0.02 | darurat | Cepat, QRS lebar, bisa mengancam nyawa |
| wpw | Sindrom Wolff-Parkinson-White (WPW) | 0.01 | tinggi | PR pendek dan gelombang delta |
| long_qt | Sindrom Long QT | 0.01 | tinggi | QTc memanjang, risiko pingsan dan aritmia berbahaya |
| brugada | Sindrom Brugada | 0.005 | tinggi | Elevasi ST pola coved di V1-V2 |
| blok_av | Blok Atrioventrikular (Blok AV) | 0.025 | tinggi | Hantaran atrium ke ventrikel terhambat |

Tiap hipotesis di seed juga punya `deskripsi` (penjelasan lengkap) dan `saran` (tindakan umum — tanpa nama obat spesifik, DEC-52). `keparahan` dipakai layar Hasil untuk memilih warna dan urgensi saran — bukan untuk menghitung posterior.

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

## Simulasi

Jantung 3D dibuat **prosedural dari kode** (DEC-17): primitif elipsoid, tube, dan bola — tanpa file GLB dan tanpa aset eksternal. Impuls divisualisasikan sebagai bola yang berjalan mengikuti jadwal konduksi; strip EKG di bawahnya disintesis dari rumus yang sama, sehingga gelombang yang terlihat selalu sinkron dengan irama yang sedang ditampilkan.

**Diagram: Graf konduksi.** Jalur impuls normal, plus jalur tambahan WPW yang melewati nodus AV:

```mermaid
flowchart LR
  SA["Nodus SA"] --> ATR["Atrium (gelombang P)"]
  ATR --> AV["Nodus AV: tahanan 80-120 ms"]
  AV --> HIS["Berkas His"]
  HIS --> BB["Cabang kanan dan kiri"]
  BB --> PUR["Serabut Purkinje"]
  PUR --> VEN["Ventrikel (QRS)"]
  ATR -. "WPW: jalur tambahan (Kent), tanpa tahanan" .-> VEN
```

Cara kerja simulasi:

- **Jadwal detak** (`src/sim/beatSchedule.ts`): tiap irama punya pola interval antar detak — normal teratur, fibrilasi atrium tidak teratur, SVT sangat cepat dan teratur, PVC diselingi detak prematur. Jadwal ini yang menggerakkan bola impuls dan menentukan kapan gelombang muncul.
- **Strip EKG sintetis** (`src/sim/ekgSynth.ts`): gelombang P, kompleks QRS, dan gelombang T digambar dari fungsi matematis per irama (mis. gelombang P hilang pada fibrilasi atrium, pola gergaji pada flutter, QRS lebar pada VT). Bukan rekaman pasien — selalu berlabel "simulasi edukasi, bukan EKG pasien".
- **Irama yang ditampilkan** = hipotesis pemenang dari deteksi terakhir (atau irama yang dipilih manual di tab Simulasi). Jadi setelah deteksi menjawab "fibrilasi atrium 81,9%", pengguna bisa langsung melihat seperti apa irama itu berdetak.
- **Tap Nadi** (Beranda): pengguna mengetuk layar mengikuti denyut nadinya sendiri; aplikasi menghitung laju dari interval ketukan dan memasukkannya sebagai bukti `bpm` ke wizard deteksi.

## Belajar dan gamifikasi

Hub Belajar berisi 16 artikel (14 topik), 70 soal kuis (5 per topik, 7 tipe: pilihan ganda, benar/salah, urut, cocok, EKG, hitung, kasus), mitos & fakta harian, dan peta belajar dengan lencana. Semua data belajar tersimpan lokal; layar membaca dari cache in-memory sehingga tampil praktis tanpa loading (DEC-85).

**Diagram: Gamifikasi.** Dari soal yang dipilih sampai XP, streak, dan lencana tersimpan:

```mermaid
sequenceDiagram
  actor U as Pengguna
  participant UI as Layar Kuis
  participant PS as PemilihSoal
  participant PB as PelacakPenguasaan
  participant GM as Gamifikasi
  participant DB as Repository
  UI->>PS: pilihBerikutnya(mastery, bank, boostDeteksi)
  PS-->>UI: Soal
  U->>UI: jawab lalu Cek
  UI->>PB: perbarui(pL, benar, param)
  PB-->>UI: pL baru
  UI->>GM: hitungXp(jawaban)
  GM-->>UI: XP, streak, lencana baru
  UI->>DB: simpan jawaban, mastery, gamifikasi
  UI-->>U: umpan balik + penjelasan + perubahan pL
```

**Diagram: Model belajar.** Topik, artikel, soal, mastery, dan gamifikasi — serta service yang menggerakkannya:

```mermaid
classDiagram
  class Topik {
    +string id
    +string nama
    +List~string~ hipotesisIds
  }
  class Artikel {
    +string id
    +string judul
    +string topikId
    +List~BlokArtikel~ blok
    +string status
    +int menitBaca
  }
  class BlokArtikel {
    <<abstract>>
    +string tipe
  }
  class Soal {
    +string id
    +string topikId
    +TipeSoal tipe
    +int tingkat
    +string sumberId
  }
  class Mastery {
    +string userId
    +string topikId
    +number pL
    +int jumlahJawab
  }
  class ParameterBKT {
    +number pL0
    +number tebak
    +number slip
    +number belajar
  }
  class PelacakPenguasaan {
    <<service>>
    +peluangBenar(pL, param) number
    +perbarui(pL, benar, param) number
  }
  class PemilihSoal {
    <<service>>
    +gainInformasi(pL, param) number
    +pilihBerikutnya(mastery, bank, boost) Soal
  }
  class RekomendasiBelajar {
    <<service>>
    +susun(posteriorDeteksi, mastery) List~Rekomendasi~
  }
  class Gamifikasi {
    <<service>>
    +hitungXp(kejadian) number
    +level(xp) int
    +perbaruiStreak(state, hari) StreakState
    +cekLencana(state) List~string~
  }
  class ProgresGamifikasi {
    +int xp
    +int streak
    +string hariAktifTerakhir
  }
  Artikel *-- BlokArtikel
  Artikel --> Topik
  Soal --> Topik
  Mastery --> Topik
  PelacakPenguasaan ..> ParameterBKT
  PemilihSoal ..> PelacakPenguasaan
  PemilihSoal ..> Soal
  RekomendasiBelajar ..> Mastery
  Gamifikasi ..> ProgresGamifikasi
```

Aturan XP dan lencana:

- Jawaban kuis benar pertama kali: **+10 XP**; benar saat mengulang soal yang pernah benar: **+4 XP**; salah: **+2 XP**.
- Artikel ditandai selesai (syarat: gulir ≥ 90% dan waktu baca ≥ 50% perkiraan): **+20 XP** + hari aktif + bonus streak.
- Streak dihitung dari hari aktif berturut-turut; lencana (12 buah) dibuka dari kombinasi XP, streak, topik yang dikuasai, dan artikel yang selesai dibaca.
- Penguasaan topik (pL) memakai BKT — rumusnya ada di [Bayes di luar deteksi](#bayes-di-luar-deteksi); soal berikutnya dipilih yang information gain-nya terbesar, dengan dorongan (boost) untuk topik yang terkait hasil deteksi pengguna.

## Pengujian

- **Vitest** — logika murni (engine, sim, data, services, store, content, lib, scripts): 647 tes, termasuk 12 kasus emas PRD Lampiran B yang wajib selalu hijau.
- **Jest + jest-expo** — komponen UI (`src/ui`): 594 tes.
- **T-601** — evaluasi akurasi vs 30 kasus rujukan (di bawah).
- Jaringan yang diizinkan hanya PubMed (jurnal) dan feed berita opsional; sisanya lokal.

Menjalankan evaluasi T-601 sendiri:

```bash
node scripts/evaluasi.ts   # membaca docs/eval/kasus-rujukan.csv → menulis docs/eval/HASIL.md
```

Skrip memakai `infer()` yang sama dengan aplikasi, jadi angka di `HASIL.md` selalu konsisten dengan engine yang dikirim. Kasus rujukan: 12 kasus emas PRD Lampiran B (G01–G12) + 18 kasus literatur (L13–L30) dari guideline ESC/AHA dan buku teks Hampton dan Marriott. Label kasus literatur adalah diagnosis dari sumbernya — tidak diubah supaya angkanya bagus.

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
- **DEC-109** — ikon aplikasi baru: jantung solid merah + garis EKG putih (vektor buatan sendiri, bukan ikon default Expo).
- **DEC-110** — gerbang Fase 6 ditutup 4 Des 2026 (merge ke main + tag `fase-6-selesai`).
- Daftar lengkap: `docs/DECISIONS.md`.

## Dokumen

Semua dokumen proyek bisa dibuka langsung dari sini — tinggal klik:

### Hasil pengujian

- [Hasil evaluasi T-601](docs/eval/HASIL.md) — top-1 29/30, top-3 30/30, lengkap dengan matriks kebingungan dan catatan kasus L26.
- [Kasus rujukan T-601](docs/eval/kasus-rujukan.csv) — 30 kasus (12 emas + 18 literatur) yang dipakai skrip evaluasi.
- [Validasi simulasi (T-409)](docs/SIM-VALIDASI.md) — morfologi EKG hasil sintesis vs PRD §12.3/§12.4 dan standar EKG umum.

### Dokumen kerja

- [PRD](docs/PRD.md) — perilaku, data, algoritma, fase, dan Definition of Done.
- [DESIGN](docs/DESIGN.md) — konsep "Kertas EKG", token, komponen, gerak, dan copy.
- [AGENTS](docs/AGENTS.md) — aturan main dan proses kerja untuk AI coding agent.
- [Basis pengetahuan (kb-seed)](docs/kb-seed.v0.1.json) — prior + likelihood 12 hipotesis dan 24 variabel (versi 0.1.0, status estimasi).
- [PROGRESS](docs/PROGRESS.md) — status tiap task dan gerbang fase.
- [DECISIONS](docs/DECISIONS.md) — keputusan DEC-01 s.d. DEC-110.
- [ATTRIBUTION](docs/ATTRIBUTION.md) — lisensi tiap aset.
- [Indeks dokumen](docs/README.md) — paket dokumen Kardiologiku.

### Diagram

- [docs/diagram/](docs/diagram/) — 17 diagram PRD yang terekspor ke SVG, sumber Mermaid di `docs/diagram/src/`.

### Desain, rencana, dan gerbang Fase 6

- [Design doc Fase 6](docs/superpowers/specs/2026-12-03-fase-6-design.md)
- [Implementation plan Fase 6](docs/superpowers/plans/2026-12-03-fase-6.md)
- [Laporan gerbang](docs/superpowers/gates/) — laporan penutupan gerbang Fase 0–4 (penutupan Fase 5–6 dicatat di PROGRESS.md + DECISIONS.md).

## Atribusi

- Logo dan ilustrasi langkah dibuat AI (Muse) — bukan karya berlisensi pihak ketiga; daftar aset di `docs/ATTRIBUTION.md` (hanya CC0 / Public Domain / CC BY yang boleh dipakai). Ikon aplikasi beda: jantung solid merah + garis EKG putih, vektor buatan sendiri (sumber di `docs/assets/logo/icon-1024.svg`, dibuat `scripts/buat-ikon-app.py`, DEC-109).
- Jantung 3D dan strip EKG dibuat prosedural dari kode — tanpa aset eksternal.
- Berita kurasi dari WHO, AHA, Mayo Clinic, Cleveland Clinic, dan British Heart Foundation (ringkasan ditulis sendiri).
- Sumber basis pengetahuan dan kasus rujukan: 2019 ESC Guidelines for SVT (Brugada dkk.), 2015 ESC Guidelines for VA (Priori dkk.), 2023 ACC/AHA/ACCP/HRS AF Guideline (Joglar dkk.), 2018 ACC/AHA/HRS Bradycardia Guideline (Kusumoto dkk.), Hampton *The ECG Made Easy* ed. 9, Marriott & Wagner *Marriott's Practical Electrocardiography* ed. 12.

## Lisensi

Tugas kuliah — bukan untuk distribusi komersial. Lihat `docs/ATTRIBUTION.md` untuk lisensi tiap aset.
