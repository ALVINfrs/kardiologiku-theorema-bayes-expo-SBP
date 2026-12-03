// T-514: Peta Belajar — 14 simpul sesuai mastery; warna + ikon + label
// per status (DESIGN §19.2); ketuk simpul ⇒ ujian topik itu.
// Jest + RNTL; layanan belajar di-spyOn (pola T-109).
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import {
  EDUKASI_PETA_JUDUL,
  GAMIFIKASI_LENCANA_GAGAL_MUAT,
  GERBANG_COBA_LAGI,
} from '../../content/strings';
import * as layananBelajar from '../../services/belajar';
import { useSesi } from '../../store/sesi';
import { LencanaView } from '../belajar/LencanaView';
import { PetaBelajar } from '../belajar/PetaBelajar';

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

// E2E-5: batas muat dipersingkat supaya tes gantung tidak menunggu 10 detik.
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

function pasangRepoPalsu(mastery: { topikId: string; pl: number }[]) {
  jest.spyOn(layananBelajar, 'buatTopikRepository').mockResolvedValue({
    daftar: async () => TOPIK_PALSU,
    petaHipotesis: async () => ({}),
  } as never);
  jest.spyOn(layananBelajar, 'buatMasteryRepository').mockResolvedValue({
    daftar: async () => mastery.map((m) => ({ ...m, userId: 'u1', jumlahJawab: 3, diperbarui: 'x' })),
    muat: async () => null,
    simpan: jest.fn(),
  } as never);
  jest.spyOn(layananBelajar, 'buatLencanaRepository').mockResolvedValue({
    daftar: async () => [],
    simpan: jest.fn(),
    sudahPunya: async () => false,
  } as never);
}

beforeEach(() => {
  jest.restoreAllMocks();
  mockDorong.mockClear();
  useSesi.setState({ pengguna: null, tamu: false });
});

describe('PetaBelajar (T-514)', () => {
  it('14 simpul tampil; tanpa mastery semua Belum mulai', async () => {
    pasangRepoPalsu([]);
    useSesi.setState({ pengguna: penggunaU1(), tamu: false });
    await render(<PetaBelajar pengguna={penggunaU1()} />);
    await waitFor(() => expect(screen.getByText(EDUKASI_PETA_JUDUL)).toBeTruthy());
    await waitFor(() => expect(screen.getByTestId('peta-topik-bayes')).toBeTruthy());
    expect(screen.getAllByText('Belum mulai')).toHaveLength(14);
  });

  it('status per topik: Dikuasai / Hampir / Belajar dari pL', async () => {
    pasangRepoPalsu([
      { topikId: 'sinus', pl: 0.9 },
      { topikId: 'fibrilasi_atrium', pl: 0.7 },
      { topikId: 'svt', pl: 0.45 },
    ]);
    useSesi.setState({ pengguna: penggunaU1(), tamu: false });
    await render(<PetaBelajar pengguna={penggunaU1()} />);
    await waitFor(() => expect(screen.getByTestId('peta-topik-bayes')).toBeTruthy());
    expect(screen.getAllByText('Dikuasai')).toHaveLength(1);
    expect(screen.getAllByText('Hampir')).toHaveLength(1);
    expect(screen.getAllByText('Belajar')).toHaveLength(1);
    expect(screen.getAllByText('Belum mulai')).toHaveLength(11);
  });

  it('ketuk simpul ⇒ ujian topik itu', async () => {
    pasangRepoPalsu([]);
    useSesi.setState({ pengguna: penggunaU1(), tamu: false });
    await render(<PetaBelajar pengguna={penggunaU1()} />);
    await waitFor(() => expect(screen.getByTestId('peta-topik-sinus')).toBeTruthy());
    fireEvent.press(screen.getByTestId('peta-topik-sinus'));
    expect(mockDorong).toHaveBeenCalledWith({
      pathname: '/kuis/[mode]',
      params: { mode: 'ujian', topik: 'sinus' },
    });
  });

  it('tamu: 14 simpul tetap tampil, semua Belum mulai', async () => {
    pasangRepoPalsu([]);
    await render(<PetaBelajar pengguna={null} />);
    await waitFor(() => expect(screen.getByTestId('peta-topik-bayes')).toBeTruthy());
    expect(screen.getAllByText('Belum mulai')).toHaveLength(14);
  });
});

describe('LencanaView (T-514)', () => {
  it('25 lencana tampil; yang diraih tanpa label Terkunci', async () => {
    jest.spyOn(layananBelajar, 'buatTopikRepository').mockResolvedValue({
      daftar: async () => TOPIK_PALSU,
      petaHipotesis: async () => ({}),
    } as never);
    jest.spyOn(layananBelajar, 'buatLencanaRepository').mockResolvedValue({
      daftar: async () => ['pembaca_pertama', 'penguasa_sinus'],
      simpan: jest.fn(),
      sudahPunya: async () => false,
    } as never);
    useSesi.setState({ pengguna: penggunaU1(), tamu: false });
    await render(<LencanaView pengguna={penggunaU1()} />);
    await waitFor(() => expect(screen.getByTestId('lencana-penguasa_bayes')).toBeTruthy());
    expect(screen.getByText('Pembaca Pertama')).toBeTruthy();
    expect(screen.getByText('Penguasa Irama sinus (normal, takikardia, bradikardia)')).toBeTruthy();
    expect(screen.getAllByText(/Terkunci/)).toHaveLength(23);
  });
});

describe('B11: LencanaView masih memuat ⇒ Muatan', () => {
  it('topik belum datang ⇒ Muatan, bukan grid kosong', async () => {
    jest.spyOn(layananBelajar, 'buatTopikRepository').mockResolvedValue({
      daftar: () => new Promise<never>(() => {}),
      petaHipotesis: async () => ({}),
    } as never);
    jest.spyOn(layananBelajar, 'buatLencanaRepository').mockResolvedValue({
      daftar: async () => [],
      simpan: jest.fn(),
      sudahPunya: async () => false,
    } as never);
    useSesi.setState({ pengguna: penggunaU1(), tamu: false });
    await render(<LencanaView pengguna={penggunaU1()} />);
    expect(screen.getByTestId('muatan')).toBeTruthy();
  });
});

describe('E2E-5: LencanaView gagal ⇒ galat + Coba lagi', () => {
  function pasangLencana(daftar: string[]) {
    jest.spyOn(layananBelajar, 'buatLencanaRepository').mockResolvedValue({
      daftar: async () => daftar,
      simpan: jest.fn(),
      sudahPunya: async () => false,
    } as never);
  }

  it('topik menolak ⇒ galat + Coba lagi (bukan Muatan selamanya)', async () => {
    jest
      .spyOn(layananBelajar, 'buatTopikRepository')
      .mockRejectedValue(new Error('db rusak'));
    pasangLencana([]);
    await render(<LencanaView pengguna={penggunaU1()} />);
    await waitFor(() =>
      expect(screen.getByTestId('lencana-galat-muat')).toBeTruthy(),
    );
    expect(screen.getByText(GAMIFIKASI_LENCANA_GAGAL_MUAT)).toBeTruthy();
    expect(screen.getByText(GERBANG_COBA_LAGI)).toBeTruthy();
    expect(screen.queryByTestId('muatan')).toBeNull();
  });

  it('topik menggantung ⇒ galat sesudah batas waktu', async () => {
    jest.spyOn(layananBelajar, 'buatTopikRepository').mockResolvedValue({
      daftar: () => new Promise<never>(() => {}),
      petaHipotesis: async () => ({}),
    } as never);
    pasangLencana([]);
    await render(<LencanaView pengguna={penggunaU1()} />);
    await waitFor(
      () => expect(screen.getByTestId('lencana-galat-muat')).toBeTruthy(),
      { timeout: 8000 },
    );
  });

  it('Coba lagi ⇒ muat ulang berhasil', async () => {
    const mockTopik = jest.spyOn(layananBelajar, 'buatTopikRepository');
    mockTopik.mockRejectedValueOnce(new Error('db rusak'));
    mockTopik.mockResolvedValue({
      daftar: async () => TOPIK_PALSU,
      petaHipotesis: async () => ({}),
    } as never);
    pasangLencana(['pembaca_pertama']);
    await render(<LencanaView pengguna={penggunaU1()} />);
    await waitFor(() =>
      expect(screen.getByTestId('lencana-galat-muat')).toBeTruthy(),
    );
    fireEvent.press(screen.getByText(GERBANG_COBA_LAGI));
    await waitFor(() =>
      expect(screen.getByTestId('lencana-penguasa_bayes')).toBeTruthy(),
    );
    expect(screen.queryByTestId('lencana-galat-muat')).toBeNull();
  });
});

describe('R2-3: LencanaView muat topik + lencana bareng', () => {
  it('pabrik lencana dipanggil sebelum daftar topik selesai (bukan seri)', async () => {
    let selesaikanTopik: (v: typeof TOPIK_PALSU) => void = () => {};
    const janjiTopik = new Promise<typeof TOPIK_PALSU>((selesai) => {
      selesaikanTopik = selesai;
    });
    jest.spyOn(layananBelajar, 'buatTopikRepository').mockResolvedValue({
      daftar: () => janjiTopik,
      petaHipotesis: async () => ({}),
    } as never);
    const spyLencana = jest
      .spyOn(layananBelajar, 'buatLencanaRepository')
      .mockResolvedValue({
        daftar: async () => [],
        simpan: jest.fn(),
        sudahPunya: async () => false,
      } as never);
    await render(<LencanaView pengguna={penggunaU1()} />);
    // Dengan kode seri, pabrik lencana baru dipanggil sesudah daftar()
    // selesai — janji topik masih menggantung di sini, jadi tes ini
    // MERAH sebelum R2-3 dan hijau sesudahnya.
    expect(spyLencana).toHaveBeenCalled();
    selesaikanTopik(TOPIK_PALSU);
    await waitFor(() =>
      expect(screen.getByTestId('lencana-penguasa_bayes')).toBeTruthy(),
    );
  });
});
