# Design: Simulasi Jantung 3D + EKG (Fase 4)

- **Status:** DISETUJUI — persetujuan pemilik 25 Nov ~19:58 WIB ("Oke Gass kerjakan").
- **Tanggal:** 2026-11-25
- **Fase:** 4 (T-400 s.d. T-409), branch `fase-4-simulasi`
- **Rujukan:** PRD §12 (spesifikasi simulasi), §13 (tabel layar), Lampiran E
  (jantung 3D), DESIGN §9/§10, DEC-17 (prosedural) + DEC-25 (pengecualian
  GLB mockup), DEC-14 (fallback 2D).
- **Keputusan pemilik (25 Nov ~19:56 WIB):** semua fitur A + B + C ada.
  Paritas mockup web ("sama persis kayak mockup") + tur terpandu.

## 1. Maksud dan alasan

Layar Simulasi adalah tempat pengguna **melihat** apa yang selama ini
hanya dihitung: impuls listrik berjalan dari nodus SA ke ventrikel,
sementara strip EKG tergambar sinkron di bawahnya. Alasan pemilik
(25 Nov 17:54 WIB): "platform edukatif kan harus interaktif supaya
pengguna bisa jelas dan betah." Simulasi harus bikin pengguna paham
**kenapa** EKG-nya berbentuk begitu — bukan sekadar animasi cantik.

Satu jadwal, tiga keluaran (PRD §12.1): `BeatScheduler` menghasilkan
satu `BeatSchedule` yang dibaca EKG synth, model konduksi, dan haptic —
jadi ketiganya **selalu sinkron**.

## 2. Tujuan, bukan-tujuan, anti-tujuan

**Tujuan:**
1. Spike T-400 membuktikan GLB jantung jalan ≥ 30fps di HP pemilik.
2. 12 irama berdetak sinkron (jantung 3D/2D + strip EKG + haptic).
3. Paritas mockup web untuk mode penjelajah (ceklist §5).
4. Tur terpandu per irama — cerita langkah-demi-langkah yang
   menggerakkan animasi (§6).
5. Fallback 2D selalu tersedia + otomatis bila fps rendah (DEC-14).
6. Validasi morfologi EKG + urutan aktivasi ke buku/jurnal (T-409).

**Bukan tujuan:**
- Angka klinis baru. Angka §12.3 adalah ilustrasi edukatif; T-409 hanya
  mencocokkan dan mencatat revisi, tidak mengarang angka.
- Artikel panjang 12 irama — itu tetap Fase 5 (T-511). Tur di sini
  adalah cerita per irama, bukan bab buku.
- Target web, video, LLM, analitik.

**Anti-tujuan (gagal walaupun teknisnya jalan):**
- 3D yang patah-patah (gerbang fps T-400 adalah go/no-go, bukan hiasan).
- Tur yang mengarang penjelasan medis.
- Simulasi yang terlihat seperti EKG pasien asli tanpa label
  "simulasi edukasi, bukan EKG pasien".

## 3. Batasan

- Offline penuh; tanpa library di luar PRD §6.3 (`three` +
  `@react-three/fiber` + `expo-gl` + `expo-asset` sudah di §6.3;
  versi diputuskan di spike T-400).
- DESIGN §15.5 (maks 2 animasi bersamaan di luar simulasi) + DESIGN §8
  (`reduceMotion` dihormati: impuls jadi penanda statis, strip diam).
- AGENTS §7 (medis): tanpa klaim baru tanpa sumber; tanpa nama obat
  spesifik (DEC-52); `SIMULASI_NOTE` selalu tampil.
- Lampiran E: satu loop `useFrame`, tanpa `setState` per frame (T-405).
  **Konflik yang dicatat jujur:** T-405 minta ≤ 12k segitiga total —
  GLB HuBMAP kemungkinan melampaui itu. Spike T-400 mengukur jumlah
  segitiga + fps aktual; bila fps ≥ 30, anggaran segitiga dianggap
  digantikan oleh anggaran fps dan dicatat sebagai DEC di T-400
  (bukan diam-diam diubah di sini).
- **T-400 spike dulu.** Bila gagal ⇒ berhenti dan lapor (perintah
  pemilik 25 Nov); DEC-14 aktif (2D saja), T-405 ditunda.

## 4. Pendekatan yang dipertimbangkan

### A — Pemutar (PRD §12.6)
Pilih irama → jantung berdetak + strip EKG jalan sinkron, kontrol
putar/jeda, kecepatan 0,25x/0,5x/1x, langkah per detak, toggle label
(P, QRS, T, PR, QT), caliper, reset kamera, toggle haptic. Daftar
irama berupa kartu + preview EKG mini; masuk dari Hasil membuka irama
hipotesis teratas. **Trade-off:** paling setia sama PRD, paling ringan,
paling aman buat 30fps — tapi sendirian terasa seperti video player.

### B — Penjelajah (paritas mockup web)
Sama persis seperti mockup: ketuk bagian jantung → kartu info; jalur
konduksi selalu terlihat (tabung emas SA→AV→His→Purkinje, nodus
berdenyut, bola impuls berjalan, tombol "Ikuti impuls"); zoom
(cubit + tombol +/−, batas zoom, "Reset kamera"); mode Realistis /
Konduksi; potongan "Katup & Dinding"; toggle Pembuluh (arteri merah,
vena biru, koroner merah gelap); label ON default dan bisa diketuk.
**Trade-off:** paling interaktif dan paling terbukti disukai pemilik —
tapi paling berat; portingnya bukan salin-tempel (mockup itu web:
`react-three/fiber` DOM + drei OrbitControls; native pakai
`@react-three/fiber/native` + `expo-gl`, gestur via PanResponder
per Lampiran E.6, tanpa OrbitControls).

### C — Tur terpandu (baru)
Per irama, cerita langkah-demi-langkah yang **menggerakkan** animasi:
tur menjeda jadwal di tiap langkah, menyorot nodus/gelombang yang
sedang dibahas, lalu lanjut. Contoh AF: "atrium bergetar → nodus AV
meneruskan tak teratur → QRS tak beraturan" sambil impuls dan EKG
menunjukkan tiap langkah. Rumahnya adalah panel "Apa yang terjadi?"
(PRD §12.6). **Trade-off:** paling edukatif — tapi kontennya yang
paling panjang; tiap kalimat harus tertelusur ke seed/acuan (§6).

### Yang dipilih pemilik: A + B + C
Pemutar sebagai fondasi (tulang punggung PRD), penjelajah sebagai cara
utama berinteraksi (paritas mockup), tur sebagai lapisan cerita di
atasnya. Yang dicoret: 2D-saja sejak awal (dicoret — pemilik mau 3D-nya;
2D tetap jadi fallback), jantung prosedural dari nol (dicoret — DEC-25
pakai GLB mockup).

## 5. Paritas mockup web (ceklist B)

Aset: GLB diunduh ulang dari manifest resmi HuBMAP ke `assets/heart3d/`
(DEC-25) — `heart.glb` (jantung female v1.3, CC BY 4.0, 14 mesh) +
`blood-vasculature.glb` (1,6 MB, 28 mesh); `glb` masuk `assetExts`
Metro; muat via `expo-asset` + GLTFLoader; atribusi di
`docs/ATTRIBUTION.md`. Jantung pahatan mockup tetap jadi fallback bila
GLB gagal muat. Jalur konduksi tetap overlay prosedural dari
`heartGeometry.ts` (Lampiran E.2-E.3) — tidak ada model anatomi yang
mengandung jalur konduksi sebagai geometri asli (SA/AV/His/Purkinje
adalah struktur listrik mikroskopis).

Fitur yang dibawa dari mockup (satu-satu, diuji di HP pemilik):
1. Ketuk bagian jantung → kartu info (marker emas + label tersorot).
2. Jalur listrik selalu terlihat, default ON (bisa dimatikan).
3. Bola impuls berjalan + tombol "Ikuti impuls" (kamera mengikuti).
4. Zoom: cubit, tombol +/− 48px, batas, "Reset kamera".
5. Mode Realistis / Konduksi.
6. Potongan "Katup & Dinding".
7. Toggle Pembuluh, default ON.
8. Label ON default, bisa diketuk → kartu info.
9. Simulasi 12 irama dengan strip EKG.
10. Strip EKG Skia dari Fase 3 dipakai ulang (T-306/T-310) —
    `StripEkgAnimasi`/`StripEkgMini` + `polaStrip`; EkgStrip T-402
    adalah synth asli (§12.4, Gaussian per detak dari jadwal), bukan
    pola ilustrasi — keduanya hidup berdampingan: synth untuk pemutar,
    pola untuk preview mini/kartu.

## 6. Tur terpandu (C) — aturan konten

- Sumber kalimat **hanya**: `saran` + `keparahan` seed, 10 acuan seed,
  dan PRD §12.5 (mode khusus) — pola yang sama dengan cerita T-311.
  Tanpa klaim medis baru, tanpa nama obat spesifik.
- Tiap langkah tur = satu event/segmen jadwal (mis. `SA_FIRE`,
  `AV_ENTER`, `VENT_START`, `BLOCKED`): jadwal dijeda, nodus/gelombang
  terkait disorot, kalimat ditampilkan; tombol lanjut → langkah berikut.
- 12 tur (satu per irama); tur normal adalah tur default.
- Tur tidak mengubah jadwal/mesin — ia hanya memutar dan menjeda
  jadwal yang sama (PRD §12.1).

## 7. Yang diputuskan pemilik vs yang diserahkan ke builder

**Diputuskan pemilik:**
- A + B + C, paritas mockup web + tur terpandu.
- GLB mockup dipakai ulang (DEC-25); spike T-400 tetap wajib.
- Bahasa UI Indonesia; offline; tanpa video.

**Diserahkan ke builder (dicatat di plan):**
- Naskah tiap langkah tur (dari seed/acuan — dibawa ke review pemilik
  bila ada kalimat yang meragukan).
- Koreografi kamera "Ikuti impuls" di native.
- Versi `three`/`@react-three/fiber` (diputuskan di spike T-400).
- Pengukuran segitiga + fps aktual di spike.

## 8. Catatan builder check (self-review, tanpa subagent)

Perintah pemilik yang masih berlaku: tanpa review subagent. Dokumen ini
dibaca ulang sebagai builder sebelum diserahkan; temuan:
- **Terjawab dari percakapan/proyek:** paritas mockup (§5) — fitur
  diambil dari mockup yang sudah ada; sumber konten tur (§6) — pola
  T-311; spike go/no-go (§3) — perintah pemilik 25 Nov.
- **Minor (keputusan builder):** urutan eksekusi T-400 dulu, lalu
  T-401/T-402, lalu T-403/T-404, lalu T-405, lalu T-406, lalu T-407,
  lalu T-408, lalu T-409 — mengikuti dependensi PRD.
- **Milik pemilik:** tidak ada yang tertinggal — semua pertanyaan
  yang mengubah bentuk sudah dijawab (A+B+C).

## 9. Ukuran

Proyek (10 task PRD + tur terpandu). Plan ditulis terpisah setelah
dokumen ini disetujui (`docs/superpowers/plans/2026-11-25-fase-4-simulasi.md`).
