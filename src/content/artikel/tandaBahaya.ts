// Artikel seed T-511: tanda bahaya (topik tanda_bahaya).
import type { ArtikelSeed } from '../artikelSchema';

export const ARTIKEL_TANDA_BAHAYA: ArtikelSeed = {
  id: 'art-tanda-bahaya',
  judul: 'Tanda Bahaya: Kapan Harus Segera ke IGD',
  topikId: 'tanda_bahaya',
  sumberId: 'aturan_aplikasi',
  status: 'siap',
  menitBaca: 3,
  blok: [
    {
      tipe: 'paragraf',
      teks: 'Sebagian keluhan jantung bisa menunggu jadwal dokter, sebagian lagi tidak. Kenali tanda bahaya di bawah ini — bila ada satu saja yang muncul, jangan menunda pertolongan.',
    },
    {
      tipe: 'gambar',
      ilustrasiId: 'il_bpm_kategori',
      alt: 'Skala denyut: lambat, normal, cepat',
      keterangan: 'Denyut di luar 60–100 saat istirahat, apalagi disertai keluhan, patut diperiksa.',
    },
    { tipe: 'judul', teks: 'Segera ke IGD bila ada', level: 2 },
    {
      tipe: 'daftar',
      butir: [
        'Nyeri dada yang menekan atau menjalar.',
        'Sesak napas berat yang tiba-tiba.',
        'Pingsan, terutama bila disertai nyeri dada.',
        'Denyut sangat cepat disertai pusing berat.',
      ],
    },
    {
      tipe: 'callout',
      gaya: 'peringatan',
      teks: 'Hubungi 119/112 atau segera ke IGD. Jangan menyetir sendiri saat ada tanda bahaya.',
    },
    {
      tipe: 'video',
      sumber: 'bundel',
      assetId: 'nadi-bahaya',
      judul: 'Video: Cara raba nadi + tanda bahaya',
      durasi: '0:30',
    },
    {
      tipe: 'video',
      sumber: 'youtube',
      url: 'https://www.youtube.com/watch?v=i58_MiLjAIg',
      judul: 'Video eksternal: Cara raba nadi (British Heart Foundation)',
    },
    { tipe: 'cek-paham', soalId: 'S-bahaya-01' },
    { tipe: 'cek-paham', soalId: 'S-bahaya-02' },
    { tipe: 'sumber', sumberIds: ['aturan_aplikasi'] },
  ],
};
