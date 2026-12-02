// T-109: layar Hasil — hero, top 3/12, banner estimasi + disclaimer,
// Darurat tel:119, dialog darurat, tombol Simulasi, redirect bila tanpa bukti.
// Jest + RNTL; render async. Lihat catatan T-107/T-108: query UI async
// (findBy*), set store langsung TANPA act(), re-query setelah render ulang.
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import {
  BANNER_DATA_ESTIMASI,
  DISCLAIMER_SHORT,
  EMERGENCY_BUTTON,
  HASIL_BAGAIMANA_KALAU,
  HASIL_EKSPOR_PDF,
  HASIL_ILUSTRASI_POLA,
  HASIL_KENAPA,
  HASIL_LIHAT_SEMUA_12,
  HASIL_SIMULASI,
  SARAN_DARURAT_JUDUL,
  SARAN_JUDUL,
  SARAN_PENGINGAT_OBAT,
  SARAN_TINGGI_JUDUL,
} from '../../content/strings';
import type { Bukti } from '../../engine/types';
import { KB } from '../../knowledge/seed';
import { DeteksiService } from '../../services/deteksi';
import { useDeteksi } from '../../store/deteksi';
import { useSesi } from '../../store/sesi';
import { LayarHasil } from '../components/LayarHasil';
import * as tautan from '../../lib/tautan';
import * as layananBelajar from '../../services/belajar';
import * as layananEkspor from '../../services/export';
import * as layananRiwayat from '../../services/riwayat';

const mockDorong = jest.fn();
const mockGanti = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockDorong, replace: mockGanti }),
}));

// jest.mock factory untuk modul lokal TIDAK jalan di repo ini (named import
// jadi undefined — terbukti di probe; mock paket CJS seperti expo-router
// jalan). Pakai jest.spyOn pada namespace import: Babel mengakses properti
// ekspor saat dipanggil, jadi komponen ikut melihat spy ini.
const mockBukaDarurat = jest
  .spyOn(tautan, 'bukaDarurat')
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
const BUKTI_G07: Bukti = { bpm: 'lebih_100', qrs: 'lebar', pingsan: true };
const SARAN_AF = 'Segera periksakan ke dokter untuk EKG dan penilaian risiko stroke.';

/** Isi store langsung TANPA act() (catatan T-107/T-108). */
const aturBukti = (bukti: Bukti) => {
  useDeteksi.setState({
    mode: 'awam',
    langkah: 0,
    bukti,
    hasil: DeteksiService.hitung(bukti),
  });
};

describe('LayarHasil (T-109)', () => {
  beforeEach(() => {
    mockDorong.mockClear();
    mockGanti.mockClear();
    mockBukaDarurat.mockClear();
    aturBukti(BUKTI_G01);
  });

  it('hero G01: nama besar + persen + badge keparahan + saran', async () => {
    await render(<LayarHasil />);
    await expect(screen.findByText('FIBRILASI ATRIUM')).resolves.toBeTruthy();
    // '81,9%' muncul 2x: persen hero + label ProbBar top-1.
    await waitFor(() => expect(screen.getAllByText('81,9%')).toHaveLength(2));
    // 'Perlu diperiksa' muncul 3x: badge hero + label ProbBar FA & Flutter
    // (keduanya keparahan tinggi).
    await waitFor(() =>
      expect(screen.getAllByText('Perlu diperiksa')).toHaveLength(3),
    );
    // SARAN_AF muncul 2x: kartu hero + baris top-1 yang terbuka default (T-310).
    await waitFor(() => expect(screen.getAllByText(SARAN_AF)).toHaveLength(2));
  });

  it('top 3 tampil; ketuk "Lihat semua 12" menampilkan 12 baris', async () => {
    await render(<LayarHasil />);
    await expect(screen.findByText('Atrial Flutter')).resolves.toBeTruthy();
    expect(screen.getAllByTestId('probbar-isi')).toHaveLength(3);
    fireEvent.press(await screen.findByText(HASIL_LIHAT_SEMUA_12));
    await waitFor(() =>
      expect(screen.getAllByTestId('probbar-isi')).toHaveLength(12),
    );
  });

  it('banner data estimasi + disclaimer tampil (seed estimasi)', async () => {
    await render(<LayarHasil />);
    await expect(screen.findByText(BANNER_DATA_ESTIMASI)).resolves.toBeTruthy();
    await expect(screen.findByText(DISCLAIMER_SHORT)).resolves.toBeTruthy();
  });

  it('tekan Darurat memanggil bukaDarurat 1 kali', async () => {
    await render(<LayarHasil />);
    fireEvent.press(await screen.findByText(EMERGENCY_BUTTON));
    expect(mockBukaDarurat).toHaveBeenCalledTimes(1);
  });

  it('flag darurat (G07) menampilkan Dialog dengan judul flag', async () => {
    aturBukti(BUKTI_G07);
    await render(<LayarHasil />);
    // Judul flag muncul 2x: Banner + Dialog; tombol Mengerti hanya di Dialog.
    await waitFor(() =>
      expect(
        screen.getAllByText('Pingsan dengan denyut sangat cepat'),
      ).toHaveLength(2),
    );
    await expect(screen.findByText('Mengerti')).resolves.toBeTruthy();
  });

  it('tombol Simulasi aktif (bukan "segera"): ketuk → /simulasi/fibrilasi_atrium', async () => {
    await render(<LayarHasil />);
    expect(screen.queryByText('segera')).toBeNull();
    fireEvent.press(await screen.findByText(HASIL_SIMULASI));
    expect(mockDorong).toHaveBeenCalledWith('/simulasi/fibrilasi_atrium');
  });

  it('tekan "Bagaimana kalau?" menuju /whatif', async () => {
    await render(<LayarHasil />);
    fireEvent.press(await screen.findByText(HASIL_BAGAIMANA_KALAU));
    expect(mockDorong).toHaveBeenCalledWith('/whatif');
  });

  it('tanpa bukti kembali ke wizard (replace sekali)', async () => {
    aturBukti({});
    await render(<LayarHasil />);
    await waitFor(() =>
      expect(mockGanti).toHaveBeenCalledWith('/(tabs)/deteksi'),
    );
    expect(mockGanti).toHaveBeenCalledTimes(1);
  });

  it('tekan "Kenapa hasilnya begini?" menuju /kenapa', async () => {
    await render(<LayarHasil />);
    // Baris top-1 yang terbuka default (T-310) juga memakai label yang sama
    // sebagai teks tombol — targetkan tombol daftar aksi lewat labelnya.
    fireEvent.press(await screen.findByLabelText(HASIL_KENAPA));
    expect(mockDorong).toHaveBeenCalledWith('/kenapa');
  });
});

describe('Kartu saran (T-307)', () => {
  beforeEach(() => {
    useSesi.setState({ pengguna: null, tamu: false });
  });

  it('darurat (G07): kartu saran + tombol telepon darurat ⇒ bukaDarurat', async () => {
    aturBukti(BUKTI_G07);
    await render(<LayarHasil />);
    await expect(screen.findByText(SARAN_JUDUL)).resolves.toBeTruthy();
    await expect(screen.findByText(SARAN_DARURAT_JUDUL)).resolves.toBeTruthy();
    // Kenapa: pendorong teratas G07 adalah qrs lebar.
    await expect(screen.findByTestId('saran-kenapa-qrs')).resolves.toBeTruthy();
    await expect(screen.findByText(SARAN_PENGINGAT_OBAT)).resolves.toBeTruthy();
    fireEvent.press(await screen.findByLabelText('saran-telepon-darurat'));
    expect(mockBukaDarurat).toHaveBeenCalledTimes(1);
  });

  it('tinggi (G01): kartu saran tanpa tombol telepon darurat', async () => {
    aturBukti(BUKTI_G01);
    await render(<LayarHasil />);
    await expect(screen.findByText(SARAN_TINGGI_JUDUL)).resolves.toBeTruthy();
    expect(screen.queryByLabelText('saran-telepon-darurat')).toBeNull();
  });

  it('tamu tetap melihat kartu saran', async () => {
    useSesi.setState({ pengguna: null, tamu: true });
    aturBukti(BUKTI_G01);
    await render(<LayarHasil />);
    await expect(screen.findByText(SARAN_JUDUL)).resolves.toBeTruthy();
  });
});

describe('Hasil visual (T-310)', () => {
  beforeEach(() => {
    mockDorong.mockClear();
    mockGanti.mockClear();
    useSesi.setState({ pengguna: null, tamu: false });
    aturBukti(BUKTI_G01);
  });

  it('hero G01 menampilkan strip animasi + label ilustrasi pola', async () => {
    await render(<LayarHasil />);
    await expect(screen.findByTestId('strip-animasi')).resolves.toBeTruthy();
    await expect(screen.findByText(HASIL_ILUSTRASI_POLA)).resolves.toBeTruthy();
  });

  it('top-1 terbuka default; menekan baris atrial_flutter membuka strip + sarannya', async () => {
    await render(<LayarHasil />);
    await expect(screen.findByTestId('strip-mini-irama_fa')).resolves.toBeTruthy();
    const saranFlutter =
      KB.hipotesis.find((h) => h.id === 'atrial_flutter')?.saran ?? '';
    expect(saranFlutter).not.toBe('');
    expect(screen.queryByText(saranFlutter)).toBeNull();
    fireEvent.press(await screen.findByLabelText('hasil-irama:atrial_flutter'));
    await expect(
      screen.findByTestId('strip-mini-irama_flutter'),
    ).resolves.toBeTruthy();
    await expect(screen.findByText(saranFlutter)).resolves.toBeTruthy();
    expect(screen.queryByTestId('strip-mini-irama_fa')).toBeNull();
    fireEvent.press(await screen.findByLabelText('hasil-kenapa:atrial_flutter'));
    expect(mockDorong).toHaveBeenCalledWith('/kenapa');
  });

  it('detail riwayat (hasilAwal) menampilkan strip hero dari hasil tersimpan', async () => {
    await render(<LayarHasil hasilAwal={DeteksiService.hitung(BUKTI_G01)} />);
    await expect(screen.findByTestId('strip-animasi')).resolves.toBeTruthy();
    await expect(screen.findByText(HASIL_ILUSTRASI_POLA)).resolves.toBeTruthy();
    await expect(screen.findByText('FIBRILASI ATRIUM')).resolves.toBeTruthy();
  });
});

describe('B20: ekspor PDF ⇒ tombol sibuk seketika', () => {
  it('ekspor menggantung ⇒ tombol Ekspor sibuk, tanpa toast galat', async () => {
    useSesi.setState({
      pengguna: {
        id: 'u1',
        nama: 'Alvin',
        email: 'a@contoh.id',
        passwordHash: 'hash',
        salt: 'salt',
        kdf: 'pbkdf2-sha256:100000:32',
        role: 'user',
        createdAt: new Date().toISOString(),
        lastLoginAt: null,
        disabled: false,
      },
      tamu: false,
    });
    jest
      .spyOn(layananRiwayat, 'simpanRiwayatJikaLogin')
      .mockResolvedValue(undefined);
    jest
      .spyOn(layananEkspor, 'eksporPdf')
      .mockImplementation(() => new Promise<never>(() => {}));
    await render(<LayarHasil />);
    expect(await screen.findByText('FIBRILASI ATRIUM')).toBeTruthy();
    fireEvent.press(await screen.findByText(HASIL_EKSPOR_PDF));
    await waitFor(() =>
      expect(
        screen.getByLabelText(HASIL_EKSPOR_PDF).props.accessibilityState,
      ).toMatchObject({ busy: true }),
    );
  });
});

describe('B21: KartuRekomendasi tahan gagal', () => {
  it('topik gagal dimuat ⇒ layar hasil tetap tampil, tanpa crash', async () => {
    jest
      .spyOn(layananBelajar, 'buatTopikRepository')
      .mockRejectedValue(new Error('db rusak'));
    await render(<LayarHasil />);
    expect(await screen.findByText('FIBRILASI ATRIUM')).toBeTruthy();
    // Beri waktu effect KartuRekomendasi berjalan — tanpa try/catch,
    // penolakan ini jadi unhandled rejection dan menggagalkan suite.
    await new Promise((r) => setTimeout(r, 100));
    expect(screen.getByText('FIBRILASI ATRIUM')).toBeTruthy();
  });
});
