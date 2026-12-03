# ATTRIBUTION.md

Catatan lisensi untuk semua aset pihak ketiga. **Aturan (PRD §14.3):** hanya CC0, Public Domain, atau CC BY. Dilarang NC, ND, SA, gambar stok berbayar, atau "gratis pakai" non-CC. Verifikasi lisensi di halaman berkas **pada hari unduh**. Tak yakin = jangan dipakai.

## Aset buatan sendiri (tanpa atribusi pihak ketiga)

- Tanda vektor Kardiologiku (`docs/assets/logo/*.svg`, `icon-*.png`).
- Ilustrasi kode dan jantung 3D prosedural.

## Kandidat jantung realistis untuk logo hero (pilih satu, lalu isi tabel aset terpasang)

| Kandidat                     | Pencipta                       | Sumber                                                    | Lisensi menurut hasil pencarian 24 Nov 2026 | Catatan                                                                                    |
| ---------------------------- | ------------------------------ | --------------------------------------------------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Blausen 0451, Heart Anterior | Blausen Medical Communications | Wikimedia Commons: `File:Blausen 0451 Heart Anterior.png` | CC BY (cek versi di halaman berkas)         | Jantung merah realistis. Cari versi **tanpa label** atau hapus label; cek latar transparan |
| Heart oblique external       | Patrick J. Lynch               | Wikimedia Commons: `File:Heart oblique external.jpg`      | CC BY 2.5 (verifikasi)                      | Ilustrasi medis berwarna; cek latar                                                        |
| Human Heart (BIOART-000228)  | NIAID BioArt                   | https://bioart.niaid.nih.gov/bioart/228                   | Public Domain (verifikasi)                  | Vektor skala abu-abu; **wajib diwarnai ulang merah**                                       |

## Aset terpasang (diisi agent/pemilik)

| ID               | Berkas                                        | Judul                                                                      | Pencipta                | URL sumber | Lisensi (+versi)                                     | Tanggal akses | Dipakai di                                                 |
| ---------------- | --------------------------------------------- | -------------------------------------------------------------------------- | ----------------------- | ---------- | ---------------------------------------------------- | ------------- | ---------------------------------------------------------- |
| logo-hero-gen-01 | `assets/logo/jantung-hero.webp`               | Jantung realistis + garis irama EKG menyatu di depannya (satu gambar jadi) | Gambar dibuat AI (Muse) | —          | Gambar hasil AI, bukan karya berlisensi pihak ketiga | 2026-11-25    | Logo hero (Splash, Onboarding, Login, Tentang, header PDF) |
| logo-hero-gen-01a | `assets/logo/jantung-hero-transparan.png`     | Turunan logo-hero-gen-01: latar krem dihapus (flood-fill dari tepi + feather 1,2 px) supaya menyatu dengan latar layar di kedua mode | Turunan gambar AI di atas | —          | Sama seperti sumbernya (AI, bukan karya pihak ketiga) | 2026-11-25    | Logo hero aktif (menggantikan .webp di LogoHero; DEC-48) |
| logo-hero-gen-01b | `assets/splash-hero.png`                      | Turunan logo-hero-gen-01: konversi ke PNG 660x660 untuk splash native Expo (splash image butuh PNG) | Turunan gambar AI di atas | —          | Sama seperti sumbernya (AI, bukan karya pihak ketiga) | 2026-11-25    | Splash native di app.json (DEC-38; hanya tampil di build, bukan Expo Go) |
| wizard-denyut-gen-01 | `assets/wizard/denyut.webp`                  | Orang memeriksa nadi di pergelangan tangan (ilustrasi langkah Denyut) | Gambar dibuat AI (Muse) | —          | Gambar hasil AI, bukan karya berlisensi pihak ketiga | 2026-11-25    | Ilustrasi langkah Denyut di WizardDeteksi (T-306) |
| wizard-gejala-gen-01 | `assets/wizard/gejala.webp`                  | Orang memegang dada (ilustrasi langkah Gejala) | Gambar dibuat AI (Muse) | —          | Gambar hasil AI, bukan karya berlisensi pihak ketiga | 2026-11-25    | Ilustrasi langkah Gejala di WizardDeteksi (T-306) |
| wizard-risiko-gen-01 | `assets/wizard/risiko.webp`                  | Gaya hidup: kopi, olahraga, istirahat (ilustrasi langkah Risiko) | Gambar dibuat AI (Muse) | —          | Gambar hasil AI, bukan karya berlisensi pihak ketiga | 2026-11-25    | Ilustrasi langkah Risiko di WizardDeteksi (T-306) |
| tapnadi-gen-01 | `assets/wizard/tap-nadi.webp`                | Orang memeriksa nadi di pergelangan tangan (ilustrasi Tap Nadi) | Gambar dibuat AI (Muse) | —          | Gambar hasil AI, bukan karya berlisensi pihak ketiga | 2026-11-25    | Ilustrasi Tap Nadi (T-308) |
| wizard-gejala-berdebar-gen-01 | `assets/wizard/gejala-berdebar.webp` | Orang memegang dada, merasakan jantung berdebar (ilustrasi pertanyaan gejala) | Gambar dibuat AI (Muse) | — | Gambar hasil AI, bukan karya berlisensi pihak ketiga | 2026-11-25 | Ilustrasi pertanyaan Berdebar di WizardDeteksi (T-309) |
| wizard-gejala-pusing-gen-01 | `assets/wizard/gejala-pusing.webp` | Orang memegang dahi, pusing (ilustrasi pertanyaan gejala) | Gambar dibuat AI (Muse) | — | Gambar hasil AI, bukan karya berlisensi pihak ketiga | 2026-11-25 | Ilustrasi pertanyaan Pusing di WizardDeteksi (T-309) |
| wizard-gejala-sesak-gen-01 | `assets/wizard/gejala-sesak.webp` | Orang sesak napas, tangan di dada (ilustrasi pertanyaan gejala) | Gambar dibuat AI (Muse) | — | Gambar hasil AI, bukan karya berlisensi pihak ketiga | 2026-11-25 | Ilustrasi pertanyaan Sesak di WizardDeteksi (T-309) |
| wizard-gejala-nyeri_dada-gen-01 | `assets/wizard/gejala-nyeri_dada.webp` | Orang memegang dada, nyeri dada (ilustrasi pertanyaan gejala) | Gambar dibuat AI (Muse) | — | Gambar hasil AI, bukan karya berlisensi pihak ketiga | 2026-11-25 | Ilustrasi pertanyaan Nyeri Dada di WizardDeteksi (T-309) |
| wizard-gejala-pingsan-gen-01 | `assets/wizard/gejala-pingsan.webp` | Orang terkulai di kursi, pingsan (ilustrasi pertanyaan gejala) | Gambar dibuat AI (Muse) | — | Gambar hasil AI, bukan karya berlisensi pihak ketiga | 2026-11-25 | Ilustrasi pertanyaan Pingsan di WizardDeteksi (T-309) |
| wizard-gejala-lemas-gen-01 | `assets/wizard/gejala-lemas.webp` | Orang lemas, bahu terkulai (ilustrasi pertanyaan gejala) | Gambar dibuat AI (Muse) | — | Gambar hasil AI, bukan karya berlisensi pihak ketiga | 2026-11-25 | Ilustrasi pertanyaan Lemas di WizardDeteksi (T-309) |
| logo-tanda-01    | `docs/assets/logo/*.svg`, `assets/icon-*.png` | Tanda vektor Kardiologiku: jantung SOLID merah + garis EKG putih di depannya (ganti outline 3 Des 2026, DEC-109; dibuat dengan `scripts/buat-ikon-app.py`) | Buatan sendiri          | —          | Buatan sendiri                                       | —             | Tanda vektor, ikon aplikasi                                |
| hubmap-heart-female-v1.3 | `assets/heart3d/heart.glb` (1.745.560 byte, 14 mesh, 85.914 segitiga) | Human Heart (female) v1.3 | HuBMAP Consortium (Human Reference Atlas) | HuBMAP HRA — disalin dari mockup web (berkas yang sama, diunduh 20 Nov 2026) | CC BY 4.0 | 2026-11-25 | Model 3D jantung di Simulasi (T-400/T-405) |
| hubmap-vasculature-female-v1.3 | `assets/heart3d/blood-vasculature.glb` (1.634.908 byte, 28 mesh, 86.996 segitiga) | Blood Vasculature (female) v1.3 | HuBMAP Consortium (Human Reference Atlas) | HuBMAP HRA — disalin dari mockup web (berkas yang sama, diunduh 20 Nov 2026) | CC BY 4.0 | 2026-11-25 | Model 3D pembuluh di Simulasi (T-400/T-405) |

Catatan logo hero: kandidat Blausen 0451 CC BY 3.0 (DEC-28) **tidak dipakai** — pemilik mengubah keputusan 25 Nov 10:50 WIB (gambar AI) dan mengklarifikasi 10:51 WIB (jejak EKG animasi Skia tetap dipakai di depan gambar). Lisensi Blausen sempat diverifikasi di halaman berkas pada 25 Nov 2026, lalu file hasil olahan dihapus. Atribusi di Tentang: "Gambar jantung dibuat dengan AI."

## Ilustrasi belajar Fase 5 (T-510)

Semua ilustrasi belajar (17 id Lampiran F.5: `il_konduksi`, `il_gelombang_pqrst`, `il_ekg_<irama>` × 12, `il_bpm_kategori`, `il_bayes_alur`, `il_nadi_cara`) digambar dari kode (React Native + Skia, mengikuti token DESIGN) — **0 gambar berlisensi dipakai**. `assets/edukasi/` berisi satu direktori `video/` (video buatan Muse, lihat bawah). Bila suatu saat ada gambar berlisensi yang ditambahkan, berkasnya wajib tercatat di tabel `gambar_aset` dan di bagian "Aset terpasang" di atas (judul, pencipta, URL sumber, lisensi + versi, tanggal akses), dan atribusi tampil di bawah gambar di aplikasi (PRD §14.3).

## Video edukasi Fase 5 (B7, DEC-69/DEC-72)

Video dibuat Muse dengan Remotion dari kode (sumber: `~/workspace/kardiologiku-video/`): strip EKG dari `sintesisEkg` app sendiri + token warna DESIGN — **buatan sendiri, tanpa konten pihak ketiga, tanpa atribusi luar**. Daftar:

| Video | Berkas | Durasi | Ukuran | Tanggal |
| ----- | ------ | ------ | ------ | ------- |
| Jalur konduksi jantung | `assets/edukasi/video/konduksi.mp4` | 0:30 | 1,6 MB | 2026-12-02 |
| Baca strip EKG dasar | `assets/edukasi/video/ekg-dasar.mp4` | 0:30 | 1,8 MB | 2026-12-02 |
| Cara raba nadi + tanda bahaya | `assets/edukasi/video/nadi-bahaya.mp4` | 0:30 | 0,3 MB | 2026-12-02 |

## Video eksternal YouTube (B7, DEC-79)

Video pelengkap yang DITAUTKAN (bukan di-bundle, bukan disalin) — dibuka di aplikasi YouTube lewat tombol di kartu `Video eksternal (YouTube)`; butuh internet. Daftar dikurasi + diverifikasi hidup 2026-12-02:

| Video | Channel | URL | Dipakai di |
| ----- | ------- | --- | ---------- |
| Cardiac Conduction System and Understanding ECG, Animation. | Alila Medical Media | https://www.youtube.com/watch?v=RYZ4daFwMa8 | `art-konduksi-ekg` |
| Introduction to ECG \| The Basics \| ECG Paper, PQRST wave, Rate, Rhythm, Axis and Interval | JJ Medicine | https://www.youtube.com/watch?v=j8Y8ONy9Fpw | `art-konduksi-ekg` |
| How to check your pulse and heart rate | British Heart Foundation | https://www.youtube.com/watch?v=i58_MiLjAIg | `art-tanda-bahaya` |

## GIF edukasi Fase 5 (B5, DEC-78)

GIF dibuat Muse dengan Remotion dari kode (sumber: `~/workspace/kardiologiku-video/`, komposisi `GifJantung`/`GifKonduksi`/`GifStrip`): strip EKG dari `sintesisEkg` app sendiri + token warna DESIGN — **buatan sendiri, tanpa konten pihak ketiga, tanpa atribusi luar**. Daftar:

| GIF | Berkas | Loop | Ukuran | Tanggal |
| --- | ------ | ---- | ------ | ------- |
| Jantung berdetak | `assets/edukasi/gif/jantung.gif` | 2,4 dtk | 0,9 MB | 2026-12-02 |
| Impuls konduksi SA → AV → His → Purkinje | `assets/edukasi/gif/konduksi.gif` | 3,0 dtk | 0,1 MB | 2026-12-02 |
| Strip EKG berjalan | `assets/edukasi/gif/strip-ekg.gif` | 2,4 dtk | 0,7 MB | 2026-12-02 |
