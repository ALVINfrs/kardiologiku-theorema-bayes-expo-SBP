// T-111: onboarding 3 slide + persetujuan wajib (DESIGN §18.1).
// Jest + RNTL; render async. Lihat catatan T-107/T-108: query UI async
// (findBy*), set store langsung TANPA act(), re-query setelah render ulang.
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import {
  DISCLAIMER_SHORT,
  ONBOARDING_JUDUL_1,
  ONBOARDING_JUDUL_2,
  ONBOARDING_LANJUT,
  ONBOARDING_LEWATI,
} from '../../content/strings';
import { Onboarding } from '../components/Onboarding';
import * as auth from '../../services/auth';
import * as setelan from '../../services/setelan';

const mockDorong = jest.fn();
const mockGanti = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockDorong, replace: mockGanti }),
}));

// PressScale memanggil Haptics.selectionAsync saat ditekan; mock paketnya.
// jest.fn() dibuat DI DALAM factory (lihat catatan SetelanService.test.ts).
jest.mock('expo-haptics', () => ({
  __esModule: true,
  selectionAsync: jest.fn(),
  impactAsync: jest.fn(),
  notificationAsync: jest.fn(),
}));

// Mock modul lokal pakai spyOn (lihat catatan T-109).
const mockSimpan = jest
  .spyOn(setelan, 'simpanSetelan')
  .mockResolvedValue(undefined);

// Tujuan selesai onboarding bergantung sesi (T-201): sesi aktif ⇒ tab,
// tanpa sesi ⇒ login. Sesi palsu diubah per tes lewat variabel ini.
let sesiPalsu: unknown = { id: 'u1' };
jest.spyOn(auth, 'buatAuthService').mockImplementation(
  async () =>
    ({
      sesiAktif: async () => sesiPalsu,
    }) as never,
);

// expo-crypto diimpor statis oleh services/auth; mock agar impor modul
// aman di Jest (pola DEC-40).
jest.mock('expo-crypto', () => ({
  __esModule: true,
  getRandomBytesAsync: jest.fn(async (n: number) => new Uint8Array(n).fill(9)),
}));

describe('Onboarding (T-111)', () => {
  beforeEach(() => {
    mockDorong.mockClear();
    mockGanti.mockClear();
    mockSimpan.mockClear();
    sesiPalsu = { id: 'u1' };
  });

  it('slide 1 menampilkan logo hero', async () => {
    await render(<Onboarding />);
    await expect(screen.findByTestId('logo-hero')).resolves.toBeTruthy();
    await expect(screen.findByText(ONBOARDING_JUDUL_1)).resolves.toBeTruthy();
  });

  it('"Lewati" ada di slide 1-2, tidak ada di slide 3', async () => {
    await render(<Onboarding />);
    await expect(screen.findByText(ONBOARDING_LEWATI)).resolves.toBeTruthy();
    fireEvent.press(await screen.findByText(ONBOARDING_LANJUT));
    await expect(screen.findByText(ONBOARDING_JUDUL_2)).resolves.toBeTruthy();
    await expect(screen.findByText(ONBOARDING_LEWATI)).resolves.toBeTruthy();
    fireEvent.press(await screen.findByText(ONBOARDING_LEWATI));
    await expect(screen.findByText(DISCLAIMER_SHORT)).resolves.toBeTruthy();
    expect(screen.queryByText(ONBOARDING_LEWATI)).toBeNull();
  });

  it('Lanjut slide 3 nonaktif sebelum centang, aktif sesudahnya; centang menyimpan setelan', async () => {
    await render(<Onboarding />);
    fireEvent.press(await screen.findByText(ONBOARDING_LANJUT));
    fireEvent.press(await screen.findByText(ONBOARDING_LANJUT));
    await expect(screen.findByText(DISCLAIMER_SHORT)).resolves.toBeTruthy();
    expect(
      screen.getByLabelText(ONBOARDING_LANJUT).props.accessibilityState
        ?.disabled,
    ).toBe(true);
    fireEvent.press(screen.getByLabelText('persetujuan'));
    // Button menghitung nonaktif = disabled || loading; bila keduanya
    // falsy nilainya undefined (bukan false) — yang penting tidak nonaktif.
    await waitFor(() =>
      expect(
        screen.getByLabelText(ONBOARDING_LANJUT).props.accessibilityState
          ?.disabled,
      ).toBeFalsy(),
    );
    fireEvent.press(screen.getByLabelText(ONBOARDING_LANJUT));
    await waitFor(() =>
      expect(mockSimpan).toHaveBeenCalledWith({ onboardingSelesai: true }),
    );
    await waitFor(() => expect(mockGanti).toHaveBeenCalledWith('/(tabs)'));
  });

  it('selesai tanpa sesi ⇒ /(auth)/login (T-201)', async () => {
    sesiPalsu = null;
    await render(<Onboarding />);
    fireEvent.press(await screen.findByText(ONBOARDING_LANJUT));
    fireEvent.press(await screen.findByText(ONBOARDING_LANJUT));
    await expect(screen.findByText(DISCLAIMER_SHORT)).resolves.toBeTruthy();
    fireEvent.press(screen.getByLabelText('persetujuan'));
    // Tunggu tombol aktif dulu: setuju mendarat async (React 19 + RNTL),
    // tekan sebelum itu diabaikan karena tombol masih nonaktif.
    await waitFor(() =>
      expect(
        screen.getByLabelText(ONBOARDING_LANJUT).props.accessibilityState
          ?.disabled,
      ).toBeFalsy(),
    );
    fireEvent.press(screen.getByLabelText(ONBOARDING_LANJUT));
    await waitFor(() => expect(mockGanti).toHaveBeenCalledWith('/(auth)/login'));
  });
});
