// Artikel seed T-511: sinus bradikardia (topik sinus).
import type { ArtikelSeed } from '../artikelSchema';

export const ARTIKEL_SINUS_BRADIKARDIA: ArtikelSeed = {
  id: 'art-sinus-bradikardia',
  judul: 'Sinus Bradikardia: Jantung Berdetak Lambat',
  topikId: 'sinus',
  sumberId: 'acc_brady_2018',
  status: 'siap',
  menitBaca: 3,
  blok: [
    {
      tipe: 'paragraf',
      teks: 'Sinus [[istilah:bradikardia]] berarti denyut di bawah 60 kali per menit dengan irama teratur. Ini bisa normal pada atlet atau saat tidur, tetapi perlu dievaluasi bila disertai pusing, lemas, atau pingsan.',
    },
    {
      tipe: 'gambar',
      ilustrasiId: 'il_ekg_sinus_bradikardia',
      alt: 'Strip EKG sinus bradikardia',
      keterangan: 'Strip EKG sinus bradikardia: teratur, di bawah 60 kali per menit.',
    },
    { tipe: 'judul', teks: 'Kapan perlu diperiksa?', level: 2 },
    {
      tipe: 'paragraf',
      teks: 'Periksakan ke dokter bila ada pusing, mudah lelah, atau pingsan. Dokter akan menilai apakah denyut lambat itu wajar untuk kondisi tubuhmu atau perlu penanganan lebih lanjut.',
    },
    {
      tipe: 'callout',
      gaya: 'tips',
      teks: 'Atlet terlatih sering punya denyut istirahat di bawah 60 tanpa keluhan — itu umumnya normal.',
    },
    { tipe: 'interaktif', widget: 'ekg-slider' },
    { tipe: 'cek-paham', soalId: 'S-sinus-03' },
    { tipe: 'sumber', sumberIds: ['acc_brady_2018'] },
  ],
};
