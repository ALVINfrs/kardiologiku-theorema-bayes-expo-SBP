// T-111: layar Pengaturan — tema, haptic, gerak (reduceMotion).
// Tes RNTL atas route app/pengaturan.tsx (bukan komponen terpisah).
// Mock modul lokal pakai spyOn (lihat catatan T-109).
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import Pengaturan from '../../../app/pengaturan';
import * as setelan from '../../services/setelan';
import { usePengaturanGerak } from '../../store/pengaturan';

// setColorScheme asli nativewind melempar di Jest ("Unable to manually set
// color scheme without using darkMode: class") karena pengetesan tidak
// memakai strategi darkMode class — mock paketnya. Factory menutup
// mockSetColorScheme di dalam closure (dibaca saat dipanggil, bukan saat
// factory jalan — lihat catatan SetelanService.test.ts).
const mockSetColorScheme = jest.fn();
jest.mock('nativewind', () => ({
  __esModule: true,
  useColorScheme: () => ({
    colorScheme: 'light',
    setColorScheme: (...args: unknown[]) => mockSetColorScheme(...args),
    toggleColorScheme: jest.fn(),
  }),
}));

const mockBaca = jest
  .spyOn(setelan, 'bacaSetelan')
  .mockResolvedValue({
    tema: 'sistem',
    haptic: true,
    reduceMotion: 'sistem',
    onboardingSelesai: true,
    simulasi_3d: true,
  });
const mockSimpan = jest
  .spyOn(setelan, 'simpanSetelan')
  .mockResolvedValue(undefined);

describe('Pengaturan (T-111)', () => {
  beforeEach(() => {
    mockBaca.mockClear();
    mockSimpan.mockClear();
    mockSetColorScheme.mockClear();
    usePengaturanGerak.setState({ manual: null, tampilan3d: true });
  });

  it('tiga pilihan tema tampil', async () => {
    await render(<Pengaturan />);
    // 'Sistem' muncul 2x (tema + gerak); Terang/Gelap unik.
    await waitFor(() => expect(screen.getAllByText('Sistem')).toHaveLength(2));
    await expect(screen.findByText('Terang')).resolves.toBeTruthy();
    await expect(screen.findByText('Gelap')).resolves.toBeTruthy();
  });

  it('pilih Gelap menyimpan tema gelap + menerapkan skema gelap', async () => {
    await render(<Pengaturan />);
    fireEvent.press(await screen.findByText('Gelap'));
    await waitFor(() =>
      expect(mockSimpan).toHaveBeenCalledWith({ tema: 'gelap' }),
    );
    expect(mockSetColorScheme).toHaveBeenCalledWith('dark');
  });

  it('toggle haptic menyimpan nilai baru', async () => {
    await render(<Pengaturan />);
    const saklar = screen.getByLabelText('haptic');
    expect(saklar.props.value).toBe(true);
    fireEvent(saklar, 'valueChange', false);
    await waitFor(() =>
      expect(mockSimpan).toHaveBeenCalledWith({ haptic: false }),
    );
  });

  it('pilih Kurangi menyimpan reduceMotion + mengubah store', async () => {
    await render(<Pengaturan />);
    fireEvent.press(await screen.findByText('Kurangi'));
    await waitFor(() =>
      expect(mockSimpan).toHaveBeenCalledWith({ reduceMotion: 'kurangi' }),
    );
    expect(usePengaturanGerak.getState().manual).toBe(true);
  });

  it('toggle Tampilan 3D menyimpan nilai baru + mengubah store (T-408)', async () => {
    await render(<Pengaturan />);
    const saklar = screen.getByLabelText('tampilan-3d');
    expect(saklar.props.value).toBe(true);
    fireEvent(saklar, 'valueChange', false);
    await waitFor(() =>
      expect(mockSimpan).toHaveBeenCalledWith({ simulasi_3d: false }),
    );
    expect(usePengaturanGerak.getState().tampilan3d).toBe(false);
  });
});
