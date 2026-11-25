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

export const EMERGENCY_BUTTON = 'Darurat: hubungi 119/112';

export const TAP_NADI_NOTE =
  'Perkiraan dari ketukan jari, bukan alat ukur medis.';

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
export const HASIL_LIHAT_SEMUA_12 = 'Lihat semua 12';
export const HASIL_LIHAT_SEDIKIT = 'Lihat lebih sedikit';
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
