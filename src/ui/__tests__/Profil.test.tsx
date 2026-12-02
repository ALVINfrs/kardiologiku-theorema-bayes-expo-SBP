// Tes Profil (T-206). Jest + RNTL; buatAuthService di-spyOn (pola T-109);
// tes service memakai AuthService asli + repo/sesi/kunci palsu (pola T-202).
// Urutan: import dulu, jest.mock sesudahnya (pola T-111).
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Profil } from '../components/Profil';
import * as auth from '../../services/auth';
import { AuthService, type PenyimpananKunci, type PenyimpananSesi } from '../../services/auth';
import {
  AUTH_DAFTAR_TOMBOL,
  AUTH_GAGAL,
  AUTH_KONFIRMASI_BEDA,
  AUTH_SANDI_LAMA_SALAH,
  AUTH_SANDI_PENDEK,
  PENGATURAN_JUDUL,
  PROFIL_GANTI_SANDI,
  PROFIL_HAPUS_AKUN,
  PROFIL_HAPUS_ISI,
  PROFIL_HAPUS_JUDUL,
  PROFIL_KELOLA_PENGGUNA,
  PROFIL_KELUAR,
  PROFIL_MODE_PAKAR,
  PROFIL_PERAN_ADMIN,
  PROFIL_PERAN_PAKAR,
  PROFIL_PERAN_USER,
  PROFIL_SANDI_BERHASIL,
  PROFIL_TAMU,
  RIWAYAT_JUDUL,
  TENTANG_JUDUL,
} from '../../content/strings';
import type { Pengguna, UserRepository } from '../../data/repositories/user';
import { useSesi } from '../../store/sesi';

// Tes service menjalankan beberapa PBKDF2 100.000 iterasi — naikkan batas
// file ini, bukan iterasi (iterasi 100.000 adalah spek PRD §6.4).
jest.setTimeout(30000);

const mockReplace = jest.fn();
const mockDorong = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockReplace, push: mockDorong, back: jest.fn() }),
  Redirect: () => null,
}));

jest.mock('expo-secure-store', () => ({
  __esModule: true,
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

jest.mock('expo-crypto', () => {
  let hitung = 0;
  return {
    __esModule: true,
    getRandomBytes: jest.fn((n: number) => {
      hitung += 1;
      return new Uint8Array(n).fill(hitung);
    }),
  };
});

function buatRepoPalsu(): UserRepository & { semua: Map<string, Pengguna> } {
  const semua = new Map<string, Pengguna>();
  return {
    semua,
    async buat(input) {
      semua.set(input.id, {
        ...input,
        createdAt: new Date().toISOString(),
        lastLoginAt: null,
        disabled: false,
      });
    },
    async cariBerdasarkanEmail(email) {
      return [...semua.values()].find((p) => p.email === email) ?? null;
    },
    async cariBerdasarkanId(id) {
      return semua.get(id) ?? null;
    },
    async ubahRole(id, role) {
      const p = semua.get(id);
      if (p) semua.set(id, { ...p, role });
    },
    async nonaktifkan(id, nonaktif) {
      const p = semua.get(id);
      if (p) semua.set(id, { ...p, disabled: nonaktif });
    },
    async hitung() {
      return semua.size;
    },
    async hapus(id) {
      semua.delete(id);
    },
    async perbaruiLoginTerakhir(id) {
      const p = semua.get(id);
      if (p) semua.set(id, { ...p, lastLoginAt: new Date().toISOString() });
    },
    async perbaruiSandi(id, hash, salt, kdf) {
      const p = semua.get(id);
      if (p) semua.set(id, { ...p, passwordHash: hash, salt, kdf });
    },
    async daftarSemua() {
      return [...semua.values()];
    },
  };
}

function buatSesiPalsu(): PenyimpananSesi & { isi: Map<string, string> } {
  const isi = new Map<string, string>();
  return {
    isi,
    async baca() {
      return isi.get('sesi') ?? null;
    },
    async simpan(v) {
      isi.set('sesi', v);
    },
    async hapus() {
      isi.delete('sesi');
    },
  };
}

function buatKunciPalsu(): PenyimpananKunci & { isi: Map<string, string> } {
  const isi = new Map<string, string>();
  return {
    isi,
    async bacaKunci(email) {
      return isi.get(email) ?? null;
    },
    async tulisKunci(email, hingga) {
      isi.set(email, hingga);
    },
    async hapusKunci(email) {
      isi.delete(email);
    },
  };
}

function penggunaSesi(role: 'user' | 'pakar' | 'admin'): Pengguna {
  return {
    id: 'u1',
    nama: 'Alvin',
    email: 'a@contoh.id',
    passwordHash: 'hash',
    salt: 'salt',
    kdf: 'pbkdf2-sha256:100000:32',
    role,
    createdAt: new Date().toISOString(),
    lastLoginAt: null,
    disabled: false,
  };
}

function layananPalsu() {
  return {
    gantiSandi: jest.fn(async (_lama: string, _baru: string) => undefined),
    hapusAkun: jest.fn(async () => undefined),
    logout: jest.fn(async () => undefined),
  };
}

async function isiFormGantiSandi(lama: string, baru: string, konfirmasi: string) {
  fireEvent.changeText(await screen.findByLabelText('profil-sandi-lama'), lama);
  fireEvent.changeText(await screen.findByLabelText('profil-sandi-baru'), baru);
  fireEvent.changeText(await screen.findByLabelText('profil-sandi-konfirmasi'), konfirmasi);
  fireEvent.press(await screen.findByText(PROFIL_GANTI_SANDI));
}

describe('Profil (T-206)', () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockDorong.mockClear();
    jest.restoreAllMocks();
    useSesi.setState({ pengguna: null, tamu: false });
  });

  it('menampilkan nama + email + peran', async () => {
    useSesi.setState({ pengguna: penggunaSesi('user'), tamu: false });
    jest.spyOn(auth, 'buatAuthService').mockResolvedValue(layananPalsu() as never);
    await render(<Profil />);
    expect(await screen.findByText('Alvin')).toBeTruthy();
    expect(await screen.findByText('a@contoh.id')).toBeTruthy();
    expect(await screen.findByText(PROFIL_PERAN_USER)).toBeTruthy();
  });

  it('ganti sandi: sandi lama salah ⇒ galat tampil, service dipanggil', async () => {
    useSesi.setState({ pengguna: penggunaSesi('user'), tamu: false });
    const layanan = layananPalsu();
    layanan.gantiSandi.mockRejectedValue(new Error(AUTH_SANDI_LAMA_SALAH));
    jest.spyOn(auth, 'buatAuthService').mockResolvedValue(layanan as never);
    await render(<Profil />);
    await isiFormGantiSandi('Salah1234', 'Baru12345', 'Baru12345');
    expect(await screen.findByText(AUTH_SANDI_LAMA_SALAH)).toBeTruthy();
    expect(layanan.gantiSandi).toHaveBeenCalledWith('Salah1234', 'Baru12345');
  });

  it('ganti sandi: berhasil ⇒ pesan sukses', async () => {
    useSesi.setState({ pengguna: penggunaSesi('user'), tamu: false });
    const layanan = layananPalsu();
    jest.spyOn(auth, 'buatAuthService').mockResolvedValue(layanan as never);
    await render(<Profil />);
    await isiFormGantiSandi('Lama12345', 'Baru12345', 'Baru12345');
    expect(await screen.findByText(PROFIL_SANDI_BERHASIL)).toBeTruthy();
  });

  it('ganti sandi: sandi baru < 8 / konfirmasi beda ⇒ galat inline, service TIDAK dipanggil', async () => {
    useSesi.setState({ pengguna: penggunaSesi('user'), tamu: false });
    const layanan = layananPalsu();
    jest.spyOn(auth, 'buatAuthService').mockResolvedValue(layanan as never);
    await render(<Profil />);
    await isiFormGantiSandi('Lama12345', 'pendek', 'pendek');
    expect(await screen.findByText(AUTH_SANDI_PENDEK)).toBeTruthy();
    expect(layanan.gantiSandi).not.toHaveBeenCalled();
    await isiFormGantiSandi('Lama12345', 'Baru12345', 'Beda12345');
    expect(await screen.findByText(AUTH_KONFIRMASI_BEDA)).toBeTruthy();
    expect(layanan.gantiSandi).not.toHaveBeenCalled();
  });

  it('hapus akun: dialog konfirmasi ⇒ hapusAkun + navigasi login', async () => {
    useSesi.setState({ pengguna: penggunaSesi('user'), tamu: false });
    const layanan = layananPalsu();
    jest.spyOn(auth, 'buatAuthService').mockResolvedValue(layanan as never);
    await render(<Profil />);
    fireEvent.press(await screen.findByText(PROFIL_HAPUS_AKUN));
    expect(await screen.findByText(PROFIL_HAPUS_JUDUL)).toBeTruthy();
    expect(await screen.findByText(PROFIL_HAPUS_ISI)).toBeTruthy();
    fireEvent.press(await screen.findByText('Ya, lanjutkan'));
    await waitFor(() => expect(layanan.hapusAkun).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/(auth)/login'));
  });

  it('hapus akun: batal ⇒ hapusAkun TIDAK dipanggil', async () => {
    useSesi.setState({ pengguna: penggunaSesi('user'), tamu: false });
    const layanan = layananPalsu();
    jest.spyOn(auth, 'buatAuthService').mockResolvedValue(layanan as never);
    await render(<Profil />);
    fireEvent.press(await screen.findByText(PROFIL_HAPUS_AKUN));
    fireEvent.press(await screen.findByText('Batal'));
    await waitFor(() =>
      expect(screen.queryByText(PROFIL_HAPUS_JUDUL)).toBeNull(),
    );
    expect(layanan.hapusAkun).not.toHaveBeenCalled();
  });

  it('Keluar ⇒ logout + navigasi login', async () => {
    useSesi.setState({ pengguna: penggunaSesi('user'), tamu: false });
    const layanan = layananPalsu();
    jest.spyOn(auth, 'buatAuthService').mockResolvedValue(layanan as never);
    await render(<Profil />);
    fireEvent.press(await screen.findByText(PROFIL_KELUAR));
    await waitFor(() => expect(layanan.logout).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/(auth)/login'));
  });

  it('pintasan Riwayat/Pengaturan/Tentang ada; ketuk Riwayat ⇒ push /riwayat', async () => {
    useSesi.setState({ pengguna: penggunaSesi('user'), tamu: false });
    jest.spyOn(auth, 'buatAuthService').mockResolvedValue(layananPalsu() as never);
    await render(<Profil />);
    expect(await screen.findByText(RIWAYAT_JUDUL)).toBeTruthy();
    expect(await screen.findByText(PENGATURAN_JUDUL)).toBeTruthy();
    expect(await screen.findByText(TENTANG_JUDUL)).toBeTruthy();
    fireEvent.press(await screen.findByText(RIWAYAT_JUDUL));
    expect(mockDorong).toHaveBeenCalledWith('/riwayat');
  });

  it('tautan Mode Pakar hanya pakar/admin; Kelola Pengguna hanya admin', async () => {
    useSesi.setState({ pengguna: penggunaSesi('user'), tamu: false });
    jest.spyOn(auth, 'buatAuthService').mockResolvedValue(layananPalsu() as never);
    await render(<Profil />);
    expect(screen.queryByText(PROFIL_MODE_PAKAR)).toBeNull();
    expect(screen.queryByText(PROFIL_KELOLA_PENGGUNA)).toBeNull();

    // Peran berubah di store ⇒ komponen me-render ulang (tanpa render baru).
    useSesi.setState({ pengguna: penggunaSesi('pakar'), tamu: false });
    expect(await screen.findByText(PROFIL_MODE_PAKAR)).toBeTruthy();
    expect(await screen.findByText(PROFIL_PERAN_PAKAR)).toBeTruthy();
    expect(screen.queryByText(PROFIL_KELOLA_PENGGUNA)).toBeNull();

    useSesi.setState({ pengguna: penggunaSesi('admin'), tamu: false });
    expect(await screen.findByText(PROFIL_MODE_PAKAR)).toBeTruthy();
    expect(await screen.findByText(PROFIL_KELOLA_PENGGUNA)).toBeTruthy();
    expect(await screen.findByText(PROFIL_PERAN_ADMIN)).toBeTruthy();
    fireEvent.press(await screen.findByText(PROFIL_KELOLA_PENGGUNA));
    expect(mockDorong).toHaveBeenCalledWith('/admin/pengguna');
  });

  it('tamu: CTA Daftar tampil; ganti sandi + hapus akun TIDAK tampil', async () => {
    useSesi.setState({ pengguna: null, tamu: true });
    jest.spyOn(auth, 'buatAuthService').mockResolvedValue(layananPalsu() as never);
    await render(<Profil />);
    expect(await screen.findByText(PROFIL_TAMU)).toBeTruthy();
    expect(await screen.findByText(AUTH_DAFTAR_TOMBOL)).toBeTruthy();
    expect(screen.queryByText(PROFIL_GANTI_SANDI)).toBeNull();
    expect(screen.queryByText(PROFIL_HAPUS_AKUN)).toBeNull();
    expect(screen.queryByText(PROFIL_KELUAR)).toBeNull();
  });

  it('service: gantiSandi sandi lama salah ⇒ galat, login sandi lama tetap bisa', async () => {
    const layanan = new AuthService(buatRepoPalsu(), buatSesiPalsu(), buatKunciPalsu());
    await layanan.daftar('Alvin', 'a@contoh.id', 'Rahasia123');
    await expect(layanan.gantiSandi('Salah1234', 'Baru12345')).rejects.toThrow(
      AUTH_SANDI_LAMA_SALAH,
    );
    expect((await layanan.login('a@contoh.id', 'Rahasia123')).email).toBe('a@contoh.id');
  });

  it('service: gantiSandi sandi lama benar ⇒ login baru bisa, lama tidak bisa', async () => {
    const layanan = new AuthService(buatRepoPalsu(), buatSesiPalsu(), buatKunciPalsu());
    await layanan.daftar('Alvin', 'a@contoh.id', 'Rahasia123');
    await layanan.gantiSandi('Rahasia123', 'Baru12345');
    expect((await layanan.login('a@contoh.id', 'Baru12345')).email).toBe('a@contoh.id');
    await expect(layanan.login('a@contoh.id', 'Rahasia123')).rejects.toThrow(AUTH_GAGAL);
  });

  it('service: hapusAkun ⇒ pengguna hilang + sesi terhapus + useSesi bersih', async () => {
    const repo = buatRepoPalsu();
    const sesi = buatSesiPalsu();
    const layanan = new AuthService(repo, sesi, buatKunciPalsu());
    await layanan.daftar('Alvin', 'a@contoh.id', 'Rahasia123');
    expect(await sesi.baca()).not.toBeNull();
    await layanan.hapusAkun();
    expect(await repo.hitung()).toBe(0);
    expect(await sesi.baca()).toBeNull();
    expect(useSesi.getState().pengguna).toBeNull();
  });

  it('service: gantiSandi/hapusAkun tanpa sesi ⇒ galat generik', async () => {
    const layanan = new AuthService(buatRepoPalsu(), buatSesiPalsu(), buatKunciPalsu());
    await expect(layanan.gantiSandi('a', 'b')).rejects.toThrow(AUTH_GAGAL);
    await expect(layanan.hapusAkun()).rejects.toThrow(AUTH_GAGAL);
  });
});

describe('Profil (B20)', () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockDorong.mockClear();
    jest.restoreAllMocks();
    useSesi.setState({ pengguna: null, tamu: false });
  });

  it('ganti sandi: layanan lambat ⇒ tombol sibuk seketika', async () => {
    useSesi.setState({ pengguna: penggunaSesi('user'), tamu: false });
    const layanan = layananPalsu();
    layanan.gantiSandi.mockImplementation(() => new Promise<never>(() => {}));
    jest.spyOn(auth, 'buatAuthService').mockResolvedValue(layanan as never);
    await render(<Profil />);
    await isiFormGantiSandi('Lama12345', 'Baru12345', 'Baru12345');
    await waitFor(() =>
      expect(
        screen.getByLabelText(PROFIL_GANTI_SANDI).props.accessibilityState,
      ).toMatchObject({ busy: true }),
    );
  });
});
