// Artikel seed T-511: membaca EKG — gelombang PQRST + jalur konduksi
// (topik konduksi_ekg).
import type { ArtikelSeed } from '../artikelSchema';

export const ARTIKEL_KONDUKSI_EKG: ArtikelSeed = {
  id: 'art-konduksi-ekg',
  judul: 'Membaca EKG: Gelombang PQRST dan Jalur Konduksi',
  topikId: 'konduksi_ekg',
  sumberId: 'cleveland_aritmia',
  status: 'siap',
  menitBaca: 4,
  blok: [
    {
      tipe: 'paragraf',
      teks: 'EKG merekam aktivitas listrik jantung sebagai gelombang. Setiap detak normal punya pola yang sama: gelombang [[istilah:p]] (atrium teraktivasi), kompleks [[istilah:qrs]] (ventrikel berkontraksi), dan gelombang [[istilah:t]] (ventrikel pulih).',
    },
    {
      tipe: 'gambar',
      ilustrasiId: 'il_gelombang_pqrst',
      alt: 'Satu detak berlabel P, Q, R, S, T, PR, QT',
      keterangan: 'Satu detak normal berlabel: P, Q, R, S, T, serta interval PR dan QT.',
    },
    {
      tipe: 'gambar',
      ilustrasiId: 'il_konduksi',
      alt: 'Jalur konduksi: nodus SA, nodus AV, berkas His, serabut Purkinje',
      keterangan: 'Jalur konduksi normal: nodus SA → nodus AV → berkas His → serabut Purkinje.',
    },
    { tipe: 'judul', teks: 'Urutan impuls normal', level: 2 },
    {
      tipe: 'daftar',
      butir: [
        'Nodus SA menyalakan impuls — atrium berkontraksi.',
        'Impuls sampai di nodus AV, lalu diteruskan ke berkas His.',
        'Serabut Purkinje menyebarkan impuls ke seluruh ventrikel.',
      ],
      berurut: true,
    },
    {
      tipe: 'gif',
      asetId: 'konduksi',
      keterangan: 'Impuls berjalan: nodus SA → nodus AV → berkas His → serabut Purkinje.',
    },
    {
      tipe: 'video',
      sumber: 'bundel',
      assetId: 'konduksi',
      judul: 'Video: Jalur konduksi jantung',
      durasi: '0:30',
    },
    {
      tipe: 'video',
      sumber: 'youtube',
      url: 'https://www.youtube.com/watch?v=RYZ4daFwMa8',
      judul: 'Video eksternal: Jalur konduksi jantung (Alila Medical Media)',
    },
    {
      tipe: 'video',
      sumber: 'bundel',
      assetId: 'ekg-dasar',
      judul: 'Video: Baca strip EKG dasar',
      durasi: '0:30',
    },
    {
      tipe: 'video',
      sumber: 'youtube',
      url: 'https://www.youtube.com/watch?v=j8Y8ONy9Fpw',
      judul: 'Video eksternal: Baca strip EKG dasar (JJ Medicine)',
    },
    {
      tipe: 'gif',
      asetId: 'strip-ekg',
      keterangan:
        'Strip EKG irama sinus normal berjalan: perhatikan gelombang P, kompleks QRS, dan gelombang T yang berulang teratur.',
    },
    { tipe: 'interaktif', widget: 'konduksi' },
    { tipe: 'cek-paham', soalId: 'S-konduksi-01' },
    { tipe: 'cek-paham', soalId: 'S-konduksi-02' },
    { tipe: 'sumber', sumberIds: ['cleveland_aritmia'] },
  ],
};
