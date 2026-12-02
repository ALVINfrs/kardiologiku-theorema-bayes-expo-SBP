// T-203: layar Masuk (DESIGN §18.2).
// Jest + RNTL; render async; expo-router di-mock pola T-107/T-111;
// buatAuthService di-spyOn (pola T-109); expo-haptics di-mock DEC-40.
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import * as Haptics from 'expo-haptics';
import { Login } from '../components/Login';
import * as auth from '../../services/auth';
import {
  AUTH_GAGAL,
  AUTH_MASUK_BELUM_PUNYA,
  AUTH_MASUK_JUDUL,
  AUTH_MASUK_TAMU,
  AUTH_MASUK_TOMBOL,
  AUTH_SEMBUNYI_SANDI,
  AUTH_TAMPIL_SANDI,
  AUTH_TERKUNCI,
  AUTH_TERLALU_LAMA,
} from '../../content/strings';

const mockReplace = jest.fn();
const mockDorong = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockReplace, push: mockDorong }),
}));

jest.mock('expo-haptics', () => ({
  __esModule: true,
  selectionAsync: jest.fn(async () => undefined),
  impactAsync: jest.fn(async () => undefined),
  notificationAsync: jest.fn(async () => undefined),
  NotificationFeedbackType: { Error: 'error', Success: 'success', Warning: 'warning' },
}));

jest.mock('expo-secure-store', () => ({
  __esModule: true,
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

jest.mock('expo-crypto', () => ({
  __esModule: true,
  getRandomBytes: jest.fn((n: number) => new Uint8Array(n).fill(9)),
}));

// B20: batas auth dipendekkan supaya timeout login teruji cepat (B14 tetap
// hijau: status hash tampil jauh sebelum 500 mdtk).
jest.mock('../../lib/batasWaktu', () => ({
  ...(jest.requireActual('../../lib/batasWaktu') as Record<string, unknown>),
  BATAS_AUTH_MS: 500,
}));

type AuthPalsu = {
  login: (...args: unknown[]) => Promise<unknown>;
  masukTamu: (...args: unknown[]) => unknown;
  sisaDetikKunci: (...args: unknown[]) => Promise<number>;
};

function pasangAuthPalsu(palsu: Partial<AuthPalsu>): AuthPalsu {
  const lengkap: AuthPalsu = {
    login: async () => ({ id: 'u1' }),
    masukTamu: () => undefined,
    sisaDetikKunci: async () => 0,
    ...palsu,
  };
  jest.spyOn(auth, 'buatAuthService').mockResolvedValue(lengkap as never);
  return lengkap;
}

async function isiMasuk(email: string, sandi: string) {
  fireEvent.changeText(await screen.findByLabelText('masuk-email'), email);
  fireEvent.changeText(await screen.findByLabelText('masuk-sandi'), sandi);
  fireEvent.press(await screen.findByText(AUTH_MASUK_TOMBOL));
}

describe('Login (T-203)', () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockDorong.mockClear();
    jest.restoreAllMocks();
    jest.mocked(Haptics.notificationAsync).mockClear();
  });

  it('menampilkan judul + field + tombol Masuk/Tamu + tautan Daftar', async () => {
    pasangAuthPalsu({});
    await render(<Login />);
    expect(await screen.findByText(AUTH_MASUK_JUDUL)).toBeTruthy();
    expect(await screen.findByLabelText('masuk-email')).toBeTruthy();
    expect(await screen.findByLabelText('masuk-sandi')).toBeTruthy();
    expect(await screen.findByText(AUTH_MASUK_TOMBOL)).toBeTruthy();
    expect(await screen.findByText(AUTH_MASUK_TAMU)).toBeTruthy();
    expect(await screen.findByText(AUTH_MASUK_BELUM_PUNYA)).toBeTruthy();
  });

  it('submit valid memanggil login lalu ke /(tabs)', async () => {
    const palsu = pasangAuthPalsu({});
    const login = jest.fn(
      async (
        _email: string,
        _sandi: string,
        _onKemajuan?: (p: number) => void,
      ) => ({ id: 'u1' }),
    );
    palsu.login = login as never;
    await render(<Login />);
    await isiMasuk('a@contoh.id', 'Rahasia123');
    await waitFor(() =>
      expect(login).toHaveBeenCalledWith(
        'a@contoh.id',
        'Rahasia123',
        expect.any(Function),
      ),
    );
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/(tabs)'));
  });

  it('saat memproses menampilkan status hash yang jujur', async () => {
    const palsu = pasangAuthPalsu({});
    // Janji yang tak kunjung selesai: tombol tetap loading, status tampil.
    const login = jest.fn(() => new Promise(() => {}));
    palsu.login = login as never;
    await render(<Login />);
    await isiMasuk('a@contoh.id', 'Rahasia123');
    expect(await screen.findByText(/Menghitung kunci keamanan/)).toBeTruthy();
  });

  it('sandi salah dan email tak dikenal memberi pesan generik yang SAMA', async () => {
    const palsu = pasangAuthPalsu({});
    const login = jest.fn(async (_email: string, _sandi: string) => {
      throw new Error(AUTH_GAGAL);
    });
    palsu.login = login as never;
    await render(<Login />);
    await isiMasuk('a@contoh.id', 'Salah1234');
    const pesanSalah = await screen.findByText(AUTH_GAGAL);
    expect(pesanSalah).toBeTruthy();
    // Ulangi dengan email tak dikenal: pesan harus identik.
    fireEvent.changeText(await screen.findByLabelText('masuk-email'), 'tidak@ada.id');
    fireEvent.press(await screen.findByText(AUTH_MASUK_TOMBOL));
    const pesanTakDikenal = await screen.findByText(AUTH_GAGAL);
    expect(pesanTakDikenal.props.children).toBe(pesanSalah.props.children);
  });

  it('galat memicu haptic galat (bila reduceMotion mati)', async () => {
    const palsu = pasangAuthPalsu({});
    palsu.login = jest.fn(async () => {
      throw new Error(AUTH_GAGAL);
    }) as never;
    await render(<Login />);
    await isiMasuk('a@contoh.id', 'Salah1234');
    await screen.findByText(AUTH_GAGAL);
    await waitFor(() =>
      expect(jest.mocked(Haptics.notificationAsync)).toHaveBeenCalled(),
    );
  });

  it('terkunci menampilkan pesan hitung mundur', async () => {
    const palsu = pasangAuthPalsu({
      sisaDetikKunci: async () => 25,
    });
    palsu.login = jest.fn(async () => {
      throw new Error(AUTH_TERKUNCI);
    }) as never;
    await render(<Login />);
    await isiMasuk('a@contoh.id', 'Rahasia123');
    expect(
      await screen.findByText('Terlalu banyak percobaan. Coba lagi dalam 25 detik.'),
    ).toBeTruthy();
  });

  it('tombol Tamu memanggil masukTamu lalu ke /(tabs)', async () => {
    const palsu = pasangAuthPalsu({});
    const masukTamu = jest.fn(() => undefined);
    palsu.masukTamu = masukTamu as never;
    await render(<Login />);
    fireEvent.press(await screen.findByText(AUTH_MASUK_TAMU));
    await waitFor(() => expect(masukTamu).toHaveBeenCalled());
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/(tabs)'));
  });

  it('tautan Daftar menuju /(auth)/daftar', async () => {
    pasangAuthPalsu({});
    await render(<Login />);
    fireEvent.press(await screen.findByText(AUTH_MASUK_BELUM_PUNYA));
    expect(mockDorong).toHaveBeenCalledWith('/(auth)/daftar');
  });

  it('ada tombol tampil/sembunyi sandi', async () => {
    pasangAuthPalsu({});
    await render(<Login />);
    expect(await screen.findByLabelText(AUTH_TAMPIL_SANDI)).toBeTruthy();
    fireEvent.press(await screen.findByLabelText(AUTH_TAMPIL_SANDI));
    expect(await screen.findByLabelText(AUTH_SEMBUNYI_SANDI)).toBeTruthy();
  });

  it('meter kekuatan TIDAK tampil di Login (B16)', async () => {
    pasangAuthPalsu({});
    await render(<Login />);
    fireEvent.changeText(await screen.findByLabelText('masuk-sandi'), 'Rahasia123!');
    await waitFor(() => expect(screen.getByDisplayValue('Rahasia123!')).toBeTruthy());
    expect(screen.queryByTestId('meter-kekuatan')).toBeNull();
  });
});

describe('Login berprogres (B14)', () => {
  it('saat auth memanggil onKemajuan, layar menampilkan persen', async () => {
    pasangAuthPalsu({
      login: async (...args: unknown[]) => {
        const onKemajuan = args[2] as ((p: number) => void) | undefined;
        onKemajuan?.(0.4);
        await new Promise<never>(() => {});
      },
    });
    await render(<Login />);
    await isiMasuk('a@contoh.id', 'Rahasia123');
    await waitFor(() =>
      expect(
        screen.getByText('Menghitung kunci keamanan… 40%'),
      ).toBeTruthy(),
    );
  });
});

describe('Login timeout (B20)', () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockDorong.mockClear();
    jest.restoreAllMocks();
  });

  it('login menggantung ⇒ galat ramah tampil, tombol pulih (tidak loading selamanya)', async () => {
    pasangAuthPalsu({
      login: () => new Promise<never>(() => {}),
    });
    await render(<Login />);
    await isiMasuk('a@contoh.id', 'Rahasia123');
    expect(await screen.findByText(AUTH_TERLALU_LAMA)).toBeTruthy();
    expect(mockReplace).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(
        screen.getByLabelText(AUTH_MASUK_TOMBOL).props.accessibilityState,
      ).toMatchObject({ busy: false }),
    );
  });
});
