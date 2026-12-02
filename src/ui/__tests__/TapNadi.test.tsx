// T-303: Tap Nadi (PRD §11.5).
// Jest + RNTL; render async; expo-router + expo-haptics di-mock (DEC-40).
// Jam diinjeksikan lewat prop `jam` (tiap ketukan +800 ms) — interval
// < 250 ms akan dibuang engine, jadi ketukan tes harus berjarak wajar.
// Jam global TIDAK di-mock: pewaktu internal RNTL memakai Date.now /
// performance.now, dan mock global merusak interval ketukan.
import { fireEvent, render, screen } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import { DeteksiService } from '../../services/deteksi';
import { useDeteksi } from '../../store/deteksi';
import { usePengaturanGerak } from '../../store/pengaturan';
import * as modulNative from '../../lib/modulNative';
import {
  TAP_NADI_BELUM_CUKUP,
  TAP_NADI_CERITA_JUDUL,
  TAP_NADI_NOTE,
} from '../../content/strings';
import { TapNadi } from '../components/TapNadi';

const mockDorong = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockDorong }) }));

jest.mock('expo-haptics', () => ({
  __esModule: true,
  selectionAsync: jest.fn(async () => undefined),
  impactAsync: jest.fn(async () => undefined),
  notificationAsync: jest.fn(async () => undefined),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
  NotificationFeedbackType: { Error: 'error', Success: 'success', Warning: 'warning' },
}));

describe('TapNadi (T-303)', () => {
  let kini: number;
  let jam: () => number;

  beforeEach(() => {
    mockDorong.mockClear();
    jest.restoreAllMocks();
    // B22: GambarAman memuat expo-image lewat muatModul (dynamic import
    // tidak jalan di Jest); arahkan ke modul aslinya.
    jest
      .spyOn(modulNative, 'muatModul')
      .mockResolvedValue(jest.requireActual('expo-image') as never);
    kini = 1_000_000;
    jam = () => {
      const t = kini;
      kini += 800;
      return t;
    };
    jest.mocked(Haptics.impactAsync).mockClear();
    useDeteksi.setState({
      mode: 'awam',
      langkah: 0,
      bukti: {},
      hasil: DeteksiService.hitung({}),
      adaptif: false,
    });
  });

  async function ketukSebanyak(n: number) {
    for (let i = 0; i < n; i++) {
      fireEvent.press(await screen.findByText('Ketuk di sini'));
    }
  }

  it('tombol ketuk besar tampil + tiap ketukan memberi haptic', async () => {
    await render(<TapNadi jam={jam} />);
    const tombol = await screen.findByText('Ketuk di sini');
    expect(tombol).toBeTruthy();
    await ketukSebanyak(3);
    expect(Haptics.impactAsync).toHaveBeenCalledTimes(3);
  });

  it('hitung mundur 15 detik tampil setelah ketukan pertama', async () => {
    await render(<TapNadi jam={jam} />);
    await ketukSebanyak(1);
    await expect(screen.findByText(/Sisa 15 detik/)).resolves.toBeTruthy();
    await expect(screen.findByText(/1 ketukan/)).resolves.toBeTruthy();
  });

  it('< 8 ketukan menampilkan "belum cukup", bukan NaN', async () => {
    await render(<TapNadi jam={jam} />);
    await ketukSebanyak(3);
    fireEvent.press(await screen.findByText('Selesai'));
    await expect(screen.findByText(/minimal 8 kali/)).resolves.toBeTruthy();
    expect(screen.queryByText(/NaN/)).toBeNull();
  });

  it('hasil mengisi bpm + ritme ke wizard dan kembali ke Deteksi', async () => {
    await render(<TapNadi jam={jam} />);
    await ketukSebanyak(10);
    fireEvent.press(await screen.findByText('Selesai'));
    // '75 bpm' (bukan /75/): kartu cerita T-308 juga memuat angka 75.
    await expect(screen.findByText('75 bpm')).resolves.toBeTruthy();
    fireEvent.press(await screen.findByText('Isi ke wizard'));
    expect(useDeteksi.getState().bukti.bpm).toBe('normal_60_100');
    expect(useDeteksi.getState().bukti.ritme).toBe('teratur');
    expect(mockDorong).toHaveBeenCalledWith('/(tabs)/deteksi');
  });

  it('TAP_NADI_NOTE tampil', async () => {
    await render(<TapNadi jam={jam} />);
    await expect(screen.findByText(TAP_NADI_NOTE)).resolves.toBeTruthy();
  });
});

describe('TapNadi visual (T-308)', () => {
  let kini: number;
  let jam: () => number;

  beforeEach(() => {
    jest.restoreAllMocks();
    // B22: GambarAman memuat expo-image lewat muatModul (dynamic import
    // tidak jalan di Jest); arahkan ke modul aslinya.
    jest
      .spyOn(modulNative, 'muatModul')
      .mockResolvedValue(jest.requireActual('expo-image') as never);
    kini = 1_000_000;
    jam = () => {
      const t = kini;
      kini += 800;
      return t;
    };
    jest.mocked(Haptics.impactAsync).mockClear();
    useDeteksi.setState({
      mode: 'awam',
      langkah: 0,
      bukti: {},
      hasil: DeteksiService.hitung({}),
      adaptif: false,
    });
  });

  async function ketukSebanyak(n: number) {
    for (let i = 0; i < n; i++) {
      fireEvent.press(await screen.findByText('Ketuk di sini'));
    }
  }

  it('ilustrasi + titik denyut tampil', async () => {
    await render(<TapNadi jam={jam} />);
    await expect(screen.findByTestId('tap-nadi-ilustrasi')).resolves.toBeTruthy();
    await expect(screen.findByTestId('tap-nadi-denyut')).resolves.toBeTruthy();
  });

  it('titik denyut tetap tampil bila reduceMotion dipaksa', async () => {
    usePengaturanGerak.getState().setManual(true);
    try {
      await render(<TapNadi jam={jam} />);
      await expect(screen.findByTestId('tap-nadi-denyut')).resolves.toBeTruthy();
    } finally {
      usePengaturanGerak.getState().setManual(null);
    }
  });

  it('setelah selesai, kartu cerita tampil berisi bpm + ritme', async () => {
    await render(<TapNadi jam={jam} />);
    await ketukSebanyak(10);
    fireEvent.press(await screen.findByText('Selesai'));
    await expect(screen.findByText(TAP_NADI_CERITA_JUDUL)).resolves.toBeTruthy();
    await expect(screen.findByText(/Denyut: 75 per menit/)).resolves.toBeTruthy();
    await expect(screen.findByText(/teratur/)).resolves.toBeTruthy();
  });

  it('< 8 ketukan: kartu cerita tanpa angka bpm', async () => {
    await render(<TapNadi jam={jam} />);
    await ketukSebanyak(3);
    fireEvent.press(await screen.findByText('Selesai'));
    await expect(screen.findByText(TAP_NADI_BELUM_CUKUP)).resolves.toBeTruthy();
    expect(screen.queryByText(/Denyut: \d+ per menit/)).toBeNull();
  });
});
