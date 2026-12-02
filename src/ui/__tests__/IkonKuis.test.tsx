// B12: ikon Lucide per kartu mode kuis + per lencana — tiap mode/lencana
// langsung bisa dibedakan sekilas (klarifikasi Alvin 2 Des 18:39).
import { render, screen, waitFor } from '@testing-library/react-native';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import LayarKuisIndex from '../../../app/kuis/index';
import * as layananBelajar from '../../services/belajar';
import { useSesi } from '../../store/sesi';
import { LencanaView } from '../belajar/LencanaView';
import {
  IKON_LENCANA_STATIS,
  IKON_MODE,
  IKON_TOPIK,
} from '../belajar/ikonKuis';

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

const TOPIK_PALSU = [
  { id: 'konduksi_ekg', urutan: 1, nama: 'Sistem konduksi dan membaca EKG' },
  { id: 'sinus', urutan: 2, nama: 'Irama sinus' },
  { id: 'fibrilasi_atrium', urutan: 3, nama: 'Fibrilasi atrium' },
  { id: 'atrial_flutter', urutan: 4, nama: 'Atrial flutter' },
  { id: 'svt', urutan: 5, nama: 'Takikardia supraventrikular' },
  { id: 'pvc', urutan: 6, nama: 'Kontraksi prematur ventrikel' },
  { id: 'vt', urutan: 7, nama: 'Takikardia ventrikel' },
  { id: 'wpw', urutan: 8, nama: 'Sindrom WPW' },
  { id: 'long_qt', urutan: 9, nama: 'Sindrom Long QT' },
  { id: 'brugada', urutan: 10, nama: 'Sindrom Brugada' },
  { id: 'blok_av', urutan: 11, nama: 'Blok AV' },
  { id: 'tanda_bahaya', urutan: 12, nama: 'Tanda bahaya' },
  { id: 'gaya_hidup', urutan: 13, nama: 'Gaya hidup sehat' },
  { id: 'bayes', urutan: 14, nama: 'Konsep Teorema Bayes' },
];

function penggunaU1() {
  return {
    id: 'u1',
    nama: 'Alvin',
    email: 'a@contoh.id',
    passwordHash: 'hash',
    salt: 'salt',
    kdf: 'pbkdf2-sha256:100000:32',
    role: 'user' as const,
    createdAt: new Date().toISOString(),
    lastLoginAt: null,
    disabled: false,
  };
}

const LENCANA_STATIS = [
  'pembaca_pertama',
  'kutu_buku',
  'detak_7',
  'detak_30',
  'kuis_perdana',
  'skor_sempurna',
  'ahli_ekg',
  'detektif_pasien',
  'bayes_sejati',
  'peta_lengkap',
  'siaga_darurat',
];

describe('B12: peta ikon', () => {
  it('5 ikon mode berbeda; 11 statis berbeda; 14 topik berbeda; ke-25 lencana berbeda', () => {
    expect(Object.keys(IKON_MODE)).toHaveLength(5);
    expect(new Set(Object.values(IKON_MODE)).size).toBe(5);
    expect(Object.keys(IKON_LENCANA_STATIS).sort()).toEqual(
      [...LENCANA_STATIS].sort(),
    );
    expect(new Set(Object.values(IKON_LENCANA_STATIS)).size).toBe(11);
    expect(Object.keys(IKON_TOPIK).sort()).toEqual(
      TOPIK_PALSU.map((t) => t.id).sort(),
    );
    expect(new Set(Object.values(IKON_TOPIK)).size).toBe(14);
    const semuaLencana = [
      ...Object.values(IKON_LENCANA_STATIS),
      ...Object.values(IKON_TOPIK),
    ];
    expect(new Set(semuaLencana).size).toBe(25);
  });
});

describe('B12: ikon di layar', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    mockDorong.mockClear();
    useSesi.setState({ pengguna: penggunaU1(), tamu: false });
  });

  it('tiap kartu mode kuis menampilkan ikonnya', async () => {
    await render(<LayarKuisIndex />);
    for (const id of ['latihan', 'ujian', 'ekg', 'kasus', 'harian']) {
      expect(screen.getByTestId(`kuis-mode-ikon-${id}`)).toBeTruthy();
    }
  });

  it('tiap baris lencana menampilkan ikonnya', async () => {
    jest.spyOn(layananBelajar, 'buatTopikRepository').mockResolvedValue({
      daftar: async () => TOPIK_PALSU,
      petaHipotesis: async () => ({}),
    } as never);
    jest.spyOn(layananBelajar, 'buatLencanaRepository').mockResolvedValue({
      daftar: async () => ['pembaca_pertama'],
      simpan: jest.fn(),
      sudahPunya: async () => false,
    } as never);
    await render(<LencanaView pengguna={penggunaU1()} />);
    await waitFor(() =>
      expect(screen.getByTestId('lencana-penguasa_bayes')).toBeTruthy(),
    );
    for (const id of LENCANA_STATIS) {
      expect(screen.getByTestId(`lencana-ikon-${id}`)).toBeTruthy();
    }
    for (const t of TOPIK_PALSU) {
      expect(screen.getByTestId(`lencana-ikon-penguasa_${t.id}`)).toBeTruthy();
    }
  });
});
