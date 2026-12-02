// Artikel seed T-511: sindrom WPW (topik wpw).
import type { ArtikelSeed } from '../artikelSchema';

export const ARTIKEL_WPW: ArtikelSeed = {
  id: 'art-wpw',
  judul: 'Sindrom WPW: Jalur Listrik Tambahan',
  topikId: 'wpw',
  sumberId: 'esc_svt_2019',
  status: 'siap',
  menitBaca: 3,
  blok: [
    {
      tipe: 'paragraf',
      teks: 'Pada sindrom Wolff-Parkinson-White (WPW), ada jalur tambahan (berkas Kent) antara [[istilah:atrium]] dan [[istilah:ventrikel]] yang melewati nodus AV, sehingga ventrikel terangsang lebih awal. EKG menunjukkan [[istilah:pr]] pendek dan gelombang delta, dan kondisi ini memudahkan terjadinya SVT.',
    },
    {
      tipe: 'gambar',
      ilustrasiId: 'il_ekg_wpw',
      alt: 'Strip EKG WPW',
      keterangan: 'Strip EKG WPW: PR pendek dan gelombang delta.',
    },
    { tipe: 'judul', teks: 'Apa yang perlu dilakukan?', level: 2 },
    {
      tipe: 'paragraf',
      teks: 'Periksakan ke dokter spesialis jantung untuk evaluasi dan tata laksana. WPW sering ditemukan secara tidak sengaja saat EKG, dan tidak semua kasus menimbulkan keluhan.',
    },
    { tipe: 'interaktif', widget: 'ekg-slider' },
    { tipe: 'cek-paham', soalId: 'S-wpw-01' },
    { tipe: 'sumber', sumberIds: ['esc_svt_2019'] },
  ],
};
