# Design: Wizard Deteksi Visual (T-306) + Saran Tindakan di Hasil (T-307)

**Tanggal:** 2026-11-25 · **Status:** DISETUJUI pemilik 25 Nov 2026 ~16:27 WIB ("Gass lanjut fase 3")
**Fase:** Fase 3 (Deteksi pintar) · **Task baru:** T-306 + T-307 · **Dep:** T-107 (wizard), T-109 (hasil), T-110 (kenapa), T-301 (adaptif, berbagi langkah wizard)

## Intent dan kenapa

Wizard deteksi sekarang teks saja: 24 pertanyaan dari kb-seed, 4 langkah per
kelompok (Denyut → Gejala → Risiko → EKG; mode awam 3 langkah pertama, mode
lanjutan 4 langkah). Pemilik mau deteksi lebih interaktif dan keren buat demo
SBP: ada gambar terkait di tiap langkah, ada animasi EKG, dan sebagian jawaban
bisa dijawab dengan menekan gambar — tapi scope tetap kecil.

## Yang diputuskan pemilik (25 Nov 2026)

- Pendekatan A + campuran ringan B. Video tidak dipakai.
- Gambar: ilustrasi terkait yang di-generate (mis. dada / orang sedang
  beraktivitas, sesuai langkah), bukan foto CC.
- Animasi EKG: strip EKG beranimasi (Skia) di langkah EKG.
- Ketuk-jawab: hanya untuk sedikit pertanyaan, tidak semuanya — supaya tidak
  terlalu besar.

## Desain (yang dibangun)

1. **Ilustrasi per langkah (3 gambar generate, WebP):** Denyut (orang cek
   nadi), Gejala (orang pegang dada), Risiko (gaya hidup: kopi / olahraga /
   stres). Langkah EKG tidak pakai ilustrasi — pakai strip animasi.
2. **Strip EKG animasi (Skia, digambar langsung, bukan file gambar):** di
   langkah EKG (mode lanjutan), trace berjalan mengikuti irama contoh;
   hormat reduceMotion (jadi statis).
3. **Ketuk-jawab (2 pertanyaan kategori saja):**
   - `ritme` (denyut): 3 strip mini — teratur / loncat / tidak_teratur —
     tekan strip untuk memilih.
   - `gelombang_p` (ekg): 3 strip mini — normal / tidak_ada / gergaji —
     tekan strip untuk memilih.
   - Strip digambar dengan Skia/SVG (bukan file gambar). Pertanyaan lain
     tetap pakai kontrol yang sudah ada.
   - Tiap opsi strip selalu disertai label teksnya (label nilai dari seed,
     mis. "Teratur") dan target sentuh ≥48dp — makna tidak hanya dari
     bentuk/jejaknya saja (AGENTS §7).
4. Semua jawaban tetap memetakan persis ke nilai kb-seed (24 variabel tidak
   berubah; mesin Bayes tidak disentuh).

## Goals / non-goals / anti-goals

- Goal: wizard terasa hidup di demo; jawaban visual tetap valid sebagai bukti
  Bayes.
- Non-goal: video; ilustrasi untuk semua 24 variabel; ketuk-jawab untuk
  pertanyaan biner (ya/tidak tidak terbantu gambar); mengubah alur/mode
  wizard (awam/lanjutan tetap).
- Anti-goal: gambar yang menyesatkan (ilustrasi harus netral, bukan contoh
  diagnosis); bundle membengkak; jawaban visual yang memetakan ke nilai
  yang salah.

## Constraints

- Offline penuh (semua aset di-bundle); 0 gambar berlisensi baru (DEC-22:
  maks 12 — tidak terpakai); 3 gambar generate (pola DEC-29) — ketiganya
  dicatat di `docs/ATTRIBUTION.md` mengikuti preseden logo hero
  (`logo-hero-gen-01`).
- DoD global: teks dari `strings.ts`, `accessibilityLabel` + target ≥48dp,
  token warna saja, tes hijau.
- Strip EKG di sini adalah irisan kecil dari komponen Skia Fase 4 — dipakai
  ulang di sana, bukan dibangun ulang.

## Pendekatan yang dipertimbangkan

- A + B ringan (dipilih): gambar + animasi + ketuk 2 pertanyaan — keren,
  scope kecil, offline.
- B penuh (ketuk-jawab semua pertanyaan): ditolak — terlalu besar;
  pertanyaan biner tidak terbantu gambar.
- Video: ditolak — harus di-bundle (offline), ukuran bengkak, butuh library
  baru (expo-video), tidak ada di PRD.

## Yang diserahkan ke builder

- Prompt/komposisi tiap ilustrasi (netral, konsisten dengan gaya aplikasi);
  detail gambar strip mini (amplitudo, kecepatan); ukuran/penempatan di
  layar.

## T-307 — Saran tindakan di Hasil (tambahan pemilik 25 Nov 16:27 WIB)

Hasil deteksi (T-109) ditambah kartu "Saran & Tindakan Selanjutnya":

1. **Ringkas "kenapa":** 1–2 pendorong teratas dari logika Kenapa T-110 yang
   sudah ada (bukti + skor, tanpa menghitung ulang).
2. **Saran tindakan deterministik** dari keparahan + red flag yang sudah ada
   (tanpa angka klinis baru):
   - darurat → "Segera ke IGD / hubungi 119" (tombol telepon yang sudah ada).
   - tinggi → "Konsultasi dokter jantung segera".
   - sedang → "Konsultasi dokter".
   - rendah → "Pantau; konsultasi bila gejala menetap atau memburuk".
3. **Peringatan:** teks kanonik DESIGN §12 (deteksi dini/estimasi, bukan
   diagnosis) — sudah ada di Hasil, dipertahankan dan dibuat menonjol.
4. **Obat:** TIDAK ada nama/jenis obat spesifik. Hanya pengingat umum:
   "Minum obat sesuai resep dokter yang merawatmu; bawa hasil ini saat
   kontrol." Jenis obat adalah keputusan dokter yang merawat (AGENTS §7).

## Langkah berikut

1. ~~Pemilik menyetujui design doc ini.~~ DISETUJUI 25 Nov ~16:27 WIB.
2. Plan Fase 3 (writing-plans) — T-306 + T-307 ditulis bersama T-301..T-305,
   setelah Gerbang Fase 2 ditutup.
3. Implementasi T-306 dan T-307 di branch `fase-3-deteksi-pintar` (commit
   per task, tes hijau).

---

*Catatan: doc ini ditulis 25 Nov 2026 dan belum di-commit — masuk commit
pertama Fase 3 (bareng plan-nya), supaya tidak mengotori branch
`fase-2-auth-role` yang gerbangnya masih terbuka.*
