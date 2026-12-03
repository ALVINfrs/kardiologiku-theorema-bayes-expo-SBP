// T-509: pembaca artikel interaktif (§14.2). Jest + RNTL; render async;
// layanan belajar di-spyOn (pola T-109); expo-router di-mock.
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import LayarArtikel from '../../../app/edukasi/artikel/[id]';
import { PembacaArtikel } from '../belajar/PembacaArtikel';
import * as layananBelajar from '../../services/belajar';
import * as cacheAwal from '../../services/cacheAwal';
import * as cacheBelajar from '../../services/cacheBelajar';
import * as modulNative from '../../lib/modulNative';
import { useSesi } from '../../store/sesi';
import { GLOSARIUM } from '../../content/glosarium';
import { ARTIKEL } from '../../content/artikel';
import { ARTIKEL_KONDUKSI_EKG } from '../../content/artikel/konduksiEkg';
import { artikelSeedKeArtikel } from '../../data/seed';
import {
  EDUKASI_ARTIKEL_TAK_DITEMUKAN,
  EDUKASI_BLOK_TAK_DIKENAL,
  EDUKASI_KUIS_TOPIK_INI,
  EDUKASI_TANDA_SELESAI,
  PEMBACA_SUDAH_DIBACA,
  EDUKASI_VIDEO_GAGAL,
  EDUKASI_VIDEO_OFFLINE,
  EDUKASI_VIDEO_TONTON,
} from '../../content/strings';

const mockDorong = jest.fn();
let mockParamsPalsu = { id: 'a-fa' };
jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: jest.fn(), push: mockDorong, back: jest.fn() }),
  useLocalSearchParams: () => mockParamsPalsu,
  Redirect: () => null,
}));

jest.mock('expo-video', () => ({
  VideoView: () => null,
  useVideoPlayer: () => ({ status: 'readyToPlay' }),
}));

// B5: expo-image di-stub jadi null (pola mock expo-video di atas);
// testID gif-<asetId> ditaruh di View pembungkus BlokGif, bukan di Image.
jest.mock('expo-image', () => ({
  Image: () => null,
}));

jest.mock('expo', () => ({
  ...(jest.requireActual('expo') as Record<string, unknown>),
  useEvent: () => ({ status: 'readyToPlay' }),
}));

jest.mock('expo-secure-store', () => ({
  __esModule: true,
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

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

const ARTIKEL_PALSU = {
  id: 'a-fa',
  kategori: 'aritmia',
  judul: 'Mengenal fibrilasi atrium',
  ringkasan: 'Ringkasan FA',
  isiMd: '',
  hipotesisId: 'fibrilasi_atrium',
  sumberId: 'esc_af_2020',
  divalidasi: 0,
  bawaan: 1,
  topikId: 'fibrilasi_atrium',
  blokJson: JSON.stringify([
    { tipe: 'judul', teks: 'Apa itu fibrilasi atrium?', level: 2 },
    {
      tipe: 'paragraf',
      teks: 'Gelombang [[istilah:qrs]] sempit menandakan depolarisasi ventrikel.',
    },
    {
      tipe: 'video',
      sumber: 'youtube',
      url: 'https://www.youtube.com/watch?v=contoh',
      judul: 'Video FA',
      durasi: '5:00',
    },
    { tipe: 'tak-dikenal', teks: 'blok rusak' },
  ]),
  menitBaca: 3,
  status: 'siap' as const,
};

const mockSimpan = jest.fn();
const mockTandaiSelesai = jest.fn();
const mockSimpanGamifikasi = jest.fn();

function pasangRepoProgres() {
  // R3-8: progres + topik dibaca dari cache (bukan repo langsung).
  jest.spyOn(cacheAwal, 'bacaTopik').mockResolvedValue([]);
  jest
    .spyOn(cacheAwal, 'bacaProgresArtikel')
    .mockResolvedValue(null);
  jest.spyOn(layananBelajar, 'buatGamifikasiRepository').mockResolvedValue({
    muat: async () => null,
    simpan: mockSimpanGamifikasi,
  } as never);
  jest.spyOn(layananBelajar, 'buatMasteryRepository').mockResolvedValue({
    daftar: async () => [],
    muat: async () => null,
    simpan: jest.fn(),
  } as never);
  jest.spyOn(layananBelajar, 'buatKuisJawabanRepository').mockResolvedValue({
    catat: jest.fn(),
    daftar: async () => [],
    hitungBenarPerTipe: async () => 0,
    pernahBenar: async () => false,
    hitungHariIni: async () => 0,
  } as never);
  jest.spyOn(layananBelajar, 'buatKuisSkorRepository').mockResolvedValue({
    simpan: jest.fn(),
    daftar: async () => [],
  } as never);
  jest.spyOn(layananBelajar, 'buatLencanaRepository').mockResolvedValue({
    daftar: async () => [],
    simpan: jest.fn(),
    sudahPunya: async () => false,
  } as never);
  return jest.spyOn(layananBelajar, 'buatProgresBacaRepository').mockResolvedValue({
    // R3-18: jalur tandai selesai = SATU pernyataan (tandaiSelesai),
    // bukan simpan+muat (simpan tetap untuk gulir).
    tandaiSelesai: mockTandaiSelesai,
    simpan: mockSimpan,
    muat: async () => null,
    hitungSelesai: async () => 1,
  } as never);
}

beforeEach(() => {
  jest.restoreAllMocks();
  mockDorong.mockClear();
  mockSimpan.mockClear();
  mockTandaiSelesai.mockClear();
  mockSimpanGamifikasi.mockClear();
  mockParamsPalsu = { id: 'a-fa' };
  useSesi.setState({ pengguna: penggunaU1(), tamu: false });
});

describe('PembacaArtikel (T-509)', () => {
  it('render artikel + ketuk [[istilah:qrs]] ⇒ bottom sheet definisi', async () => {
    pasangRepoProgres();
    await render(<PembacaArtikel artikel={ARTIKEL_PALSU} pengguna={penggunaU1()} />);
    expect(screen.getByText('Mengenal fibrilasi atrium')).toBeTruthy();
    expect(screen.getByText('Apa itu fibrilasi atrium?')).toBeTruthy();
    fireEvent.press(screen.getByTestId('istilah-qrs'));
    const qrs = GLOSARIUM.find((g) => g.id === 'qrs');
    await waitFor(() => expect(screen.getByText(qrs?.definisi ?? '')).toBeTruthy());
    expect(screen.getByTestId('lembar-glosarium')).toBeTruthy();
  });

  it('progres baca naik saat gulir', async () => {
    pasangRepoProgres();
    await render(<PembacaArtikel artikel={ARTIKEL_PALSU} pengguna={penggunaU1()} />);
    fireEvent.scroll(screen.getByTestId('pembaca-gulir'), {
      nativeEvent: {
        contentOffset: { y: 400 },
        contentSize: { height: 1200 },
        layoutMeasurement: { height: 400 },
      },
    });
    await waitFor(() => expect(screen.getByText('50%')).toBeTruthy());
  });

  it('"Tandai selesai" menyimpan progres 100% + bonus streak hari pertama', async () => {
    pasangRepoProgres();
    // R3-18: repo tandai-selesai = satu pernyataan (tandaiSelesai);
    // simpan (gulir) tetap ada. State-ful seperti DB asli: tandai
    // menulis baris, muat membacanya kembali.
    const simpan: { nilai: { persen: number; selesai: number } | null } = {
      nilai: null,
    };
    jest.spyOn(layananBelajar, 'buatProgresBacaRepository').mockResolvedValue({
      tandaiSelesai: jest.fn(async (u: string, a: string) => {
        simpan.nilai = { persen: 100, selesai: 1 };
        mockTandaiSelesai(u, a);
      }),
      simpan: jest.fn(async (u: string, a: string, p: number, s: number) => {
        simpan.nilai = { persen: p, selesai: s };
        mockSimpan(u, a, p, s);
      }),
      muat: async () => simpan.nilai,
      hitungSelesai: async () => (simpan.nilai?.selesai === 1 ? 1 : 0),
    } as never);
    await render(<PembacaArtikel artikel={ARTIKEL_PALSU} pengguna={penggunaU1()} />);
    fireEvent.press(screen.getByText(EDUKASI_TANDA_SELESAI));
    await waitFor(() =>
      expect(mockTandaiSelesai).toHaveBeenCalledWith('u1', 'a-fa'),
    );
    // Waktu baca ~0 ms di tes ⇒ tanpa +20 XP, tapi bonus streak +5 tampil.
    await waitFor(() => expect(screen.getByTestId('pembaca-xp')).toBeTruthy());
    expect(screen.getByText('+5 XP')).toBeTruthy();
    expect(screen.getByText(/Lencana baru: Pembaca Pertama/)).toBeTruthy();
  });

  it('tamu: "Tandai selesai" tanpa tulis DB', async () => {
    const spy = pasangRepoProgres();
    await render(<PembacaArtikel artikel={ARTIKEL_PALSU} pengguna={null} />);
    fireEvent.press(screen.getByText(EDUKASI_TANDA_SELESAI));
    // R3-8: tombol diganti lencana "Sudah dibaca" sesudah ketuk (umpan
    // balik optimistis tetap tampil untuk tamu — tanpa tulis DB).
    await waitFor(() =>
      expect(screen.getByTestId('pembaca-sudah-dibaca')).toBeTruthy(),
    );
    expect(spy).not.toHaveBeenCalled();
    expect(mockSimpan).not.toHaveBeenCalled();
  });

  it('video offline ⇒ pesan offline + artikel tetap tampil', async () => {
    pasangRepoProgres();
    await render(
      <PembacaArtikel artikel={ARTIKEL_PALSU} pengguna={penggunaU1()} offline />,
    );
    expect(screen.getByText(EDUKASI_VIDEO_OFFLINE)).toBeTruthy();
    expect(screen.getByText('Mengenal fibrilasi atrium')).toBeTruthy();
  });

  it('blok tak dikenal ⇒ notice + artikel tetap tampil', async () => {
    pasangRepoProgres();
    await render(<PembacaArtikel artikel={ARTIKEL_PALSU} pengguna={penggunaU1()} />);
    expect(screen.getByText(EDUKASI_BLOK_TAK_DIKENAL)).toBeTruthy();
    expect(screen.getByText('Mengenal fibrilasi atrium')).toBeTruthy();
  });

  it('"Kuis topik ini" ⇒ pindah ke kuis topik artikel', async () => {
    pasangRepoProgres();
    await render(<PembacaArtikel artikel={ARTIKEL_PALSU} pengguna={penggunaU1()} />);
    fireEvent.press(screen.getByText(EDUKASI_KUIS_TOPIK_INI));
    expect(mockDorong).toHaveBeenCalledWith({
      pathname: '/kuis',
      params: { topik: 'fibrilasi_atrium' },
    });
  });

  it('blok video bundel ⇒ pemutar inline tampil', async () => {
    pasangRepoProgres();
    // B22: PemutarVideoBundel memuat expo-video lewat muatModul
    // (dynamic import tidak jalan di Jest); arahkan ke modul mock file ini.
    jest
      .spyOn(modulNative, 'muatModul')
      .mockResolvedValue(jest.requireMock('expo-video') as never);
    const artikelVideo = {
      ...ARTIKEL_PALSU,
      blokJson: JSON.stringify([
        {
          tipe: 'video',
          sumber: 'bundel',
          assetId: 'konduksi',
          judul: 'Jalur konduksi jantung',
          durasi: '0:30',
        },
      ]),
    };
    await render(<PembacaArtikel artikel={artikelVideo} pengguna={penggunaU1()} />);
    // B22: expo-video dimuat malas (async) — tunggu pemutarnya.
    await waitFor(() =>
      expect(screen.getByTestId('video-pemutar-konduksi')).toBeTruthy(),
    );
  });

  it('blok gif ⇒ gambar animasi tampil', async () => {
    pasangRepoProgres();
    const artikelGif = {
      ...ARTIKEL_PALSU,
      blokJson: JSON.stringify([
        { tipe: 'gif', asetId: 'jantung', keterangan: 'Jantung berdetak.' },
      ]),
    };
    await render(<PembacaArtikel artikel={artikelGif} pengguna={penggunaU1()} />);
    expect(screen.getByTestId('gif-jantung')).toBeTruthy();
  });

  it('blok gambar dengan ilustrasiId ⇒ ilustrasi kode tampil', async () => {
    pasangRepoProgres();
    const artikelGambar = {
      ...ARTIKEL_PALSU,
      blokJson: JSON.stringify([
        { tipe: 'gambar', ilustrasiId: 'il_bpm_kategori', alt: 'Skala BPM' },
      ]),
    };
    await render(<PembacaArtikel artikel={artikelGambar} pengguna={penggunaU1()} />);
    // Ilustrasi muncul 2× (thumbnail header B6 follow-up + blok gambar).
    expect(
      screen.getAllByTestId('ilustrasi-il_bpm_kategori').length,
    ).toBeGreaterThan(0);
  });
});

describe('rute artikel (T-509)', () => {
  it('memuat artikel dari cache', async () => {
    pasangRepoProgres();
    jest
      .spyOn(cacheAwal, 'bacaArtikelRingkasan')
      .mockResolvedValue([ARTIKEL_PALSU] as never);
    await render(<LayarArtikel />);
    await waitFor(() =>
      expect(screen.getByText('Mengenal fibrilasi atrium')).toBeTruthy(),
    );
  });

  it('artikel tak ditemukan ⇒ EmptyState', async () => {
    pasangRepoProgres();
    jest.spyOn(cacheAwal, 'bacaArtikelRingkasan').mockResolvedValue([]);
    await render(<LayarArtikel />);
    await waitFor(() =>
      expect(screen.getByText(EDUKASI_ARTIKEL_TAK_DITEMUKAN)).toBeTruthy(),
    );
  });

  it('detail() null tapi id ada di modul ⇒ fallback ke ARTIKEL (B1)', async () => {
    mockParamsPalsu = { id: ARTIKEL[0].id };
    pasangRepoProgres();
    jest.spyOn(cacheAwal, 'bacaArtikelRingkasan').mockResolvedValue([]);
    await render(<LayarArtikel />);
    // Judul muncul 2× (judul layar + blok judul pertama) — cukup pastikan ada.
    await waitFor(() =>
      expect(screen.getAllByText(ARTIKEL[0].judul).length).toBeGreaterThan(0),
    );
    expect(
      screen.queryByText(EDUKASI_ARTIKEL_TAK_DITEMUKAN),
    ).toBeNull();
  });

  it('pembaca menampilkan thumbnail di header (B6 follow-up)', async () => {
    mockParamsPalsu = { id: ARTIKEL[0].id };
    pasangRepoProgres();
    jest.spyOn(cacheAwal, 'bacaArtikelRingkasan').mockResolvedValue([]);
    await render(<LayarArtikel />);
    const wadah = await waitFor(() =>
      screen.getByTestId(`artikel-gambar-${ARTIKEL[0].id}`),
    );
    // Ilustrasi pertama artikel (il_ekg_normal) ada DI DALAM wadah header,
    // bukan cuma di badan artikel.
    expect(
      within(wadah).getByTestId('ilustrasi-il_ekg_normal'),
    ).toBeTruthy();
  });

  it('artikel masih dimuat ⇒ Muatan, bukan View kosong (B4)', async () => {
    jest
      .spyOn(cacheAwal, 'bacaArtikelRingkasan')
      .mockImplementation(() => new Promise<never>(() => {}));
    await render(<LayarArtikel />);
    await waitFor(() => expect(screen.getByTestId('muatan')).toBeTruthy());
  });
});

describe('kartu video eksternal YouTube (B7, DEC-70)', () => {
  it('blok video youtube ⇒ kartu berlabel + tombol buka di YouTube', async () => {
    pasangRepoProgres();
    const spyBuka = jest
      .spyOn(Linking, 'openURL')
      .mockResolvedValue(undefined as never);
    const artikelYt = {
      ...ARTIKEL_PALSU,
      blokJson: JSON.stringify([
        {
          tipe: 'video',
          sumber: 'youtube',
          url: 'https://www.youtube.com/watch?v=RYZ4daFwMa8',
          judul: 'Video eksternal: Jalur konduksi jantung',
        },
      ]),
    };
    await render(<PembacaArtikel artikel={artikelYt} pengguna={penggunaU1()} />);
    expect(screen.getByTestId('video-eksternal-RYZ4daFwMa8')).toBeTruthy();
    expect(screen.getByText('Video eksternal (YouTube)')).toBeTruthy();
    fireEvent.press(screen.getByText(EDUKASI_VIDEO_TONTON));
    await waitFor(() =>
      expect(spyBuka).toHaveBeenCalledWith(
        'https://www.youtube.com/watch?v=RYZ4daFwMa8',
      ),
    );
  });
});

describe('pemutar video bundel tanpa modul native (B22)', () => {
  it('expo-video hilang ⇒ teks galat, bukan crash', async () => {
    pasangRepoProgres();
    jest.spyOn(modulNative, 'muatModul').mockResolvedValue(null);
    const artikelVideo = {
      ...ARTIKEL_PALSU,
      blokJson: JSON.stringify([
        {
          tipe: 'video',
          sumber: 'bundel',
          assetId: 'konduksi',
          judul: 'Jalur konduksi jantung',
          durasi: '0:30',
        },
      ]),
    };
    await render(<PembacaArtikel artikel={artikelVideo} pengguna={penggunaU1()} />);
    await waitFor(() =>
      expect(screen.getByText(EDUKASI_VIDEO_GAGAL)).toBeTruthy(),
    );
  });
});

describe('B20: simpan "Tandai selesai" gagal ⇒ tanpa crash + warn', () => {
  it('tandaiArtikelSelesaiDenganCobaUlang menolak ⇒ artikel tetap tampil + warn [pembaca]', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    pasangRepoProgres();
    jest
      .spyOn(layananBelajar, 'tandaiArtikelSelesaiDenganCobaUlang')
      .mockRejectedValue(new Error('db rusak'));
    await render(<PembacaArtikel artikel={ARTIKEL_PALSU} pengguna={penggunaU1()} />);
    fireEvent.press(screen.getByText(EDUKASI_TANDA_SELESAI));
    await waitFor(() =>
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining('[pembaca]'),
        expect.anything(),
      ),
    );
    expect(screen.getByText('Mengenal fibrilasi atrium')).toBeTruthy();
    warn.mockRestore();
  });
});

describe('E2E-2: "Tandai selesai" tersimpan walau topik/XP gagal', () => {
  it('topik menolak ⇒ progres TETAP tersimpan (selesai=1)', async () => {
    const simpan: { nilai: { persen: number; selesai: number } | null } = { nilai: null };
    jest.spyOn(layananBelajar, 'buatProgresBacaRepository').mockResolvedValue({
      // R3-18: jalur tandai selesai = satu pernyataan (tandaiSelesai).
      tandaiSelesai: jest.fn(async (_u: string, _a: string) => {
        simpan.nilai = { persen: 100, selesai: 1 };
      }),
      simpan: jest.fn(async (_u: string, _a: string, p: number, s: number) => {
        simpan.nilai = { persen: p, selesai: s };
      }),
      muat: async () => simpan.nilai,
      hitungSelesai: async () => (simpan.nilai?.selesai === 1 ? 1 : 0),
    } as never);
    // R3-8: tahap hadiah baca topik dari cache — tolak di sini.
    jest
      .spyOn(cacheAwal, 'bacaTopik')
      .mockRejectedValue(new Error('db-lambat topik'));
    jest.spyOn(layananBelajar, 'buatGamifikasiRepository').mockResolvedValue({
      muat: async () => null,
      simpan: mockSimpanGamifikasi,
    } as never);
    jest.spyOn(layananBelajar, 'buatMasteryRepository').mockResolvedValue({
      daftar: async () => [],
      muat: async () => null,
      simpan: jest.fn(),
    } as never);
    jest.spyOn(layananBelajar, 'buatKuisJawabanRepository').mockResolvedValue({
      catat: jest.fn(),
      daftar: async () => [],
      hitungBenarPerTipe: async () => 0,
      pernahBenar: async () => false,
      hitungHariIni: async () => 0,
    } as never);
    jest.spyOn(layananBelajar, 'buatKuisSkorRepository').mockResolvedValue({
      simpan: jest.fn(),
      daftar: async () => [],
    } as never);
    jest.spyOn(layananBelajar, 'buatLencanaRepository').mockResolvedValue({
      daftar: async () => [],
      simpan: jest.fn(),
      sudahPunya: async () => false,
    } as never);
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    await render(<PembacaArtikel artikel={ARTIKEL_PALSU} pengguna={penggunaU1()} />);
    fireEvent.press(screen.getByText(EDUKASI_TANDA_SELESAI));
    await waitFor(() => expect(simpan.nilai?.selesai).toBe(1));
    expect(simpan.nilai?.persen).toBe(100);
    await waitFor(() =>
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining('hadiah tandai-selesai gagal'),
        expect.anything(),
      ),
    );
    warn.mockRestore();
  });

  it('dibuka ulang: baris tersimpan ⇒ progres 100% tampil', async () => {
    jest.spyOn(layananBelajar, 'buatProgresBacaRepository').mockResolvedValue({
      simpan: jest.fn(),
      muat: async () => ({ persen: 100, selesai: 1 }),
      hitungSelesai: async () => 1,
    } as never);
    // R3-8: progres dibaca dari cache, bukan repo.muat.
    jest.spyOn(cacheAwal, 'bacaProgresArtikel').mockResolvedValue({
      userId: 'u1',
      artikelId: 'a-fa',
      persen: 100,
      selesai: 1,
      diperbarui: '2026-12-03T00:00:00.000Z',
    });
    await render(<PembacaArtikel artikel={ARTIKEL_PALSU} pengguna={penggunaU1()} />);
    await waitFor(() => expect(screen.getByText('100%')).toBeTruthy());
  });

  it('simpan progres saat gulir menolak ⇒ warn [pembaca], tanpa unhandled rejection', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    jest.spyOn(layananBelajar, 'buatProgresBacaRepository').mockResolvedValue({
      simpan: jest.fn(async () => {
        throw new Error('db rusak');
      }),
      muat: async () => null,
      hitungSelesai: async () => 0,
    } as never);
    await render(<PembacaArtikel artikel={ARTIKEL_PALSU} pengguna={penggunaU1()} />);
    fireEvent.scroll(screen.getByTestId('pembaca-gulir'), {
      nativeEvent: {
        contentOffset: { y: 400 },
        contentSize: { height: 1200 },
        layoutMeasurement: { height: 400 },
      },
    });
    await waitFor(() => expect(screen.getByText('50%')).toBeTruthy());
    fireEvent(screen.getByTestId('pembaca-gulir'), 'scrollEndDrag');
    await waitFor(() =>
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining('[pembaca] simpan progres gagal'),
        expect.anything(),
      ),
    );
    expect(screen.getByText('Mengenal fibrilasi atrium')).toBeTruthy();
    warn.mockRestore();
  });
});

describe('R3-8: lencana "Sudah dibaca" dari cache', () => {
  it('dibuka ulang sesudah selesai ⇒ lencana tampil, tombol tandai hilang', async () => {
    pasangRepoProgres();
    jest.spyOn(cacheAwal, 'bacaProgresArtikel').mockResolvedValue({
      userId: 'u1',
      artikelId: 'a-fa',
      persen: 100,
      selesai: 1,
      diperbarui: '2026-12-03T00:00:00.000Z',
    });
    await render(<PembacaArtikel artikel={ARTIKEL_PALSU} pengguna={penggunaU1()} />);
    await waitFor(() =>
      expect(screen.getByTestId('pembaca-sudah-dibaca')).toBeTruthy(),
    );
    expect(screen.getByText(PEMBACA_SUDAH_DIBACA)).toBeTruthy();
    expect(screen.queryByText(EDUKASI_TANDA_SELESAI)).toBeNull();
  });

  it('belum dibaca ⇒ tombol tandai tampil, lencana tidak ada', async () => {
    pasangRepoProgres();
    await render(<PembacaArtikel artikel={ARTIKEL_PALSU} pengguna={penggunaU1()} />);
    await waitFor(() =>
      expect(screen.getByText(EDUKASI_TANDA_SELESAI)).toBeTruthy(),
    );
    expect(screen.queryByTestId('pembaca-sudah-dibaca')).toBeNull();
  });
});

describe('R3-14: lencana "Sudah dibaca" tidak pernah balik', () => {
  it('bacaan progres basi yang datang sesudah ketuk tidak mematikan lencana', async () => {
    pasangRepoProgres();
    // Tahan bacaan progres sampai sesudah ketuk (di HP: efek mount
    // bisa mendarat belakangan karena antrean DB lambat).
    let selesaikanProgres!: (
      v: Awaited<ReturnType<typeof cacheAwal.bacaProgresArtikel>>,
    ) => void;
    const janjiProgres = new Promise<
      Awaited<ReturnType<typeof cacheAwal.bacaProgresArtikel>>
    >((selesai) => {
      selesaikanProgres = selesai;
    });
    jest
      .spyOn(cacheAwal, 'bacaProgresArtikel')
      .mockImplementation(() => janjiProgres);
    jest
      .spyOn(layananBelajar, 'tandaiArtikelSelesaiDenganCobaUlang')
      .mockResolvedValue({
        sudahSelesaiSebelumnya: false,
        tersimpan: true,
        percobaan: 1,
      });
    await render(<PembacaArtikel artikel={ARTIKEL_PALSU} pengguna={penggunaU1()} />);
    fireEvent.press(screen.getByText(EDUKASI_TANDA_SELESAI));
    await waitFor(() =>
      expect(screen.getByTestId('pembaca-sudah-dibaca')).toBeTruthy(),
    );
    // Bacaan basi (belum selesai) mendarat sesudah ketuk.
    selesaikanProgres({
      userId: 'u1',
      artikelId: 'a-fa',
      persen: 0,
      selesai: 0,
      diperbarui: '2026-12-03T00:00:00.000Z',
    });
    // Beri waktu efek memproses bacaan basi itu.
    await new Promise((lanjut) => setTimeout(lanjut, 50));
    expect(screen.getByTestId('pembaca-sudah-dibaca')).toBeTruthy();
    expect(screen.queryByText(EDUKASI_TANDA_SELESAI)).toBeNull();
  });
});

describe('R3-18: tandai selesai tulis lokal dulu', () => {
  it('ketuk "Tandai selesai" ⇒ cache lokal langsung selesai=1', async () => {
    pasangRepoProgres();
    const spyLokal = jest.spyOn(cacheBelajar, 'tandaiProgresLokal');
    await render(<PembacaArtikel artikel={ARTIKEL_PALSU} pengguna={penggunaU1()} />);
    fireEvent.press(screen.getByText(EDUKASI_TANDA_SELESAI));
    expect(spyLokal).toHaveBeenCalledWith('u1', 'a-fa');
    await waitFor(() =>
      expect(screen.getByTestId('pembaca-sudah-dibaca')).toBeTruthy(),
    );
  });
});

describe('R3-20: footer artikel video PQRST', () => {
  it('artikel PQRST asli (3 video + gif + widget) ⇒ tombol Tandai selesai + Kuis topik tampil', async () => {
    pasangRepoProgres();
    // B22: video bundel + gambar aman dimuat lewat muatModul — kembalikan
    // modul yang di-mock di file ini TANPA dynamic import asli (Jest
    // tanpa --experimental-vm-modules menolak import()).
    jest.spyOn(modulNative, 'muatModul').mockImplementation(async (nama: string) => {
      if (nama === 'expo-video') return jest.requireMock('expo-video');
      if (nama === 'expo-image') return jest.requireMock('expo-image');
      return null;
    });
    const artikelPqrst = artikelSeedKeArtikel(ARTIKEL_KONDUKSI_EKG);
    await render(
      <PembacaArtikel artikel={artikelPqrst} pengguna={penggunaU1()} />,
    );
    expect(screen.getByText('Membaca EKG: Gelombang PQRST dan Jalur Konduksi')).toBeTruthy();
    expect(screen.getByText(EDUKASI_TANDA_SELESAI)).toBeTruthy();
    expect(screen.getByText(EDUKASI_KUIS_TOPIK_INI)).toBeTruthy();
    expect(screen.getByTestId('video-pemutar-konduksi')).toBeTruthy();
  });
});
