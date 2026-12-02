// Artikel seed T-511: PVC (topik pvc).
import type { ArtikelSeed } from '../artikelSchema';

export const ARTIKEL_PVC: ArtikelSeed = {
  id: 'art-pvc',
  judul: 'PVC: Detak Ekstra yang Terasa Seperti Jantung Loncat',
  topikId: 'pvc',
  sumberId: 'aha_va_2017',
  status: 'siap',
  menitBaca: 3,
  blok: [
    {
      tipe: 'paragraf',
      teks: 'Kontraksi prematur ventrikel (PVC) adalah detak tambahan yang muncul lebih awal dari [[istilah:ventrikel]] dengan [[istilah:qrs]] lebar, biasanya diikuti jeda. Rasanya seperti jantung loncat. Sering jinak, tetapi perlu dievaluasi bila sangat sering.',
    },
    {
      tipe: 'gambar',
      ilustrasiId: 'il_ekg_pvc',
      alt: 'Strip EKG PVC',
      keterangan: 'Strip EKG PVC: detak ekstra dini dengan QRS lebar, diikuti jeda.',
    },
    { tipe: 'judul', teks: 'Apa yang perlu dilakukan?', level: 2 },
    {
      tipe: 'paragraf',
      teks: 'Kurangi kafein dan stres. Periksakan ke dokter bila PVC sering muncul atau disertai pusing dan sesak.',
    },
    { tipe: 'interaktif', widget: 'ekg-slider' },
    { tipe: 'cek-paham', soalId: 'S-pvc-01' },
    { tipe: 'sumber', sumberIds: ['aha_va_2017'] },
  ],
};
