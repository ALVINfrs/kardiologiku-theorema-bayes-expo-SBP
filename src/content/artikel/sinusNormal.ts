// Artikel seed T-511: irama sinus normal (topik sinus).
import type { ArtikelSeed } from '../artikelSchema';

export const ARTIKEL_SINUS_NORMAL: ArtikelSeed = {
  id: 'art-sinus-normal',
  judul: 'Irama Sinus Normal',
  topikId: 'sinus',
  sumberId: 'cleveland_aritmia',
  status: 'siap',
  menitBaca: 3,
  blok: [
    {
      tipe: 'paragraf',
      teks: 'Jantung yang sehat berdetak dengan irama teratur 60–100 kali per menit. Impuls listriknya berasal dari [[istilah:nodus-sa]], lalu menyebar ke seluruh jantung dalam urutan yang sama setiap detaknya.',
    },
    {
      tipe: 'gambar',
      ilustrasiId: 'il_ekg_normal',
      alt: 'Strip EKG irama sinus normal',
      keterangan: 'Strip EKG irama sinus normal: teratur, 60–100 kali per menit.',
    },
    {
      tipe: 'gif',
      asetId: 'jantung',
      keterangan: 'Jantung berdetak dengan irama teratur: 60–100 kali per menit.',
    },
    { tipe: 'judul', teks: 'Apa yang terjadi?', level: 2 },
    {
      tipe: 'paragraf',
      teks: 'Setiap detak dimulai di nodus SA, lalu impuls berjalan ke [[istilah:nodus-av]], berkas His, dan serabut Purkinje. Urutan ini membuat atrium berkontraksi dulu, baru ventrikel — sehingga darah dipompa dengan efisien.',
    },
    {
      tipe: 'callout',
      gaya: 'info',
      teks: 'Keluhan berdebar tetap bisa muncul meski iramanya normal — misalnya karena cemas, kafein, atau kurang tidur.',
    },
    { tipe: 'interaktif', widget: 'ekg-slider' },
    { tipe: 'cek-paham', soalId: 'S-sinus-01' },
    { tipe: 'sumber', sumberIds: ['cleveland_aritmia'] },
  ],
};
