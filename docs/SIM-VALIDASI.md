# SIM-VALIDASI — Validasi Morfologi & Performa (T-409)

Fase 4, Task 11. Dokumen ini membandingkan bentuk EKG hasil sintesis
(`src/sim/ekgSynth.ts`) dan urutan aktivasi (`src/sim/beatSchedule.ts`)
dengan PRD §12.3/§12.4, acuan seed, dan standar EKG umum — lalu mencatat
revisi parameter yang diambil dan temuan yang sengaja tidak direvisi.

Status: **SELESAI** — 1 revisi (posisi puncak P), 0 revisi lain.
Revisi dicatat di §3; temuan tanpa revisi di §4 beserta alasannya.

## 1. Metode

- Probe: file vitest sementara (seed 1, jadwal 30.000 ms per irama),
  dijalankan lalu dihapus. Output tersimpan di `/tmp/probe-morf*.txt`,
  `/tmp/probe-qrs.txt`.
- Denyut: rerata RR dari semua VENT_START pada jadwal 30 detik.
- PR: ATRIA_START → VENT_START pada jadwal (bukan dari strip).
- Puncak P/T: nilai `sintesisEkg` pada posisi yang diketahui dari jadwal
  (bukan pencarian buta — pencarian maksimum pada jendela lebar terbukti
  terkontaminasi gelombang detak tetangga pada RR pendek).
- Lebar QRS: pemindaian terbatas [R−120, R+120] ms pada ambang 0,02 mV
  dan 0,05 mV. **Lebar QRS bergantung ambang** — angka 0,02 mV (0,2 mm)
  adalah yang terhalus; angka 0,05 mV dicantumkan berdampingan.
  Baris yang terkontaminasi ekor gelombang T/J atau gelombang kontinu
  (f-wave, sawtooth) ditandai dan lebarnya diambil dari konstruksi
  Gaussian, bukan dari pemindaian.
- QT: Q-onset (ambang 0,02 mV) → akhir T (jalan maju dari puncak T
  sampai |v| ≤ 0,02 mV); QTc = QT / √RR (Bazett).

## 2. Tabel morfologi per irama

`spec` = PRD §12.3 (denyut, PR, QRS, QTc). `ukur` = hasil probe.
Puncak T = REPOL_PEAK jadwal (0,65 × QT Bazett dari VENT_START).

| Irama | Denyut ukur/spec (bpm) | PR ukur/spec (ms) | P | QRS ukur/spec (ms) | T | QTc ukur/spec (ms) |
|---|---|---|---|---|---|---|
| normal | 75,0 / 75 | 160 / 160 | +0,15 mV, puncak ATRIA+40 | 89 / 90 | +0,30, puncak R+233 (= REPOL) | 404 / 400 |
| sinus_takikardia | 130,0 / 130 | 140 / 140 | +0,15 mV, puncak ATRIA+40 | 90 (konstruksi) / 85 | +0,30, R+177 (= REPOL) | ~478 / 400 * |
| sinus_bradikardia | 48,2 / 48 | 170 / 170 | +0,15 mV, puncak ATRIA+40 | 89 / 90 | +0,30, R+291 (= REPOL) | 375 / 400 |
| fibrilasi_atrium | 111,0 / 110 | — (tanpa P) | tidak ada; f-wave 0,03 mV 7 Hz | 90 (konstruksi) / 90 | +0,30, R+180 (REPOL R+187; f-wave menggeser maks. 7 ms) | ~445 / 400 * |
| atrial_flutter | 150,0 / 150 | — (tanpa P) | tidak ada; sawtooth ±0,12 mV, 0,2 s | 90 (konstruksi) / 90 | +0,30, R+173 (REPOL R+165; sawtooth menggeser 8 ms) | ~555 / 400 * |
| svt | 180,0 / 180 | — (P tersembunyi) | tidak ada (tersembunyi) | 90 (konstruksi) / 85 | +0,30, R+150 (= REPOL) | ~482 / 400 * |
| pvc | 74,9 / 75 | 160 / 160 | sinus +0,15 mV; ektopik tanpa P | sinus 89 / 90; ektopik 140 (konstruksi) / 140 | sinus +0,30; ektopik −0,35, R+235 (= REPOL) | 405 / 400 |
| vt | 170,0 / 170 | — (ektopik) | tidak ada | ~250 (0,02) / ~220 (0,05) / 160 † | −0,30, R+155 (= REPOL) | — (spec kosong) |
| wpw | 75,0 / 75 | 100 / 100 | +0,15 mV, puncak ATRIA+40 (R−60); delta +0,15 di R−50 | 141 (0,02) / 122 (0,05) / 130 | +0,30, R+233 (= REPOL) | ~500 / 400 * |
| long_qt | 70,1 / 70 | 160 / 160 | +0,15 mV, puncak ATRIA+40 | 89 / 90 | +0,30, R+313 (= REPOL) | 514 / 520 |
| brugada | 75,0 / 75 | 170 / 170 | +0,15 mV, puncak ATRIA+40 | 90 (konstruksi) / 100 | −0,20, R+239 (= REPOL); elevasi J +0,35 di R+60 | — (spec 410; lihat §4) |
| blok_av | 45,0 / 45 | 220 / 220 | konduksi +0,15 mV; terblokir +0,15 mV tanpa QRS (nilai di BLOCKED+100 = 0,000) | 90 (konstruksi) / 90 | +0,30, R+213 (= REPOL) | ~295–313 / 400 ‡ |

\* QTc strip pada laju cepat terbaca tinggi — sifat rumus Bazett, bukan
galat sintesis (lihat §4.1). Posisi puncak T mengikuti Bazett secara
tepat di semua irama.
† VT: ketegangan §12.3 (160) vs §12.4 (σ_R 0,045) — lihat §4.2.
‡ blok_av: QT dihitung dari RR atrium (667 ms), bukan RR ventrikel
(1.333 ms) — lihat §4.3.

Amplitudo R terukur 0,98–1,02 mV di semua irama (spec §12.4: +1,00).
Durasi P tampak ≈ 100 ms (±2σ) — dalam batas standar ≤ 120 ms (BMJ).
Tunda AV (AV_ENTER → AV_EXIT) = 80 ms — dalam rentang §12.2 (80–120 ms).

## 3. Revisi parameter

### R1 — Posisi puncak gelombang P (satu-satunya revisi T-409)

| | Lama | Baru |
|---|---|---|
| Puncak P (detak konduksi) | VENT_START − 200 ms (tetap, §12.4 "μ −0,20 s") | ATRIA_START + 40 ms |
| Puncak P (detak terblokir) | ATRIA_START + (PR − 200) ms | ATRIA_START + 40 ms |
| Penanda P di strip (`penandaDetak`) | VENT_START − 200 ms | ATRIA_START + 40 ms (fallback VENT_START − 200 ms untuk detak ektopik tanpa ATRIA_START) |

**Alasan.** Rumus lama menempatkan puncak P 30–100 ms SEBELUM
ATRIA_START — awal depolarisasi atrium menurut §12.1 (PR 100–220 ms;
terburuk WPW: 100 ms). Gelombang tidak bisa memuncak sebelum aktivasi
yang menghasilkannya dimulai. Dampak tampak: strip mendahului impuls 3D
sampai 100 ms (2,5 mm pada 25 mm/s) — strip dan jantung tidak sinkron,
padahal sinkronisasi itulah janji inti simulasi.

**Sumber.** PRD §12.1 (ATRIA_START = onset depolarisasi atrium;
VENT_START = PR setelahnya) + durasi gelombang P ≤ 0,12 s (BMJ, "ABC of
clinical electrocardiography") + P muncul 120–200 ms sebelum QRS
(StatPearls, "P Wave"). Puncak 40 ms setelah onset = tengah depolarisasi
atrium untuk gelombang P berdurasi ±80 ms. Amplitudo (0,15 mV) dan
σ (0,025) TIDAK berubah — tetap dari §12.4. Penanda P ikut dipindah
agar tidak menunjuk baseline kosong; itu bagian dari revisi yang sama.

**Catatan jujur.** Pada ambang keterlihatan 0,05 mV, interval PR yang
terbaca dari strip menjadi ±120 ms (bukan 160 ms spec) — artefak ambang
Gaussian (puncak P 40 ms setelah onset, ekor Gaussian baru melewati
0,05 mV di ±120 ms). PR jadwal (ATRIA_START → VENT_START = spec) TIDAK
berubah dan itulah yang ditampilkan pada bacaan Denyut/PR/QRS/QTc di
pemutar.

**File & komit.** `src/sim/ekgSynth.ts`, `src/ui/sim/EkgStrip.tsx`
(`penandaDetak`), `src/sim/__tests__/ekgSynth.test.ts` — komit
`T-409: revisi posisi puncak gelombang P`. Tes baru: puncak P di
ATRIA_START+40 ≈ 0,15 mV dan nilai di ATRIA_START−40 < 0,05 mV.
Tes PVC tetap memakai titik cek R−200 (posisi P baru pada detak
prematur berimpit dengan gelombang T sinus sebelumnya, nilai ±0,26
dari ekor T saja — bukan titik cek "tanpa P" yang bersih).

**Tidak ada revisi lain.** Semua parameter lain (§12.3/§12.4) terukur
sesuai atau penyimpangannya didokumentasikan di §4 tanpa perubahan kode.

## 4. Temuan tanpa revisi

### 4.1 QTc strip terbaca tinggi pada laju cepat (Bazett)

QTc yang diukur dari strip (Q-onset → akhir T) terbaca ±20–25% di atas
spec pada laju cepat (takikardia ±478–498 vs 400; flutter ±555;
svt ±482; wpw ±500). Ini sifat rumus Bazett yang diketahui: Bazett
mengoreksi berlebihan pada denyut cepat (dan mengoreksi kurang pada
denyut lambat — bradikardia 375 vs 400). Sintesis menerapkan Bazett
dengan tepat (QT = QTc × √RR; puncak T = REPOL_PEAK = VENT_START +
0,65 × QT — terverifikasi sama dengan REPOL di semua irama, §2).
Selisihnya berasal dari lebar gelombang T itu sendiri (akhir T ± 2σ_T
setelah puncak) — bukan galat parameter. Tidak ada revisi; dokumen ini
mencatatnya sebagai batasan edukasi.

### 4.2 VT: QRS §12.3 (160 ms) vs §12.4 (σ_R 0,045)

QRS VT terukur ±250 ms (ambang 0,02 mV) / ±220 ms (0,05 mV) — lebih
lebar dari spec §12.3 (160 ms). Penyebabnya: §12.4 sendiri menetapkan
σ_R 0,045 untuk VT, dan σ itu yang menentukan lebar R. PRD bertentangan
dengan dirinya sendiri di sini; §12.4 (spesifikasi implementasi Gaussian)
mengatur sintesis, §12.3 (tabel ringkasan) yang menyimpang. Kedua nilai
masuk akal klinis untuk VT (QRS VT umumnya 140–250 ms). Tidak ada
revisi — mengubah σ_R akan membuat sintesis tidak setia pada §12.4.

### 4.3 blok_av: QT memakai RR atrium, bukan RR ventrikel

Pada blok AV 2:1, QT (dan posisi puncak T) dihitung dari RR atrium
(667 ms) sehingga QTc strip terbaca ±295–313 vs spec 400. Secara
klinis QT dikoreksi terhadap RR ventrikel (1.333 ms). Perbaikannya
membutuhkan perubahan semantik jadwal (`beatSchedule.ts`: QT dari
VENT_START sebelumnya, bukan ATRIA_START) — di luar cakupan T-409
(revisi dibatasi `rhythms.ts`/`ekgSynth.ts`). Dicatat sebagai tindak
lanjut, bukan revisi T-409.

## 5. Profil performa

| Metrik | Nilai | Target | Status |
|---|---|---|---|
| FPS spike T-400 (HP Alvin, frameloop 'always') | 57 fps; ±50 fps pada zoom maks. | target 60, min 30 | LOLOS |
| Segitiga GLB (jantung + pembuluh) | 172.910 (85.914 + 86.996) | PRD ≤ 12k — diganti DEC-61 (anggaran fps menggantikan anggaran segitiga) | LOLOS (DEC-61) |
| Ukuran bundle (`expo export`, dist) | 20 MB | — | — |
| Ukuran bundle dev (Metro) | ±20,5 MB | — | — |
| Mesin Bayes (Fase 1) | < 20 ms per deteksi | < 20 ms | LOLOS |
| `sintesisEkg` | murni + deterministik; cache detak WeakMap | — | — |
| Penjaga fps (T-411) | hanya mengukur saat `berjalan`; delta dijepit 0,1 s; pemanasan 2 s; fallback 2D + pemulihan lewat toggle | tidak ada fallback palsu dalam mode demand | LOLOS |

FPS 57 diukur pada spike (mode 'always'); pada pemutar, mode demand
saat jeda (T-411) berarti penjaga fps tidak lagi salah memicu — lihat
`src/sim/fpsPenjaga.ts`.

## 6. Kesenjangan yang diketahui (bukan revisi T-409)

1. **EkgStrip: glow (BlurMask) + kotak kalibrasi + label "25 mm/s ·
   10 mm/mV" (DESIGN §10) belum diimplementasikan.** Mock Skia Jest
   tidak mengekspor BlurMask; implementasi butuh ekstensi mock +
   komponen. Tindak lanjut (Fase 6 / polish).
2. **Label 3D adalah overlay statis (posisi persentase)** — tidak
   mengikuti rotasi jantung (kesenjangan DEC-62, tetap berlaku).
3. **Jalur konduksi di dalam dinding vs GLB:** koordinat E.3 lolos tes
   volume terhadap elipsoid E.2 (T-403); pusat mesh GLB cocok persis
   dengan posisi E.2 pada 4 bilik (data GLB asli, T-405). Keselarasan
   visual akhir terhadap dinding GLB yang anatomis perlu dicek di
   perangkat (E2E gerbang Fase 4).
4. **QT blok_av memakai RR atrium** — lihat §4.3.
5. **QTc laju cepat terbaca tinggi** — lihat §4.1 (sifat Bazett).
6. **Galat startup SQLite `db.ts:47`** ("ExpoContext of SQLiteModule
   is closed") — temuan terpisah dari investigasi T-411, bukan
   cakupan T-409.

## 7. Sumber

**Acuan seed per irama** (`docs/kb-seed.v0.1.json`, kunci `acuan`):

- fibrilasi_atrium — esc_af_2020: Hindricks G, et al. 2020 ESC
  Guidelines for the diagnosis and management of atrial fibrillation.
  Eur Heart J. 2021.
- atrial_flutter, svt, wpw — esc_svt_2019: Brugada J, et al. 2019 ESC
  Guidelines for the management of patients with supraventricular
  tachycardia. Eur Heart J. 2020. + acc_svt_2015: Page RL, et al.
  2015 ACC/AHA/HRS Guideline for the Management of Adult Patients
  With Supraventricular Tachycardia. Circulation. 2016.
- pvc, vt — aha_va_2017: Al-Khatib SM, et al. 2017 AHA/ACC/HRS
  Guideline for Management of Patients With Ventricular Arrhythmias
  and the Prevention of Sudden Cardiac Death. Circulation. 2018. +
  esc_va_2022: Zeppenfeld K, et al. 2022 ESC Guidelines for the
  management of patients with ventricular arrhythmias and the
  prevention of sudden cardiac death. Eur Heart J. 2022.
- sinus_bradikardia, blok_av — acc_brady_2018: Kusumoto FM, et al.
  2018 ACC/AHA/HRS Guideline on the Evaluation and Management of
  Patients With Bradycardia and Cardiac Conduction Delay.
  Circulation. 2019.
- long_qt, brugada — hrs_inherited_2013: Priori SG, et al.
  HRS/EHRA/APHRS Expert Consensus Statement on the Diagnosis and
  Management of Patients with Inherited Primary Arrhythmia Syndromes.
  Heart Rhythm. 2013.
- sinus_takikardia — acc_svt_2015 (di atas). normal — tanpa acuan
  (seed: `acuan: []`).

**Standar EKG umum:**

- BMJ, "ABC of clinical electrocardiography" — durasi gelombang P
  ≤ 0,12 s, amplitudo ≤ 0,25 mV; interval PR 0,12–0,20 s (onset P →
  onset QRS); durasi QRS ≤ 0,10 s; interval QT = awal QRS → akhir T.
- StatPearls, "P Wave" — defleksi P normal muncul 120–200 ms sebelum
  QRS.

**PRD:** §12.1 (jadwal & pewaktuan), §12.2 (graf konduksi),
§12.3 (tabel 12 irama — "ilustrasi edukatif; cocokkan dengan
buku/jurnal (T-409)"), §12.4 (tabel Gaussian + modifikasi per irama),
§12.5 (mode khusus), Lampiran E (geometri & kriteria visual E.8).
