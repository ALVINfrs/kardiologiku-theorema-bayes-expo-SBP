// T-111: SetelanService — baca/simpan setelan app di SecureStore.
// Jest (setelan.ts meng-import expo-secure-store native — tidak bisa Vitest).
// Mock paket expo-secure-store (mock paket jalan; lihat catatan T-109).
import * as SecureStore from 'expo-secure-store';
import { bacaSetelan, simpanSetelan } from '../../services/setelan';
import * as modulNative from '../../lib/modulNative';

// Mock paket expo-secure-store. DUA pelajaran dari probe:
// (1) factory mock modul ES wajib mengembalikan __esModule: true, kalau
// tidak named import jadi undefined;
// (2) factory TIDAK BOLEH membaca nilai variabel mock di luar (const mock
// dievaluasi sesudah import di-hoist, jadi nilainya undefined saat factory
// jalan) — buat jest.fn() DI DALAM factory, lalu ambil lewat modul ter-mock.
// (Factory yang hanya menutup variabel di dalam fungsi yang dikembalikan —
// seperti mock expo-router — aman karena dibaca belakangan.)
jest.mock('expo-secure-store', () => ({
  __esModule: true,
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
}));

const mockAmbil = jest.mocked(SecureStore.getItemAsync);
const mockSimpan = jest.mocked(SecureStore.setItemAsync);

describe('SetelanService (T-111)', () => {
  beforeEach(() => {
    mockAmbil.mockReset();
    mockSimpan.mockReset();
    jest.restoreAllMocks();
    // B22: setelan memuat expo-secure-store lewat muatModul (dynamic
    // import tidak jalan di Jest); arahkan ke modul yang di-mock file ini.
    jest
      .spyOn(modulNative, 'muatModul')
      .mockResolvedValue(jest.requireMock('expo-secure-store') as never);
  });

  it('baca mengembalikan default bila kosong', async () => {
    mockAmbil.mockResolvedValue(null);
    await expect(bacaSetelan()).resolves.toEqual({
      tema: 'sistem',
      haptic: true,
      reduceMotion: 'sistem',
      onboardingSelesai: false,
      simulasi_3d: true,
    });
    expect(mockAmbil).toHaveBeenCalledTimes(5);
  });

  it('baca mem-parsing nilai tersimpan', async () => {
    mockAmbil.mockImplementation((kunci: string) =>
      Promise.resolve(
        (
          {
            tema: 'gelap',
            haptic: '0',
            reduce_motion: 'kurangi',
            onboarding_selesai: '1',
            simulasi_3d: '0',
          } as Record<string, string>
        )[kunci] ?? null,
      ),
    );
    await expect(bacaSetelan()).resolves.toEqual({
      tema: 'gelap',
      haptic: false,
      reduceMotion: 'kurangi',
      onboardingSelesai: true,
      simulasi_3d: false,
    });
  });

  it('simpan hanya menulis kunci yang ada di patch', async () => {
    await simpanSetelan({ tema: 'gelap' });
    expect(mockSimpan).toHaveBeenCalledTimes(1);
    expect(mockSimpan).toHaveBeenCalledWith('tema', 'gelap');
    await simpanSetelan({ haptic: false, onboardingSelesai: true });
    expect(mockSimpan).toHaveBeenCalledWith('haptic', '0');
    expect(mockSimpan).toHaveBeenCalledWith('onboarding_selesai', '1');
    expect(mockSimpan).toHaveBeenCalledTimes(3);
    await simpanSetelan({ simulasi_3d: false });
    expect(mockSimpan).toHaveBeenCalledWith('simulasi_3d', '0');
    expect(mockSimpan).toHaveBeenCalledTimes(4);
  });
});
