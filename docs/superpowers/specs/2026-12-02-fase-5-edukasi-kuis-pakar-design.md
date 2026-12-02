# Design Fase 5 — Edukasi, Kuis, Mode Pakar

**Status: DRAFT — menunggu persetujuan Alvin.**
Tanggal: 2026-12-02. Hasil brainstorming dengan Alvin (side chat, 2 Des 2026
13:47–13:56 WIB), pendekatan A dipilih Alvin 13:56 WIB.
Pendekatan lain yang dipertimbangkan ada di bagian Pendekatan.
PRD acuan: §9.5, §11.6, §11.8–§11.11, §14, §16 (T-501 s.d. T-514);
DESIGN §18.4, §19; DEC-21.

## Maksud dan kenapa

Fase 5 membangun sisi belajar Kardiologiku: artikel interaktif, video,
kuis adaptif, gamifikasi, dan Mode Pakar. Sampai hari ini semua bagiannya
masih placeholder (`LayarPlaceholder`): tab Edukasi, layar Kuis, Mode
Pakar, plus rute `app/edukasi/*` dan `app/pakar/*` yang sudah ada
rutenya tapi kosong isinya.

Kenapa sekarang (kata Alvin): dia mau belajar di app ini terasa
**super interaktif** — bukan teks polos. Artikel ada gambarnya, ada
video, kuisnya bisa diklik-klik (gambar, GIF, animasi). Materinya
aritmia dan penyakit jantung, yaitu materi app ini sendiri. Mode Pakar
harus selesai di dalam Fase 5 ini juga, bukan ditunda ke fase lain.

## Tujuan

1. Tab Edukasi jadi hub belajar yang hidup: segmen Belajar / Artikel /
   Kuis / Referensi (§14.1), kartu XP, rekomendasi, lanjutkan membaca,
   kuis hari ini, Peta Belajar 14 simpul.
2. Artikel interaktif (§14.2): ≥ 16 artikel seed, tiap artikel ≥ 1 gambar
   dan 1–3 `cek-paham`; pembaca dengan progres baca, glosarium inline
   `[[istilah:...]]`, 5 widget interaktif (lihat di bawah), video di
   dalam artikel dan/atau di bagian video sendiri.
3. Video: masuk sebagai bagian belajar (keputusan B Alvin — lihat DEC-64).
   Sumber bebas: Muse boleh bikin sendiri atau cari dari internet/YouTube.
4. Kuis super interaktif (§14.4): 7 tipe soal (`pg`, `bs`, `urut`, `cocok`,
   `ekg`, `hitung`, `kasus`), 5 mode (latihan adaptif, ujian topik,
   baca EKG, kasus pasien virtual, tantangan harian), bank ≥ 70 soal
   (≥ 5 per topik). Interaktivitas ala Alvin: gambar bisa diklik, GIF,
   animasi — bukan pilihan ganda doang.
5. Mesin belajar Bayes (lihat "Apakah Fase 5 pakai Teorema Bayes?" di bawah):
   BKT, pemilih soal adaptif (information gain), rekomendasi dari hasil
   deteksi, kasus pasien virtual dari KB.
6. Gamifikasi lembut (§11.11, DESIGN §19): XP, level, streak + pembekuan
   mingguan, 12 lencana, Peta Belajar. Tanpa leaderboard, nyawa,
   notifikasi dorong.
7. Mode Pakar (T-506 + T-507): editor hipotesis/variabel, validasi,
   status, sumber, alasan wajib, log perubahan, versi KB naik,
   ekspor/impor KB JSON. Selesai di dalam Fase 5.
8. Referensi: jurnal PubMed (T-503) + berita (T-504) + mitos & fakta +
   glosarium — masuk Fase 5, dikerjakan terakhir.

## Bukan tujuan (non-goals)

- Bukan alat diagnosis: semua klaim medis wajib `sumber_id`; badge
  "Divalidasi pakar" hanya bila `divalidasi = 1`; artikel `draf` tampil
  dengan badge "Draf, belum divalidasi".
- Bukan target web, bukan LLM di mana pun (DEC-01/DEC-03).
- Bukan feed berita otomatis penuh: berita = daftar tautan yang ditambah
  Pakar/Admin + feed JSON opsional; seed kosong (DEC-12).
- Bukan perpustakaan video besar: video adalah pelengkap artikel/belajar,
  bukan platform video.

## Anti-goals (gagal walaupun teknisnya jalan)

- Artikel/kuis berisi klaim medis tanpa sumber terverifikasi.
- Video yang tidak bisa diverifikasi sumber/isinya ikut tampil.
- Kuis yang tidak memperbarui penguasaan (`pL`) — kuis jadi dekorasi.
- Mode Pakar bisa mengubah KB tanpa alasan dan tanpa jejak log.
- Gamifikasi yang menghukum (nyawa, penalti, timer menekan, leaderboard).

## Batasan

- Offline-first: 100% fitur kecuali PubMed/feed berita; konten bawaan
  selalu tersedia; konten jaringan tersimpan di SQLite setelah pernah
  dibuka. Video YouTube butuh internet saat ditonton — ini pengecualian
  yang Alvin terima saat memilih B.
- KB berstatus `estimasi` (DEC-06): angka klinis tidak boleh diubah atau
  dikarang; parameter BKT adalah estimasi (ditulis sebagai batasan di
  laporan).
- Gambar berlisensi: hanya CC0 / Public Domain / CC BY, maksimal 12,
  WebP ≤ 150 KB, lebar 1080, atribusi tampil di bawah gambar + baris di
  `docs/ATTRIBUTION.md`. Lisensi tak terverifikasi ⇒ jangan dipakai,
  pakai ilustrasi kode (§14.3).
- Ilustrasi kode mengikuti token DESIGN; semua teks UI dari `strings.ts`;
  target sentuh ≥ 48dp; patuh `reduceMotion`; DoD global §16.0 berlaku
  tiap task (typecheck/lint/test hijau, 12 kasus emas tetap hijau).
- Video butuh library pemutar di luar PRD §6.3 (kandidat `expo-video`) —
  pilihan akhir diputuskan di planning, dicatat di DECISIONS.md (AGENTS
  §6). DEC-51 yang dulu menolak video untuk wizard Fase 3 dibatalkan
  sebagian oleh DEC-64 (hanya untuk Fase 5 Edukasi).
- Tamu: progres/penguasaan/XP hanya di memori sesi; User+ tersimpan lokal
  (SQLite); hapus akun menghapus semua data belajar (§14.5).

## Pendekatan

Tiga cara ngejalanin semua Fase 5 (14 task, T-501 s.d. T-514).
Alvin memilih **A** pada 2 Des 2026 13:56 WIB.

### A. Edukasi dulu, Mode Pakar belakangan — DIPILIH

Urutan: konten + migrasi belajar (T-501, T-508) → hub Edukasi (T-502)
→ artikel interaktif + gambar (T-509, T-510, T-511) → kasus pasien
virtual + mesin BKT (T-505, T-512) → UI kuis (T-513) → gamifikasi +
Peta Belajar (T-514) → PubMed + berita (T-503, T-504) → Mode Pakar +
ekspor/impor KB (T-506, T-507).

Kenapa ini: semua yang Alvin kejar (interaktif, video, kuis) ada di
Edukasi dan keliatan duluan; Mode Pakar di PRD-nya sendiri dirancang
nyambung setelah artikel + soal jadi (perluasan T-506 "ubah status
artikel/soal" eksplisit setelah T-511). Trade-off yang diterima Alvin:
angka KB tetap `estimasi` sampai akhir fase; dosen baru bisa validasi
belakangan. Mode Pakar tetap selesai di dalam Fase 5 — itu syarat
Alvin saat memilih A.

### B. Mode Pakar dulu, Edukasi sesudahnya — DITOLAK

Pondasi + alat pakar dulu, baru Edukasi + kuis + gamifikasi. Plus:
artikel dan kuis dibangun di atas KB yang sudah divalidasi pakar.
Minus: yang interaktif-seru baru keliatan belakangan. Ditolak karena
prioritas Alvin adalah Edukasi yang keliatan dulu.

### C. Per slice, campur — DITOLAK

Satu irisan selesai ujung-ke-ujung baru lanjut (artikel → kuis →
Mode Pakar → PubMed/berita + gamifikasi). Plus: tiap slice bisa didemo
utuh. Minus: kerja ulang di perbatasan slice dan urutan bolak-balik.
Ditolak karena pendekatan A sudah memberi demo yang sama di tiap
langkah tanpa bolak-balik dependensi.

## Apakah Fase 5 pakai Teorema Bayes? — YA

Jawaban atas pertanyaan Alvin (2 Des 13:56 WIB): ya, Fase 5 penuh
Bayes — bukan Bayes baru, melainkan Bayes Fase 1 yang diperluas ke
belajar. Ini yang dicatat DEC-21: penguasaan topik = Bayesian
Knowledge Tracing, soal adaptif = information gain, rekomendasi =
posterior deteksi × (1 − pL).

1. **BKT (§11.8, T-512):** `pL` = P(paham) per (pengguna, topik).
   Jawaban benar/salah memperbarui `pL` lewat Teorema Bayes
   (dengan parameter tebak/slip/belajar per tipe soal). Tes emas:
   pL = 0,20 → benar ⇒ 0,5526; salah ⇒ 0,1774 (±0,0005).
   Selesai membaca artikel: `pL' = pL + (1−pL)·0,10` (sekali per
   artikel). `pL` dijepit [0,01; 0,99]; awal 0,20.
2. **Pemilih soal adaptif (§11.9, T-512):** information gain —
   soal dipilih yang IG-nya terbesar (paling besar di sekitar
   pL ≈ 0,5, alias yang paling belum pasti), dibobot deteksi terakhir,
   menghindari soal 7 hari terakhir, tingkat menyesuaikan pL.
3. **Rekomendasi (§11.10, T-512/T-513):**
   `kebutuhan(topik) = bobotDeteksi(topik)·(1 − pL) + 0,15·(1 − pL)`,
   bobotDeteksi = jumlah posterior hasil deteksi terakhir (≤ 7 hari)
   per hipotesis di topik itu. Muncul di Hasil Deteksi ("Pelajari
   lebih lanjut") dan hub Belajar. Persentase diagnosis tidak
   ditampilkan di kartu rekomendasi tanpa disclaimer.
4. **Kasus pasien virtual (§11.6, T-505):** kasus dibangkitkan dari KB
   — H* ~ kategorikal(prior), bukti ~ P(nilai | H*); distraktor dari
   hipotesis dengan posterior terbesar; kunci dibandingkan dengan hasil
   Bayes (`infer`); bila beda, label "kasus ambigu: bukti belum cukup
   membedakan". 10 soal/sesi, +10 benar, tautan ke Simulasi irama kunci.
5. **Widget `bayes-slider` (§14.2, T-509):** geser prior dan likelihood
   ⇒ bar posterior + rumus berjalan; memakai rumus yang sama dengan
   engine (tes: prior 0,30; 0,8/0,2 ⇒ 0,63).
6. **Mode Pakar (T-506):** pakar mengedit KB yang dipakai mesin Bayes
   itu sendiri (prior, likelihood, status, sumber) — dengan alasan
   wajib, log perubahan, versi KB naik, `diubah_pakar`.

## Yang sudah diputuskan (dari brainstorming)

- **Cakupan:** semua Fase 5, 14 task (T-501 s.d. T-514). Mode Pakar
  selesai di dalam Fase 5 (syarat Alvin).
- **Video:** masuk (pilihan B Alvin, 13:50 WIB). Sumber bebas: Muse
  boleh bikin sendiri atau cari dari internet/YouTube (13:51 WIB).
  Penempatan bebas: di dalam artikel dan/atau bagian video sendiri
  (13:52 WIB). Pengiriman default (keputusan Muse, bisa dikoreksi
  Alvin): streaming untuk video dari YouTube (biar app tetap ringan);
  video buatan sendiri di-bundle bila ukurannya masuk akal — putusan
  akhir per video di planning.
- **Topik video/artikel:** aritmia + penyakit jantung — materi app
  (13:52 WIB).
- **Patokan kualitas:** super interaktif (13:52 WIB).
- **Kuis interaktif:** gambar bisa diklik, GIF, animasi (13:53 WIB).
  GIF bisa di-bundle offline seperti gambar (keputusan Muse).
- **UI:** interaktif + bagus (13:54 WIB). Acuan DESIGN §18.4/§19.
  Tampilan ("bagus"-nya seperti apa) diputuskan lewat mockup saat
  planning — Muse akan menunjukkan mockup untuk direaksi Alvin.
- **Urutan:** pendekatan A (di atas), dipilih Alvin 13:56 WIB.

## Bagian-bagian yang dibangun (pendekatan A)

Urutan ini menghormati semua dependensi PRD §16:

| # | Task | Isi singkat |
|---|---|---|
| 1 | T-501 Konten seed | Glosarium ≥ 20, mitos & fakta ≥ 10, sumber terverifikasi |
| 2 | T-508 Migrasi #2 + repo belajar | Migrasi #2 (§10.2b), 14 topik terseed, 6 repository |
| 3 | T-502 UI Edukasi | Hub + Referensi; segmen yang tasknya belum selesai tampil EmptyState |
| 4 | T-509 Pembaca artikel | Model `BlokArtikel` + zod, 5 widget, cek-paham, progres baca |
| 5 | T-510 Ilustrasi + gambar | Ilustrasi kode (Lampiran F.5) + 0–12 gambar berlisensi |
| 6 | T-511 Artikel + bank soal seed | ≥ 16 artikel, ≥ 70 soal (≥ 5/topik), semua bersumber |
| 7 | T-505 Kasus pasien virtual | Mesin `src/engine/kuis.ts` (§11.6), RNG ber-seed |
| 8 | T-512 Mesin BKT + pemilih + rekomendasi | `bkt.ts`, `pemilihSoal.ts`, `rekomendasi.ts` + tes emas |
| 9 | T-513 UI Kuis | 5 mode, 7 tipe soal, rekomendasi di Hasil Deteksi |
| 10 | T-514 Gamifikasi + Peta Belajar | XP/level/streak/12 lencana, Peta Belajar 14 simpul |
| 11 | T-503 Klien PubMed | esearch + esummary, cache 7 hari, batas 3/detik, tanpa abstrak |
| 12 | T-504 Berita | CRUD Pakar/Admin, feed JSON opsional, seed kosong |
| 13 | T-506 Mode Pakar | Editor hipotesis/variabel + validasi + log + status artikel/soal |
| 14 | T-507 Ekspor/impor KB JSON | Skema = seed, validasi zod, impor menaikkan versi |

Lima widget interaktif artikel (§14.2): `ekg-slider` (pilih irama /
geser BPM ⇒ `EkgStrip` hidup), `konduksi` (`HeartView2D`, toggle
normal/WPW), `bayes-slider` (geser prior + likelihood ⇒ bar posterior),
`nadi-hitung` (mini Tap Nadi), `bandingkan-ekg` (geser bandingkan dua
irama). Widget memakai kembali komponen Fase 3–4 (`EkgStrip`,
`HeartView2D`, Tap Nadi) — bukan bangun baru dari nol.

Video di artikel: tipe blok baru `video` di `BlokArtikel` (usulan Muse —
`{sumber: 'youtube' | 'bundel', url | assetId, judul, durasi}`),
diputuskan final di planning. Bagian video sendiri (bila ada) memakai
model yang sama.

## Yang diserahkan ke builder (planning)

- Daftar video final: video mana yang dicari dari YouTube (judul +
  URL + kenapa cocok) vs video mana yang dibuat sendiri — diputuskan
  saat planning, dengan verifikasi sumber tiap video.
- Daftar 16 artikel seed + 70 soal (judul, topik, sumber) — ditulis di
  planning, mengikuti Lampiran F.1/F.3.
- Daftar ilustrasi kode (Lampiran F.5) + gambar berlisensi mana yang
  dipakai (0–12, tiap-tiap terverifikasi lisensinya).
- Pilihan library pemutar video (kandidat `expo-video`) + cara
  menangani offline (video streaming tampil apa saat offline).
- Mockup hub Edukasi / pembaca / kuis untuk direaksi Alvin sebelum
  implementasi (visual companion).
- Rencana pengujian E2E HP per task (checklist gerbang Fase 5).

## Gerbang Fase 5

Seperti fase-fase sebelumnya (AGENTS §4a): satu branch per fase
(`fase-5-edukasi-kuis-pakar`, dari `main`); tiap task satu siklus
(PRD → implementasi → DoD → typecheck+lint+test hijau → PROGRESS →
commit `T-xxx`), lalu gerbang fase di akhir: cek commit, perintah
hijau, E2E HP (checklist PRD §17.1 untuk Fase 5), matriks DoD,
laporan gerbang — lalu BERHENTI menunggu persetujuan Alvin.
Gerbang ditutup hanya bila semua 14 task + Mode Pakar selesai dan
E2E HP lulus (verdict umum Alvin, preseden Fase 1–4). Merge ke `main`
+ tag `fase-5-selesai` hanya atas persetujuan Alvin.

## Pertanyaan terbuka

- Tidak ada yang memblokir desain ini. Tampilan "bagus"-nya diputuskan
  lewat mockup saat planning (bukan di dokumen ini).
