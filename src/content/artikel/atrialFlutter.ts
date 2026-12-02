// Artikel seed T-511: atrial flutter (topik atrial_flutter).
import type { ArtikelSeed } from '../artikelSchema';

export const ARTIKEL_ATRIAL_FLUTTER: ArtikelSeed = {
  id: 'art-atrial-flutter',
  judul: 'Atrial Flutter: Pola Gergaji di Atrium',
  topikId: 'atrial_flutter',
  sumberId: 'esc_svt_2019',
  status: 'siap',
  menitBaca: 3,
  blok: [
    {
      tipe: 'paragraf',
      teks: 'Pada atrial flutter, sirkuit listrik berputar di [[istilah:atrium]] dan menghasilkan gelombang bergerigi seperti gergaji. Denyut ventrikel sering teratur dan cepat karena hanya sebagian impuls yang diteruskan ke ventrikel.',
    },
    {
      tipe: 'gambar',
      ilustrasiId: 'il_ekg_atrial_flutter',
      alt: 'Strip EKG atrial flutter',
      keterangan: 'Strip EKG atrial flutter: gelombang bergerigi seperti gergaji.',
    },
    { tipe: 'judul', teks: 'Apa yang perlu dilakukan?', level: 2 },
    {
      tipe: 'paragraf',
      teks: 'Periksakan ke dokter untuk EKG dan evaluasi risiko stroke. Atrial flutter dan fibrilasi atrium sering dibahas bersama karena keduanya melibatkan atrium dan punya risiko yang mirip.',
    },
    { tipe: 'interaktif', widget: 'ekg-slider' },
    { tipe: 'cek-paham', soalId: 'S-flutter-01' },
    { tipe: 'sumber', sumberIds: ['esc_svt_2019'] },
  ],
};
