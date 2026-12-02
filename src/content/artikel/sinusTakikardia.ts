// Artikel seed T-511: sinus takikardia (topik sinus).
import type { ArtikelSeed } from '../artikelSchema';

export const ARTIKEL_SINUS_TAKIKARDIA: ArtikelSeed = {
  id: 'art-sinus-takikardia',
  judul: 'Sinus Takikardia: Jantung Berdetak Cepat',
  topikId: 'sinus',
  sumberId: 'acc_svt_2015',
  status: 'siap',
  menitBaca: 3,
  blok: [
    {
      tipe: 'paragraf',
      teks: 'Sinus [[istilah:takikardia]] berarti denyut di atas 100 kali per menit dengan irama teratur, dan asal impulsnya tetap dari nodus SA. Ini sering merupakan respons wajar tubuh terhadap demam, cemas, nyeri, kafein, olahraga, dehidrasi, atau anemia.',
    },
    {
      tipe: 'gambar',
      ilustrasiId: 'il_ekg_sinus_takikardia',
      alt: 'Strip EKG sinus takikardia',
      keterangan: 'Strip EKG sinus takikardia: teratur, di atas 100 kali per menit.',
    },
    { tipe: 'judul', teks: 'Kapan perlu diperiksa?', level: 2 },
    {
      tipe: 'paragraf',
      teks: 'Atasi pemicunya dulu: istirahat, cukup cairan, dan kurangi kafein. Periksakan ke dokter bila denyut cepat berlangsung lama tanpa sebab yang jelas.',
    },
    {
      tipe: 'daftar',
      butir: [
        'Demam atau nyeri bisa menaikkan denyut.',
        'Kafein dan kurang tidur juga sering jadi pemicu.',
        'Denyut cepat yang menetap tanpa sebab jelas perlu diperiksa.',
      ],
    },
    { tipe: 'interaktif', widget: 'ekg-slider' },
    { tipe: 'cek-paham', soalId: 'S-sinus-02' },
    { tipe: 'sumber', sumberIds: ['acc_svt_2015'] },
  ],
};
