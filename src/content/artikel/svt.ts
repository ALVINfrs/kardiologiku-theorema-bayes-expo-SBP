// Artikel seed T-511: SVT (topik svt).
import type { ArtikelSeed } from '../artikelSchema';

export const ARTIKEL_SVT: ArtikelSeed = {
  id: 'art-svt',
  judul: 'SVT: Denyut Sangat Cepat yang Datang Mendadak',
  topikId: 'svt',
  sumberId: 'esc_svt_2019',
  status: 'siap',
  menitBaca: 3,
  blok: [
    {
      tipe: 'paragraf',
      teks: 'Takikardia supraventrikular (SVT) adalah irama sangat cepat (sekitar 150–250 kali per menit), teratur, dengan [[istilah:qrs]] sempit, yang berasal dari atas [[istilah:ventrikel]]. Khasnya: mulai dan berhenti tiba-tiba.',
    },
    {
      tipe: 'gambar',
      ilustrasiId: 'il_ekg_svt',
      alt: 'Strip EKG SVT',
      keterangan: 'Strip EKG SVT: sangat cepat, teratur, QRS sempit.',
    },
    { tipe: 'judul', teks: 'Apa yang perlu dilakukan?', level: 2 },
    {
      tipe: 'paragraf',
      teks: 'Periksakan ke dokter. Jika serangan disertai nyeri dada, sesak berat, atau pingsan, segera ke IGD.',
    },
    {
      tipe: 'callout',
      gaya: 'peringatan',
      teks: 'Serangan SVT bisa datang tiba-tiba saat sedang beraktivitas. Catat kapan mulai dan berapa lama berlangsung untuk diceritakan ke dokter.',
    },
    { tipe: 'interaktif', widget: 'ekg-slider' },
    { tipe: 'cek-paham', soalId: 'S-svt-01' },
    { tipe: 'sumber', sumberIds: ['esc_svt_2019'] },
  ],
};
