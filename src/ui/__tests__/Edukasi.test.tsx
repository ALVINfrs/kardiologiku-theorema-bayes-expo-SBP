// T-502: hub Edukasi — 4 segmen, cari + filter artikel, segmen yang
// tasknya belum selesai tampil EmptyState, Peta Belajar placeholder,
// mitos swipe + glosarium dari T-501. Jest + RNTL; render async;
// expo-router di-mock pola T-107/T-201; layanan belajar di-spyOn
// (pola T-109: namespace import).
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import LayarEdukasi from '../../../app/(tabs)/edukasi';
import type { Gamifikasi } from '../../data/repositories/belajar';
import * as cacheAwal from '../../services/cacheAwal';
import { DeteksiService } from '../../services/deteksi';
import { useSesi } from '../../store/sesi';
import { GLOSARIUM } from '../../content/glosarium';
import { MITOS_FAKTA } from '../../content/mitos';
import { ARTIKEL } from '../../content/artikel';
import {
  EDUKASI_ARTIKEL_KOSONG,
  EDUKASI_BERITA_LIHAT,
  EDUKASI_CARI,
  EDUKASI_GLOSARIUM_JUDUL,
  EDUKASI_JURNAL_LIHAT,
  EDUKASI_KUIS_HARI_INI,
  EDUKASI_KUIS_HARI_INI_KOSONG,
  EDUKASI_KUIS_HARI_INI_MULAI,
  EDUKASI_LANJUTKAN_KOSONG,
  EDUKASI_LANJUTKAN_PERSEN,
  EDUKASI_LANJUTKAN_TOMBOL,
  EDUKASI_LIHAT_LENCANA,
  EDUKASI_MASUK_SIMPAN,
  EDUKASI_MITOS_JUDUL,
  EDUKASI_REKOMENDASI_KOSONG,
  EDUKASI_XP_KOSONG,
  KUIS_BACA_ARTIKEL,
  KUIS_JUDUL,
  KUIS_MODE_EKG,
  KUIS_MODE_HARIAN,
  KUIS_MODE_KASUS,
  KUIS_MODE_LATIHAN,
  KUIS_MODE_UJIAN,
  KUIS_REKOMENDASI_JUDUL,
} from '../../content/strings';

const mockDorong = jest.fn();
const mockFokus = jest.fn(() => true);
jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: jest.fn(), push: mockDorong, back: jest.fn() }),
  useIsFocused: () => mockFokus(),
  useLocalSearchParams: () => ({}),
  Redirect: () => null,
}));

jest.mock('expo-secure-store', () => ({
  __esModule: true,
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

// B13: batas muat dipersingkat supaya tes gantung tidak menunggu 5 detik.
jest.mock('../../lib/batasWaktu', () => ({
  ...(jest.requireActual('../../lib/batasWaktu') as Record<string, unknown>),
  BATAS_MUAT_MS: 50,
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

const TOPIK_PALSU = [
  { id: 'fibrilasi_atrium', urutan: 3, nama: 'Fibrilasi atrium' },
  { id: 'konduksi_ekg', urutan: 1, nama: 'Sistem konduksi dan membaca EKG' },
];

const ARTIKEL_PALSU = [
  {
    id: 'a1',
    kategori: 'aritmia',
    judul: 'Mengenal fibrilasi atrium',
    ringkasan: 'Ringkasan FA',
    isiMd: '# FA',
    hipotesisId: 'fibrilasi_atrium',
    sumberId: 'esc_af_2020',
    divalidasi: 0,
    bawaan: 1,
    topikId: 'fibrilasi_atrium',
    blokJson: '[]',
    menitBaca: 3,
    status: 'siap' as const,
  },
  {
    id: 'a2',
    kategori: 'umum',
    judul: 'Cara membaca EKG',
    ringkasan: 'Ringkasan EKG',
    isiMd: '# EKG',
    hipotesisId: null,
    sumberId: null,
    divalidasi: 0,
    bawaan: 1,
    topikId: 'konduksi_ekg',
    blokJson: '[]',
    menitBaca: 4,
    status: 'siap' as const,
  },
];

const GAMIFIKASI_PALSU = {
  userId: 'u1',
  xp: 120,
  streak: 5,
  streakTerpanjang: 5,
  hariAktifTerakhir: '2026-12-02',
  pembekuanMinggu: null,
};

function pasangRepoPalsu() {
  // R3-3: komponen baca dari cache (pembaca cacheAwal), bukan pabrik repo.
  jest
    .spyOn(cacheAwal, 'bacaArtikelRingkasan')
    .mockResolvedValue(ARTIKEL_PALSU);
  jest.spyOn(cacheAwal, 'bacaTopik').mockResolvedValue(TOPIK_PALSU);
  jest.spyOn(cacheAwal, 'bacaPetaHipotesis').mockResolvedValue({});
  const spyGamifikasi = jest
    .spyOn(cacheAwal, 'bacaGamifikasi')
    .mockResolvedValue(GAMIFIKASI_PALSU);
  jest.spyOn(cacheAwal, 'bacaMastery').mockResolvedValue([]);
  jest.spyOn(cacheAwal, 'bacaProgresBelumSelesai').mockResolvedValue([]);
  jest.spyOn(cacheAwal, 'bacaRiwayatTerbaru').mockResolvedValue(null);
  return { spyGamifikasi };
}

beforeEach(() => {
  jest.restoreAllMocks();
  mockDorong.mockClear();
  mockFokus.mockClear();
  mockFokus.mockReturnValue(true);
  useSesi.setState({ pengguna: penggunaU1(), tamu: false });
});

describe('Edukasi (T-502)', () => {
  it('keempat segmen tampil; Belajar default: sapaan + kartu XP', async () => {
    pasangRepoPalsu();
    await render(<LayarEdukasi />);
    expect(screen.getByLabelText('segmen-belajar')).toBeTruthy();
    expect(screen.getByLabelText('segmen-artikel')).toBeTruthy();
    expect(screen.getByLabelText('segmen-kuis')).toBeTruthy();
    expect(screen.getByLabelText('segmen-referensi')).toBeTruthy();
    await waitFor(() => expect(screen.getByText('Halo, Alvin')).toBeTruthy());
    await waitFor(() => expect(screen.getByText('120 XP')).toBeTruthy());
    expect(screen.getByText('Rangkaian 5 hari')).toBeTruthy();
    // E2E-4: tanpa deteksi, hub menampilkan rekomendasi berbasis mastery
    // (bukan EmptyState) — kartu memuat topik + mastery dari DB.
    await waitFor(() =>
      expect(screen.getByText(KUIS_REKOMENDASI_JUDUL)).toBeTruthy(),
    );
    expect(screen.queryByText(EDUKASI_REKOMENDASI_KOSONG)).toBeNull();
    expect(screen.getByText(EDUKASI_LANJUTKAN_KOSONG)).toBeTruthy();
    await waitFor(() => expect(screen.getByTestId('peta-topik-fibrilasi_atrium')).toBeTruthy());
    expect(screen.getByText('Level')).toBeTruthy();
  });

  it('tamu: hub tetap tampil + ajakan masuk, tanpa baca DB gamifikasi', async () => {
    useSesi.setState({ pengguna: null, tamu: true });
    const { spyGamifikasi } = pasangRepoPalsu();
    await render(<LayarEdukasi />);
    expect(screen.getByText(EDUKASI_MASUK_SIMPAN)).toBeTruthy();
    expect(spyGamifikasi).not.toHaveBeenCalled();
  });

  it('Artikel: cari + filter topik memfilter daftar', async () => {
    pasangRepoPalsu();
    await render(<LayarEdukasi />);
    fireEvent.press(screen.getByLabelText('segmen-artikel'));
    await waitFor(() => expect(screen.getByText('Mengenal fibrilasi atrium')).toBeTruthy());
    await waitFor(() => expect(screen.getByText('Sistem konduksi dan membaca EKG')).toBeTruthy());
    expect(screen.getByText('Cara membaca EKG')).toBeTruthy();
    fireEvent.changeText(screen.getByPlaceholderText(EDUKASI_CARI), 'fibrilasi');
    await waitFor(() => expect(screen.getByText('Mengenal fibrilasi atrium')).toBeTruthy());
    expect(screen.queryByText('Cara membaca EKG')).toBeNull();
    fireEvent.changeText(screen.getByPlaceholderText(EDUKASI_CARI), '');
    await waitFor(() => expect(screen.getByText('Cara membaca EKG')).toBeTruthy());
    fireEvent.press(screen.getByText('Sistem konduksi dan membaca EKG'));
    await waitFor(() => expect(screen.getByText('Cara membaca EKG')).toBeTruthy());
    expect(screen.queryByText('Mengenal fibrilasi atrium')).toBeNull();
  });

  it('Artikel: ketuk baris ⇒ buka pembaca artikel (T-511)', async () => {
    pasangRepoPalsu();
    mockDorong.mockClear();
    await render(<LayarEdukasi />);
    fireEvent.press(screen.getByLabelText('segmen-artikel'));
    await waitFor(() => expect(screen.getByTestId('artikel-a1')).toBeTruthy());
    fireEvent.press(screen.getByTestId('artikel-a1'));
    await waitFor(() =>
      expect(mockDorong).toHaveBeenCalledWith('/edukasi/artikel/a1'),
    );
  });

  it('Artikel DB kosong ⇒ fallback ke modul ARTIKEL (B1)', async () => {
    pasangRepoPalsu();
    jest.spyOn(cacheAwal, 'bacaArtikelRingkasan').mockResolvedValue([]);
    await render(<LayarEdukasi />);
    fireEvent.press(screen.getByLabelText('segmen-artikel'));
    // Judul muncul 2× (judul baris + caption thumbnail IlEkg, B6).
    await waitFor(() =>
      expect(screen.getAllByText(ARTIKEL[0].judul).length).toBeGreaterThan(0),
    );
    expect(screen.queryByText(EDUKASI_ARTIKEL_KOSONG)).toBeNull();
  });

  it('Cari tanpa hasil ⇒ EmptyState', async () => {
    pasangRepoPalsu();
    await render(<LayarEdukasi />);
    fireEvent.press(screen.getByLabelText('segmen-artikel'));
    await waitFor(() =>
      expect(screen.getByPlaceholderText(EDUKASI_CARI)).toBeTruthy(),
    );
    fireEvent.changeText(
      screen.getByPlaceholderText(EDUKASI_CARI),
      'zzz-tidak-ada',
    );
    await waitFor(() =>
      expect(screen.getByText(EDUKASI_ARTIKEL_KOSONG)).toBeTruthy(),
    );
  });

  it('Baris artikel menampilkan thumbnail + fallback il_konduksi (B6)', async () => {
    pasangRepoPalsu();
    await render(<LayarEdukasi />);
    fireEvent.press(screen.getByLabelText('segmen-artikel'));
    await waitFor(() =>
      expect(screen.getByTestId('artikel-gambar-a1')).toBeTruthy(),
    );
    // a1 + a2 tanpa blok gambar ⇒ fallback il_konduksi (2×).
    expect(screen.getAllByTestId('ilustrasi-il_konduksi')).toHaveLength(2);
  });

  it('Artikel modul: thumbnail dari gambar pertama (B6)', async () => {
    pasangRepoPalsu();
    jest.spyOn(cacheAwal, 'bacaArtikelRingkasan').mockResolvedValue([]);
    await render(<LayarEdukasi />);
    fireEvent.press(screen.getByLabelText('segmen-artikel'));
    const gambarPertama = ARTIKEL[0].blok.find((b) => b.tipe === 'gambar');
    if (!gambarPertama) throw new Error('ARTIKEL[0] tanpa gambar');
    await waitFor(() =>
      expect(
        screen.getByTestId(`artikel-gambar-${ARTIKEL[0].id}`),
      ).toBeTruthy(),
    );
    expect(
      screen.getByTestId(`ilustrasi-${gambarPertama.ilustrasiId}`),
    ).toBeTruthy();
  });

  it('Hub: "Kuis hari ini" membuka mode harian (B9)', async () => {
    pasangRepoPalsu();
    await render(<LayarEdukasi />);
    // Segmen Belajar default — kartu Kuis hari ini langsung tampil,
    // bukan lagi teks "segera hadir".
    expect(screen.queryByText(EDUKASI_KUIS_HARI_INI_KOSONG)).toBeNull();
    fireEvent.press(screen.getByText(EDUKASI_KUIS_HARI_INI_MULAI));
    await waitFor(() =>
      expect(mockDorong).toHaveBeenCalledWith('/kuis/harian'),
    );
  });

  it('artikel/topik masih null ⇒ Muatan (B4)', async () => {
    pasangRepoPalsu();
    jest
      .spyOn(cacheAwal, 'bacaArtikelRingkasan')
      .mockImplementation(() => new Promise<never>(() => {}));
    jest
      .spyOn(cacheAwal, 'bacaTopik')
      .mockImplementation(() => new Promise<never>(() => {}));
    await render(<LayarEdukasi />);
    fireEvent.press(screen.getByLabelText('segmen-artikel'));
    await waitFor(() => expect(screen.getByTestId('muatan')).toBeTruthy());
  });

  it('Kuis: segmen membuka pemilih mode (T-513)', async () => {
    pasangRepoPalsu();
    await render(<LayarEdukasi />);
    fireEvent.press(screen.getByLabelText('segmen-kuis'));
    await waitFor(() => expect(screen.getByText(KUIS_JUDUL)).toBeTruthy());
  });

  it('Referensi: tombol Jurnal + Berita; mitos swipe + glosarium tampil', async () => {
    pasangRepoPalsu();
    await render(<LayarEdukasi />);
    fireEvent.press(screen.getByLabelText('segmen-referensi'));
    await waitFor(() => expect(screen.getByText(EDUKASI_MITOS_JUDUL)).toBeTruthy());
    expect(screen.getByText(EDUKASI_GLOSARIUM_JUDUL)).toBeTruthy();
    // Mitos: ketuk kartu ⇒ penjelasan muncul.
    const mitosPertama = MITOS_FAKTA[0];
    expect(screen.getByText(mitosPertama.pernyataan)).toBeTruthy();
    expect(screen.queryByText(mitosPertama.penjelasan)).toBeNull();
    fireEvent.press(screen.getByTestId(`mitos-${mitosPertama.id}`));
    await waitFor(() => expect(screen.getByText(mitosPertama.penjelasan)).toBeTruthy());
    // Glosarium: ketuk istilah ⇒ definisi muncul.
    const istilahPertama = GLOSARIUM[0];
    expect(screen.queryByText(istilahPertama.definisi)).toBeNull();
    fireEvent.press(screen.getByTestId(`glosarium-${istilahPertama.id}`));
    await waitFor(() => expect(screen.getByText(istilahPertama.definisi)).toBeTruthy());
    // Jurnal: tombol ⇒ layar jurnal (di akhir, agar urutan ketuk
    // mitos/glosarium tidak terganggu — pelajaran T-513 soal flush).
    expect(screen.getByText(EDUKASI_JURNAL_LIHAT)).toBeTruthy();
    fireEvent.press(screen.getByText(EDUKASI_JURNAL_LIHAT));
    await waitFor(() => expect(mockDorong).toHaveBeenCalledWith('/edukasi/jurnal'));
    // Berita: tombol ⇒ layar berita.
    expect(screen.getByText(EDUKASI_BERITA_LIHAT)).toBeTruthy();
    fireEvent.press(screen.getByText(EDUKASI_BERITA_LIHAT));
    await waitFor(() => expect(mockDorong).toHaveBeenCalledWith('/edukasi/berita'));
  });
});

describe('B13: artikel DB lambat/gagal → fallback modul ARTIKEL', () => {
  it('repo artikel menolak → hub tetap menampilkan artikel dari modul', async () => {
    pasangRepoPalsu();
    jest
      .spyOn(cacheAwal, 'bacaArtikelRingkasan')
      .mockRejectedValue(new Error('database is locked'));
    const spyPeringat = jest.spyOn(console, 'warn').mockImplementation(() => {});
    await render(<LayarEdukasi />);
    fireEvent.press(screen.getByLabelText('segmen-artikel'));
    await waitFor(() =>
      expect(screen.getByTestId('artikel-art-konduksi-ekg')).toBeTruthy(),
    );
    expect(spyPeringat).toHaveBeenCalled();
    spyPeringat.mockRestore();
  });

  it('repo artikel menggantung → hub tetap menampilkan artikel sesudah batas waktu', async () => {
    pasangRepoPalsu();
    jest
      .spyOn(cacheAwal, 'bacaArtikelRingkasan')
      .mockImplementation(() => new Promise<never>(() => {}));
    await render(<LayarEdukasi />);
    fireEvent.press(screen.getByLabelText('segmen-artikel'));
    await waitFor(
      () => expect(screen.getByTestId('artikel-art-konduksi-ekg')).toBeTruthy(),
      { timeout: 8000 },
    );
  });
});

describe('B18: lanjutkan membaca di hub', () => {
  it('progres tersimpan ⇒ kartu judul + persen + ketuk → pembaca', async () => {
    pasangRepoPalsu();
    jest.spyOn(cacheAwal, 'bacaProgresBelumSelesai').mockResolvedValue([
      {
        userId: 'u1',
        artikelId: 'a1',
        persen: 50,
        selesai: 0,
        diperbarui: '2026-12-02',
      },
    ]);
    await render(<LayarEdukasi />);
    await waitFor(() => expect(screen.getByTestId('lanjutkan-a1')).toBeTruthy());
    expect(screen.getByText('Mengenal fibrilasi atrium')).toBeTruthy();
    expect(
      screen.getByText(EDUKASI_LANJUTKAN_PERSEN.replace('{persen}', '50%')),
    ).toBeTruthy();
    expect(screen.queryByText(EDUKASI_LANJUTKAN_KOSONG)).toBeNull();
    fireEvent.press(screen.getByText(EDUKASI_LANJUTKAN_TOMBOL));
    await waitFor(() =>
      expect(mockDorong).toHaveBeenCalledWith('/edukasi/artikel/a1'),
    );
  });

  it('tanpa progres ⇒ EmptyState', async () => {
    pasangRepoPalsu();
    jest.spyOn(cacheAwal, 'bacaProgresBelumSelesai').mockResolvedValue([]);
    await render(<LayarEdukasi />);
    await waitFor(() =>
      expect(screen.getByText(EDUKASI_LANJUTKAN_KOSONG)).toBeTruthy(),
    );
  });

  it('progres menggantung ⇒ EmptyState sesudah batas waktu, bukan Muatan selamanya', async () => {
    pasangRepoPalsu();
    jest
      .spyOn(cacheAwal, 'bacaProgresBelumSelesai')
      .mockImplementation(() => new Promise<never>(() => {}));
    await render(<LayarEdukasi />);
    await waitFor(
      () => expect(screen.getByText(EDUKASI_LANJUTKAN_KOSONG)).toBeTruthy(),
      { timeout: 8000 },
    );
    expect(screen.queryByTestId('muatan')).toBeNull();
  });
});

describe('B21: rekomendasi di hub', () => {
  // Baris riwayat deteksi terakhir (G01 ⇒ FA 81,9%): hasil lengkap
  // tersimpan sebagai JSON — hub memakai hasil.daftar apa adanya.
  function barisRiwayatTerakhir() {
    const hasil = DeteksiService.hitung({
      bpm: 'lebih_100',
      ritme: 'tidak_teratur',
      berdebar: true,
    });
    return {
      id: 'r1',
      userId: 'u1',
      mode: 'awam',
      bukti: { bpm: 'lebih_100', ritme: 'tidak_teratur', berdebar: true },
      hasil: hasil.hasil,
      topHipotesisId: 'fibrilasi_atrium',
      topPosterior: 0.819,
      flags: hasil.flags,
      kbVersi: '0.1.0',
      statusData: 'estimasi',
      dibuatPada: '2026-12-02T10:00:00.000Z',
    };
  }

  function pasangRiwayat(daftar: unknown) {
    jest
      .spyOn(cacheAwal, 'bacaRiwayatTerbaru')
      .mockResolvedValue(
        (Array.isArray(daftar) ? daftar[0] : null) as never,
      );
  }

  function pasangLanjutkanKosong() {
    jest.spyOn(cacheAwal, 'bacaProgresBelumSelesai').mockResolvedValue([]);
  }

  it('riwayat deteksi ada ⇒ KartuRekomendasi tampil (top 3)', async () => {
    pasangRepoPalsu();
    pasangLanjutkanKosong();
    pasangRiwayat([barisRiwayatTerakhir()]);
    await render(<LayarEdukasi />);
    await waitFor(() =>
      expect(screen.getByText(KUIS_REKOMENDASI_JUDUL)).toBeTruthy(),
    );
    // 'Fibrilasi atrium' juga tampil di Peta Belajar — hitung kartu lewat
    // tombolnya: 2 topik palsu ⇒ 2 kartu rekomendasi.
    expect(screen.getAllByText(KUIS_BACA_ARTIKEL)).toHaveLength(2);
    expect(screen.queryByText(EDUKASI_REKOMENDASI_KOSONG)).toBeNull();
  });

  it('tanpa riwayat ⇒ rekomendasi berbasis mastery tampil (E2E-4)', async () => {
    pasangRepoPalsu();
    pasangLanjutkanKosong();
    pasangRiwayat([]);
    await render(<LayarEdukasi />);
    await waitFor(() =>
      expect(screen.getByText(KUIS_REKOMENDASI_JUDUL)).toBeTruthy(),
    );
    // 2 topik palsu ⇒ 2 kartu rekomendasi berbasis mastery (bukan EmptyState).
    expect(screen.getAllByText(KUIS_BACA_ARTIKEL)).toHaveLength(2);
    expect(screen.queryByText(EDUKASI_REKOMENDASI_KOSONG)).toBeNull();
  });

  it('riwayat menggantung ⇒ rekomendasi mastery tampil sesudah batas waktu (E2E-4)', async () => {
    pasangRepoPalsu();
    pasangLanjutkanKosong();
    jest
      .spyOn(cacheAwal, 'bacaRiwayatTerbaru')
      .mockImplementation(() => new Promise<never>(() => {}));
    await render(<LayarEdukasi />);
    await waitFor(
      () => expect(screen.getByText(KUIS_REKOMENDASI_JUDUL)).toBeTruthy(),
      { timeout: 8000 },
    );
    expect(screen.getAllByText(KUIS_BACA_ARTIKEL)).toHaveLength(2);
    expect(screen.queryByTestId('muatan')).toBeNull();
  });

  it('topik menolak ⇒ EmptyState (kartu gagal, E2E-4)', async () => {
    pasangRepoPalsu();
    pasangLanjutkanKosong();
    pasangRiwayat([]);
    jest
      .spyOn(cacheAwal, 'bacaTopik')
      .mockRejectedValue(new Error('db rusak'));
    await render(<LayarEdukasi />);
    await waitFor(() =>
      expect(screen.getByText(EDUKASI_REKOMENDASI_KOSONG)).toBeTruthy(),
    );
    expect(screen.queryByText(KUIS_REKOMENDASI_JUDUL)).toBeNull();
  });

  it('tamu ⇒ EmptyState (tanpa riwayat)', async () => {
    pasangRepoPalsu();
    pasangLanjutkanKosong();
    useSesi.setState({ pengguna: null, tamu: true });
    await render(<LayarEdukasi />);
    await waitFor(() =>
      expect(screen.getByText(EDUKASI_REKOMENDASI_KOSONG)).toBeTruthy(),
    );
  });
});

describe('R3-5: segmen Kuis berisi (bukan 1 tombol polos)', () => {
  it('kartu harian + 5 kartu mode + tombol /kuis tampil (semua dari kode, tanpa DB)', async () => {
    pasangRepoPalsu();
    await render(<LayarEdukasi />);
    fireEvent.press(screen.getByLabelText('segmen-kuis'));
    await waitFor(() => expect(screen.getByTestId('kuis-harian')).toBeTruthy());
    expect(screen.getByText(EDUKASI_KUIS_HARI_INI)).toBeTruthy();
    expect(screen.getByText(EDUKASI_KUIS_HARI_INI_MULAI)).toBeTruthy();
    for (const [id, nama] of [
      ['latihan', KUIS_MODE_LATIHAN],
      ['ujian', KUIS_MODE_UJIAN],
      ['ekg', KUIS_MODE_EKG],
      ['kasus', KUIS_MODE_KASUS],
      ['harian', KUIS_MODE_HARIAN],
    ] as const) {
      expect(screen.getByTestId(`kuis-mode-${id}`)).toBeTruthy();
      expect(screen.getByText(nama)).toBeTruthy();
      expect(screen.getByTestId(`kuis-mode-ikon-${id}`)).toBeTruthy();
    }
    // 'Kuis' muncul 2×: label tab segmen + tombol ke /kuis.
    expect(screen.getAllByText(KUIS_JUDUL).length).toBeGreaterThanOrEqual(2);
  });

  // R3-22: tes ini DULU satu tes dengan dua tekan (mode + harian).
  // Dua fireEvent.press dalam satu tes meracuni render berikut di file
  // ini — render berikutnya mengembalikan pohon null (penyebab pasti di
  // lapisan RNTL/React belum ditemukan; yang terbukti: satu tekan per
  // tes aman, dua tekan meracuni). Maka dipisah jadi dua tes.
  it('ketuk kartu mode ⇒ push /kuis/[mode] yang benar', async () => {
    pasangRepoPalsu();
    await render(<LayarEdukasi />);
    fireEvent.press(screen.getByLabelText('segmen-kuis'));
    await waitFor(() => expect(screen.getByTestId('kuis-mode-ekg')).toBeTruthy());
    fireEvent.press(screen.getByTestId('kuis-mode-ekg'));
    expect(mockDorong).toHaveBeenCalledWith({
      pathname: '/kuis/[mode]',
      params: { mode: 'ekg' },
    });
  });

  it('ketuk kartu harian ⇒ push /kuis/[mode] harian', async () => {
    pasangRepoPalsu();
    await render(<LayarEdukasi />);
    fireEvent.press(screen.getByLabelText('segmen-kuis'));
    await waitFor(() => expect(screen.getByTestId('kuis-harian')).toBeTruthy());
    fireEvent.press(screen.getByTestId('kuis-harian'));
    expect(mockDorong).toHaveBeenCalledWith({
      pathname: '/kuis/[mode]',
      params: { mode: 'harian' },
    });
  });
});

describe('Edukasi hub — XP tidak tampil 0 saat muat + muat ulang saat fokus (R3-22)', () => {
  // Anggaran muat di file ini di-mock 50 mdtk — lebih pendek dari waktu
  // render, sehingga janji yang ditahan selalu kalah oleh timeout
  // sebelum asersi sinkron sempat jalan. Untuk describe ini saja,
  // longgarkan ke 5000 mdtk (dikembalikan sesudah tiap tes).
  const batasWaktuMock = jest.requireMock('../../lib/batasWaktu') as Record<
    string,
    unknown
  >;
  beforeEach(() => {
    batasWaktuMock.BATAS_MUAT_MS = 5000;
  });
  afterEach(() => {
    batasWaktuMock.BATAS_MUAT_MS = 50;
  });

  it('gamifikasi masih dimuat ⇒ kartu XP tampil Muatan, bukan "0 XP"', async () => {
    let selesaikan: (g: Gamifikasi) => void = () => {};
    const janji = new Promise<Gamifikasi>((res) => {
      selesaikan = res;
    });
    jest.spyOn(cacheAwal, 'bacaArtikelRingkasan').mockResolvedValue(ARTIKEL_PALSU);
    jest.spyOn(cacheAwal, 'bacaTopik').mockResolvedValue(TOPIK_PALSU);
    jest.spyOn(cacheAwal, 'bacaPetaHipotesis').mockResolvedValue({});
    const spyGamifikasi = jest
      .spyOn(cacheAwal, 'bacaGamifikasi')
      .mockImplementation(() => janji);
    jest.spyOn(cacheAwal, 'bacaMastery').mockResolvedValue([]);
    jest.spyOn(cacheAwal, 'bacaProgresBelumSelesai').mockResolvedValue([]);
    jest.spyOn(cacheAwal, 'bacaRiwayatTerbaru').mockResolvedValue(null);
    await render(<LayarEdukasi />);
    // Sinkron sesudah render: efek sudah jalan (spy terpanggil) tapi
    // janji belum selesai — kartu XP harus Muatan, bukan angka 0.
    expect(spyGamifikasi).toHaveBeenCalled();
    expect(screen.getByTestId('muatan')).toBeTruthy();
    expect(screen.queryByText('0 XP')).toBeNull();
    expect(screen.queryByText('0 / 50 XP')).toBeNull();
    selesaikan(GAMIFIKASI_PALSU);
    await waitFor(() => expect(screen.getByText('120 XP')).toBeTruthy());
  });

  it('fokus hilang lalu kembali ⇒ rantai gamifikasi jalan lagi', async () => {
    const { spyGamifikasi } = pasangRepoPalsu();
    mockFokus.mockReturnValue(false);
    const { rerender } = await render(<LayarEdukasi />);
    expect(spyGamifikasi).not.toHaveBeenCalled();
    mockFokus.mockReturnValue(true);
    await rerender(<LayarEdukasi />);
    await waitFor(() => expect(spyGamifikasi).toHaveBeenCalled());
  });
});

describe('Edukasi hub — muat-ulang gagal ⇒ angka lama dipertahankan (R3-23)', () => {
  it('muat-ulang gamifikasi gagal ⇒ "120 XP" tetap tampil, bukan teks kosong', async () => {
    const { spyGamifikasi } = pasangRepoPalsu();
    const { rerender } = await render(<LayarEdukasi />);
    await waitFor(() => expect(screen.getByText('120 XP')).toBeTruthy());
    // Muat-ulang saat fokus kembali gagal (antrean macet): tolak janji.
    spyGamifikasi.mockRejectedValue(new Error('batas-waktu'));
    mockFokus.mockReturnValue(false);
    await rerender(<LayarEdukasi />);
    mockFokus.mockReturnValue(true);
    await rerender(<LayarEdukasi />);
    await waitFor(() => expect(spyGamifikasi).toHaveBeenCalledTimes(2));
    expect(screen.getByText('120 XP')).toBeTruthy();
    expect(screen.queryByText(EDUKASI_XP_KOSONG)).toBeNull();
  });

  it('muat-ulang progres gagal ⇒ kartu "Lanjutkan membaca" tetap tampil', async () => {
    const spyProgres = jest
      .spyOn(cacheAwal, 'bacaProgresBelumSelesai')
      .mockResolvedValue([
        {
          userId: 'u1',
          artikelId: 'a1',
          persen: 55,
          selesai: 0,
          diperbarui: '2026-12-02T00:00:00.000Z',
        },
      ]);
    jest.spyOn(cacheAwal, 'bacaArtikelRingkasan').mockResolvedValue(ARTIKEL_PALSU);
    jest.spyOn(cacheAwal, 'bacaTopik').mockResolvedValue(TOPIK_PALSU);
    jest.spyOn(cacheAwal, 'bacaPetaHipotesis').mockResolvedValue({});
    jest.spyOn(cacheAwal, 'bacaGamifikasi').mockResolvedValue(GAMIFIKASI_PALSU);
    jest.spyOn(cacheAwal, 'bacaMastery').mockResolvedValue([]);
    jest.spyOn(cacheAwal, 'bacaRiwayatTerbaru').mockResolvedValue(null);
    const { rerender } = await render(<LayarEdukasi />);
    await waitFor(() => expect(screen.getByTestId('lanjutkan-a1')).toBeTruthy());
    spyProgres.mockRejectedValue(new Error('batas-waktu'));
    mockFokus.mockReturnValue(false);
    await rerender(<LayarEdukasi />);
    mockFokus.mockReturnValue(true);
    await rerender(<LayarEdukasi />);
    await waitFor(() => expect(spyProgres).toHaveBeenCalledTimes(2));
    expect(screen.getByTestId('lanjutkan-a1')).toBeTruthy();
  });
});

/** Tombol lencana single-flight (R3-25): ketuk berkali-kali saat lag
    (log restart42: 7× muat lencana) hanya menghasilkan satu navigasi.
    DUA press dalam satu tes — describe ini TERAKHIR di file (temuan
    R3-22: dua press meracuni render tes sesudahnya). */
describe('Tombol lencana single-flight (R3-25)', () => {
  it('ketuk dua kali berurutan ⇒ hanya satu navigasi', async () => {
    pasangRepoPalsu();
    await render(<LayarEdukasi />);
    await waitFor(() =>
      expect(screen.getByText(EDUKASI_LIHAT_LENCANA)).toBeTruthy(),
    );
    fireEvent.press(screen.getByText(EDUKASI_LIHAT_LENCANA));
    fireEvent.press(screen.getByText(EDUKASI_LIHAT_LENCANA));
    expect(mockDorong).toHaveBeenCalledTimes(1);
    expect(mockDorong).toHaveBeenCalledWith('/edukasi/lencana');
  });
});
