// B19: CekPaham — umpan balik dulu, simpan best-effort di belakang.
// Jest + RNTL; render async; expo-router di-mock pola T-107/T-201;
// layanan belajar di-spyOn (pola T-109: namespace import).
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { SOAL } from '../../content/soal';
import {
  KUIS_BENAR,
  KUIS_CEK,
  KUIS_PILIH_JAWABAN_DULU,
} from '../../content/strings';
import * as layananBelajar from '../../services/belajar';
import {
  batalkanCacheBelajar,
  cachePengguna,
} from '../../services/cacheBelajar';
import { CekPaham } from '../belajar/CekPaham';
import { opsiPilihan } from '../belajar/soal/jawaban';

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() }),
}));

// B13: batas muat dipersingkat supaya tes gantung tidak menunggu 5 detik.
jest.mock('../../lib/batasWaktu', () => ({
  ...(jest.requireActual('../../lib/batasWaktu') as Record<string, unknown>),
  BATAS_MUAT_MS: 50,
}));

const SOAL_PG = SOAL.find((s) => s.tipe === 'pg');
if (!SOAL_PG) throw new Error('tidak ada soal pg di bank SOAL');
const OPSI = opsiPilihan(SOAL_PG);
const KUNCI = JSON.parse(SOAL_PG.kunciJson) as string;
const IDX_BENAR = OPSI.indexOf(KUNCI);
if (IDX_BENAR < 0) throw new Error('kunci tidak ada di opsi soal pg');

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

function pasangRepoPalsu(overrides?: {
  catat?: jest.Mock;
  pernahBenar?: jest.Mock;
}) {
  jest.spyOn(layananBelajar, 'buatMasteryRepository').mockResolvedValue({
    muat: async () => null,
    simpan: jest.fn(),
    daftar: async () => [],
  } as never);
  jest.spyOn(layananBelajar, 'buatKuisJawabanRepository').mockResolvedValue({
    catat: overrides?.catat ?? jest.fn(),
    pernahBenar: overrides?.pernahBenar ?? (async () => false),
    hitungHariIni: async () => 0,
    hitungBenarPerTipe: async () => 0,
  } as never);
  jest.spyOn(layananBelajar, 'buatGamifikasiRepository').mockResolvedValue({
    muat: async () => null,
    simpan: jest.fn(),
  } as never);
  jest.spyOn(layananBelajar, 'buatProgresBacaRepository').mockResolvedValue({
    muat: async () => null,
    simpan: jest.fn(),
    hitungSelesai: async () => 0,
  } as never);
  jest.spyOn(layananBelajar, 'buatKuisSkorRepository').mockResolvedValue({
    simpan: jest.fn(),
    daftar: async () => [],
  } as never);
  jest.spyOn(layananBelajar, 'buatLencanaRepository').mockResolvedValue({
    daftar: async () => [],
    simpan: jest.fn(),
  } as never);
}

async function jawabBenarLaluCek() {
  fireEvent.press(screen.getByTestId(`pg-opsi-${IDX_BENAR}`));
  // Pelajaran T-502: tunggu re-render (pilihan terpilih) sebelum Cek —
  // pembaruan state dari fireEvent tidak bisa diobservasi sinkron.
  await waitFor(() =>
    expect(
      (
        screen.getByTestId(
          `pg-opsi-${IDX_BENAR}`,
        ).props as Record<string, unknown>
      ).accessibilityState,
    ).toEqual({ selected: true, disabled: false }),
  );
  fireEvent.press(screen.getByText(KUIS_CEK));
}

beforeEach(() => {
  jest.restoreAllMocks();
});

describe('B19: cek-paham bisa dicek', () => {
  it('catat menolak ⇒ umpan balik benar tetap tampil + terkunci', async () => {
    const mockCatat = jest.fn(async () => {
      throw new Error('db rusak');
    });
    pasangRepoPalsu({ catat: mockCatat });
    await render(<CekPaham soalId={SOAL_PG.id} pengguna={penggunaU1()} />);
    await jawabBenarLaluCek();
    await waitFor(() => expect(screen.getByText(KUIS_BENAR)).toBeTruthy());
    expect(screen.queryByText(KUIS_CEK)).toBeNull();
  });

  it('pernahBenar menggantung ⇒ umpan balik tetap tampil', async () => {
    pasangRepoPalsu({
      pernahBenar: jest.fn(() => new Promise<never>(() => {})),
    });
    await render(<CekPaham soalId={SOAL_PG.id} pengguna={penggunaU1()} />);
    await jawabBenarLaluCek();
    await waitFor(() => expect(screen.getByText(KUIS_BENAR)).toBeTruthy());
    expect(screen.queryByText(KUIS_CEK)).toBeNull();
  });

  it('factory repo menggantung ⇒ umpan balik tetap tampil (tidak menunggu DB)', async () => {
    pasangRepoPalsu();
    jest
      .spyOn(layananBelajar, 'buatMasteryRepository')
      .mockImplementation(() => new Promise<never>(() => {}));
    await render(<CekPaham soalId={SOAL_PG.id} pengguna={penggunaU1()} />);
    await jawabBenarLaluCek();
    await waitFor(() => expect(screen.getByText(KUIS_BENAR)).toBeTruthy(), {
      timeout: 2000,
    });
    expect(screen.queryByText(KUIS_CEK)).toBeNull();
  });

  it('semua repo menolak ⇒ umpan balik tetap tampil + warn [cek-paham]', async () => {
    const spyPeringat = jest
      .spyOn(console, 'warn')
      .mockImplementation(() => {});
    const gagal = new Error('db rusak');
    jest
      .spyOn(layananBelajar, 'buatMasteryRepository')
      .mockRejectedValue(gagal);
    jest
      .spyOn(layananBelajar, 'buatKuisJawabanRepository')
      .mockRejectedValue(gagal);
    jest
      .spyOn(layananBelajar, 'buatGamifikasiRepository')
      .mockRejectedValue(gagal);
    jest
      .spyOn(layananBelajar, 'buatProgresBacaRepository')
      .mockRejectedValue(gagal);
    jest
      .spyOn(layananBelajar, 'buatKuisSkorRepository')
      .mockRejectedValue(gagal);
    jest
      .spyOn(layananBelajar, 'buatLencanaRepository')
      .mockRejectedValue(gagal);
    await render(<CekPaham soalId={SOAL_PG.id} pengguna={penggunaU1()} />);
    await jawabBenarLaluCek();
    await waitFor(() => expect(screen.getByText(KUIS_BENAR)).toBeTruthy());
    await waitFor(() =>
      expect(spyPeringat).toHaveBeenCalledWith(
        expect.stringContaining('[cek-paham]'),
      ),
    );
    spyPeringat.mockRestore();
  });

  it('Cek tanpa jawaban ⇒ pesan terlihat + tetap belum terkunci', async () => {
    pasangRepoPalsu();
    await render(<CekPaham soalId={SOAL_PG.id} pengguna={penggunaU1()} />);
    fireEvent.press(screen.getByText(KUIS_CEK));
    await waitFor(() =>
      expect(screen.getByText(KUIS_PILIH_JAWABAN_DULU)).toBeTruthy(),
    );
    expect(screen.queryByText(KUIS_BENAR)).toBeNull();
    expect(screen.getByText(KUIS_CEK)).toBeTruthy();
  });

  it('layanan jawaban menggantung ⇒ umpan balik tetap tampil + simpan dibatalkan sesudah anggaran (R3-11)', async () => {
    pasangRepoPalsu();
    jest
      .spyOn(layananBelajar, 'prosesJawabanKuis')
      .mockImplementation(() => new Promise<never>(() => {}));
    const spyPeringat = jest
      .spyOn(console, 'warn')
      .mockImplementation(() => {});
    await render(<CekPaham soalId={SOAL_PG.id} pengguna={penggunaU1()} />);
    await jawabBenarLaluCek();
    await waitFor(() => expect(screen.getByText(KUIS_BENAR)).toBeTruthy());
    // Anggaran tes 50 mdtk: simpan latar dibatalkan, warn tercatat —
    // tanpa anggaran luar, janji menggantung selamanya dan warn ini
    // tidak pernah muncul (simpan menahan antrean ber menit-menit).
    await waitFor(
      () =>
        expect(spyPeringat).toHaveBeenCalledWith(
          expect.stringContaining('[cek-paham]'),
        ),
      { timeout: 2000 },
    );
    spyPeringat.mockRestore();
  });
});

/** XP optimis (R3-24): simpan menggantung selamanya ⇒ +10 XP langsung
    tampil, tanpa menunggu kaskade latar. */
describe('XP optimis (R3-24)', () => {
  beforeEach(() => {
    batalkanCacheBelajar();
  });

  it('simpan menggantung selamanya ⇒ +10 XP langsung tampil', async () => {
    pasangRepoPalsu();
    // Slot gamifikasi + riwayat dimuat (gerbang) — bump butuh keduanya.
    cachePengguna.set('u1', {
      gamifikasi: {
        userId: 'u1',
        xp: 0,
        streak: 0,
        streakTerpanjang: 0,
        hariAktifTerakhir: null,
        pembekuanMinggu: null,
      },
      jawabanLalu: [],
    });
    jest
      .spyOn(layananBelajar, 'prosesJawabanKuis')
      .mockImplementation(() => new Promise<never>(() => {}));
    await render(<CekPaham soalId={SOAL_PG.id} pengguna={penggunaU1()} />);
    await jawabBenarLaluCek();
    await waitFor(() => expect(screen.getByText(KUIS_BENAR)).toBeTruthy());
    expect(screen.getByText('+10 XP')).toBeTruthy();
    expect(cachePengguna.get('u1')?.gamifikasi?.xp).toBe(10);
  });
});
