// R3-5: daftar mode kuis bersama — dipakai layar pemilih mode
// (app/kuis/index) dan segmen Kuis di Edukasi. Semua dari kode
// (string kanonik + ikon), instan tanpa DB.
import {
  KUIS_MODE_EKG,
  KUIS_MODE_EKG_DESKRIPSI,
  KUIS_MODE_HARIAN,
  KUIS_MODE_HARIAN_DESKRIPSI,
  KUIS_MODE_KASUS,
  KUIS_MODE_KASUS_DESKRIPSI,
  KUIS_MODE_LATIHAN,
  KUIS_MODE_LATIHAN_DESKRIPSI,
  KUIS_MODE_UJIAN,
  KUIS_MODE_UJIAN_DESKRIPSI,
} from '../../content/strings';

export interface ModeKuis {
  id: string;
  nama: string;
  deskripsi: string;
}

export const MODE_KUIS: ModeKuis[] = [
  { id: 'latihan', nama: KUIS_MODE_LATIHAN, deskripsi: KUIS_MODE_LATIHAN_DESKRIPSI },
  { id: 'ujian', nama: KUIS_MODE_UJIAN, deskripsi: KUIS_MODE_UJIAN_DESKRIPSI },
  { id: 'ekg', nama: KUIS_MODE_EKG, deskripsi: KUIS_MODE_EKG_DESKRIPSI },
  { id: 'kasus', nama: KUIS_MODE_KASUS, deskripsi: KUIS_MODE_KASUS_DESKRIPSI },
  { id: 'harian', nama: KUIS_MODE_HARIAN, deskripsi: KUIS_MODE_HARIAN_DESKRIPSI },
];
