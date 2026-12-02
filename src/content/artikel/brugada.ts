// Artikel seed T-511: sindrom Brugada (topik brugada).
import type { ArtikelSeed } from '../artikelSchema';

export const ARTIKEL_BRUGADA: ArtikelSeed = {
  id: 'art-brugada',
  judul: 'Sindrom Brugada: Pola EKG yang Khas',
  topikId: 'brugada',
  sumberId: 'hrs_inherited_2013',
  status: 'siap',
  menitBaca: 3,
  blok: [
    {
      tipe: 'paragraf',
      teks: 'Sindrom Brugada adalah kelainan kanal natrium yang ditandai elevasi segmen ST berbentuk coved di sadapan V1–V2 pada [[istilah:ekg]]. Berisiko [[istilah:aritimia]] ventrikel dan henti jantung mendadak, sering dipicu demam atau muncul saat tidur.',
    },
    {
      tipe: 'gambar',
      ilustrasiId: 'il_ekg_brugada',
      alt: 'Strip EKG Brugada',
      keterangan: 'Strip EKG Brugada: elevasi ST pola coved di V1–V2.',
    },
    { tipe: 'judul', teks: 'Apa yang perlu dilakukan?', level: 2 },
    {
      tipe: 'paragraf',
      teks: 'Periksakan ke dokter spesialis jantung sesegera mungkin, terutama bila ada pingsan atau riwayat keluarga meninggal mendadak. Demam pada pengidap Brugada perlu ditangani dengan cepat.',
    },
    { tipe: 'interaktif', widget: 'ekg-slider' },
    { tipe: 'cek-paham', soalId: 'S-brugada-01' },
    { tipe: 'sumber', sumberIds: ['hrs_inherited_2013'] },
  ],
};
