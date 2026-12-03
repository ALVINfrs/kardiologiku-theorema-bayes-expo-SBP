import type { Kelompok } from '../engine/types';

// String kanonik (DESIGN §12) — jangan diubah kata-katanya.
// Semua teks yang tampil ke pengguna harus memakai konstanta ini.

export const DISCLAIMER_SHORT =
  'Aplikasi ini untuk edukasi dan deteksi dini, bukan alat diagnosis medis. Konsultasikan hasilnya dengan dokter.';

export const DISCLAIMER_LONG =
  'Kardiologiku memberikan perkiraan kemungkinan jenis aritmia berdasarkan jawaban yang kamu isi dan basis pengetahuan dari literatur. Hasilnya bukan diagnosis dan tidak menggantikan pemeriksaan dokter atau EKG. Jika kamu mengalami nyeri dada, sesak berat, atau pingsan, segera ke IGD atau hubungi 119/112.';

export const BANNER_DATA_ESTIMASI =
  'Data basis pengetahuan masih berstatus estimasi dan belum divalidasi pakar. Jangan dijadikan acuan medis.';

export const SIMULASI_NOTE = 'Simulasi edukasi dari rumus, bukan EKG pasien.';

// Simulasi 3D (T-405/T-406): kontrol pemutar + nama bagian jantung.
// T-420: teks tombol disalin verbatim dari mockup (termasuk emoji),
// urutan + perilaku mengikuti .sim-controls — "jangan interpretasi sendiri".
export const SIMULASI_IKUTI_IMPULS = '🎥 Ikuti impuls';
export const SIMULASI_IKUTI_AKTIF = '🎥 Mengikuti impuls… (ketuk untuk berhenti)';
export const SIMULASI_RESET_KAMERA = 'Reset kamera';
export const SIMULASI_PEMBULUH_NYALA = '🫀 Pembuluh: Nyala';
export const SIMULASI_PEMBULUH_MATI = '🫀 Pembuluh: Mati';
export const SIMULASI_JALUR_NYALA = '⚡ Jalur Listrik: Nyala';
export const SIMULASI_JALUR_MATI = '⚡ Jalur Listrik: Mati';
export const SIMULASI_POTONGAN = 'Katup & Dinding';
export const SIMULASI_LEDAKAN = 'Ledakkan bagian';
export const SIMULASI_LEDAKAN_TUTUP = 'Rapatkan lagi';
export const SIMULASI_LABEL_NYALA = 'Label: Nyala';
export const SIMULASI_LABEL_MATI = 'Label: Mati';
export const SIMULASI_REALISTIS = 'Realistis';
export const SIMULASI_KONDUKSI = 'Konduksi';
export const SIMULASI_MODE_REALISTIS_JELAS =
  'Jantung utuh seperti aslinya — bentuk ruang dan pembuluh terlihat.';
export const SIMULASI_MODE_KONDUKSI_JELAS =
  'Dinding jantung tembus pandang supaya jalur listrik SA → AV → His → Purkinje terlihat.';
export const SIMULASI_MODE_KATUP_JELAS =
  'Potongan jantung memperlihatkan katup, septum, dan otot papilaris di dalamnya.';
export const SIMULASI_ZOOM_MASUK = 'Perbesar';
export const SIMULASI_ZOOM_KELUAR = 'Perkecil';
export const SIMULASI_MEKA_ANGKA = 'Kenapa angkanya begitu';
export const SIMULASI_MEKA_EKG = 'Kenapa EKG-nya begitu';
export const SIMULASI_MEKA_JALUR = 'Jalur impuls';
export const SIMULASI_MEMUAT = 'Memuat jantung 3D…';
// T-424: EKG interaktif — info titik ketuk + petunjuk seksi mekanisme.
// Makna 1 kalimat dari §12.2/mekanisme (P = atrium, QRS = ventrikel,
// T = pemulihan ventrikel); tanpa angka medis baru.
export const SIMULASI_KETUK_STRIP = 'Ketuk strip EKG untuk melihat gelombang di titik itu';
export const SIMULASI_KETUK_P = 'Gelombang P';
export const SIMULASI_KETUK_QRS = 'Kompleks QRS';
export const SIMULASI_KETUK_T = 'Gelombang T';
export const SIMULASI_KETUK_LAIN = 'Di antara gelombang';
export const SIMULASI_KETUK_P_MAKNA = 'Atrium berkontraksi — darah mengalir ke ventrikel.';
export const SIMULASI_KETUK_QRS_MAKNA =
  'Ventrikel berkontraksi — darah dipompa ke seluruh tubuh.';
export const SIMULASI_KETUK_T_MAKNA = 'Ventrikel memulihkan diri setelah berkontraksi.';
export const SIMULASI_KETUK_LAIN_MAKNA = 'Garis datar — jantung menunggu detak berikut.';
export const SIMULASI_KETUK_TUTUP = 'Tutup';
export const SIMULASI_MEKA_PETUNJUK =
  'Ketuk judul bagian untuk melompat ke momennya di jantung dan EKG.';
// T-423: teks muat per berkas + persen byte nyata (pola mockup:
// 'Memuat model GLB anatomi asli… X% dari berkas lokal assets/heart.glb').
// {persen} diganti angka 0–100 di komponen; status per berkas di bawahnya.
export const SIMULASI_MEMUAT_JANTUNG =
  'Memuat jantung 3D… {persen}% dari berkas lokal assets/heart.glb';
export const SIMULASI_MEMUAT_PEMBULUH =
  'Memuat pembuluh 3D… {persen}% dari berkas lokal assets/blood-vasculature.glb';
export const SIMULASI_MEMUAT_PARSE = 'Memproses model 3D…';
export const SIMULASI_MUAT_STATUS_JANTUNG = 'Jantung … · Pembuluh …';
export const SIMULASI_MUAT_STATUS_PEMBULUH = 'Jantung ✓ · Pembuluh …';
export const SIMULASI_MUAT_STATUS_PARSE = 'Jantung ✓ · Pembuluh ✓';
// T-433: data GLB ada tapi frame pertama Canvas belum keluar.
export const SIMULASI_MEMUAT_TAMPIL = 'Menampilkan jantung 3D…';
export const SIMULASI_MUAT_STATUS_TAMPIL = 'Jantung ✓ · Pembuluh ✓ · Menyiapkan tampilan…';
export const SIMULASI_PUTAR = '▶ Putar';
// T-421: toggle sumber 3D (mockup btnSrcGlb/btnSrcProc) + status fallback.
export const SIMULASI_SUMBER_GLB = 'Sumber: GLB asli';
export const SIMULASI_SUMBER_PAHATAN = 'Sumber: Pahatan';
export const SIMULASI_GLB_GAGAL =
  'Model GLB gagal dimuat — menampilkan pahatan prosedural sebagai cadangan.';
export const SIMULASI_JEDA = '⏸ Jeda';
export const SIMULASI_DETAK_BERIKUT = 'Detak berikut';
export const SIMULASI_KECEPATAN = 'Kecepatan';
export const SIMULASI_KALIPER = 'Kaliper';
export const SIMULASI_KALIPER_NILAI = '200 ms';
export const SIMULASI_HAPTIC = 'Haptic';
export const SIMULASI_APA_TERJADI = 'Apa yang terjadi?';
export const SIMULASI_DAFTAR_JUDUL = 'Pilih irama jantung';
export const SIMULASI_LABEL_P = 'P';
export const SIMULASI_LABEL_QRS = 'QRS';
export const SIMULASI_LABEL_T = 'T';
export const SIMULASI_LABEL_PR = 'PR';
export const SIMULASI_LABEL_QT = 'QT';
// T-411: keterangan fallback 3D→2D (tidak lagi silent), kartu detail,
// readouts, tap badge, legenda.
export const SIMULASI_2D_OTOMATIS = 'Tampilan 3D dialihkan ke 2D karena performa perangkat.';
// T-423: GL tak tersedia di perangkat (mockup #glError) — 2D + banner.
// SIMULASI_2D_GAGAL dihapus: GLB-gagal ditangani T-421 (→ Pahatan).
export const SIMULASI_2D_GL = 'WebGL tidak tersedia di perangkat ini — menampilkan 2D.';
// T-418: penjelasan banner gagal (2D tetap fungsional).
export const SIMULASI_2D_GAGAL_SUB =
  'Tampilan 2D menampilkan irama yang sama dan tetap bisa diketuk untuk info.';
// T-432: Debug Remote JS aktif — GL tak tersedia, 3D tidak dirender
// (redbox "GL is currently not available" di HP Alvin 2 Des 2026).
export const SIMULASI_DEBUG_JARAK_JAUH =
  'Debug Remote JS sedang aktif — jantung 3D tidak bisa tampil.';
export const SIMULASI_DEBUG_JARAK_JAUH_SUB =
  'Matikan Debug Remote JS di menu developer (goyang HP), tutup Expo Go sepenuhnya, lalu buka lagi tautannya.';
export const SIMULASI_KETUK_INFO = 'Ketuk bagian jantung untuk melihat info';
export const SIMULASI_BAGIAN_TUTUP = 'Tutup detail';
// T-425: heading seksi kartu detail — Apa itu / Fungsinya / kaitan irama.
export const SIMULASI_BAGIAN_APA_ITU = 'Apa itu?';
export const SIMULASI_BAGIAN_FUNGSI = 'Fungsinya';
export const SIMULASI_BAGIAN_KAITAN = 'Hubungannya dengan ';
// T-420: aksi kartu detail (port mockup partDetail): irama terkait
// (pindah irama + mode + putar) dan lihat di mode terkait.
export const SIMULASI_BAGIAN_IRAMA = '▶ Putar irama terkait: ';
export const SIMULASI_BAGIAN_MODE = 'Lihat di mode ';
export const SIMULASI_DENYUT = 'Denyut';
export const SIMULASI_PR = 'Interval PR';
export const SIMULASI_QRS = 'QRS';
export const SIMULASI_QTC = 'QTc';
export const SIMULASI_FASE = 'Fase impuls';
export const SIMULASI_LEGENDA_OTOT = 'Otot jantung';
export const SIMULASI_LEGENDA_KORONER = 'Arteri koroner';
export const SIMULASI_LEGENDA_LEMAK = 'Lemak epikardium';
export const SIMULASI_LEGENDA_ART = 'Aorta & arteri pulmonal';
export const SIMULASI_LEGENDA_VEN = 'Vena kava & vena pulmonal';
export const SIMULASI_LEGENDA_KATUP = 'Katup & otot papilaris';
export const SIMULASI_LEGENDA_PILIH = 'Bagian terpilih';
export const SIMULASI_LEGENDA_IMPULS = 'Impuls / nodus aktif';
export const SIMULASI_LEGENDA_KENT = 'Jalur Kent';
export const SIMULASI_LEGENDA_EKTOPIK = 'Fokus ektopik';
export const SIMULASI_TUR_MULAI = 'Mulai tur';
export const SIMULASI_TUR_LANJUT = 'Lanjut';
export const SIMULASI_TUR_KEMBALI = 'Kembali';
export const SIMULASI_TUR_KELUAR = 'Keluar';
export const SIMULASI_TUR_SELESAI = 'Selesai';
export const SIMULASI_PILIH_IRAMA = 'Pilih irama';
/** Skala strip EKG (DESIGN §10): 25 mm/detik, 10 mm/mV. */
export const SIMULASI_SKALA = '25 mm/s · 10 mm/mV';

export const NAMA_BAGIAN_JANTUNG: Record<string, string> = {
  ventricle_l: 'Ventrikel kiri',
  ventricle_r: 'Ventrikel kanan',
  atrium_l: 'Atrium kiri',
  atrium_r: 'Atrium kanan',
  septum: 'Septum interventrikular',
  katup_mitral: 'Katup mitral',
  katup_trikuspid: 'Katup trikuspid',
  katup_aorta: 'Katup aorta',
  katup_pulmonal: 'Katup pulmonal',
  otot_papilaris: 'Otot papilaris',
  // T-431: label pembuluh (mockup realistis) — tanpa ini chip memakai
  // id mentah ('aorta'/'arteri_pulmonal') sebagai teks.
  aorta: 'Aorta',
  arteri_pulmonal: 'Arteri pulmonal',
};

export const EMERGENCY_BUTTON = 'Darurat: hubungi 119/112';

export const TAP_NADI_NOTE =
  'Perkiraan dari ketukan jari, bukan alat ukur medis.';

// Tap Nadi (T-303, PRD §11.5). TAP_NADI_SISA/TAP_NADI_JUMLAH memakai
// placeholder {detik}/{n} yang diisi UI.
export const TAP_NADI_JUDUL = 'Tap Nadi';
export const TAP_NADI_KETUK = 'Ketuk di sini';
export const TAP_NADI_SELESAI = 'Selesai';
export const TAP_NADI_ULANGI = 'Ulangi';
export const TAP_NADI_ISI = 'Isi ke wizard';
export const TAP_NADI_BELUM_CUKUP = 'Ketuk minimal 8 kali dulu ya';
export const TAP_NADI_SISA = 'Sisa {detik} detik';
export const TAP_NADI_JUMLAH = '{n} ketukan';
export const TAP_NADI_RITME_TAK_TENTU = 'Irama belum bisa ditentukan dari ketukan ini.';

// Tap Nadi visual (T-308): kartu "Kenapa penilaiannya ini" — baris cerita
// dibangun engine dari output analisisKetukan (tanpa klaim baru).
export const TAP_NADI_CERITA_JUDUL = 'Kenapa penilaiannya ini';
export const TAP_NADI_CERITA_BPM = 'Denyut: {bpm} per menit.';
export const TAP_NADI_CERITA_KATEGORI_KURANG = 'Kategori denyut: kurang dari 60.';
export const TAP_NADI_CERITA_KATEGORI_NORMAL = 'Kategori denyut: normal (60–100).';
export const TAP_NADI_CERITA_KATEGORI_LEBIH = 'Kategori denyut: lebih dari 100.';
export const TAP_NADI_CERITA_RITME_TERATUR =
  'Irama: teratur — selisih antar ketukan kecil.';
export const TAP_NADI_CERITA_RITME_LONCAT =
  'Irama: loncat — ada ketukan yang datang lebih cepat lalu disusul jeda lebih panjang.';
export const TAP_NADI_CERITA_RITME_KACAU =
  'Irama: tidak teratur — selisih antar ketukan besar.';
export const TAP_NADI_CERITA_TERBUANG =
  '{n} ketukan terbuang (terlalu cepat atau terlalu lambat) dan tidak dipakai menghitung.';
export const TAP_NADI_VISUAL = 'Ilustrasi: orang memeriksa nadi';

export const KUIS_NOTE =
  'Kasus dibangkitkan dari basis pengetahuan (data sintetis), bukan pasien nyata.';

export const LABEL_HASIL_UTAMA = 'Kemungkinan terbesar';

/** Atribusi logo hero (DESIGN §17.2, DEC-35): gambar jantung dibuat dengan AI. */
export const ATRIBUSI_JANTUNG = 'Gambar jantung dibuat dengan AI.';

// Wizard deteksi (T-107).
export const WIZARD_CUKUP = 'Cukup, lihat hasil';
export const WIZARD_MIN_SATU_JAWABAN = 'Jawab minimal 1 pertanyaan dulu ya';
export const WIZARD_KEMBALI = 'Kembali';
export const WIZARD_LANJUT = 'Lanjut';
export const MODE_AWAM_LABEL = 'Awam';
export const MODE_LANJUTAN_LABEL = 'Lanjutan';
export const WIZARD_TIDAK_TAHU = 'Tidak tahu';

// Ilustrasi langkah wizard (T-306) — label aksesibilitas tiap gambar.
export const WIZARD_VISUAL_DENYUT = 'Ilustrasi: orang memeriksa nadi';
export const WIZARD_VISUAL_GEJALA = 'Ilustrasi: orang memegang dada';
export const WIZARD_VISUAL_RISIKO = 'Ilustrasi: gaya hidup — kopi, olahraga, istirahat';
// Ilustrasi per pertanyaan gejala (T-309).
export const WIZARD_VISUAL_GEJALA_BERDEBAR =
  'Ilustrasi: orang memegang dada, jantung berdebar';
export const WIZARD_VISUAL_GEJALA_PUSING = 'Ilustrasi: orang memegang dahi, pusing';
export const WIZARD_VISUAL_GEJALA_SESAK =
  'Ilustrasi: orang sesak napas, tangan di dada';
export const WIZARD_VISUAL_GEJALA_NYERI_DADA =
  'Ilustrasi: orang memegang dada, nyeri dada';
export const WIZARD_VISUAL_GEJALA_PINGSAN = 'Ilustrasi: orang terkulai di kursi, pingsan';
export const WIZARD_VISUAL_GEJALA_LEMAS = 'Ilustrasi: orang lemas, bahu terkulai';

// Adaptif (T-301, PRD §11.3). ADAPTIF_ALASAN memakai placeholder {H1}/{H2}
// yang diisi nama 2 hipotesis teratas oleh src/engine/adaptif.ts.
export const ADAPTIF_TOMBOL = 'Pertanyaan pintar';
export const ADAPTIF_ALASAN = 'Pertanyaan ini paling membantu membedakan {H1} dan {H2}.';
export const ADAPTIF_SELESAI = 'Tidak ada pertanyaan lagi yang membantu — lihat hasil.';
export const ADAPTIF_KELUAR = 'Lihat semua pertanyaan';
export const teksLangkah = (n: number, total: number) => `Langkah ${n} dari ${total}`;

/** Judul langkah wizard deteksi per kelompok variabel (T-107). */
export const LABEL_KELOMPOK: Record<Kelompok, string> = {
  denyut: 'Denyut',
  gejala: 'Gejala',
  risiko: 'Risiko',
  ekg: 'EKG',
};

// Panel probabilitas live (T-108).
export const PELUANG_LIVE_JUDUL = 'Peluang sementara (live)';

// Layar Hasil (T-109).
export const HASIL_KENAPA = 'Kenapa hasilnya begini?';
export const HASIL_BAGAIMANA_KALAU = 'Bagaimana kalau?';
export const HASIL_SIMULASI = 'Simulasi';
export const HASIL_EKSPOR_PDF = 'Ekspor PDF';
export const HASIL_ULANGI = 'Ulangi';
export const HASIL_SEGERA = 'segera';

// Saran tindakan di Hasil (T-307, DEC-52) — deterministik dari keparahan +
// red flag; tanpa angka klinis baru dan tanpa nama obat spesifik.
export const SARAN_JUDUL = 'Saran & Tindakan Selanjutnya';
export const SARAN_DARURAT_JUDUL = 'Segera ke IGD';
export const SARAN_DARURAT_ISI = 'Segera ke IGD atau hubungi 119.';
export const SARAN_TINGGI_JUDUL = 'Konsultasi dokter jantung segera';
export const SARAN_TINGGI_ISI = 'Segera konsultasi ke dokter jantung untuk pemeriksaan lanjutan.';
export const SARAN_SEDANG_JUDUL = 'Konsultasi dokter';
export const SARAN_SEDANG_ISI = 'Konsultasi ke dokter untuk pemeriksaan lanjutan.';
export const SARAN_RENDAH_JUDUL = 'Pantau dan konsultasi bila perlu';
export const SARAN_RENDAH_ISI = 'Pantau gejalamu; konsultasi ke dokter bila gejala menetap atau memburuk.';
export const SARAN_PENGINGAT_OBAT =
  'Minum obat sesuai resep dokter yang merawatmu; bawa hasil ini saat kontrol.';
export const SARAN_TELEPON = 'Hubungi 119 sekarang';
export const SARAN_KENAPA_LABEL = 'Yang paling memengaruhi hasil';

// Cerita hasil di Kenapa (T-311) — penjelasan bahasa awam dari angka Bayes;
// semua kalimat dibangun dari pendorong(), saran seed, dan acuan seed.
export const CERITA_JUDUL = 'Cerita hasilnya';
export const CERITA_JUDUL_UTAMA = '{nama} ({persen})';
export const CERITA_PENDORONG_KUAT =
  '{pertanyaan}: {nilai} — jawaban ini sangat menaikkan {nama}.';
export const CERITA_PENDORONG = '{pertanyaan}: {nilai} — jawaban ini menaikkan {nama}.';
export const CERITA_PELEMAH_KUAT =
  '{pertanyaan}: {nilai} — jawaban ini sangat menurunkan {nama}.';
export const CERITA_PELEMAH = '{pertanyaan}: {nilai} — jawaban ini menurunkan {nama}.';
export const CERITA_PENDORONG_JUDUL = 'Yang mendukung hasil ini';
export const CERITA_PELEMAH_JUDUL = 'Yang melemahkan hasil ini';
export const CERITA_ARTI_JUDUL = 'Apa artinya buat kamu';
export const CERITA_HIDUP_SEHAT_JUDUL = 'Hidup sehat';
export const CERITA_ACUAN_JUDUL = 'Sumber';

// Ekspor PDF (T-305, PRD §11.7).
export const PDF_JUDUL = 'Hasil Deteksi Kardiologiku';
export const PDF_JAWABAN = 'Jawaban';
export const PDF_HASIL = 'Kemungkinan teratas';
export const PDF_FLAG = 'Tanda bahaya';
export const PDF_SARAN = 'Saran';
export const PDF_REFERENSI = 'Referensi';
export const PDF_TANGGAL = 'Tanggal';
export const PDF_NAMA = 'Nama';
export const PDF_MODE = 'Mode';
export const PDF_STATUS = 'Status data';
export const PDF_VERSI = 'Versi KB';
export const PDF_TAMU = 'Tamu';
export const PDF_TANPA_FLAG = 'Tidak ada tanda bahaya dari jawaban ini.';
export const PDF_SARAN_UMUM = 'Bawa hasil ini saat konsultasi ke dokter.';
export const PDF_GAGAL = 'Gagal mengekspor PDF. Coba lagi.';
export const HASIL_LIHAT_SEMUA_12 = 'Lihat semua 12';
export const HASIL_LIHAT_SEDIKIT = 'Lihat lebih sedikit';
export const HASIL_ILUSTRASI_POLA = 'Ilustrasi pola, bukan EKG pasien.';

// What-if (T-302, PRD §11.4).
export const WHATIF_JUDUL = 'Bagaimana kalau?';
export const WHATIF_KOSONG = 'Jawab dulu di Deteksi, lalu coba ubah jawabanmu di sini.';
export const WHATIF_PILIH = 'Pilih jawaban yang mau diubah';
export const WHATIF_PERINGKAT_BERUBAH = 'Peringkat 1 berubah';
export const WHATIF_SAAT_INI = 'Saat ini';
// Narasi per baris (T-312) — kalimat dihitung dari infer ulang, tanpa klaim baru.
export const WHATIF_NARASI_BERUBAH =
  'Kalau {pertanyaan} jadi {label}, {topBaru} {arah} dari {x}% ke {y}% (selisih {z} pp), karena jawaban ini {efek} {topAwal}.';
export const WHATIF_NARASI_SAMA =
  'Kalau {pertanyaan} jadi {label}, {topAwal} tetap di peringkat 1, dari {x}% ke {y}%.';
export const WHATIF_RINGKASAN = 'Perubahan paling besar: {pertanyaan} jadi {label}.';
export const WHATIF_SEBELUM = 'Sebelum';
export const WHATIF_SESUDAH = 'Sesudah';
export const BANNER_DATA_ESTIMASI_JUDUL = 'Data estimasi';
export const DIALOG_MENGERTI = 'Mengerti';
export const DIALOG_TUTUP = 'Tutup';

// Layar Kenapa (T-110).
export const KENAPA_RUMUS = 'P(H|E) ∝ P(H) × ∏ P(E|H)';
export const KENAPA_JUDUL_RUMUS = 'Rumus';
export const KENAPA_JUDUL_PRIOR = 'Peluang awal (prior)';
export const KENAPA_JUDUL_BUKTI = 'Bukti → kecocokan';
export const KENAPA_JUDUL_KALI = 'Kali, lalu normalisasi';
export const KENAPA_JUDUL_PENDORONG = 'Pendorong utama';

// Onboarding (T-111).
export const ONBOARDING_LANJUT = 'Lanjut';
export const ONBOARDING_LEWATI = 'Lewati';
export const ONBOARDING_JUDUL_1 = 'Kardiologiku';
export const ONBOARDING_SUBJUDUL_1 = 'Deteksi dini dan edukasi irama jantung.';
export const ONBOARDING_JUDUL_2 = 'Ketuk jantungnya';
export const ONBOARDING_SUBJUDUL_2 =
  'Ketuk jantung di atas untuk merasakan satu denyut.';
export const ONBOARDING_PERSETUJUAN =
  'Saya memahami bahwa hasil deteksi bukan diagnosis medis.';

// Beranda (T-111).
export const BERANDA_HALO = 'Halo';
export const BERANDA_MULAI_DETEKSI = 'Mulai Deteksi';
export const BERANDA_SIMULASI = 'Simulasi 3D';
export const BERANDA_KUIS = 'Kuis';
export const BERANDA_TAP_NADI = 'Tap Nadi';
export const BERANDA_HASIL_TERAKHIR = 'Hasil terakhir';
export const BERANDA_KUIS_KILAT_JUDUL = 'Kuis kilat';
export const BERANDA_KUIS_KILAT_ISI = '10 soal latihan — uji pemahamanmu tentang aritmia.';
export const BERANDA_KUIS_KILAT_TOMBOL = 'Mulai kuis kilat';
export const BERANDA_MITOS_LAINNYA = 'Fakta lainnya';

// Pengaturan (T-111).
export const PENGATURAN_JUDUL = 'Pengaturan';
export const PENGATURAN_TEMA = 'Tema';
export const PENGATURAN_HAPTIC = 'Haptic';
export const PENGATURAN_GERAK = 'Gerak';
export const PENGATURAN_SISTEM = 'Sistem';
export const PENGATURAN_TERANG = 'Terang';
export const PENGATURAN_GELAP = 'Gelap';
export const PENGATURAN_PENUH = 'Penuh';
export const PENGATURAN_KURANGI = 'Kurangi';
export const PENGATURAN_TAMPILAN_3D = 'Tampilan 3D';

// Tentang (T-111).
export const TENTANG_JUDUL = 'Tentang';
export const TENTANG_VERSI_KB = 'Versi KB';
export const TENTANG_STATUS_DATA = 'Status data';
export const TENTANG_ACUAN = 'Acuan';

// Gerbang awal (bug FK 2 Des 2026): inisialisasi DB gagal ⇒ tampilkan
// pesan + tombol coba lagi, jangan biarkan promise menolak tanpa tangkapan.
export const GERBANG_DB_GAGAL_JUDUL = 'Basis data gagal dimuat';
export const GERBANG_DB_GAGAL_ISI =
  'Coba tutup lalu buka lagi aplikasinya. Kalau masih gagal, coba lagi dari tombol di bawah.';
export const GERBANG_COBA_LAGI = 'Coba lagi';

// Auth (T-202). AUTH_TERKUNCI memakai placeholder {detik} yang diisi UI.
export const AUTH_GAGAL = 'Email atau kata sandi salah.';
export const AUTH_TERKUNCI = 'Terlalu banyak percobaan. Coba lagi dalam {detik} detik.';
export const AUTH_TERLALU_LAMA = 'Prosesnya terlalu lama. Coba lagi.';
export const AUTH_MEMPROSES_HASH = 'Menghitung kunci keamanan… (10–15 detik di perangkat ini)';
export const AUTH_MEMPROSES_HASH_PERSEN = 'Menghitung kunci keamanan… {persen}%';
export const AUTH_EMAIL_SUDAH_ADA = 'Email sudah terdaftar.';
export const AUTH_ADMIN_SUDAH_ADA = 'Admin sudah dibuat.';

// Validasi form auth (T-201, dipakai ulang T-203).
export const AUTH_SANDI_LAMA_SALAH = 'Kata sandi lama salah.';
export const AUTH_NAMA_KOSONG = 'Nama wajib diisi.';
export const AUTH_EMAIL_TIDAK_VALID = 'Format email tidak valid.';
export const AUTH_SANDI_PENDEK = 'Kata sandi minimal 8 karakter.';
export const AUTH_KONFIRMASI_BEDA = 'Konfirmasi kata sandi tidak sama.';

// Masuk (T-203, DESIGN §18.2).
export const AUTH_MASUK_JUDUL = 'Masuk ke Kardiologiku';
export const AUTH_MASUK_EMAIL = 'Email';
export const AUTH_MASUK_SANDI = 'Kata sandi';
export const AUTH_MASUK_TOMBOL = 'Masuk';
export const AUTH_MASUK_TAMU = 'Masuk sebagai Tamu';
export const AUTH_MASUK_BELUM_PUNYA = 'Belum punya akun? Daftar';

// Daftar (T-203).
export const AUTH_DAFTAR_JUDUL = 'Buat Akun';
export const AUTH_DAFTAR_NAMA = 'Nama';
export const AUTH_DAFTAR_EMAIL = 'Email';
export const AUTH_DAFTAR_SANDI = 'Kata sandi';
export const AUTH_DAFTAR_KONFIRMASI = 'Ulangi kata sandi';
export const AUTH_DAFTAR_TOMBOL = 'Daftar';
export const AUTH_DAFTAR_SUDAH_PUNYA = 'Sudah punya akun? Masuk';

// Meter kekuatan sandi (T-203, DESIGN §18.2: "kekuatan: [##-]").
export const AUTH_SANDI_KEKUATAN = 'kekuatan:';
export const AUTH_SANDI_LEMAH = 'Lemah';
export const AUTH_SANDI_SEDANG = 'Sedang';
export const AUTH_SANDI_KUAT = 'Kuat';
export const AUTH_TAMPIL_SANDI = 'Tampilkan kata sandi';
export const AUTH_SEMBUNYI_SANDI = 'Sembunyikan kata sandi';

// Strip chip layar auth (DEC-49).
export const AUTH_CHIP_IRAMA = '12 irama jantung';
export const AUTH_CHIP_BAYES = 'Teorema Bayes';
export const AUTH_CHIP_OFFLINE = '100% offline';

// Kelola pengguna (T-207).
export const ADMIN_JUDUL = 'Kelola Pengguna';
export const ADMIN_TERAKHIR = 'Tidak dapat dilakukan: ini satu-satunya admin.';
export const ADMIN_NONAKTIF = 'Nonaktif';
export const ADMIN_AKTIFKAN = 'Aktifkan';
export const ADMIN_NONAKTIFKAN = 'Nonaktifkan';
export const ADMIN_HAPUS = 'Hapus';
export const ADMIN_HAPUS_JUDUL = 'Hapus pengguna?';
export const ADMIN_HAPUS_ISI =
  'Pengguna {nama} dan seluruh riwayatnya akan dihapus permanen.';
export const ADMIN_KOSONG = 'Belum ada pengguna.';
export const ADMIN_GAGAL = 'Aksi gagal. Coba lagi.';

// Profil (T-206).
export const PROFIL_JUDUL = 'Profil';
export const PROFIL_PERAN_USER = 'Pengguna';
export const PROFIL_PERAN_PAKAR = 'Pakar';
export const PROFIL_PERAN_ADMIN = 'Admin';
export const PROFIL_GANTI_SANDI = 'Ganti Kata Sandi';
export const PROFIL_SANDI_LAMA = 'Kata sandi lama';
export const PROFIL_SANDI_BARU = 'Kata sandi baru';
export const PROFIL_KONFIRMASI_SANDI = 'Ulangi kata sandi baru';
export const PROFIL_SANDI_BERHASIL = 'Kata sandi berhasil diganti.';
export const PROFIL_HAPUS_AKUN = 'Hapus Akun';
export const PROFIL_HAPUS_JUDUL = 'Hapus akun?';
export const PROFIL_HAPUS_ISI =
  'Akun dan seluruh riwayat deteksi Anda akan dihapus permanen dan tidak bisa dikembalikan.';
export const PROFIL_KELUAR = 'Keluar';
export const PROFIL_TAMU = 'Anda masuk sebagai tamu. Daftar untuk menyimpan riwayat.';
export const PROFIL_MODE_PAKAR = 'Mode Pakar';

// Mode Pakar (T-506).
export const PAKAR_JUDUL = 'Mode Pakar';
export const PAKAR_HIPOTESIS = 'Hipotesis';
export const PAKAR_VARIABEL = 'Variabel';
export const PAKAR_ARTIKEL = 'Artikel';
export const PAKAR_SOAL = 'Soal';
export const PAKAR_RIWAYAT = 'Riwayat perubahan';
export const PAKAR_VERSI = 'Versi KB';
export const PAKAR_ALASAN_LABEL = 'Alasan perubahan (wajib)';
export const PAKAR_ALASAN_WAJIB = 'Alasan wajib diisi.';
export const PAKAR_P_TIDAK_VALID = 'Nilai peluang harus di antara 0 dan 1 (tidak termasuk 0 dan 1).';
export const PAKAR_TIDAK_BOLEH_KB = 'Hanya Pakar atau Admin yang boleh mengubah basis pengetahuan.';
export const PAKAR_TIDAK_BOLEH_KONTEN = 'Hanya Pakar atau Admin yang boleh mengelola konten.';
export const PAKAR_TIDAK_DITEMUKAN = 'Data tidak ditemukan.';
export const PAKAR_GAGAL_MUAT = 'Mode Pakar tidak bisa dimuat. Coba lagi.';
export const PAKAR_SUMBER_TIDAK_ADA = 'Sumber tidak ditemukan.';
export const PAKAR_STATUS_TIDAK_VALID = 'Status tidak valid.';
export const PAKAR_TIDAK_ADA_PERUBAHAN = 'Tidak ada perubahan yang disimpan.';
export const PAKAR_SOAL_TIDAK_VALID =
  'Soal tidak valid: pertanyaan, penjelasan, dan kunci jawaban wajib diisi.';
export const PAKAR_PRIOR_LABEL = 'Prior';
export const PAKAR_NAMA_LABEL = 'Nama';
export const PAKAR_RINGKAS_LABEL = 'Ringkasan';
export const PAKAR_DESKRIPSI_LABEL = 'Deskripsi';
export const PAKAR_SARAN_LABEL = 'Saran';
export const PAKAR_KEPARAHAN_LABEL = 'Keparahan';
export const PAKAR_STATUS_LABEL = 'Status';
export const PAKAR_ACUAN_LABEL = 'Sumber acuan';
export const PAKAR_PERTANYAAN_LABEL = 'Pertanyaan';
export const PAKAR_BANTUAN_LABEL = 'Bantuan';
export const PAKAR_SIMPAN = 'Simpan perubahan';
export const PAKAR_BERHASIL = 'Perubahan tersimpan. Versi KB naik.';
export const PAKAR_TAMBAH_SOAL = 'Tambah soal';
export const PAKAR_SOAL_BARU_JUDUL = 'Soal baru';
export const PAKAR_EKSPOR = 'Ekspor KB (JSON)';
export const PAKAR_IMPOR = 'Impor KB';
export const PAKAR_IMPOR_JUDUL = 'Impor basis pengetahuan?';
export const PAKAR_IMPOR_KONFIRMASI = 'Ya, impor';
export const PAKAR_IMPOR_ISI =
  'Impor akan mengganti seluruh basis pengetahuan dengan isi JSON ini. Perubahan dicatat di log dan versi KB naik.';
export const PAKAR_IMPOR_TEMPEL = 'Tempel JSON basis pengetahuan di sini';
export const PAKAR_IMPOR_BERHASIL = 'Basis pengetahuan berhasil diimpor.';
export const PAKAR_EKSPOR_BERHASIL = 'Berkas KB siap dibagikan.';
export const PAKAR_IMPOR_STRUKTUR =
  'Struktur basis pengetahuan tidak boleh berubah saat impor (ID hipotesis/variabel dan nilai tidak boleh ditambah atau dihapus).';
export const PAKAR_IMPOR_JSON_TIDAK_VALID = 'Berkas bukan JSON yang valid.';

export const PROFIL_KELOLA_PENGGUNA = 'Kelola Pengguna';

// Riwayat (T-205).
export const RIWAYAT_JUDUL = 'Riwayat';
export const RIWAYAT_TAMU = 'Masuk untuk menyimpan riwayat.';
export const RIWAYAT_MASUK_DULU = 'Masuk untuk melihat riwayat.';
export const RIWAYAT_KOSONG = 'Belum ada riwayat deteksi.';
export const RIWAYAT_HAPUS = 'Hapus';
export const RIWAYAT_VERSI_KB = 'Versi KB';

// Tren riwayat (T-304).
export const TREN_JUDUL = 'Tren deteksi';
export const TREN_KOSONG = 'Belum ada data tren — simpan hasil deteksi dulu.';
export const TREN_HITUNGAN = '{nama}: {n}×';

// Setup Admin (T-201).
export const SETUP_ADMIN_JUDUL = 'Buat Admin Pertama';
export const SETUP_ADMIN_SUBJUDUL = 'Akun admin pertama untuk mengelola aplikasi ini.';
export const SETUP_ADMIN_NAMA = 'Nama';
export const SETUP_ADMIN_EMAIL = 'Email';
export const SETUP_ADMIN_SANDI = 'Kata sandi';
export const SETUP_ADMIN_KONFIRMASI = 'Ulangi kata sandi';
export const SETUP_ADMIN_BUAT = 'Buat Admin';

// Edukasi (T-502).
export const EDUKASI_JUDUL = 'Edukasi';
export const EDUKASI_SAPA_TAMU = 'Halo! Yuk belajar tentang jantung.';
export const EDUKASI_XP = 'XP';
export const EDUKASI_RANGKAIAN = 'Rangkaian';
export const EDUKASI_HARI = 'hari';
export const EDUKASI_XP_KOSONG =
  'Belum ada XP. Baca artikel atau main kuis untuk mulai mengumpulkan XP.';
export const EDUKASI_MASUK_SIMPAN = 'Masuk untuk menyimpan XP dan rangkaian belajarmu.';
export const EDUKASI_REKOMENDASI_JUDUL = 'Rekomendasi untukmu';
export const EDUKASI_REKOMENDASI_KOSONG =
  'Rekomendasi muncul setelah kamu melakukan deteksi dan belajar.';
export const EDUKASI_LANJUTKAN_JUDUL = 'Lanjutkan membaca';
export const EDUKASI_LANJUTKAN_KOSONG = 'Belum ada artikel yang sedang kamu baca.';
export const EDUKASI_LANJUTKAN_TOMBOL = 'Lanjutkan';
export const EDUKASI_LANJUTKAN_PERSEN = '{persen} dibaca';
export const EDUKASI_KUIS_HARI_INI = 'Kuis hari ini';
export const EDUKASI_KUIS_HARI_INI_KOSONG = 'Kuis hari ini segera hadir.';
export const EDUKASI_KUIS_HARI_INI_MULAI = 'Mulai kuis hari ini';
export const EDUKASI_PETA_JUDUL = 'Peta Belajar';
export const EDUKASI_PETA_SEGERA = 'Peta Belajar segera hadir — 14 topik menunggumu.';
export const EDUKASI_SEGMENT_BELAJAR = 'Belajar';
export const EDUKASI_SEGMENT_ARTIKEL = 'Artikel';
export const EDUKASI_SEGMENT_KUIS = 'Kuis';
export const EDUKASI_SEGMENT_REFERENSI = 'Referensi';
export const EDUKASI_CARI = 'Cari artikel…';
export const EDUKASI_SEMUA = 'Semua';
export const EDUKASI_ARTIKEL_KOSONG = 'Belum ada artikel.';
export const EDUKASI_KUIS_KOSONG = 'Kuis segera hadir. Sementara itu, baca artikel dulu yuk.';
export const EDUKASI_JURNAL_JUDUL = 'Jurnal';
export const EDUKASI_JURNAL_KOSONG = 'Jurnal dari PubMed segera hadir.';
export const EDUKASI_JURNAL_LIHAT = 'Lihat jurnal';
export const EDUKASI_JURNAL_MEMUAT = 'Memuat jurnal…';
export const EDUKASI_JURNAL_TERSIMPAN = 'Data tersimpan';
export const EDUKASI_JURNAL_TIDAK_ADA = 'Belum ada jurnal. Periksa koneksimu lalu coba lagi.';
export const EDUKASI_JURNAL_BUKA = 'Buka di PubMed';
export const EDUKASI_BERITA_JUDUL = 'Berita';
export const EDUKASI_BERITA_KOSONG = 'Belum ada berita.';
export const EDUKASI_BERITA_LIHAT = 'Lihat berita';
export const EDUKASI_BERITA_TAMBAH = 'Tambah berita';
export const EDUKASI_BERITA_SIMPAN = 'Simpan berita';
export const EDUKASI_BERITA_UBAH = 'Ubah';
export const EDUKASI_BERITA_HAPUS = 'Hapus';
export const EDUKASI_BERITA_BUKA = 'Buka tautan';
export const EDUKASI_BERITA_LABEL_JUDUL = 'Judul';
export const EDUKASI_BERITA_LABEL_RINGKASAN = 'Ringkasan (maks 200 karakter)';
export const EDUKASI_BERITA_LABEL_SUMBER = 'Nama sumber';
export const EDUKASI_BERITA_LABEL_URL = 'Tautan';
export const EDUKASI_BERITA_LABEL_TANGGAL = 'Tanggal (YYYY-MM-DD)';
export const EDUKASI_BERITA_LABEL_GAMBAR = 'Gambar (opsional)';
export const EDUKASI_BERITA_LABEL_FEED = 'URL feed JSON (opsional)';
export const EDUKASI_BERITA_FEED_MUAT = 'Simpan & muat feed';
export const EDUKASI_BERITA_HAPUS_JUDUL = 'Hapus berita?';
export const EDUKASI_BERITA_HAPUS_ISI = 'Berita "{judul}" akan dihapus.';
export const EDUKASI_BERITA_TIDAK_BOLEH = 'Hanya Pakar atau Admin yang boleh mengelola berita.';
export const EDUKASI_BERITA_JUDUL_WAJIB = 'Judul wajib diisi.';
export const EDUKASI_BERITA_SUMBER_WAJIB = 'Nama sumber wajib diisi.';
export const EDUKASI_BERITA_URL_WAJIB = 'Tautan wajib diisi.';
export const EDUKASI_BERITA_URL_TIDAK_VALID = 'Tautan harus diawali http:// atau https://.';
export const EDUKASI_BERITA_RINGKASAN_PANJANG = 'Ringkasan maksimal 200 karakter.';
export const EDUKASI_BERITA_FEED_TIDAK_VALID = 'Feed berita tidak valid.';
export const EDUKASI_MITOS_JUDUL = 'Mitos & Fakta';
export const EDUKASI_MITOS_KETUK = 'Ketuk kartu untuk melihat penjelasannya.';
export const EDUKASI_MITOS_LABEL = 'Mitos';
export const EDUKASI_FAKTA_LABEL = 'Fakta';
export const EDUKASI_GLOSARIUM_JUDUL = 'Glosarium';

// Pembaca artikel (T-509).
export const EDUKASI_PROGRES_BACA = 'Progres baca';
export const EDUKASI_TANDA_SELESAI = 'Tandai selesai';
export const PEMBACA_SUDAH_DIBACA = 'Sudah dibaca';
export const EDUKASI_KUIS_TOPIK_INI = 'Kuis topik ini';
export const EDUKASI_ARTIKEL_TAK_DITEMUKAN = 'Artikel tidak ditemukan.';
export const EDUKASI_BLOK_TAK_DIKENAL = 'Blok ini tidak bisa ditampilkan.';
export const EDUKASI_VIDEO_TONTON = 'Tonton di YouTube';
export const EDUKASI_VIDEO_EKSTERNAL = 'Video eksternal (YouTube)';
export const EDUKASI_VIDEO_BUTUH_INTERNET = 'Video streaming — butuh koneksi internet.';
export const EDUKASI_VIDEO_OFFLINE =
  'Kamu sedang offline — video tidak bisa diputar. Artikel tetap bisa dibaca.';
export const EDUKASI_VIDEO_BUNDEL_SEGERA = 'Video ini akan tersedia di dalam aplikasi.';
export const EDUKASI_VIDEO_GAGAL = 'Video tidak bisa diputar.';
export const EDUKASI_GIF_GAGAL = 'GIF tidak bisa ditampilkan.';
export const EDUKASI_DIVALIDASI = 'Divalidasi pakar';
export const EDUKASI_DRAF_BELUM_DIVALIDASI = 'Draf, belum divalidasi';
export const EDUKASI_MENIT_BACA = 'menit baca';
export const EDUKASI_TUTUP = 'Tutup';
export const EDUKASI_CALLOUT_INFO = 'Info';
export const EDUKASI_CALLOUT_PERINGATAN = 'Peringatan';
export const EDUKASI_CALLOUT_TIPS = 'Tips';
export const EDUKASI_CEK_PAHAM_SEGERA = 'Soal cek-paham segera hadir.';
export const EDUKASI_SUMBER_JUDUL = 'Sumber';
export const EDUKASI_WIDGET_EKG = 'Strip EKG interaktif';
export const EDUKASI_WIDGET_KONDUKSI = 'Jalur konduksi jantung';
export const EDUKASI_WIDGET_BAYES = 'Teorema Bayes interaktif';
export const EDUKASI_WIDGET_NADI = 'Hitung nadimu';
export const EDUKASI_WIDGET_BANDINGKAN = 'Bandingkan dua irama';
export const WIDGET_GAGAL_JUDUL = 'Bagian ini tidak bisa ditampilkan';
export const WIDGET_GAGAL_ISI = 'Ada galat di bagian ini. Bagian lain tetap bisa dipakai.';
export const WIDGET_TIDAK_VALID =
  'Widget ini tidak bisa ditampilkan karena datanya tidak valid.';
export const MUAT_ARTIKEL = 'Memuat artikel…';
export const MUAT_SOAL = 'Memuat soal…';
export const MUAT_EDUKASI = 'Memuat konten Edukasi…';
export const MUAT_APLIKASI = 'Memuat aplikasi…';
export const MUAT_GERBANG = 'Memuat basis data…';
export const MUAT_BERITA = 'Memuat berita…';
export const MUAT_RIWAYAT = 'Memuat riwayat…';
export const MUAT_PAKAR = 'Memuat Mode Pakar…';
export const MUAT_LENCANA = 'Memuat lencana…';
export const MUAT_VIDEO = 'Memuat video…';
export const EDUKASI_KONDUKSI_NORMAL = 'Konduksi normal';
export const EDUKASI_KONDUKSI_WPW = 'Konduksi WPW (jalur tambahan)';
export const EDUKASI_NORMAL = 'Normal';
export const EDUKASI_WPW = 'WPW';
export const EDUKASI_EKG_IRAMA = 'Irama';
export const EDUKASI_EKG_BPM = 'Denyut (BPM)';
export const EDUKASI_BAYES_PRIOR = 'Prior';
export const EDUKASI_BAYES_POSTERIOR = 'Posterior';
export const EDUKASI_BAYES_LIKELIHOOD = 'Likelihood';
export const EDUKASI_BPM_LAMBAT = 'Lambat · < 60 bpm';
export const EDUKASI_BPM_NORMAL = 'Normal · 60–100 bpm';
export const EDUKASI_BPM_CEPAT = 'Cepat · > 100 bpm';
export const EDUKASI_NADI_CARA_1 = 'Raba nadi di pergelangan tangan.';
export const EDUKASI_NADI_CARA_2 = 'Hitung ketukan selama 15 detik.';
export const EDUKASI_NADI_CARA_3 = 'Kali 4 untuk mendapatkan BPM.';
export const EDUKASI_NADI_ULANGI = 'Ulangi';
export const EDUKASI_BANDINGKAN_A = 'Irama A';
export const EDUKASI_BANDINGKAN_B = 'Irama B';
export const EDUKASI_BANDINGKAN_PEMBANDING = 'Pembanding';

// Kuis (T-513, PRD §14.4).
export const KUIS_JUDUL = 'Kuis';
export const KUIS_MODE_LATIHAN = 'Latihan adaptif';
export const KUIS_MODE_LATIHAN_DESKRIPSI =
  'Soal dipilih dari topik yang penguasaanmu paling belum pasti.';
export const KUIS_MODE_UJIAN = 'Ujian topik';
export const KUIS_MODE_UJIAN_DESKRIPSI = '10 soal dari satu topik pilihanmu.';
export const KUIS_MODE_EKG = 'Baca EKG';
export const KUIS_MODE_EKG_DESKRIPSI = '10 strip EKG sintetis untuk dibaca.';
export const KUIS_MODE_KASUS = 'Kasus pasien virtual';
export const KUIS_MODE_KASUS_DESKRIPSI =
  '10 pasien sintetis — tebak iramanya dari gejala dan temuan.';
export const KUIS_MODE_HARIAN = 'Tantangan harian';
export const KUIS_MODE_HARIAN_DESKRIPSI = '5 soal dari rekomendasi belajarmu.';
export const KUIS_PILIH_MODE = 'Pilih mode kuis';
export const KUIS_PILIH_TOPIK = 'Pilih topik ujian';
export const KUIS_CEK = 'Cek jawaban';
export const KUIS_PILIH_JAWABAN_DULU = 'Pilih jawaban dulu yuk.';
export const KUIS_LANJUT = 'Lanjut';
export const KUIS_SEBELUMNYA = 'Sebelumnya';
export const KUIS_BENAR = 'Tepat.';
export const KUIS_SALAH = 'Belum tepat. Yuk lihat penjelasannya.';
export const KUIS_PENJELASAN = 'Penjelasan';
export const KUIS_SUMBER = 'Sumber';
export const KUIS_BACA_ARTIKEL = 'Baca artikel terkait';
export const KUIS_PL_NAIK = 'Penguasaan naik';
export const KUIS_PL_TURUN = 'Penguasaan turun';
export const KUIS_PL_TETAP = 'Penguasaan';
export const KUIS_RINGKASAN_JUDUL = 'Ringkasan sesi';
export const KUIS_SKOR = 'Skor';
export const KUIS_MAIN_LAGI = 'Main lagi';
export const KUIS_KEMBALI_EDUKASI = 'Kembali ke Edukasi';
export const KUIS_JAWAB_DI_KUIS = 'Jawab di Kuis';
export const KUIS_GAMBAR_PERBESAR = 'Ketuk untuk memperbesar';
export const KUIS_GAMBAR_KECIL = 'Ketuk untuk mengecilkan';
export const KUIS_TAMU_CATATAN =
  'Kamu bermain sebagai tamu — progres hanya tersimpan di sesi ini.';
export const KUIS_HITUNG_MASUKKAN = 'Masukkan jawaban angka';
export const KUIS_KOSONG = 'Belum ada soal.';
export const KUIS_SELESAI = 'Sesi selesai';
export const KUIS_REKOMENDASI_JUDUL = 'Pelajari lebih lanjut';
export const KUIS_XP_SEGERA = 'XP dan lencana segera hadir.';

// Gamifikasi (T-514, DESIGN §19.5 — kata-kata kanonik, jangan diubah).
export const MASTERY_NAIK = 'Penguasaan naik dari {a} ke {b}.';
export const XP_TAMBAH = '+{n} XP';
export const STREAK = 'Rangkaian {n} hari';
export const BELUM_DIKUASAI = 'Belum dikuasai, ayo coba lagi.';
export const GAMIFIKASI_LEVEL = 'Level';
export const GAMIFIKASI_LENCANA_JUDUL = 'Lencana';
export const GAMIFIKASI_LENCANA_KOSONG =
  'Belum ada lencana. Selesaikan artikel atau kuis untuk meraih lencana pertamamu.';
export const GAMIFIKASI_LENCANA_GAGAL_MUAT =
  'Lencana tidak bisa dimuat. Coba lagi.';
export const GAMIFIKASI_LENCANA_BARU = 'Lencana baru';
export const GAMIFIKASI_TERKUNCI = 'Terkunci';
export const EDUKASI_LIHAT_LENCANA = 'Lihat semua lencana';
export const KUIS_PERTANYAAN = 'Pertanyaan';
export const KUIS_BENAR_SALAH_BENAR = 'Benar';
export const KUIS_BENAR_SALAH_SALAH = 'Salah';
export const KUIS_URUT_PETUNJUK = 'Susun urutan yang benar dengan tombol naik dan turun.';
export const KUIS_COCOK_PETUNJUK = 'Ketuk satu butir kiri, lalu pasangannya di kanan.';
export const KUIS_PASANGAN_BENAR = 'Pasangan benar';
export const KUIS_PASANGAN_SALAH = 'Pasangan belum tepat';
export const KUIS_TOPIK = 'Topik';
export const KUIS_SOAL_KE = 'Soal {n} dari {total}';
