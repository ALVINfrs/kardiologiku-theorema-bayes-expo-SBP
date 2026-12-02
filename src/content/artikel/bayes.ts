// Artikel seed T-511: Teorema Bayes (topik bayes).
import type { ArtikelSeed } from '../artikelSchema';

export const ARTIKEL_BAYES: ArtikelSeed = {
  id: 'art-bayes',
  judul: 'Teorema Bayes: Cara Aplikasi Ini Menilai Kemungkinan',
  topikId: 'bayes',
  sumberId: 'wiki_bayes',
  status: 'siap',
  menitBaca: 4,
  blok: [
    {
      tipe: 'paragraf',
      teks: 'Aplikasi ini tidak menebak. Ia memakai Teorema Bayes: peluang sebuah [[istilah:aritimia]] diperbarui dari peluang awal ([[istilah:prior]]) dengan bukti yang kamu isi — denyut, gejala, dan temuan [[istilah:ekg]].',
    },
    {
      tipe: 'gambar',
      ilustrasiId: 'il_bayes_alur',
      alt: 'Alur Bayes: prior kali likelihood menjadi posterior',
      keterangan: 'Alur Bayes: prior × likelihood → posterior.',
    },
    { tipe: 'judul', teks: 'Tiga istilah kuncinya', level: 2 },
    {
      tipe: 'daftar',
      butir: [
        'Prior: peluang awal sebelum ada bukti (misalnya seberapa umum suatu irama).',
        'Likelihood: seberapa cocok bukti yang ada dengan tiap irama.',
        'Posterior: peluang akhir sesudah bukti diperhitungkan — inilah yang ditampilkan aplikasi.',
      ],
    },
    {
      tipe: 'paragraf',
      teks: 'Contoh: prior fibrilasi atrium 0,30, likelihood bukti 0,8, dan likelihood bila bukan fibrilasi atrium 0,2 — posteriornya 0,63. Geser sendiri di widget bawah ini.',
    },
    {
      tipe: 'interaktif',
      widget: 'bayes-slider',
      props: { hipotesisA: 'Fibrilasi atrium', hipotesisB: 'Bukan fibrilasi atrium' },
    },
    { tipe: 'cek-paham', soalId: 'S-bayes-01' },
    { tipe: 'sumber', sumberIds: ['wiki_bayes'] },
  ],
};
