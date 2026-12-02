// B8: widget di pembaca artikel yang throw ⇒ artikel tetap tampil +
// fallback notice. EkgSlider di-mock throw — mock ini file-scoped, tidak
// meracuni PembacaArtikel.test.tsx. Layanan belajar di-spyOn (pola T-109).
import { render, screen } from '@testing-library/react-native';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { PembacaArtikel } from '../belajar/PembacaArtikel';
import * as layananBelajar from '../../services/belajar';
import { useSesi } from '../../store/sesi';

jest.mock('../belajar/widget/EkgSlider', () => ({
  EkgSlider: () => {
    throw new Error('uji galat widget');
  },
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

const ARTIKEL_WIDGET_RUSAK = {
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
    { tipe: 'interaktif', widget: 'ekg-slider' },
    { tipe: 'paragraf', teks: 'Paragraf sesudah widget.' },
  ]),
  menitBaca: 3,
  status: 'siap' as const,
};

const mockSimpan = jest.fn();
const mockSimpanGamifikasi = jest.fn();

function pasangRepoProgres() {
  jest.spyOn(layananBelajar, 'buatTopikRepository').mockResolvedValue({
    daftar: async () => [],
    petaHipotesis: async () => ({}),
  } as never);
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
  jest.spyOn(layananBelajar, 'buatProgresBacaRepository').mockResolvedValue({
    simpan: mockSimpan,
    muat: async () => null,
    hitungSelesai: async () => 1,
  } as never);
}

beforeEach(() => {
  jest.restoreAllMocks();
  mockSimpan.mockClear();
  mockSimpanGamifikasi.mockClear();
  useSesi.setState({ pengguna: penggunaU1(), tamu: false });
});

describe('PembacaArtikel + BatasGalat (B8)', () => {
  it('widget throw ⇒ artikel tetap tampil + fallback notice', async () => {
    const spyGalat = jest.spyOn(console, 'error').mockImplementation(() => {});
    pasangRepoProgres();
    await render(
      <PembacaArtikel artikel={ARTIKEL_WIDGET_RUSAK} pengguna={penggunaU1()} />,
    );
    expect(screen.getByText('Mengenal fibrilasi atrium')).toBeTruthy();
    expect(screen.getByText('Apa itu fibrilasi atrium?')).toBeTruthy();
    expect(screen.getByTestId('batas-galat')).toBeTruthy();
    expect(screen.getByText('Paragraf sesudah widget.')).toBeTruthy();
    spyGalat.mockRestore();
  });
});
