// Artikel seed T-511: sindrom long QT (topik long_qt).
import type { ArtikelSeed } from '../artikelSchema';

export const ARTIKEL_LONG_QT: ArtikelSeed = {
  id: 'art-long-qt',
  judul: 'Sindrom Long QT: Pemulihan Listrik yang Memanjang',
  topikId: 'long_qt',
  sumberId: 'hrs_inherited_2013',
  status: 'siap',
  menitBaca: 3,
  blok: [
    {
      tipe: 'paragraf',
      teks: 'Pada sindrom long QT, fase pemulihan listrik ventrikel memanjang ([[istilah:qt]] memanjang). Kondisi ini bisa bawaan atau akibat obat dan gangguan elektrolit, dan berisiko memicu torsades de pointes — sejenis [[istilah:aritimia]] ventrikel yang berbahaya.',
    },
    {
      tipe: 'gambar',
      ilustrasiId: 'il_ekg_long_qt',
      alt: 'Strip EKG long QT',
      keterangan: 'Strip EKG long QT: interval QT memanjang.',
    },
    { tipe: 'judul', teks: 'Apa yang perlu dilakukan?', level: 2 },
    {
      tipe: 'paragraf',
      teks: 'Periksakan ke dokter spesialis jantung. Hindari obat pemicu sesuai arahan dokter, dan ceritakan riwayat pingsan atau keluarga yang meninggal mendadak bila ada.',
    },
    { tipe: 'interaktif', widget: 'ekg-slider' },
    { tipe: 'cek-paham', soalId: 'S-lqt-01' },
    { tipe: 'sumber', sumberIds: ['hrs_inherited_2013'] },
  ],
};
