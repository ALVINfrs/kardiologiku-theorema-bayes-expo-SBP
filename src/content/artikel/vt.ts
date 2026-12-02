// Artikel seed T-511: takikardia ventrikel (topik vt).
import type { ArtikelSeed } from '../artikelSchema';

export const ARTIKEL_VT: ArtikelSeed = {
  id: 'art-vt',
  judul: 'Takikardia Ventrikel: Keadaan Darurat',
  topikId: 'vt',
  sumberId: 'esc_va_2022',
  status: 'siap',
  menitBaca: 3,
  blok: [
    {
      tipe: 'paragraf',
      teks: 'Takikardia ventrikel (VT) adalah irama cepat yang berasal dari [[istilah:ventrikel]] dengan [[istilah:qrs]] lebar. Irama ini dapat menurunkan tekanan darah, menyebabkan pingsan, dan berkembang menjadi henti jantung.',
    },
    {
      tipe: 'gambar',
      ilustrasiId: 'il_ekg_vt',
      alt: 'Strip EKG takikardia ventrikel',
      keterangan: 'Strip EKG VT: cepat, QRS lebar, berasal dari ventrikel.',
    },
    { tipe: 'judul', teks: 'Ini keadaan darurat', level: 2 },
    {
      tipe: 'paragraf',
      teks: 'VT adalah kondisi darurat. Segera ke IGD atau hubungi 119/112 bila ada yang mengalami denyut sangat cepat disertai pingsan atau sesak berat.',
    },
    {
      tipe: 'callout',
      gaya: 'peringatan',
      teks: 'Jangan menunggu di rumah bila denyut sangat cepat disertai pingsan — segera cari pertolongan.',
    },
    { tipe: 'interaktif', widget: 'ekg-slider' },
    { tipe: 'cek-paham', soalId: 'S-vt-01' },
    { tipe: 'sumber', sumberIds: ['esc_va_2022'] },
  ],
};
