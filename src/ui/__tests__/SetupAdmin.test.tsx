// T-201: Setup Admin + gerbang sesi (app/index.tsx).
// Jest + RNTL; render async; expo-router di-mock pola T-107/T-111
// (closure dibaca saat render, bukan saat factory jalan — DEC-40);
// buatAuthService + bacaSetelan di-spyOn (pola T-109).
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import Gerbang from '../../../app/index';
import { SetupAdmin } from '../components/SetupAdmin';
import * as auth from '../../services/auth';
import * as setelan from '../../services/setelan';
import { SETELAN_DEFAULT } from '../../services/setelan';
import {
  AUTH_EMAIL_TIDAK_VALID,
  AUTH_KONFIRMASI_BEDA,
  AUTH_SANDI_PENDEK,
  AUTH_TERLALU_LAMA,
  SETUP_ADMIN_BUAT,
  SETUP_ADMIN_JUDUL,
} from '../../content/strings';

const mockReplace = jest.fn();
const mockRedirect = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockReplace, push: jest.fn() }),
  Redirect: ({ href }: { href: string }) => {
    mockRedirect(href);
    return null;
  },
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

// B20: batas auth dipendekkan supaya timeout setup teruji cepat (B14 tetap
// hijau: status hash tampil jauh sebelum 500 mdtk).
jest.mock('../../lib/batasWaktu', () => ({
  ...(jest.requireActual('../../lib/batasWaktu') as Record<string, unknown>),
  BATAS_AUTH_MS: 500,
}));

type AuthPalsu = {
  setupAdmin: (...args: unknown[]) => Promise<unknown>;
  sesiAktif: (...args: unknown[]) => Promise<unknown>;
  hitungPengguna: (...args: unknown[]) => Promise<number>;
};

function pasangAuthPalsu(palsu: Partial<AuthPalsu>): AuthPalsu {
  const lengkap: AuthPalsu = {
    setupAdmin: async () => ({ id: 'admin1' }),
    sesiAktif: async () => null,
    hitungPengguna: async () => 1,
    ...palsu,
  };
  jest.spyOn(auth, 'buatAuthService').mockResolvedValue(lengkap as never);
  return lengkap;
}

describe('SetupAdmin (T-201)', () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockRedirect.mockClear();
    jest.restoreAllMocks();
  });

  it('menampilkan judul + 4 field, tanpa tombol Lewati/Kembali', async () => {
    pasangAuthPalsu({});
    await render(<SetupAdmin />);
    expect(await screen.findByText(SETUP_ADMIN_JUDUL)).toBeTruthy();
    expect(await screen.findByLabelText('setup-nama')).toBeTruthy();
    expect(await screen.findByLabelText('setup-email')).toBeTruthy();
    expect(await screen.findByLabelText('setup-sandi')).toBeTruthy();
    expect(await screen.findByLabelText('setup-konfirmasi')).toBeTruthy();
    expect(await screen.findByText(SETUP_ADMIN_BUAT)).toBeTruthy();
    expect(screen.queryByText('Lewati')).toBeNull();
    expect(screen.queryByText('Kembali')).toBeNull();
  });

  it('submit valid memanggil setupAdmin lalu ke /(onboarding)', async () => {
    const palsu = pasangAuthPalsu({});
    const setupAdmin = jest.fn(async (_nama: string, _email: string, _sandi: string) => ({ id: 'admin1' }));
    palsu.setupAdmin = setupAdmin as never;
    await render(<SetupAdmin />);
    fireEvent.changeText(await screen.findByLabelText('setup-nama'), 'Admin');
    fireEvent.changeText(await screen.findByLabelText('setup-email'), 'admin@contoh.id');
    fireEvent.changeText(await screen.findByLabelText('setup-sandi'), 'Rahasia123');
    fireEvent.changeText(await screen.findByLabelText('setup-konfirmasi'), 'Rahasia123');
    fireEvent.press(await screen.findByText(SETUP_ADMIN_BUAT));
    await waitFor(() =>
      expect(setupAdmin).toHaveBeenCalledWith('Admin', 'admin@contoh.id', 'Rahasia123'),
    );
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/(onboarding)'));
  });

  it('saat memproses menampilkan status hash yang jujur', async () => {
    const palsu = pasangAuthPalsu({});
    // Janji yang tak kunjung selesai: tombol tetap loading, status tampil.
    const setupAdmin = jest.fn(() => new Promise(() => {}));
    palsu.setupAdmin = setupAdmin as never;
    await render(<SetupAdmin />);
    fireEvent.changeText(await screen.findByLabelText('setup-nama'), 'Admin');
    fireEvent.changeText(await screen.findByLabelText('setup-email'), 'admin@contoh.id');
    fireEvent.changeText(await screen.findByLabelText('setup-sandi'), 'Rahasia123');
    fireEvent.changeText(await screen.findByLabelText('setup-konfirmasi'), 'Rahasia123');
    fireEvent.press(await screen.findByText(SETUP_ADMIN_BUAT));
    expect(await screen.findByText(/Menghitung kunci keamanan/)).toBeTruthy();
  });

  it('email tak valid menampilkan galat inline, setupAdmin tidak dipanggil', async () => {
    const palsu = pasangAuthPalsu({});
    const setupAdmin = jest.fn(async (_nama: string, _email: string, _sandi: string) => ({ id: 'admin1' }));
    palsu.setupAdmin = setupAdmin as never;
    await render(<SetupAdmin />);
    fireEvent.changeText(await screen.findByLabelText('setup-nama'), 'Admin');
    fireEvent.changeText(await screen.findByLabelText('setup-email'), 'bukan-email');
    fireEvent.changeText(await screen.findByLabelText('setup-sandi'), 'Rahasia123');
    fireEvent.changeText(await screen.findByLabelText('setup-konfirmasi'), 'Rahasia123');
    fireEvent.press(await screen.findByText(SETUP_ADMIN_BUAT));
    expect(await screen.findByText(AUTH_EMAIL_TIDAK_VALID)).toBeTruthy();
    expect(setupAdmin).not.toHaveBeenCalled();
  });

  it('konfirmasi beda menampilkan galat inline, setupAdmin tidak dipanggil', async () => {
    const palsu = pasangAuthPalsu({});
    const setupAdmin = jest.fn(async (_nama: string, _email: string, _sandi: string) => ({ id: 'admin1' }));
    palsu.setupAdmin = setupAdmin as never;
    await render(<SetupAdmin />);
    fireEvent.changeText(await screen.findByLabelText('setup-nama'), 'Admin');
    fireEvent.changeText(await screen.findByLabelText('setup-email'), 'admin@contoh.id');
    fireEvent.changeText(await screen.findByLabelText('setup-sandi'), 'Rahasia123');
    fireEvent.changeText(await screen.findByLabelText('setup-konfirmasi'), 'Rahasia124');
    fireEvent.press(await screen.findByText(SETUP_ADMIN_BUAT));
    expect(await screen.findByText(AUTH_KONFIRMASI_BEDA)).toBeTruthy();
    expect(setupAdmin).not.toHaveBeenCalled();
  });

  it('sandi kurang dari 8 menampilkan galat inline', async () => {
    pasangAuthPalsu({});
    await render(<SetupAdmin />);
    fireEvent.changeText(await screen.findByLabelText('setup-nama'), 'Admin');
    fireEvent.changeText(await screen.findByLabelText('setup-email'), 'admin@contoh.id');
    fireEvent.changeText(await screen.findByLabelText('setup-sandi'), 'pendek');
    fireEvent.changeText(await screen.findByLabelText('setup-konfirmasi'), 'pendek');
    fireEvent.press(await screen.findByText(SETUP_ADMIN_BUAT));
    expect(await screen.findByText(AUTH_SANDI_PENDEK)).toBeTruthy();
  });
});

describe('Gerbang app/index.tsx (T-201)', () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockRedirect.mockClear();
    jest.restoreAllMocks();
  });

  it('users kosong ⇒ /(setup)/setup-admin', async () => {
    pasangAuthPalsu({ hitungPengguna: async () => 0 });
    jest
      .spyOn(setelan, 'bacaSetelan')
      .mockResolvedValue({ ...SETELAN_DEFAULT, onboardingSelesai: false });
    render(<Gerbang />);
    await waitFor(() => expect(mockRedirect).toHaveBeenCalledWith('/(setup)/setup-admin'));
  });

  it('sesi aktif ⇒ /(tabs)', async () => {
    pasangAuthPalsu({
      hitungPengguna: async () => 1,
      sesiAktif: async () => ({ id: 'u1' }),
    });
    jest
      .spyOn(setelan, 'bacaSetelan')
      .mockResolvedValue({ ...SETELAN_DEFAULT, onboardingSelesai: true });
    render(<Gerbang />);
    await waitFor(() => expect(mockRedirect).toHaveBeenCalledWith('/(tabs)'));
  });

  it('tanpa sesi + onboarding selesai ⇒ /(auth)/login', async () => {
    pasangAuthPalsu({ hitungPengguna: async () => 1, sesiAktif: async () => null });
    jest
      .spyOn(setelan, 'bacaSetelan')
      .mockResolvedValue({ ...SETELAN_DEFAULT, onboardingSelesai: true });
    render(<Gerbang />);
    await waitFor(() => expect(mockRedirect).toHaveBeenCalledWith('/(auth)/login'));
  });

  it('tanpa sesi + onboarding belum selesai ⇒ /(onboarding)', async () => {
    pasangAuthPalsu({ hitungPengguna: async () => 1, sesiAktif: async () => null });
    jest
      .spyOn(setelan, 'bacaSetelan')
      .mockResolvedValue({ ...SETELAN_DEFAULT, onboardingSelesai: false });
    render(<Gerbang />);
    await waitFor(() => expect(mockRedirect).toHaveBeenCalledWith('/(onboarding)'));
  });
});

describe('SetupAdmin timeout (B20)', () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockRedirect.mockClear();
    jest.restoreAllMocks();
  });

  it('setup menggantung ⇒ galat ramah tampil, tombol pulih', async () => {
    const palsu = pasangAuthPalsu({});
    palsu.setupAdmin = jest.fn(() => new Promise<never>(() => {})) as never;
    await render(<SetupAdmin />);
    fireEvent.changeText(await screen.findByLabelText('setup-nama'), 'Admin');
    fireEvent.changeText(await screen.findByLabelText('setup-email'), 'admin@contoh.id');
    fireEvent.changeText(await screen.findByLabelText('setup-sandi'), 'Rahasia123');
    fireEvent.changeText(await screen.findByLabelText('setup-konfirmasi'), 'Rahasia123');
    fireEvent.press(await screen.findByText(SETUP_ADMIN_BUAT));
    expect(await screen.findByText(AUTH_TERLALU_LAMA)).toBeTruthy();
    expect(mockReplace).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(
        screen.getByLabelText(SETUP_ADMIN_BUAT).props.accessibilityState,
      ).toMatchObject({ busy: false }),
    );
  });
});
