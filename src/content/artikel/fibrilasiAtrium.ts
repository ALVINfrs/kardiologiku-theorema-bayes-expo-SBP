// Artikel seed T-511: fibrilasi atrium (topik fibrilasi_atrium).
import type { ArtikelSeed } from '../artikelSchema';

export const ARTIKEL_FIBRILASI_ATRIUM: ArtikelSeed = {
  id: 'art-fibrilasi-atrium',
  judul: 'Fibrilasi Atrium: Denyut Tak Beraturan',
  topikId: 'fibrilasi_atrium',
  sumberId: 'esc_af_2020',
  status: 'siap',
  menitBaca: 4,
  blok: [
    {
      tipe: 'paragraf',
      teks: 'Pada fibrilasi atrium, aktivitas listrik [[istilah:atrium]] menjadi kacau sehingga denyut ventrikel tidak beraturan dan gelombang P tidak jelas. Ini adalah jenis [[istilah:aritimia]] yang paling sering ditemukan.',
    },
    {
      tipe: 'gambar',
      ilustrasiId: 'il_ekg_fibrilasi_atrium',
      alt: 'Strip EKG fibrilasi atrium',
      keterangan: 'Strip EKG fibrilasi atrium: denyut tidak beraturan, gelombang P tidak jelas.',
    },
    { tipe: 'judul', teks: 'Kenapa perlu diperhatikan?', level: 2 },
    {
      tipe: 'paragraf',
      teks: 'Fibrilasi atrium meningkatkan risiko pembentukan bekuan darah dan stroke. Karena itu, begitu dicurigai ada fibrilasi atrium, segera periksakan ke dokter untuk EKG dan penilaian risiko stroke.',
    },
    {
      tipe: 'callout',
      gaya: 'peringatan',
      teks: 'Fibrilasi atrium kadang tidak terasa gejalanya. Denyut yang tidak beraturan saat meraba nadi patut diperiksa.',
    },
    { tipe: 'interaktif', widget: 'ekg-slider' },
    { tipe: 'cek-paham', soalId: 'S-fa-01' },
    { tipe: 'cek-paham', soalId: 'S-fa-02' },
    { tipe: 'sumber', sumberIds: ['esc_af_2020'] },
  ],
};
