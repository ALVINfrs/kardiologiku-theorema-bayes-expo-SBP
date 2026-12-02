// T-305: Ekspor PDF — tombol di LayarHasil (User+ saja).
// Jest + RNTL; expo-router di-mock (DEC-40); layanan ekspor di-spyOn
// (pola T-109: namespace import); simpan otomatis (T-205) di-spy agar
// render dengan pengguna login tidak menyentuh SQLite.
// Fungsi eksporPdf (print + share) dites di Vitest (export.test.ts).
import { fireEvent, render, screen } from '@testing-library/react-native';
import type { Bukti } from '../../engine/types';
import { DeteksiService } from '../../services/deteksi';
import * as layananEkspor from '../../services/export';
import * as layananRiwayat from '../../services/riwayat';
import * as layananBelajar from '../../services/belajar';
import { useDeteksi } from '../../store/deteksi';
import { useSesi } from '../../store/sesi';
import { LayarHasil } from '../components/LayarHasil';
import { HASIL_EKSPOR_PDF, PDF_GAGAL } from '../../content/strings';

const mockDorong = jest.fn();
const mockGanti = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockDorong, replace: mockGanti }),
}));

jest
  .spyOn(layananRiwayat, 'simpanRiwayatJikaLogin')
  .mockResolvedValue(undefined);

// T-513: LayarHasil memuat KartuRekomendasi — layanan belajar di-spy
// (tanpa spy, pabrik memanggil dapatkanDb → import('expo-sqlite') dinamis
// yang gagal di Jest). Topik kosong ⇒ kartu tidak tampil.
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

const BUKTI_G01: Bukti = { bpm: 'lebih_100', ritme: 'tidak_teratur', berdebar: true };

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

describe('Tombol Ekspor PDF di LayarHasil (T-305)', () => {
  let spyEkspor: jest.SpiedFunction<typeof layananEkspor.eksporPdf>;

  beforeEach(() => {
    mockDorong.mockClear();
    mockGanti.mockClear();
    spyEkspor = jest
      .spyOn(layananEkspor, 'eksporPdf')
      .mockResolvedValue(undefined);
    useDeteksi.setState({
      mode: 'awam',
      langkah: 0,
      bukti: { ...BUKTI_G01 },
      hasil: DeteksiService.hitung({ ...BUKTI_G01 }),
      adaptif: false,
    });
  });

  afterEach(() => {
    spyEkspor.mockRestore();
  });

  it('pengguna login melihat tombol; tekan ⇒ memanggil service', async () => {
    useSesi.setState({ pengguna: penggunaU1(), tamu: false });
    await render(<LayarHasil />);
    fireEvent.press(await screen.findByText(HASIL_EKSPOR_PDF));
    expect(spyEkspor).toHaveBeenCalledTimes(1);
    expect(spyEkspor).toHaveBeenCalledWith(
      expect.objectContaining({ mode: 'awam', namaPengguna: 'Alvin' }),
    );
  });

  it('tamu TIDAK melihat tombol Ekspor PDF', async () => {
    useSesi.setState({ pengguna: null, tamu: true });
    await render(<LayarHasil />);
    expect(await screen.findByText('FIBRILASI ATRIUM')).toBeTruthy();
    expect(screen.queryByText(HASIL_EKSPOR_PDF)).toBeNull();
  });

  it('ekspor gagal ⇒ galat dicatat ke console untuk diagnosis', async () => {
    useSesi.setState({ pengguna: penggunaU1(), tamu: false });
    const spyLog = jest.spyOn(console, 'log').mockImplementation(() => {});
    spyEkspor.mockRejectedValueOnce(new Error('Not allowed to read file'));
    await render(<LayarHasil />);
    fireEvent.press(await screen.findByText(HASIL_EKSPOR_PDF));
    await screen.findByText(PDF_GAGAL);
    expect(spyLog).toHaveBeenCalledWith(
      '[ekspor-pdf] galat:',
      'Not allowed to read file',
    );
    spyLog.mockRestore();
  });

  it('ekspor gagal ⇒ Toast pesan galat tampil, tanpa redbox', async () => {
    useSesi.setState({ pengguna: penggunaU1(), tamu: false });
    spyEkspor.mockRejectedValueOnce(new Error('Not allowed to read file'));
    await render(<LayarHasil />);
    fireEvent.press(await screen.findByText(HASIL_EKSPOR_PDF));
    expect(await screen.findByText(PDF_GAGAL)).toBeTruthy();
    expect(spyEkspor).toHaveBeenCalledTimes(1);
  });
});
