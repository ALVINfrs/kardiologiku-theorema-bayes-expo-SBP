// B11: Gerbang — saat init DB berjalan ⇒ Muatan (bukan blank).
import { render, screen, waitFor } from '@testing-library/react-native';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import Gerbang from '../../../app/index';

const mockBuatAuthService = jest.fn();
const mockMuatCacheAwal = jest.fn();
jest.mock('../../services/auth', () => ({
  buatAuthService: (...args: unknown[]) => mockBuatAuthService(...args),
}));

// R3-2: preload cache di Gerbang — mock supaya tes routing tidak
// menunggu DB sungguhan.
jest.mock('../../services/cacheAwal', () => ({
  muatCacheAwal: (...args: unknown[]) => mockMuatCacheAwal(...args),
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
  beforeEach(() => {
    mockMuatCacheAwal.mockReset();
    mockMuatCacheAwal.mockResolvedValue({ dimuat: [], gagal: [] } as never);
  });

  it('init DB belum selesai ⇒ Muatan', async () => {
    mockBuatAuthService.mockImplementation(() => new Promise<never>(() => {}));
    await render(<Gerbang />);
    expect(screen.getByTestId('muatan')).toBeTruthy();
    expect(mockMuatCacheAwal).not.toHaveBeenCalled();
  });

  it('init selesai + sesi aktif ⇒ Muatan hilang', async () => {
    mockBuatAuthService.mockResolvedValue({
      hitungPengguna: async () => 1,
      sesiAktif: async () => true,
    } as never);
    await render(<Gerbang />);
    await waitFor(() => expect(screen.queryByTestId('muatan')).toBeNull());
    expect(mockMuatCacheAwal).toHaveBeenCalledWith(null);
  });

  it('sesi aktif sebagai pengguna ⇒ preload dipanggil dengan id pengguna (R3-2)', async () => {
    mockBuatAuthService.mockResolvedValue({
      hitungPengguna: async () => 1,
      sesiAktif: async () => ({ id: 'u1' }),
    } as never);
    await render(<Gerbang />);
    await waitFor(() => expect(screen.queryByTestId('muatan')).toBeNull());
    expect(mockMuatCacheAwal).toHaveBeenCalledWith('u1');
  });
});
