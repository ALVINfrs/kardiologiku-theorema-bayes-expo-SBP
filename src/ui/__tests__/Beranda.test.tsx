// T-111: Beranda — header, strip EKG, tombol aksi, hasil terakhir, darurat.
// Jest + RNTL; render async. Lihat catatan T-107/T-108: query UI async
// (findBy*), set store langsung TANPA act(), re-query setelah render ulang.
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Dimensions } from 'react-native';
import {
  BERANDA_HALO,
  BERANDA_HASIL_TERAKHIR,
  BERANDA_MULAI_DETEKSI,
  EMERGENCY_BUTTON,
} from '../../content/strings';
import type { Bukti } from '../../engine/types';
import { DeteksiService } from '../../services/deteksi';
import { useDeteksi } from '../../store/deteksi';
import { Beranda } from '../components/Beranda';
import * as tautan from '../../lib/tautan';

const mockDorong = jest.fn();
const mockGanti = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockDorong, replace: mockGanti }),
}));

// Beranda memakai TraceDraw (motion.tsx) yang meng-import expo-haptics.
jest.mock('expo-haptics', () => ({
  __esModule: true,
  selectionAsync: jest.fn(),
  impactAsync: jest.fn(),
  notificationAsync: jest.fn(),
}));

// Mock modul lokal pakai spyOn (lihat catatan T-109).
const mockBukaDarurat = jest
  .spyOn(tautan, 'bukaDarurat')
  .mockResolvedValue(undefined);

const BUKTI_G01: Bukti = { bpm: 'lebih_100', ritme: 'tidak_teratur', berdebar: true };

/** Isi store langsung TANPA act() (catatan T-107/T-108). */
const aturBukti = (bukti: Bukti) => {
  useDeteksi.setState({
    mode: 'awam',
    langkah: 0,
    bukti,
    hasil: DeteksiService.hitung(bukti),
  });
};

describe('Beranda (T-111)', () => {
  beforeEach(() => {
    mockDorong.mockClear();
    mockGanti.mockClear();
    mockBukaDarurat.mockClear();
    aturBukti({});
  });

  it('tanpa bukti bagian Hasil terakhir tidak tampil', async () => {
    await render(<Beranda />);
    await expect(screen.findByText(BERANDA_HALO)).resolves.toBeTruthy();
    await expect(
      screen.findByText(BERANDA_MULAI_DETEKSI),
    ).resolves.toBeTruthy();
    expect(screen.queryByText(BERANDA_HASIL_TERAKHIR)).toBeNull();
  });

  it('dengan bukti G01 menampilkan hasil terakhir', async () => {
    aturBukti(BUKTI_G01);
    await render(<Beranda />);
    await expect(
      screen.findByText(BERANDA_HASIL_TERAKHIR),
    ).resolves.toBeTruthy();
    await expect(screen.findByText('Fibrilasi Atrium')).resolves.toBeTruthy();
    await expect(screen.findByText('81,9%')).resolves.toBeTruthy();
  });

  it('tekan Darurat memanggil bukaDarurat 1 kali', async () => {
    await render(<Beranda />);
    fireEvent.press(await screen.findByText(EMERGENCY_BUTTON));
    expect(mockBukaDarurat).toHaveBeenCalledTimes(1);
  });

  it('tekan Mulai Deteksi menuju /(tabs)/deteksi', async () => {
    await render(<Beranda />);
    fireEvent.press(await screen.findByText(BERANDA_MULAI_DETEKSI));
    expect(mockDorong).toHaveBeenCalledWith('/(tabs)/deteksi');
  });
});

describe('Strip hero full-bleed (T-429)', () => {
  beforeEach(() => {
    aturBukti({});
  });

  it('kertas hero selebar layar + pembungkus margin negatif (keluar dari px-6)', async () => {
    await render(<Beranda />);
    // Dulu: lebar = min(320, width−48) di dalam px-6 (24dp) — kertas
    // menjorok 35dp dari tiap tepi. Kini: selebar layar, mentok tepi.
    const kertas = await screen.findByTestId('beranda-strip-ekg-kertas');
    expect(kertas.props.style.width).toBe(Dimensions.get('window').width);
    expect(
      screen.getByTestId('beranda-strip-penuh').props.style.marginHorizontal,
    ).toBe(-24);
  });
});
