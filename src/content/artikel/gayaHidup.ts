// Artikel seed T-511: gaya hidup (topik gaya_hidup).
import type { ArtikelSeed } from '../artikelSchema';

export const ARTIKEL_GAYA_HIDUP: ArtikelSeed = {
  id: 'art-gaya-hidup',
  judul: 'Gaya Hidup untuk Jantung yang Lebih Sehat',
  topikId: 'gaya_hidup',
  sumberId: 'nhlbi_aritmia',
  status: 'siap',
  menitBaca: 3,
  blok: [
    {
      tipe: 'paragraf',
      teks: 'Banyak pemicu [[istilah:aritimia]] yang bisa dikurangi dari kebiasaan sehari-hari. Kafein berlebih, kurang tidur, stres, dan dehidrasi termasuk pemicu yang sering dilaporkan — dan semuanya bisa mulai diperbaiki tanpa obat.',
    },
    {
      tipe: 'gambar',
      ilustrasiId: 'il_nadi_cara',
      alt: 'Cara meraba nadi dan menghitung',
      keterangan: 'Biasakan memeriksa nadimu sendiri: raba, hitung 15 detik, kali 4.',
    },
    { tipe: 'judul', teks: 'Lima kebiasaan yang membantu', level: 2 },
    {
      tipe: 'daftar',
      butir: [
        'Tidur cukup dan teratur.',
        'Batasi kafein, terutama bila denyut sering cepat.',
        'Minum cukup cairan dan jangan lewatkan makan.',
        'Kelola stres dengan cara yang kamu sukai.',
        'Olahraga teratur sesuai anjuran dokter.',
      ],
    },
    {
      tipe: 'callout',
      gaya: 'info',
      teks: 'Gaya hidup membantu mengurangi pemicu, tetapi bukan pengganti pemeriksaan dokter bila keluhan berulang.',
    },
    { tipe: 'interaktif', widget: 'nadi-hitung' },
    { tipe: 'cek-paham', soalId: 'S-gaya-01' },
    { tipe: 'sumber', sumberIds: ['nhlbi_aritmia'] },
  ],
};
