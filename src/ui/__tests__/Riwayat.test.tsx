// T-205: simpan otomatis LayarHasil + daftar + detail riwayat.
// Jest + RNTL; render async; expo-router di-mock pola T-107/T-201;
// layanan riwayat di-spyOn (pola T-109: namespace import).
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import LayarDaftar from '../../../app/riwayat/index';
import LayarDetail from '../../../app/riwayat/[id]';
import { LayarHasil } from '../components/LayarHasil';
import * as layananRiwayat from '../../services/riwayat';
import * as layananBelajar from '../../services/belajar';
import { DeteksiService } from '../../services/deteksi';
import type { RiwayatTersimpan } from '../../data/repositories/riwayat';
import { KB } from '../../knowledge/seed';
import { formatPersen, formatTanggal } from '../../lib/format';
import { useDeteksi } from '../../store/deteksi';
import { useSesi } from '../../store/sesi';
import {
  RIWAYAT_HAPUS,
  RIWAYAT_JUDUL,
  RIWAYAT_KOSONG,
  RIWAYAT_MASUK_DULU,
  RIWAYAT_TAMU,
  RIWAYAT_VERSI_KB,
  TREN_JUDUL,
} from '../../content/strings';

const mockReplace = jest.fn();
const mockDorong = jest.fn();
const mockKembali = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockReplace, push: mockDorong, back: mockKembali }),
  useLocalSearchParams: () => ({ id: 'r1' }),
  Redirect: () => null,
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

// B20: batas muat dipendekkan supaya timeout hapus teruji cepat.
jest.mock('../../lib/batasWaktu', () => ({
  ...(jest.requireActual('../../lib/batasWaktu') as Record<string, unknown>),
  BATAS_MUAT_MS: 50,
}));

const G01_BUKTI = { bpm: 'lebih_100', ritme: 'tidak_teratur', berdebar: true } as const;

function penggunaU1() {
  return {
    id: 'u1',
    nama: 'Alvin',
    email: 'a@contoh.id',
    passwordHash: 'hash',
    salt: 'salt',
    kdf: 'pbkdf2-sha256:100000:32',
    role: 'user' as const,
    createdAt: new Date().toISOString(),
    lastLoginAt: null,
    disabled: false,
  };
}

function barisRiwayat(id: string, dibuatPada: string): RiwayatTersimpan {
  const hasil = DeteksiService.hitung({ ...G01_BUKTI });
  const teratas = hasil.hasil.daftar[0];
  return {
    id,
    userId: 'u1',
    mode: 'awam',
    bukti: { ...G01_BUKTI },
    hasil: hasil.hasil,
    topHipotesisId: teratas.id,
    topPosterior: teratas.posterior,
    flags: hasil.flags,
    kbVersi: '0.1.0',
    statusData: KB.status,
    dibuatPada,
  };
}

describe('Riwayat (T-205)', () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockDorong.mockClear();
    mockKembali.mockClear();
    jest.restoreAllMocks();
    // T-513: LayarHasil memuat KartuRekomendasi — layanan belajar di-spy
    // di sini (setelah restoreAllMocks, kalau tidak spy modul-level mati).
    // Topik kosong ⇒ kartu tidak tampil.
    jest
      .spyOn(layananBelajar, 'buatTopikRepository')
      .mockResolvedValue({
        daftar: async () => [],
        petaHipotesis: async () => ({}),
      } as never);
    jest.spyOn(layananBelajar, 'buatMasteryRepository').mockResolvedValue({
      daftar: async () => [],
      muat: async () => null,
      simpan: jest.fn(),
    } as never);
    useSesi.setState({ pengguna: null, tamu: false });
    useDeteksi.setState({
      mode: 'awam',
      langkah: 0,
      bukti: { ...G01_BUKTI },
      hasil: DeteksiService.hitung({ ...G01_BUKTI }),
    });
  });

  it('LayarHasil login menyimpan sekali (render ulang tidak menyimpan dua kali)', async () => {
    useSesi.setState({ pengguna: penggunaU1(), tamu: false });
    const simpan = jest
      .spyOn(layananRiwayat, 'simpanRiwayatJikaLogin')
      .mockResolvedValue(undefined);
    const { rerender } = await render(<LayarHasil />);
    await waitFor(() => expect(simpan).toHaveBeenCalledTimes(1));
    await rerender(<LayarHasil />);
    await waitFor(() => expect(simpan).toHaveBeenCalledTimes(1));
  });

  it('LayarHasil tamu tidak menyimpan + menampilkan catatan', async () => {
    useSesi.setState({ pengguna: null, tamu: true });
    const simpan = jest
      .spyOn(layananRiwayat, 'simpanRiwayatJikaLogin')
      .mockResolvedValue(undefined);
    await render(<LayarHasil />);
    expect(await screen.findByText(RIWAYAT_TAMU)).toBeTruthy();
    expect(simpan).not.toHaveBeenCalled();
  });

  it('daftar merender 2 baris; ketuk baris ⇒ navigasi detail', async () => {
    useSesi.setState({ pengguna: penggunaU1(), tamu: false });
    const baris = [
      barisRiwayat('r1', '2026-11-25T10:00:00.000Z'),
      barisRiwayat('r2', '2026-11-24T10:00:00.000Z'),
    ];
    jest.spyOn(layananRiwayat, 'buatRiwayatRepository').mockResolvedValue({
      daftar: async () => baris,
      detail: async () => null,
      simpan: async () => undefined,
      hapus: async () => undefined,
    } as never);
    await render(<LayarDaftar />);
    expect(await screen.findByText(RIWAYAT_JUDUL)).toBeTruthy();
    // Nama top + persen muncul di tiap baris (2 baris ⇒ 2 kemunculan).
    expect(await screen.findAllByText('Fibrilasi Atrium')).toHaveLength(2);
    expect(await screen.findAllByText(formatPersen(81.9))).toHaveLength(2);
    // Tanggal 25 Nov muncul 2×: di label sumbu-x tren (T-304) dan di baris.
    expect(
      await screen.findAllByText(formatTanggal(new Date('2026-11-25T10:00:00.000Z'))),
    ).toHaveLength(2);
    fireEvent.press((await screen.findAllByText('Fibrilasi Atrium'))[0]);
    expect(mockDorong).toHaveBeenCalledWith('/riwayat/r1');
  });

  it('daftar menampilkan tren di atas daftar (T-304)', async () => {
    useSesi.setState({ pengguna: penggunaU1(), tamu: false });
    const baris = [
      barisRiwayat('r1', '2026-11-25T10:00:00.000Z'),
      barisRiwayat('r2', '2026-11-24T10:00:00.000Z'),
    ];
    jest.spyOn(layananRiwayat, 'buatRiwayatRepository').mockResolvedValue({
      daftar: async () => baris,
      detail: async () => null,
      simpan: async () => undefined,
      hapus: async () => undefined,
    } as never);
    await render(<LayarDaftar />);
    expect(await screen.findByText(TREN_JUDUL)).toBeTruthy();
    expect(await screen.findByText('Fibrilasi Atrium: 2×')).toBeTruthy();
    expect(screen.getByTestId('tren-garis')).toBeTruthy();
  });

  it('daftar kosong menampilkan pesan kosong; tamu melihat ajakan masuk', async () => {
    useSesi.setState({ pengguna: penggunaU1(), tamu: false });
    jest.spyOn(layananRiwayat, 'buatRiwayatRepository').mockResolvedValue({
      daftar: async () => [],
      detail: async () => null,
      simpan: async () => undefined,
      hapus: async () => undefined,
    } as never);
    await render(<LayarDaftar />);
    expect(await screen.findByText(RIWAYAT_KOSONG)).toBeTruthy();
    // Tren tidak tampil saat daftar kosong (tidak menduplikasi state kosong).
    expect(screen.queryByText(TREN_JUDUL)).toBeNull();

    useSesi.setState({ pengguna: null, tamu: true });
    await render(<LayarDaftar />);
    expect(await screen.findByText(RIWAYAT_MASUK_DULU)).toBeTruthy();
  });

  it('detail merender hasil tersimpan identik + kb_versi; hapus ⇒ kembali, baris hilang', async () => {
    useSesi.setState({ pengguna: penggunaU1(), tamu: false });
    const hapus = jest.fn(async (_id: string) => undefined);
    jest.spyOn(layananRiwayat, 'buatRiwayatRepository').mockResolvedValue({
      daftar: async () => [],
      detail: async () => barisRiwayat('r1', '2026-11-25T10:00:00.000Z'),
      simpan: async () => undefined,
      hapus,
    } as never);
    await render(<LayarDetail />);
    // Nama top + persen SAMA dengan saat disimpan (G01 ⇒ FA 81,9%).
    // '81,9%' muncul 2× (hero + daftar top 3) — sama seperti LayarHasil T-109.
    expect(await screen.findByText('FIBRILASI ATRIUM')).toBeTruthy();
    expect(await screen.findAllByText(formatPersen(81.9))).toHaveLength(2);
    expect(await screen.findByText(RIWAYAT_VERSI_KB)).toBeTruthy();
    expect(await screen.findByText('0.1.0')).toBeTruthy();
    fireEvent.press(await screen.findByText(RIWAYAT_HAPUS));
    await waitFor(() => expect(hapus).toHaveBeenCalledWith('r1'));
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/riwayat'));
  });
});

describe('B11: masih memuat ⇒ Muatan', () => {
  it('daftar riwayat belum datang ⇒ Muatan', async () => {
    useSesi.setState({ pengguna: penggunaU1(), tamu: false });
    jest.spyOn(layananRiwayat, 'buatRiwayatRepository').mockResolvedValue({
      daftar: () => new Promise<never>(() => {}),
      detail: async () => null,
      simpan: async () => undefined,
      hapus: async () => undefined,
    } as never);
    await render(<LayarDaftar />);
    expect(screen.getByTestId('muatan')).toBeTruthy();
  });

  it('detail riwayat belum datang ⇒ Muatan', async () => {
    useSesi.setState({ pengguna: penggunaU1(), tamu: false });
    jest.spyOn(layananRiwayat, 'buatRiwayatRepository').mockResolvedValue({
      daftar: async () => [],
      detail: () => new Promise<never>(() => {}),
      simpan: async () => undefined,
      hapus: async () => undefined,
    } as never);
    await render(<LayarDetail />);
    expect(screen.getByTestId('muatan')).toBeTruthy();
  });
});

describe('B20: hapus menggantung ⇒ tombol sibuk, lalu pulih tanpa pindah', () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockDorong.mockClear();
    mockKembali.mockClear();
    jest.restoreAllMocks();
    // T-513: LayarHasil memuat KartuRekomendasi — layanan belajar di-spy
    // (sama seperti describe utama; tanpa ini pabrik memanggil dapatkanDb).
    jest
      .spyOn(layananBelajar, 'buatTopikRepository')
      .mockResolvedValue({
        daftar: async () => [],
        petaHipotesis: async () => ({}),
      } as never);
    jest.spyOn(layananBelajar, 'buatMasteryRepository').mockResolvedValue({
      daftar: async () => [],
      muat: async () => null,
      simpan: jest.fn(),
    } as never);
  });

  it('hapus menggantung ⇒ tombol Hapus sibuk seketika, timeout ⇒ pulih + tetap di detail', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    useSesi.setState({ pengguna: penggunaU1(), tamu: false });
    jest.spyOn(layananRiwayat, 'buatRiwayatRepository').mockResolvedValue({
      daftar: async () => [],
      detail: async () => barisRiwayat('r1', '2026-11-25T10:00:00.000Z'),
      simpan: async () => undefined,
      hapus: () => new Promise<never>(() => {}),
    } as never);
    await render(<LayarDetail />);
    expect(await screen.findByText('FIBRILASI ATRIUM')).toBeTruthy();
    fireEvent.press(await screen.findByText(RIWAYAT_HAPUS));
    await waitFor(
      () =>
        expect(
          screen.getByLabelText(RIWAYAT_HAPUS).props.accessibilityState,
        ).toMatchObject({ busy: true }),
      { interval: 5 },
    );
    await waitFor(
      () =>
        expect(
          screen.getByLabelText(RIWAYAT_HAPUS).props.accessibilityState,
        ).toMatchObject({ busy: false }),
      { interval: 5 },
    );
    expect(mockReplace).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('[riwayat]'),
      expect.anything(),
    );
    warn.mockRestore();
  });
});
