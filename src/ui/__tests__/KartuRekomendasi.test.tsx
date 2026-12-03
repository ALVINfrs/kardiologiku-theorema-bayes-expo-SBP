// R2-3: KartuRekomendasi — 3 query independen (topik + peta + mastery)
// dimuat bareng, bukan seri. Jest + RNTL; layanan belajar di-spyOn
// (pola T-109); expo-router di-mock pola T-107/T-201.
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { KartuRekomendasi } from '../belajar/KartuRekomendasi';
import * as cacheAwal from '../../services/cacheAwal';
import { useSesi } from '../../store/sesi';
import {
  KUIS_BACA_ARTIKEL,
  KUIS_REKOMENDASI_JUDUL,
} from '../../content/strings';

const mockDorong = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: jest.fn(), push: mockDorong, back: jest.fn() }),
  useLocalSearchParams: () => ({}),
  Redirect: () => null,
}));

jest.mock('expo-secure-store', () => ({
  __esModule: true,
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

// Batas muat dipersingkat supaya tes gantung tidak menunggu 30 detik.
jest.mock('../../lib/batasWaktu', () => ({
  ...(jest.requireActual('../../lib/batasWaktu') as Record<string, unknown>),
  BATAS_MUAT_MS: 50,
}));

const TOPIK_PALSU = [
  { id: 'konduksi_ekg', urutan: 1, nama: 'Sistem konduksi dan membaca EKG' },
  { id: 'sinus', urutan: 2, nama: 'Irama sinus (normal, takikardia, bradikardia)' },
  { id: 'fibrilasi_atrium', urutan: 3, nama: 'Fibrilasi atrium' },
  { id: 'atrial_flutter', urutan: 4, nama: 'Atrial flutter' },
  { id: 'svt', urutan: 5, nama: 'Takikardia supraventrikular' },
  { id: 'pvc', urutan: 6, nama: 'Kontraksi prematur ventrikel' },
  { id: 'vt', urutan: 7, nama: 'Takikardia ventrikel' },
  { id: 'wpw', urutan: 8, nama: 'Sindrom WPW' },
  { id: 'long_qt', urutan: 9, nama: 'Sindrom Long QT' },
  { id: 'brugada', urutan: 10, nama: 'Sindrom Brugada' },
  { id: 'blok_av', urutan: 11, nama: 'Blok AV' },
  { id: 'tanda_bahaya', urutan: 12, nama: 'Tanda bahaya dan kapan ke IGD' },
  { id: 'gaya_hidup', urutan: 13, nama: 'Gaya hidup sehat untuk jantung' },
  { id: 'bayes', urutan: 14, nama: 'Konsep Teorema Bayes' },
];

function penggunaU1() {
  return {
    id: 'u1',
    nama: 'Alvin',
    email: 'a@contoh.id',
    passwordHash: 'hash',
    salt: 'garam',
    kdf: 'pbkdf2',
    role: 'user' as const,
    createdAt: '2026-12-02',
    lastLoginAt: null,
    disabled: false,
  };
}

beforeEach(() => {
  jest.restoreAllMocks();
  mockDorong.mockClear();
  useSesi.setState({ pengguna: penggunaU1(), tamu: false });
});

describe('R2-3: KartuRekomendasi muat topik + peta + mastery bareng', () => {
  it('peta + mastery mulai dimuat sebelum daftar topik selesai (bukan seri)', async () => {
    let selesaikanDaftar: (v: typeof TOPIK_PALSU) => void = () => {};
    const janjiDaftar = new Promise<typeof TOPIK_PALSU>((selesai) => {
      selesaikanDaftar = selesai;
    });
    const spyPeta = jest.spyOn(cacheAwal, 'bacaPetaHipotesis').mockResolvedValue({});
    jest.spyOn(cacheAwal, 'bacaTopik').mockImplementation(() => janjiDaftar);
    const spyMastery = jest.spyOn(cacheAwal, 'bacaMastery').mockResolvedValue([]);
    await render(<KartuRekomendasi daftar={[]} tampilkanKosong />);
    // Dengan kode seri, peta + mastery baru dipanggil sesudah bacaTopik()
    // selesai — janji topik masih menggantung di sini, jadi tes ini
    // MERAH sebelum R2-3 dan hijau sesudahnya (tetap hijau di R3-3:
    // pembaca cache juga jalan bareng).
    expect(spyPeta).toHaveBeenCalled();
    expect(spyMastery).toHaveBeenCalled();
    selesaikanDaftar(TOPIK_PALSU);
    await waitFor(() =>
      expect(screen.getByText(KUIS_REKOMENDASI_JUDUL)).toBeTruthy(),
    );
  });
});

describe('R3-15: "Baca artikel terkait" membuka artikel topik itu', () => {
  const TOPIK_DUA = [
    { id: 'fibrilasi_atrium', urutan: 3, nama: 'Fibrilasi atrium' },
    { id: 'konduksi_ekg', urutan: 1, nama: 'Sistem konduksi dan membaca EKG' },
  ];

  const ARTIKEL_PALSU = [
    {
      id: 'a1',
      kategori: 'aritmia',
      judul: 'Mengenal fibrilasi atrium',
      ringkasan: 'Ringkasan FA',
      hipotesisId: 'fibrilasi_atrium',
      sumberId: 'esc_af_2020',
      divalidasi: 0,
      bawaan: 1,
      topikId: 'fibrilasi_atrium',
      blokJson: '[]',
      menitBaca: 3,
      status: 'siap' as const,
    },
    {
      id: 'a2',
      kategori: 'umum',
      judul: 'Cara membaca EKG',
      ringkasan: 'Ringkasan EKG',
      hipotesisId: null,
      sumberId: null,
      divalidasi: 0,
      bawaan: 1,
      topikId: 'konduksi_ekg',
      blokJson: '[]',
      menitBaca: 4,
      status: 'siap' as const,
    },
  ];

  function pasangKartu() {
    jest.spyOn(cacheAwal, 'bacaTopik').mockResolvedValue(TOPIK_DUA);
    jest.spyOn(cacheAwal, 'bacaPetaHipotesis').mockResolvedValue({});
    jest.spyOn(cacheAwal, 'bacaMastery').mockResolvedValue([]);
  }

  it('ketuk ⇒ pindah ke artikel topik itu (bukan tab Edukasi)', async () => {
    pasangKartu();
    jest
      .spyOn(cacheAwal, 'bacaArtikelRingkasan')
      .mockResolvedValue(ARTIKEL_PALSU);
    await render(
      <KartuRekomendasi
        daftar={[{ id: 'fibrilasi_atrium', nama: 'Fibrilasi atrium', posterior: 0.8 }]}
        tampilkanKosong
      />,
    );
    await waitFor(() =>
      expect(screen.getByText(KUIS_REKOMENDASI_JUDUL)).toBeTruthy(),
    );
    const tombol = screen.getAllByText(KUIS_BACA_ARTIKEL);
    expect(tombol).toHaveLength(2);
    fireEvent.press(tombol[0]);
    await waitFor(() =>
      expect(mockDorong).toHaveBeenCalledWith('/edukasi/artikel/a1'),
    );
  });

  it('tidak ada artikel untuk topik itu ⇒ kembali ke daftar Edukasi', async () => {
    pasangKartu();
    jest.spyOn(cacheAwal, 'bacaArtikelRingkasan').mockResolvedValue([]);
    await render(
      <KartuRekomendasi
        daftar={[{ id: 'fibrilasi_atrium', nama: 'Fibrilasi atrium', posterior: 0.8 }]}
        tampilkanKosong
      />,
    );
    await waitFor(() =>
      expect(screen.getByText(KUIS_REKOMENDASI_JUDUL)).toBeTruthy(),
    );
    fireEvent.press(screen.getAllByText(KUIS_BACA_ARTIKEL)[0]);
    await waitFor(() =>
      expect(mockDorong).toHaveBeenCalledWith('/(tabs)/edukasi'),
    );
  });
});
