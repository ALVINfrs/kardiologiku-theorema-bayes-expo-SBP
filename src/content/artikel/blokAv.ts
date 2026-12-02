// Artikel seed T-511: blok AV (topik blok_av).
import type { ArtikelSeed } from '../artikelSchema';

export const ARTIKEL_BLOK_AV: ArtikelSeed = {
  id: 'art-blok-av',
  judul: 'Blok AV: Hantaran yang Terhambat',
  topikId: 'blok_av',
  sumberId: 'acc_brady_2018',
  status: 'siap',
  menitBaca: 3,
  blok: [
    {
      tipe: 'paragraf',
      teks: 'Pada blok atrioventrikular (blok AV), impuls dari [[istilah:atrium]] terhambat saat melewati [[istilah:nodus-av]]. [[istilah:ekg]] dapat menunjukkan [[istilah:pr]] memanjang atau gelombang P yang tidak diikuti [[istilah:qrs]], dengan denyut lambat dan risiko pingsan.',
    },
    {
      tipe: 'gambar',
      ilustrasiId: 'il_ekg_blok_av',
      alt: 'Strip EKG blok AV',
      keterangan: 'Strip EKG blok AV: hantaran terhambat, denyut lambat.',
    },
    { tipe: 'judul', teks: 'Apa yang perlu dilakukan?', level: 2 },
    {
      tipe: 'paragraf',
      teks: 'Periksakan ke dokter, terutama bila ada pusing atau pingsan. Dokter akan menilai seberapa berat hambatannya dan apakah perlu penanganan lebih lanjut.',
    },
    { tipe: 'interaktif', widget: 'ekg-slider' },
    { tipe: 'cek-paham', soalId: 'S-blokav-01' },
    { tipe: 'sumber', sumberIds: ['acc_brady_2018'] },
  ],
};
