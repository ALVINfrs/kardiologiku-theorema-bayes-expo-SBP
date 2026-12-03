// T-504: layar Berita publik + CRUD Pakar. Modul berita di-mock
// (layanan asli teruji di vitest); sesi via useSesi.
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Linking } from 'react-native';
import LayarBerita from '../../../app/edukasi/berita';
import LayarBeritaPakar from '../../../app/pakar/berita';
import {
  EDUKASI_BERITA_BUKA,
  EDUKASI_BERITA_HAPUS,
  EDUKASI_BERITA_HAPUS_JUDUL,
  EDUKASI_BERITA_KOSONG,
  EDUKASI_BERITA_SIMPAN,
  EDUKASI_BERITA_TAMBAH,
  EDUKASI_BERITA_UBAH,
} from '../../content/strings';
import { useSesi } from '../../store/sesi';
import type { Berita } from '../../services/berita';
import * as cacheAwal from '../../services/cacheAwal';

const mockBacaBerita = jest.fn(async (): Promise<Berita[]> => BERITA_PALSU);

const BERITA_PALSU: Berita[] = [
  {
    id: 'b1',
    judul: 'Studi baru soal fibrilasi atrium',
    ringkasan: 'Ringkasan singkat.',
    sumberNama: 'Jurnal Jantung',
    url: 'https://contoh.id/berita/1',
    tanggal: '2026-12-02',
    dibuatOleh: 'u1',
    diambilPada: '2026-12-02T00:00:00.000Z',
    ilustrasiId: null,
  },
];

const mockDaftarBerita = jest.fn(async (): Promise<Berita[]> => BERITA_PALSU);
const mockTambahBerita = jest.fn(
  async (..._args: unknown[]): Promise<Berita> => BERITA_PALSU[0],
);
const mockUbahBerita = jest.fn(
  async (..._args: unknown[]): Promise<Berita> => BERITA_PALSU[0],
);
const mockHapusBerita = jest.fn(async (..._args: unknown[]): Promise<void> => undefined);
const mockBacaFeedUrl = jest.fn(async (): Promise<string | null> => null);
const mockMuatFeed = jest.fn(
  async (..._args: unknown[]): Promise<{ ditambah: number }> => ({ ditambah: 0 }),
);
const mockSimpanFeedUrl = jest.fn(async (..._args: unknown[]): Promise<void> => undefined);
jest.mock('../../services/berita', () => ({
  daftarBerita: () => mockDaftarBerita(),
  tambahBerita: (...args: unknown[]) => mockTambahBerita(...args),
  ubahBerita: (...args: unknown[]) => mockUbahBerita(...args),
  hapusBerita: (...args: unknown[]) => mockHapusBerita(...args),
  bacaFeedUrl: () => mockBacaFeedUrl(),
  muatFeed: (...args: unknown[]) => mockMuatFeed(...args),
  simpanFeedUrl: (...args: unknown[]) => mockSimpanFeedUrl(...args),
}));

const mockDorong = jest.fn();
const mockIsFocused = jest.fn(() => true);
jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: jest.fn(), push: mockDorong, back: jest.fn() }),
  useLocalSearchParams: () => ({}),
  useIsFocused: () => mockIsFocused(),
  Redirect: () => null,
}));

jest.mock('expo-secure-store', () => ({
  __esModule: true,
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

// B15: batas muat dipersingkat supaya tes gantung tidak menunggu 5 detik.
jest.mock('../../lib/batasWaktu', () => ({
  ...(jest.requireActual('../../lib/batasWaktu') as Record<string, unknown>),
  BATAS_MUAT_MS: 50,
}));

function penggunaPakar() {
  return {
    id: 'u1',
    nama: 'Alvin',
    email: 'a@contoh.id',
    passwordHash: 'hash',
    salt: 'garam',
    kdf: 'pbkdf2',
    role: 'pakar' as const,
    createdAt: '2026-12-02',
    lastLoginAt: null,
    disabled: false,
  };
}

function penggunaUser() {
  return { ...penggunaPakar(), id: 'u2', role: 'user' as const };
}

describe('Layar Berita publik (T-504)', () => {
  beforeEach(() => {
    useSesi.setState({ pengguna: penggunaUser(), tamu: false });
    mockDaftarBerita.mockClear();
    mockDaftarBerita.mockImplementation(async () => BERITA_PALSU);
    // R3-3: layar publik baca dari cache (bukan daftarBerita langsung).
    mockBacaBerita.mockClear();
    mockBacaBerita.mockImplementation(async () => BERITA_PALSU);
    jest.spyOn(cacheAwal, 'bacaBerita').mockImplementation(() => mockBacaBerita());
    jest.spyOn(Linking, 'openURL').mockResolvedValue(true as never);
  });

  it('tampilkan daftar dengan sumber + tanggal; buka tautan', async () => {
    await render(<LayarBerita />);
    await waitFor(() =>
      expect(screen.getByText('Studi baru soal fibrilasi atrium')).toBeTruthy(),
    );
    expect(screen.getByText('Jurnal Jantung · 2026-12-02')).toBeTruthy();
    fireEvent.press(screen.getByText(EDUKASI_BERITA_BUKA));
    expect(Linking.openURL).toHaveBeenCalledWith('https://contoh.id/berita/1');
  });

  it('user biasa tidak melihat tombol Tambah berita', async () => {
    await render(<LayarBerita />);
    await waitFor(() =>
      expect(screen.getByText('Studi baru soal fibrilasi atrium')).toBeTruthy(),
    );
    expect(screen.queryByText(EDUKASI_BERITA_TAMBAH)).toBeNull();
  });

  it('pakar melihat tombol Tambah berita ⇒ /pakar/berita', async () => {
    useSesi.setState({ pengguna: penggunaPakar(), tamu: false });
    await render(<LayarBerita />);
    await waitFor(() => expect(screen.getByText(EDUKASI_BERITA_TAMBAH)).toBeTruthy());
    fireEvent.press(screen.getByText(EDUKASI_BERITA_TAMBAH));
    expect(mockDorong).toHaveBeenCalledWith('/pakar/berita');
  });

  it('daftar kosong ⇒ EmptyState', async () => {
    mockBacaBerita.mockImplementation(async () => []);
    await render(<LayarBerita />);
    await waitFor(() => expect(screen.getByText(EDUKASI_BERITA_KOSONG)).toBeTruthy());
  });
});

describe('Layar CRUD Berita Pakar (T-504)', () => {
  beforeEach(() => {
    useSesi.setState({ pengguna: penggunaPakar(), tamu: false });
    mockDaftarBerita.mockClear();
    mockTambahBerita.mockClear();
    mockUbahBerita.mockClear();
    mockHapusBerita.mockClear();
    mockDaftarBerita.mockImplementation(async () => BERITA_PALSU);
  });

  it('isi form + simpan ⇒ tambahBerita dipanggil dengan peran pakar', async () => {
    await render(<LayarBeritaPakar />);
    await waitFor(() =>
      expect(screen.getByText('Studi baru soal fibrilasi atrium')).toBeTruthy(),
    );
    fireEvent.changeText(screen.getByTestId('berita-judul'), 'Judul baru');
    await waitFor(() => expect(screen.getByDisplayValue('Judul baru')).toBeTruthy());
    fireEvent.changeText(screen.getByTestId('berita-sumber'), 'Sumber Baru');
    await waitFor(() => expect(screen.getByDisplayValue('Sumber Baru')).toBeTruthy());
    fireEvent.changeText(screen.getByTestId('berita-url'), 'https://baru.id/x');
    await waitFor(() => expect(screen.getByDisplayValue('https://baru.id/x')).toBeTruthy());
    fireEvent.press(screen.getByText(EDUKASI_BERITA_TAMBAH));
    await waitFor(() =>
      expect(mockTambahBerita).toHaveBeenCalledWith(
        'pakar',
        expect.objectContaining({
          judul: 'Judul baru',
          sumberNama: 'Sumber Baru',
          url: 'https://baru.id/x',
        }),
        expect.objectContaining({ penggunaId: 'u1' }),
      ),
    );
  });

  it('ubah: ketuk Ubah ⇒ form terisi, simpan ⇒ ubahBerita', async () => {
    await render(<LayarBeritaPakar />);
    await waitFor(() =>
      expect(screen.getByText('Studi baru soal fibrilasi atrium')).toBeTruthy(),
    );
    fireEvent.press(screen.getAllByText(EDUKASI_BERITA_UBAH)[0]);
    await waitFor(() =>
      expect(screen.getByDisplayValue('Studi baru soal fibrilasi atrium')).toBeTruthy(),
    );
    fireEvent.changeText(screen.getByTestId('berita-judul'), 'Judul diubah');
    await waitFor(() => expect(screen.getByDisplayValue('Judul diubah')).toBeTruthy());
    fireEvent.press(screen.getByText(EDUKASI_BERITA_SIMPAN));
    await waitFor(() =>
      expect(mockUbahBerita).toHaveBeenCalledWith(
        'pakar',
        'b1',
        expect.objectContaining({ judul: 'Judul diubah' }),
      ),
    );
  });

  it('hapus: ketuk Hapus ⇒ dialog ⇒ konfirmasi ⇒ hapusBerita', async () => {
    await render(<LayarBeritaPakar />);
    await waitFor(() =>
      expect(screen.getByText('Studi baru soal fibrilasi atrium')).toBeTruthy(),
    );
    fireEvent.press(screen.getAllByText(EDUKASI_BERITA_HAPUS)[0]);
    await waitFor(() => expect(screen.getByText(EDUKASI_BERITA_HAPUS_JUDUL)).toBeTruthy());
    fireEvent.press(screen.getByText('Ya, lanjutkan'));
    await waitFor(() => expect(mockHapusBerita).toHaveBeenCalledWith('pakar', 'b1'));
  });
});

describe('B11: masih memuat ⇒ Muatan', () => {
  it('daftar berita belum datang ⇒ Muatan, bukan blank', async () => {
    jest
      .spyOn(cacheAwal, 'bacaBerita')
      .mockImplementation(() => new Promise<never>(() => {}));
    await render(<LayarBerita />);
    expect(screen.getByTestId('muatan')).toBeTruthy();
  });
});

describe('B15: feed menggantung ⇒ daftar lokal tetap tampil', () => {
  it('muatFeed tidak pernah selesai ⇒ daftar DB tampil', async () => {
    // B11 sebelumnya mengganti implementasi spy menjadi gantung — pulihkan
    // delegasi ke mockBacaBerita (spyOn mengembalikan mock yang sama).
    jest.spyOn(cacheAwal, 'bacaBerita').mockImplementation(() => mockBacaBerita());
    mockBacaBerita.mockImplementation(async () => BERITA_PALSU);
    mockBacaFeedUrl.mockImplementation(async () => 'https://feed.id/berita.json');
    mockMuatFeed.mockImplementation(() => new Promise<never>(() => {}));
    await render(<LayarBerita />);
    await waitFor(
      () => expect(screen.getByText('Studi baru soal fibrilasi atrium')).toBeTruthy(),
      { timeout: 8000 },
    );
    expect(screen.queryByTestId('muatan')).toBeNull();
  });
});

describe('R3-4: daftar lokal dulu, feed di latar', () => {
  const BERITA_BARU: Berita = {
    id: 'b2',
    judul: 'Berita baru dari feed',
    ringkasan: 'Ringkasan baru.',
    sumberNama: 'Jurnal Jantung',
    url: 'https://contoh.id/berita/2',
    tanggal: '2026-12-03',
    dibuatOleh: 'u1',
    diambilPada: '2026-12-03T00:00:00.000Z',
    ilustrasiId: null,
  };

  beforeEach(() => {
    useSesi.setState({ pengguna: penggunaUser(), tamu: false });
    jest.spyOn(cacheAwal, 'bacaBerita').mockImplementation(() => mockBacaBerita());
    mockBacaBerita.mockClear();
    mockBacaBerita.mockImplementation(async () => BERITA_PALSU);
    mockBacaFeedUrl.mockClear();
    mockBacaFeedUrl.mockImplementation(async () => 'https://feed.id/berita.json');
    mockMuatFeed.mockClear();
  });

  it('daftar lokal tampil walau feed menggantung; bacaBerita dipanggil sebelum muatFeed', async () => {
    mockMuatFeed.mockImplementation(() => new Promise<never>(() => {}));
    const spyBaca = jest.spyOn(cacheAwal, 'bacaBerita');
    await render(<LayarBerita />);
    await waitFor(() =>
      expect(screen.getByText('Studi baru soal fibrilasi atrium')).toBeTruthy(),
    );
    // Feed jalan di latar sesudah daftar tampil (rantai mikrotugas).
    await waitFor(() => expect(mockMuatFeed).toHaveBeenCalled());
    expect(spyBaca.mock.invocationCallOrder[0]).toBeLessThan(
      mockMuatFeed.mock.invocationCallOrder[0],
    );
    expect(screen.queryByTestId('muatan')).toBeNull();
  });

  it('feed berhasil ⇒ daftar disegarkan dari DB baru', async () => {
    let selesaikanFeed!: (v: { ditambah: number }) => void;
    const janjiFeed = new Promise<{ ditambah: number }>((selesai) => {
      selesaikanFeed = selesai;
    });
    mockMuatFeed.mockImplementation(() => janjiFeed);
    await render(<LayarBerita />);
    await waitFor(() =>
      expect(screen.getByText('Studi baru soal fibrilasi atrium')).toBeTruthy(),
    );
    mockBacaBerita.mockImplementation(async () => [
      BERITA_PALSU[0],
      BERITA_BARU,
    ]);
    selesaikanFeed({ ditambah: 1 });
    await waitFor(() =>
      expect(screen.getByText('Berita baru dari feed')).toBeTruthy(),
    );
  });
});

describe('R3-16: berita bergambar', () => {
  it('berita dengan ilustrasiId ⇒ miniatur tampil di daftar', async () => {
    useSesi.setState({ pengguna: penggunaUser(), tamu: false });
    jest.spyOn(cacheAwal, 'bacaBerita').mockImplementation(() => mockBacaBerita());
    mockBacaBerita.mockClear();
    mockBacaBerita.mockImplementation(async () => [
      { ...BERITA_PALSU[0], ilustrasiId: 'il_ekg_fibrilasi_atrium' },
    ]);
    mockBacaFeedUrl.mockClear();
    mockBacaFeedUrl.mockImplementation(async () => null);
    await render(<LayarBerita />);
    await waitFor(() =>
      expect(
        screen.getByTestId('ilustrasi-il_ekg_fibrilasi_atrium'),
      ).toBeTruthy(),
    );
  });

  it('pilih gambar di form ⇒ tambahBerita dipanggil dengan ilustrasiId', async () => {
    useSesi.setState({ pengguna: penggunaPakar(), tamu: false });
    mockDaftarBerita.mockClear();
    mockTambahBerita.mockClear();
    mockDaftarBerita.mockImplementation(async () => BERITA_PALSU);
    await render(<LayarBeritaPakar />);
    await waitFor(() =>
      expect(screen.getByText('Studi baru soal fibrilasi atrium')).toBeTruthy(),
    );
    fireEvent.changeText(screen.getByTestId('berita-judul'), 'Judul baru');
    await waitFor(() => expect(screen.getByDisplayValue('Judul baru')).toBeTruthy());
    fireEvent.changeText(screen.getByTestId('berita-sumber'), 'Sumber Baru');
    await waitFor(() => expect(screen.getByDisplayValue('Sumber Baru')).toBeTruthy());
    fireEvent.changeText(screen.getByTestId('berita-url'), 'https://baru.id/x');
    await waitFor(() => expect(screen.getByDisplayValue('https://baru.id/x')).toBeTruthy());
    fireEvent.press(screen.getByTestId('berita-ilustrasi-il_ekg_normal'));
    // State sesudah fireEvent tidak terlihat sinkron — tunggu dulu
    // sampai pilihan tampil sebelum menekan simpan.
    await waitFor(() => {
      const el = screen.getByTestId('berita-ilustrasi-il_ekg_normal');
      expect(
        (el as unknown as { props: { className?: string } }).props.className,
      ).toContain('border-ink');
    });
    fireEvent.press(screen.getByText(EDUKASI_BERITA_TAMBAH));
    await waitFor(() =>
      expect(mockTambahBerita).toHaveBeenCalledWith(
        'pakar',
        expect.objectContaining({ ilustrasiId: 'il_ekg_normal' }),
        expect.objectContaining({ penggunaId: 'u1' }),
      ),
    );
  });
});

describe('R3-13: kembali dari CRUD ⇒ daftar lokal disegarkan (tanpa fetch)', () => {
  const BERITA_BUATAN: Berita = {
    id: 'b3',
    judul: 'Berita buatan sendiri',
    ringkasan: 'Ditulis Alvin.',
    sumberNama: 'Jurnal Jantung',
    url: 'https://contoh.id/berita/3',
    tanggal: '2026-12-03',
    dibuatOleh: 'u1',
    diambilPada: '2026-12-03T00:00:00.000Z',
    ilustrasiId: null,
  };

  beforeEach(() => {
    useSesi.setState({ pengguna: penggunaUser(), tamu: false });
    mockIsFocused.mockReturnValue(true);
    jest.spyOn(cacheAwal, 'bacaBerita').mockImplementation(() => mockBacaBerita());
    mockBacaBerita.mockClear();
    mockBacaBerita.mockImplementation(async () => BERITA_PALSU);
    mockBacaFeedUrl.mockClear();
    mockBacaFeedUrl.mockImplementation(async () => null);
    mockMuatFeed.mockClear();
  });

  it('berita buatan sendiri muncul sesudah fokus kembali; tanpa fetch', async () => {
    const { rerender } = await render(<LayarBerita />);
    await waitFor(() =>
      expect(screen.getByText('Studi baru soal fibrilasi atrium')).toBeTruthy(),
    );
    expect(screen.queryByText('Berita buatan sendiri')).toBeNull();
    // Simulasi: berita dibuat di layar CRUD (cache batal, DB berisi b3).
    mockBacaBerita.mockImplementation(async () => [BERITA_PALSU[0], BERITA_BUATAN]);
    // Hilang fokus (ke CRUD) lalu kembali — layar tetap terpasang, jadi
    // tanpa segarkan-saat-fokus daftarnya basi selamanya.
    mockIsFocused.mockReturnValue(false);
    await rerender(<LayarBerita />);
    mockIsFocused.mockReturnValue(true);
    await rerender(<LayarBerita />);
    await waitFor(() =>
      expect(screen.getByText('Berita buatan sendiri')).toBeTruthy(),
    );
    expect(mockMuatFeed).not.toHaveBeenCalled();
  });
});

