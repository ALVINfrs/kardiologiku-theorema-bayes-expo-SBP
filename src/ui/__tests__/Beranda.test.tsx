// T-111: Beranda — header, strip EKG, tombol aksi, hasil terakhir, darurat.
// Jest + RNTL; render async. Lihat catatan T-107/T-108: query UI async
// (findBy*), set store langsung TANPA act(), re-query setelah render ulang.
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Dimensions } from 'react-native';
import {
  BERANDA_HALO,
  BERANDA_HASIL_TERAKHIR,
  BERANDA_KUIS_KILAT_ISI,
  BERANDA_KUIS_KILAT_JUDUL,
  BERANDA_KUIS_KILAT_TOMBOL,
  BERANDA_MITOS_LAINNYA,
  BERANDA_MULAI_DETEKSI,
  EDUKASI_LANJUTKAN_JUDUL,
  EDUKASI_LANJUTKAN_PERSEN,
  EDUKASI_LANJUTKAN_TOMBOL,
  EDUKASI_MITOS_JUDUL,
  EMERGENCY_BUTTON,
} from '../../content/strings';
import { MITOS_FAKTA } from '../../content/mitos';
import type { ArtikelRingkasan, ProgresBaca } from '../../data/repositories/belajar';
import type { Bukti } from '../../engine/types';
import * as cacheAwal from '../../services/cacheAwal';
import { DeteksiService } from '../../services/deteksi';
import { useDeteksi } from '../../store/deteksi';
import { useSesi } from '../../store/sesi';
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

describe('Beranda dashboard (R3-17)', () => {
  const mockBelum = jest.fn(async (): Promise<ProgresBaca[]> => []);
  const mockRingkasan = jest.fn(async (): Promise<ArtikelRingkasan[]> => []);
  const PROGRES_PALSU: ProgresBaca[] = [
    {
      userId: 'u2',
      artikelId: 'a-fa',
      persen: 55,
      selesai: 0,
      diperbarui: '2026-12-03T00:00:00.000Z',
    },
  ];
  const ARTIKEL_PALSU: ArtikelRingkasan[] = [
    {
      id: 'a-fa',
      kategori: 'fibrilasi_atrium',
      judul: 'Irama Sinus Normal',
      ringkasan: null,
      hipotesisId: null,
      sumberId: 'mayo_aritmia',
      divalidasi: 0,
      bawaan: 1,
      topikId: 'fibrilasi_atrium',
      blokJson: '[]',
      menitBaca: 3,
      status: 'siap',
    },
  ];

  function penggunaUser() {
    return {
      id: 'u2',
      nama: 'Alvin',
      email: 'a@contoh.id',
      passwordHash: 'hash',
      salt: 'garam',
      kdf: 'pbkdf2',
      role: 'user' as const,
      createdAt: '2026-12-02',
      lastLoginAt: null,
      disabled: false,
    };
  }

  beforeEach(() => {
    mockDorong.mockClear();
    aturBukti({});
    useSesi.setState({ pengguna: null, tamu: true });
    mockBelum.mockClear();
    mockRingkasan.mockClear();
    mockBelum.mockImplementation(async () => []);
    mockRingkasan.mockImplementation(async () => []);
    jest
      .spyOn(cacheAwal, 'bacaProgresBelumSelesai')
      .mockImplementation(() => mockBelum());
    jest
      .spyOn(cacheAwal, 'bacaArtikelRingkasan')
      .mockImplementation(() => mockRingkasan());
  });

  it('pengguna dengan bacaan belum selesai ⇒ kartu Lanjutkan tampil + ketuk buka artikel', async () => {
    useSesi.setState({ pengguna: penggunaUser(), tamu: false });
    mockBelum.mockImplementation(async () => PROGRES_PALSU);
    mockRingkasan.mockImplementation(async () => ARTIKEL_PALSU);
    await render(<Beranda />);
    await expect(
      screen.findByText(EDUKASI_LANJUTKAN_JUDUL),
    ).resolves.toBeTruthy();
    await expect(screen.findByText('Irama Sinus Normal')).resolves.toBeTruthy();
    await expect(
      screen.findByText(EDUKASI_LANJUTKAN_PERSEN.replace('{persen}', '55%')),
    ).resolves.toBeTruthy();
    fireEvent.press(await screen.findByText(EDUKASI_LANJUTKAN_TOMBOL));
    expect(mockDorong).toHaveBeenCalledWith('/edukasi/artikel/a-fa');
  });

  it('tamu / tanpa bacaan ⇒ kartu Lanjutkan tidak tampil', async () => {
    await render(<Beranda />);
    await expect(screen.findByText(BERANDA_HALO)).resolves.toBeTruthy();
    expect(screen.queryByText(EDUKASI_LANJUTKAN_JUDUL)).toBeNull();
  });

  it('kartu Kuis kilat tampil + ketuk mulai latihan 10 soal', async () => {
    await render(<Beranda />);
    await expect(
      screen.findByText(BERANDA_KUIS_KILAT_JUDUL),
    ).resolves.toBeTruthy();
    await expect(screen.findByText(BERANDA_KUIS_KILAT_ISI)).resolves.toBeTruthy();
    fireEvent.press(await screen.findByText(BERANDA_KUIS_KILAT_TOMBOL));
    expect(mockDorong).toHaveBeenCalledWith({
      pathname: '/kuis/[mode]',
      params: { mode: 'latihan' },
    });
  });

  it('kartu Mitos & Fakta tampil + Lainnya ganti ke item berikutnya', async () => {
    const idx = new Date().getDate() % MITOS_FAKTA.length;
    await render(<Beranda />);
    await expect(screen.findByText(EDUKASI_MITOS_JUDUL)).resolves.toBeTruthy();
    await expect(
      screen.findByText(MITOS_FAKTA[idx].pernyataan),
    ).resolves.toBeTruthy();
    fireEvent.press(await screen.findByText(BERANDA_MITOS_LAINNYA));
    await expect(
      screen.findByText(MITOS_FAKTA[(idx + 1) % MITOS_FAKTA.length].pernyataan),
    ).resolves.toBeTruthy();
  });
});
