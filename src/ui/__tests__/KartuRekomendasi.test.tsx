// R2-3: KartuRekomendasi — 3 query independen (topik + peta + mastery)
// dimuat bareng, bukan seri. Jest + RNTL; layanan belajar di-spyOn
// (pola T-109); expo-router di-mock pola T-107/T-201.
import { render, screen, waitFor } from '@testing-library/react-native';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { KartuRekomendasi } from '../belajar/KartuRekomendasi';
import * as layananBelajar from '../../services/belajar';
import { useSesi } from '../../store/sesi';
import { KUIS_REKOMENDASI_JUDUL } from '../../content/strings';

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
    const spyPeta = jest.fn(async () => ({}));
    jest.spyOn(layananBelajar, 'buatTopikRepository').mockResolvedValue({
      daftar: () => janjiDaftar,
      petaHipotesis: spyPeta,
    } as never);
    const spyMastery = jest.fn(async () => []);
    jest.spyOn(layananBelajar, 'buatMasteryRepository').mockResolvedValue({
      daftar: spyMastery,
      muat: async () => null,
      simpan: jest.fn(),
    } as never);
    await render(<KartuRekomendasi daftar={[]} tampilkanKosong />);
    // Dengan kode seri, peta + mastery baru dipanggil sesudah daftar()
    // selesai — janji daftar masih menggantung di sini, jadi tes ini
    // MERAH sebelum R2-3 dan hijau sesudahnya.
    expect(spyPeta).toHaveBeenCalled();
    expect(spyMastery).toHaveBeenCalled();
    selesaikanDaftar(TOPIK_PALSU);
    await waitFor(() =>
      expect(screen.getByText(KUIS_REKOMENDASI_JUDUL)).toBeTruthy(),
    );
  });
});
