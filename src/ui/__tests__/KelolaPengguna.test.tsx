// Tes KelolaPengguna (T-207). Jest + RNTL; buatUserRepository di-spyOn
// (pola T-109) mengembalikan repo palsu — fungsi admin ASLI berjalan di
// atasnya (penjaga admin terakhir ikut teruji di level komponen).
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { KelolaPengguna } from '../components/KelolaPengguna';
import * as layananAdmin from '../../services/admin';
import {
  ADMIN_AKTIFKAN,
  ADMIN_HAPUS,
  ADMIN_HAPUS_ISI,
  ADMIN_HAPUS_JUDUL,
  ADMIN_JUDUL,
  ADMIN_KOSONG,
  ADMIN_NONAKTIF,
  ADMIN_NONAKTIFKAN,
  ADMIN_TERAKHIR,
  PROFIL_PERAN_ADMIN,
  PROFIL_PERAN_PAKAR,
  PROFIL_PERAN_USER,
} from '../../content/strings';
import type { Pengguna } from '../../data/repositories/user';
import type { Role } from '../../engine/types';

function buatRepoPalsu() {
  const semua = new Map<string, Pengguna>();
  const tambah = (id: string, nama: string, email: string, role: Role) => {
    semua.set(id, {
      id,
      nama,
      email,
      passwordHash: 'hash',
      salt: 'salt',
      kdf: 'pbkdf2-sha256:100000:32',
      role,
      createdAt: new Date().toISOString(),
      lastLoginAt: null,
      disabled: false,
    });
  };
  tambah('a1', 'Admin Satu', 'admin1@contoh.id', 'admin');
  tambah('a2', 'Admin Dua', 'admin2@contoh.id', 'admin');
  tambah('u1', 'User Biasa', 'user@contoh.id', 'user');
  return {
    semua,
    daftarSemua: jest.fn(async () => [...semua.values()]),
    ubahRole: jest.fn(async (id: string, role: Role) => {
      const p = semua.get(id);
      if (p) semua.set(id, { ...p, role });
    }),
    nonaktifkan: jest.fn(async (id: string, nonaktif: boolean) => {
      const p = semua.get(id);
      if (p) semua.set(id, { ...p, disabled: nonaktif });
    }),
    hapus: jest.fn(async (id: string) => {
      semua.delete(id);
    }),
  };
}

describe('KelolaPengguna (T-207)', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
  });

  async function renderDenganRepo() {
    const repo = buatRepoPalsu();
    jest.spyOn(layananAdmin, 'buatUserRepository').mockResolvedValue(repo as never);
    await render(<KelolaPengguna />);
    expect(await screen.findByText(ADMIN_JUDUL)).toBeTruthy();
    return repo;
  }

  it('daftar merender 3 pengguna (nama + email + role)', async () => {
    await renderDenganRepo();
    expect(await screen.findByText('Admin Satu')).toBeTruthy();
    expect(await screen.findByText('admin1@contoh.id')).toBeTruthy();
    expect(await screen.findByText('Admin Dua')).toBeTruthy();
    expect(await screen.findByText('User Biasa')).toBeTruthy();
    expect(await screen.findByText('user@contoh.id')).toBeTruthy();
    // Peran saat ini per baris (via testID — label peran juga muncul di
    // tombol ubah-peran, jadi hitung teks mentah akan ganda).
    expect((await screen.findByTestId('peran-saat-ini-a1')).props.children).toBe(
      PROFIL_PERAN_ADMIN,
    );
    expect((await screen.findByTestId('peran-saat-ini-a2')).props.children).toBe(
      PROFIL_PERAN_ADMIN,
    );
    expect((await screen.findByTestId('peran-saat-ini-u1')).props.children).toBe(
      PROFIL_PERAN_USER,
    );
  });

  it('ubah role user ⇒ pakar berhasil', async () => {
    const repo = await renderDenganRepo();
    const baris = screen.getByTestId('pengguna-u1');
    fireEvent.press(within(baris).getByTestId('ubah-peran-u1-pakar'));
    await waitFor(() =>
      expect(within(screen.getByTestId('pengguna-u1')).getByTestId('peran-saat-ini-u1').props.children).toBe(
        PROFIL_PERAN_PAKAR,
      ),
    );
    expect(repo.ubahRole).toHaveBeenCalledWith('u1', 'pakar');
  });

  it('admin TERAKHIR: tombol turunkan/hapus/nonaktifkan nonaktif + keterangan tampil', async () => {
    const repo = await renderDenganRepo();
    // Turunkan a1 dulu ⇒ a2 menjadi satu-satunya admin.
    fireEvent.press(screen.getByTestId('ubah-peran-a1-user'));
    await waitFor(() =>
      expect(screen.getByTestId('peran-saat-ini-a1').props.children).toBe(PROFIL_PERAN_USER),
    );
    const barisA2 = screen.getByTestId('pengguna-a2');
    expect(within(barisA2).getByTestId('ubah-peran-a2-user')).toBeDisabled();
    expect(within(barisA2).getByTestId('ubah-peran-a2-pakar')).toBeDisabled();
    expect(within(barisA2).getByRole('button', { name: ADMIN_HAPUS })).toBeDisabled();
    expect(within(barisA2).getByRole('button', { name: ADMIN_NONAKTIFKAN })).toBeDisabled();
    expect(within(barisA2).getByText(ADMIN_TERAKHIR)).toBeTruthy();
    expect(repo.hapus).not.toHaveBeenCalled();
  });

  it('nonaktifkan user ⇒ badge Nonaktif tampil + tombol jadi Aktifkan', async () => {
    await renderDenganRepo();
    const baris = screen.getByTestId('pengguna-u1');
    fireEvent.press(within(baris).getByRole('button', { name: ADMIN_NONAKTIFKAN }));
    await waitFor(() =>
      expect(
        within(screen.getByTestId('pengguna-u1')).getByText(ADMIN_NONAKTIF),
      ).toBeTruthy(),
    );
    expect(
      within(screen.getByTestId('pengguna-u1')).getByRole('button', { name: ADMIN_AKTIFKAN }),
    ).toBeTruthy();
  });

  it('hapus user ⇒ dialog konfirmasi ⇒ baris hilang', async () => {
    const repo = await renderDenganRepo();
    fireEvent.press(
      within(screen.getByTestId('pengguna-u1')).getByRole('button', { name: ADMIN_HAPUS }),
    );
    expect(await screen.findByText(ADMIN_HAPUS_JUDUL)).toBeTruthy();
    expect(
      await screen.findByText(ADMIN_HAPUS_ISI.replace('{nama}', 'User Biasa')),
    ).toBeTruthy();
    fireEvent.press(await screen.findByText('Ya, lanjutkan'));
    await waitFor(() =>
      expect(screen.queryByTestId('pengguna-u1')).toBeNull(),
    );
    expect(repo.hapus).toHaveBeenCalledWith('u1');
  });

  it('daftar kosong menampilkan pesan kosong', async () => {
    const repo = buatRepoPalsu();
    repo.semua.clear();
    jest.spyOn(layananAdmin, 'buatUserRepository').mockResolvedValue(repo as never);
    await render(<KelolaPengguna />);
    expect(await screen.findByText(ADMIN_KOSONG)).toBeTruthy();
  });
});
