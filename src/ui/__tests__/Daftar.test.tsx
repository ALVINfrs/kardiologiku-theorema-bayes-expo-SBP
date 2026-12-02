// T-203: layar Daftar (DESIGN §18.2).
// Jest + RNTL; render async; pola mock sama seperti Login.test.tsx.
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Daftar } from '../components/Daftar';
import * as auth from '../../services/auth';
import {
  AUTH_DAFTAR_JUDUL,
  AUTH_DAFTAR_SUDAH_PUNYA,
  AUTH_DAFTAR_TOMBOL,
  AUTH_EMAIL_SUDAH_ADA,
  AUTH_KONFIRMASI_BEDA,
  AUTH_SANDI_PENDEK,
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

// B20: batas auth dipendekkan supaya timeout daftar teruji cepat.
jest.mock('../../lib/batasWaktu', () => ({
  ...(jest.requireActual('../../lib/batasWaktu') as Record<string, unknown>),
  BATAS_AUTH_MS: 500,
}));

type AuthPalsu = {
  daftar: (...args: unknown[]) => Promise<unknown>;
};

function pasangAuthPalsu(palsu: Partial<AuthPalsu>): AuthPalsu {
  const lengkap: AuthPalsu = {
    daftar: async () => ({ id: 'u1' }),
    ...palsu,
  };
  jest.spyOn(auth, 'buatAuthService').mockResolvedValue(lengkap as never);
  return lengkap;
}

async function isiDaftar(
  nama = 'Alvin',
  email = 'a@contoh.id',
  sandi = 'Rahasia123',
  konfirmasi = 'Rahasia123',
) {
  fireEvent.changeText(await screen.findByLabelText('daftar-nama'), nama);
  fireEvent.changeText(await screen.findByLabelText('daftar-email'), email);
  fireEvent.changeText(await screen.findByLabelText('daftar-sandi'), sandi);
  fireEvent.changeText(await screen.findByLabelText('daftar-konfirmasi'), konfirmasi);
  fireEvent.press(await screen.findByText(AUTH_DAFTAR_TOMBOL));
}

describe('Daftar (T-203)', () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockDorong.mockClear();
    jest.restoreAllMocks();
  });

  it('menampilkan judul + 4 field + tombol Daftar + tautan Masuk', async () => {
    pasangAuthPalsu({});
    await render(<Daftar />);
    expect(await screen.findByText(AUTH_DAFTAR_JUDUL)).toBeTruthy();
    expect(await screen.findByLabelText('daftar-nama')).toBeTruthy();
    expect(await screen.findByLabelText('daftar-email')).toBeTruthy();
    expect(await screen.findByLabelText('daftar-sandi')).toBeTruthy();
    expect(await screen.findByLabelText('daftar-konfirmasi')).toBeTruthy();
    expect(await screen.findByText(AUTH_DAFTAR_TOMBOL)).toBeTruthy();
    expect(await screen.findByText(AUTH_DAFTAR_SUDAH_PUNYA)).toBeTruthy();
  });

  it('submit valid memanggil daftar lalu ke /(tabs) (auto-login)', async () => {
    const palsu = pasangAuthPalsu({});
    const daftar = jest.fn(
      async (_nama: string, _email: string, _sandi: string) => ({ id: 'u1' }),
    );
    palsu.daftar = daftar as never;
    await render(<Daftar />);
    await isiDaftar();
    await waitFor(() =>
      expect(daftar).toHaveBeenCalledWith('Alvin', 'a@contoh.id', 'Rahasia123'),
    );
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/(tabs)'));
  });

  it('sandi kurang dari 8 menampilkan galat inline, daftar tidak dipanggil', async () => {
    const palsu = pasangAuthPalsu({});
    const daftar = jest.fn(async () => ({ id: 'u1' }));
    palsu.daftar = daftar as never;
    await render(<Daftar />);
    await isiDaftar('Alvin', 'a@contoh.id', 'pendek', 'pendek');
    expect(await screen.findByText(AUTH_SANDI_PENDEK)).toBeTruthy();
    expect(daftar).not.toHaveBeenCalled();
  });

  it('konfirmasi beda menampilkan galat inline', async () => {
    pasangAuthPalsu({});
    await render(<Daftar />);
    await isiDaftar('Alvin', 'a@contoh.id', 'Rahasia123', 'Rahasia124');
    expect(await screen.findByText(AUTH_KONFIRMASI_BEDA)).toBeTruthy();
  });

  it('email sudah terdaftar menampilkan pesan itu', async () => {
    const palsu = pasangAuthPalsu({});
    palsu.daftar = jest.fn(async () => {
      throw new Error(AUTH_EMAIL_SUDAH_ADA);
    }) as never;
    await render(<Daftar />);
    await isiDaftar();
    expect(await screen.findByText(AUTH_EMAIL_SUDAH_ADA)).toBeTruthy();
  });

  it('tautan Masuk menuju /(auth)/login', async () => {
    pasangAuthPalsu({});
    await render(<Daftar />);
    fireEvent.press(await screen.findByText(AUTH_DAFTAR_SUDAH_PUNYA));
    expect(mockDorong).toHaveBeenCalledWith('/(auth)/login');
  });

  it('meter kekuatan tampil saat mengetik sandi', async () => {
    pasangAuthPalsu({});
    await render(<Daftar />);
    expect(screen.queryByTestId('meter-kekuatan')).toBeNull();
    fireEvent.changeText(await screen.findByLabelText('daftar-sandi'), 'Rahasia123!');
    expect(await screen.findByTestId('meter-kekuatan')).toBeTruthy();
  });
});

describe('Daftar timeout (B20)', () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockDorong.mockClear();
    jest.restoreAllMocks();
  });

  it('daftar menggantung ⇒ galat ramah tampil, tombol pulih', async () => {
    pasangAuthPalsu({
      daftar: () => new Promise<never>(() => {}),
    });
    await render(<Daftar />);
    await isiDaftar();
    expect(await screen.findByText(AUTH_TERLALU_LAMA)).toBeTruthy();
    expect(mockReplace).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(
        screen.getByLabelText(AUTH_DAFTAR_TOMBOL).props.accessibilityState,
      ).toMatchObject({ busy: false }),
    );
  });
});
