# Design: Deteksi Super Interaktif (B + C) — Ekstensi Fase 3

**Tanggal:** 2026-11-25 · **Status:** DISETUJUI pemilik 25 Nov 2026 ~18:05 WIB ("Oke Gass kerjakan cuii dengan animasi Dan gambar super lengkap")
**Fase:** Fase 3 (Deteksi pintar), ekstensi — gerbang **DITAHAN** atas perintah pemilik 25 Nov 2026 ~17:54 WIB
**Task baru:** T-308 s.d. T-312 · **Dep:** T-107 (wizard), T-109 (hasil), T-110 (kenapa), T-301 (adaptif), T-302 (what-if), T-303 (Tap Nadi), T-306 (wizard visual), T-307 (saran)

## Intent dan kenapa

Pemilik bilang Fase 3 "semuanya aman" tapi gerbangnya **ditahan dulu**:
tambahan ini dikerjain sekarang, baru merge. Alasannya: Kardiologiku itu
platform edukatif — pengguna harus paham dan betah, bukan cuma lihat angka.
Jadi Deteksi harus super interaktif (gambar / animasi / strip EKG yang
akurat di mana-mana) dan penjelasannya sangat detail: habis Tap Nadi kenapa
penilaiannya begitu, kenapa hasilnya SVT / VT / apa pun itu, hidup sehatnya
gimana, dan di Kenapa bukan cuma rumus Bayes melainkan cerita lengkap
alasan + kenapa. What-if juga diperdetail.

## Yang diputuskan pemilik (25 Nov 2026 ~18:00 WIB)

- **Perpaduan B + C, condong ke C.** B = gambar banyak + penjelasan
  panjang per irama (dari guideline); C = interaktif maksimal, gambar jadi
  jawaban. Pemilik: "lu atur aja bagian mana yang [dipakai], yang penting
  gambar jangan menyesatkan, aturannya seperti B gambar guideline, tapi
  gue mau SE interaktif maksimal."
- Gerbang Fase 3 **DITAHAN** (diusulkan DEC-55) sampai T-308 s.d. T-312
  selesai + E2E HP.

## Yang dicek dulu (temuan recon 25 Nov ~18:00 WIB)

- **Tap Nadi** (`TapNadi.tsx`, T-303): tombol besar + hitung mundur 15
  detik saja, tanpa gambar. Hasil cuma angka bpm + label ritme, tanpa
  cerita kenapa penilaiannya begitu.
- **Kenapa** (`LayarKenapa.tsx`, T-110): 5 bagian hitungan Bayes saja
  (rumus, prior 12 irama, kecocokan bukti, kali + normalisasi, pendorong
  mis. ritme +2,833). Tidak ada cerita bahasa biasa.
- **Seed sangat pendek:** `saran` tiap hipotesis cuma 1–2 kalimat
  (mis. VT: "Kondisi darurat. Segera ke IGD atau hubungi 119/112.").
  Penjelasan "sangat lengkap" per irama **belum ada bahannya** — tidak
  boleh ngarang, harus dari 10 acuan guideline/jurnal di seed.
- **Visual sekarang:** 3 ilustrasi wizard (76–156 KB per file) + strip
  EKG digambar langsung pakai Skia (`src/sim/polaStrip.ts`, baru 6 pola:
  teratur / loncat / tidak_teratur / normal / tidak_ada / gergaji).
  `StripEkgAnimasi` masih hardcode pola 'teratur'.
- **PRD sudah merencanakan bagian ini di Fase 5** (jadi ekstensi ini
  tidak menduplikasi, melainkan menarik irisan awalnya ke Fase 3):
  Lampiran F.5 merencanakan `il_ekg_<irama>` × 12 strip statis dari
  `ekgSynth`, `il_bpm_kategori`, `il_nadi_cara`; T-513 merencanakan kartu
  "Pelajari lebih lanjut" di Hasil Deteksi (§11.10); T-501/T-511
  mewajibkan tiap klaim / soal punya `sumber_id` + penjelasan — soal /
  artikel tanpa sumber dilarang.
- **DESIGN §15.5 (tetap berlaku):** gerak bermakna, singkat, satu momen
  per layar, maks 2 animasi bersamaan di luar simulasi; hormat
  `reduceMotion`. "Super interaktif" di sini artinya banyak titik
  interaksi yang bermakna (ketuk, buka, bandingkan), bukan banyak animasi
  jalan bersamaan.

## Goals / non-goals / anti-goals

- Goal: tiap layar Deteksi (wizard, Tap Nadi, Hasil, Kenapa, What-if)
  punya visual yang nyambung + bisa ditekan/dibuka, dan tiap hasil punya
  cerita lengkap yang bisa dipahami tanpa rumus.
- Non-goal: video (tetap ditolak — harus di-bundle karena offline);
  artikel panjang per irama setebal bab buku (itu Fase 5, T-511, ≥16
  artikel); mengubah alur/mode wizard, 24 variabel, atau mesin Bayes.
- Anti-goal: gambar yang menyesatkan (ilustrasi jadi contoh diagnosis);
  klaim medis baru tanpa sumber; bundle membengkak; animasi dekoratif
  yang jalan bersamaan dan mengganggu.

## Constraints (keras)

- **Medis (AGENTS §7):** tidak ada klaim medis baru tanpa `sumber`
  terverifikasi. Semua teks penjelasan baru berasal dari salah satu:
  (a) angka pendorong / posterior yang dihitung ulang dari seed,
  (b) `saran` + `keparahan` + red flag seed, (c) 10 acuan seed — tiap
  blok "Tentang irama" mencantumkan acuannya. Tanpa nama/jenis obat
  spesifik (DEC-52 — hanya pengingat umum). Disclaimer + banner "Data
  estimasi" tetap tampil. Aplikasi tetap skrining/edukasi, bukan
  diagnosis.
- **Offline + ukuran:** tanpa video, tanpa gambar jaringan. Gambar baru
  semuanya generate (0 gambar berlisensi baru, DEC-22), WebP ≤ 150 KB
  per file, total tambahan ≤ ~1 MB, dicatat di `docs/ATTRIBUTION.md`
  mengikuti preseden `logo-hero-gen-01` / `wizard-*-gen-01`. Animasi
  hanya Skia / Reanimated (DEC-19), tanpa library baru.
- **Kebenaran visual:** strip EKG digambar dari pola, bukan file gambar,
  dan selalu berlabel "ilustrasi pola, bukan EKG pasien" bila
  menampilkan pola irama. Strip mini selalu disertai label teks nilai
  seed + target sentuh ≥ 48dp (makna tidak hanya dari bentuk/jejak).
- **Mesin:** 24 variabel + Bayes tidak disentuh; jawaban visual memetakan
  persis ke nilai kb-seed. DoD global §16.0 berlaku (teks dari
  `strings.ts`, token warna saja, tes hijau, 12 kasus emas hijau).

## Pendekatan yang dipertimbangkan

- **A (animasi digambar + cerita dari angka):** ditawarkan 25 Nov
  ~17:51 WIB — ringan + aman, tapi penjelasan per irama belum panjang.
  **Tidak dipilih sendiri** — pemilik mau lebih dari ini.
- **B (gambar banyak + artikel panjang per irama):** 12 ilustrasi +
  artikel panjang dari guideline. Dipilih **sebagian**: ilustrasi
  gejala + strip 12 irama + blok "Tentang irama" bersumber dipakai;
  artikel setebal bab buku **tidak** ditarik ke Fase 3 (tetap Fase 5).
- **C (interaktif maksimal, gambar jadi jawaban):** semua pertanyaan
  bisa dijawab pakai gambar. Dipilih **dengan batas**: semua 6 variabel
  kategori pakai kartu strip; 18 pertanyaan biner pakai kartu jawab
  besar berikon (bukan foto gejala sebagai jawaban — foto "Ya, saya
  sesak" sebagai pilihan jawaban menyesatkan dan sudah diputuskan di
  T-306 bahwa biner tidak terbantu gambar). Ilustrasi gejala dipakai
  sebagai gambar header pertanyaan, bukan sebagai pilihan jawaban.
- **Dipilih: B + C, condong ke C** (keputusan pemilik 25 Nov ~18:00 WIB).
  Alasan: interaktivitas maksimal di semua layar, tapi gambar dijaga
  tidak menyesatkan mengikuti aturan B (netral, bersumber, berlabel).

## Desain (yang dibangun)

### T-308 — Tap Nadi visual + cerita penilaian

1. **1 ilustrasi generate** (`assets/wizard/tap-nadi.webp`): orang
   mengecek nadi di pergelangan tangan, gaya sama dengan 3 ilustrasi
   wizard; baris ATTRIBUTION `tapnadi-gen-01`.
2. **Animasi hidup dari ketukan sendiri (bukan video):** titik denyut
   Reanimated berdenyut di atas ilustrasi tiap ketukan + strip EKG Skia
   yang tergambar dari interval ketukan asli pengguna (komponen baru
   `StripEkgKetukan`, memakai `buatSvgStrip` dari interval, bukan pola
   contoh). Haptic per ketukan tetap ada.
3. **Kartu "Kenapa penilaiannya ini" setelah selesai:** angka yang
   dihitung engine, diterjemahkan ke bahasa biasa — bpm + kategori,
   ritme + alasan (mis. "9 ketukan valid, selisih antar ketukan kecil
   (CV 0,05), makanya dinilai teratur"), ketukan terbuang (interval
   < 250 ms / > 2500 ms) + kenapa dibuang, dan bila ritme null kenapa
   tidak bisa ditentukan. Semua kalimat diturunkan dari output
   `analisisKetukan` — tanpa klaim baru.
4. **Hidup sehat + tindak lanjut:** hanya dari seed — saran hipotesis
   yang relevan bila ritme/bpm mengarah ke sana + "jaga pola hidup
   sehat" bila normal; bila bpm di luar 60–100 atau ritme
   tidak_teratur, arahkan periksa dokter (bukan resep latihan / obat).

### T-309 — Wizard interaktif maksimal

1. **Semua 6 variabel kategori pakai kartu strip (ketuk-jawab):**
   `bpm` (3 strip dengan jarak denyut beda: lambat / normal / cepat),
   `ritme` (sudah ada), `gelombang_p` (sudah ada), `qrs` (sempit /
   lebar — lebar QRS digambar lebih lebar), `pr` (pendek / normal /
   panjang — jarak P–QRS), `qtc` (normal / memanjang — interval QT).
   Pola baru ditambahkan ke `polaStrip.ts` sebagai fungsi murni +
   tes (bukan file gambar).
2. **18 pertanyaan biner:** tiap kartu pertanyaan dapat header visual
   netral — 6 ilustrasi generate baru untuk gejala (`berdebar`,
   `pusing`, `sesak`, `nyeri_dada`, `pingsan`, `lemas`: orang netral
   mengalami gejala, bukan contoh diagnosis; baris ATTRIBUTION
   `wizard-gejala-<id>-gen-01`), pertanyaan risiko/denyut memakai
   ilustrasi kelompok yang sudah ada. Jawabannya sendiri tetap kartu
   besar **Ya / Tidak** berikon Lucide + label teks (keputusan builder —
   lihat "Yang diserahkan ke builder"): foto gejala sebagai pilihan
   jawaban menyesatkan, ikon + teks tidak.
3. **Mode adaptif ikut divisualkan:** tampilan adaptif (T-301) kini
   menampilkan visual yang sama untuk variabel yang disarankan (dulu
   tidak ada ilustrasi di mode adaptif).
4. **PeluangLive tetap** di bawah; tidak ada animasi baru yang jalan
   bersamaan dengan strip animasi (DESIGN §15.5).

### T-310 — Hasil visual interaktif

1. **Hero top-1 dapat strip animasi iramanya:** `polaStrip` diperluas
   ke 12 pola irama (normal, sinus takikardia/bradikardia, FA,
   flutter, SVT, PVC, VT, WPW, Long QT, Brugada, Blok AV) sebagai
   **ilustrasi pola edukasi** — pendekatan visual mengikuti rencana
   Fase 5 `il_ekg_<irama>`, ditarik awal ke sini; berlabel "ilustrasi
   pola, bukan EKG pasien". `StripEkgAnimasi` mendapat prop `pola`.
2. **Top-3 bisa ditekan:** tiap baris ProbBar jadi tombol — ditekan
   membuka strip + penjelasan singkat irama itu (blok "Tentang irama"
   dari T-311, versi ringkas) + saran seed-nya. Top-1 terbuka default.
3. Kartu Saran (T-307) tetap; tombol "Pelajari lebih lanjut" mengarah
   ke bagian "Tentang irama" di Kenapa (bukan tautan mati ke artikel
   Fase 5 yang belum ada).

### T-311 — Kenapa: cerita lengkap (bukan cuma rumus)

Bagian hitungan 5 seksi (T-110) **dipertahankan** — dosen butuh bukti
Bayes. Ditambah di atasnya seksi baru **"Cerita hasilnya"**, urutan
baca: cerita dulu, rumus sesudahnya (rumus tetap ada, tinggal scroll).

1. **"Hasil utamanya …"** — top-1 + % + keparahan, bahasa biasa.
2. **"Jawaban yang paling mendorong …"** — 2 pendorong teratas
   diterjemahkan: tiap pendorong jadi kalimat ("Ritme tidak beraturan
   paling menaikkan Fibrilasi Atrium, makanya dia naik ke 81,9%") +
   kata kekuatan (kuat / sedikit) dari besar rasio, bukan cuma angka.
3. **"Jawaban yang melemahkan …"** — pendorong terbawah: kenapa
   irama lain turun.
4. **"Apa artinya buat kamu"** — saran + keparahan + red flag dalam
   bahasa biasa + pengingat obat umum (tanpa nama obat).
5. **"Tentang {top-1}"** — blok per irama teratas: apa itu (1–2
   kalimat dari acuan seed, dengan `acuan` dicantumkan), ciri dari
   jawabanmu yang cocok / tidak cocok, kapan harus segera ke dokter.
   **Batas (keputusan builder):** ini cerita lengkap *untuk hasil ini*,
   bukan bab buku per irama — artikel panjang 12 irama tetap Fase 5
   (T-511). Bila pemilik mau bab panjangnya di sini juga, itu
   memperpanjang gerbang secara signifikan (konten 12 artikel harus
   dicek ke guideline satu-satu).
6. **"Hidup sehat"** — hanya dari seed: tiap poin menunjuk sumbernya
   (mis. "Kurangi kafein dan stres" ← saran PVC; "Atasi pemicunya:
   istirahat, cukup cairan" ← saran sinus takikardia). Tanpa resep
   olahraga / diet / obat baru.
7. Engine baru `src/engine/cerita.ts` (murni, dites Vitest): membangun
   cerita dari `KB + HasilDeteksi` saja — tanpa impor UI; tes memindai
   nama obat (pola T-307: 21 nama) + memastikan top-1 dan 2 pendorong
   disebut.

### T-312 — What-if diperdetail

1. Tiap baris alternatif dapat **strip mini** bila variabelnya kategori
   berpola (pakai `StripEkgMini` yang sudah ada; baris biner tanpa
   strip).
2. Tiap baris dapat **kalimat narasi**: "Kalau {pertanyaan} jadi
   {label}, {top-1 baru} naik dari X% ke Y% (selisih Z pp), karena
   jawaban ini {menaikkan/menurunkan} {top-1 awal}." Dihitung dari
   `infer` ulang (sama seperti T-302) — tanpa klaim baru.
3. Baris bisa **ditekan untuk membuka**: perbandingan top-3 sebelum vs
   sesudah (dua kolom mini) + kalimat kenapa peringkat berubah / tidak.
4. Ringkasan di atas tabel: variabel mana yang paling mengubah hasil
   (max |selisihPp| + apakah ada yang membalik peringkat 1).

## Yang diserahkan ke builder

- Prompt/komposisi 7 ilustrasi generate baru (1 Tap Nadi + 6 gejala):
  netral, konsisten dengan gaya wizard (vektor datar, palet rose/navy/
  merah), tanpa teks di dalam gambar, tanpa contoh diagnosis.
- Bentuk persis pola strip baru di `polaStrip.ts` (bpm ×3, qrs ×2,
  pr ×3, qtc ×2, 12 pola irama) + mana yang dipakai tiap nilai seed.
- Kalimat cerita T-311/T-312: susun dari template + angka, bukan
  karangan bebas; tiap blok "Tentang irama" + "Hidup sehat" menunjuk
  sumber seed-nya.
- Urutan eksekusi: T-308 → T-309 → T-310 → T-311 → T-312 (T-311 butuh
  pola irama T-310; T-312 butuh strip T-309). Satu task = satu commit
  `T-xxx:` di branch `fase-3-deteksi-pintar` (lanjutan, bukan branch
  baru), tes hijau per task, mengikuti skill superpowers + TDD
  (inline, tanpa subagent review — perintah pemilik 25 Nov).

## Langkah berikut

1. Pemilik menyetujui design doc ini (atau minta ubah).
2. Plan Fase 3 ekstensi (writing-plans) — T-308 s.d. T-312 + gerbang
   ulang.
3. Implementasi di branch `fase-3-deteksi-pintar`; gerbang Fase 3
   ditutup + merge + tag `fase-3-selesai` hanya setelah ekstensi ini
   selesai + E2E HP.

## Keputusan yang diusulkan (dicatat ke DECISIONS.md saat disetujui)

- **DEC-55** — Gerbang Fase 3 DITAHAN atas perintah pemilik 25 Nov
  2026 ~17:54 WIB ("Gerbangnyanya ditahan dulu kerjain yang tambahan
  ini"); status di laporan gerbang tetap TERBUKA; merge + tag
  `fase-3-selesai` ditunda sampai T-308 s.d. T-312 selesai.
- **DEC-56** — Ekstensi Fase 3 T-308 s.d. T-312 (B + C, condong ke C):
  interaktif maksimal di Deteksi dengan gambar tidak menyesatkan
  (aturan B); tanpa video; 7 ilustrasi generate baru (WebP ≤ 150 KB,
  total ≤ ~1 MB); strip digambar (bukan file); penjelasan baru hanya
  dari angka Bayes / seed / 10 acuan; artikel panjang 12 irama tetap
  Fase 5.

---

*Catatan: doc ini DRAFT dan belum di-commit — masuk commit pertama
ekstensi Fase 3 (bareng plan-nya), supaya tidak mengotori riwayat
sebelum disetujui. Builder-check dilakukan sebagai self-review oleh
penulis (tanpa subagent review — perintah pemilik 25 Nov: "jangan lu
dispatch subagent buat review").*
