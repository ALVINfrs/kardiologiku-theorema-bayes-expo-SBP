// B11: Gerbang — saat init DB berjalan ⇒ Muatan (bukan blank).
import { render, screen, waitFor } from '@testing-library/react-native';
import { describe, expect, it, jest } from '@jest/globals';
import Gerbang from '../../../app/index';

const mockBuatAuthService = jest.fn();
jest.mock('../../services/auth', () => ({
  buatAuthService: (...args: unknown[]) => mockBuatAuthService(...args),
}));

jest.mock('expo-router', () => ({
  Redirect: () => null,
}));

jest.mock('expo-secure-store', () => ({
  __esModule: true,
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

describe('Gerbang (B11)', () => {
  it('init DB belum selesai ⇒ Muatan', async () => {
    mockBuatAuthService.mockImplementation(() => new Promise<never>(() => {}));
    await render(<Gerbang />);
    expect(screen.getByTestId('muatan')).toBeTruthy();
  });

  it('init selesai + sesi aktif ⇒ Muatan hilang', async () => {
    mockBuatAuthService.mockResolvedValue({
      hitungPengguna: async () => 1,
      sesiAktif: async () => true,
    } as never);
    await render(<Gerbang />);
    await waitFor(() => expect(screen.queryByTestId('muatan')).toBeNull());
  });
});
