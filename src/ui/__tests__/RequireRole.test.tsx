// T-204: RequireRole + guard rute pakar/admin.
// Jest + RNTL; render async; Redirect expo-router di-mock pola T-107/T-201.
import { render, screen, waitFor } from '@testing-library/react-native';
import { Text } from 'react-native';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import LayarPakar from '../../../app/pakar/index';
import LayarPengguna from '../../../app/admin/pengguna';
import { RequireRole } from '../components/RequireRole';
import * as layananAdmin from '../../services/admin';
import * as layananKb from '../../services/kb';
import * as layananBelajar from '../../services/belajar';
import { ADMIN_JUDUL } from '../../content/strings';
import type { Pengguna } from '../../data/repositories/user';
import type { Role } from '../../engine/types';
import { useSesi } from '../../store/sesi';

const mockRedirect = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: jest.fn(), push: jest.fn() }),
  Redirect: ({ href }: { href: string }) => {
    mockRedirect(href);
    return null;
  },
}));

function penggunaDenganRole(role: Role): Pengguna {
  return {
    id: `u-${role}`,
    nama: role,
    email: `${role}@contoh.id`,
    passwordHash: 'hash',
    salt: 'salt',
    kdf: 'pbkdf2-sha256:100000:32',
    role,
    createdAt: new Date().toISOString(),
    lastLoginAt: null,
    disabled: false,
  };
}

function aturSesi(role: Role | 'tamu' | null) {
  if (role === 'tamu') {
    useSesi.setState({ pengguna: null, tamu: true });
  } else if (role === null) {
    useSesi.setState({ pengguna: null, tamu: false });
  } else {
    useSesi.setState({ pengguna: penggunaDenganRole(role), tamu: false });
  }
}

describe('RequireRole (T-204)', () => {
  beforeEach(() => {
    mockRedirect.mockClear();
    jest.restoreAllMocks();
    useSesi.setState({ pengguna: null, tamu: false });
  });

  it('peran pakar boleh melihat anak pakar', async () => {
    aturSesi('pakar');
    await render(
      <RequireRole peran={['pakar']}>
        <Text>Anak pakar</Text>
      </RequireRole>,
    );
    expect(await screen.findByText('Anak pakar')).toBeTruthy();
    expect(mockRedirect).not.toHaveBeenCalled();
  });

  it('peran admin TIDAK otomatis lolos penjaga pakar saja (allowlist eksplisit)', async () => {
    // RequireRole tidak menyimpulkan hierarki — pemanggil mencantumkan
    // semua peran yang diizinkan (lihat guard pakar: ['pakar', 'admin']).
    aturSesi('admin');
    await render(
      <RequireRole peran={['pakar']}>
        <Text>Anak pakar</Text>
      </RequireRole>,
    );
    await waitFor(() => expect(mockRedirect).toHaveBeenCalledWith('/(tabs)'));
  });

  it("peran ['pakar', 'admin']: keduanya lolos", async () => {
    aturSesi('admin');
    await render(
      <RequireRole peran={['pakar', 'admin']}>
        <Text>Anak pakar</Text>
      </RequireRole>,
    );
    expect(await screen.findByText('Anak pakar')).toBeTruthy();
    expect(mockRedirect).not.toHaveBeenCalled();
  });

  it.each(['tamu', 'user'] as const)(
    'peran %s dialihkan ke /(tabs) dari anak pakar',
    async (role) => {
      aturSesi(role);
      await render(
        <RequireRole peran={['pakar']}>
          <Text>Anak pakar</Text>
        </RequireRole>,
      );
      await waitFor(() => expect(mockRedirect).toHaveBeenCalledWith('/(tabs)'));
      expect(screen.queryByText('Anak pakar')).toBeNull();
    },
  );

  it('tanpa sesi (bukan tamu) diperlakukan sebagai tamu', async () => {
    aturSesi(null);
    await render(
      <RequireRole peran={['user']}>
        <Text>Anak user</Text>
      </RequireRole>,
    );
    await waitFor(() => expect(mockRedirect).toHaveBeenCalledWith('/(tabs)'));
  });

  it('prop ke mengubah tujuan pengalihan', async () => {
    aturSesi('user');
    await render(
      <RequireRole peran={['admin']} ke="/(auth)/login">
        <Text>Anak admin</Text>
      </RequireRole>,
    );
    await waitFor(() => expect(mockRedirect).toHaveBeenCalledWith('/(auth)/login'));
  });

  it('guard pakar: user dialihkan, pakar melihat hub Mode Pakar', async () => {
    // Layar pakar kini layar nyata (T-506), bukan placeholder: pabrik
    // layanan di-spy supaya tes guard tidak membuka DB asli (dynamic
    // import expo-sqlite tidak jalan di Jest — pelajaran T-513).
    jest.spyOn(layananKb, 'muatKb').mockResolvedValue({
      versi: '0.1.0',
      status: 'estimasi',
      catatan: '',
      acuan: {},
      hipotesis: [],
      variabel: [],
    });
    jest.spyOn(layananKb, 'versiKb').mockResolvedValue('0.1.0');
    jest.spyOn(layananKb, 'daftarLog').mockResolvedValue([]);
    jest
      .spyOn(layananBelajar, 'buatArtikelRepository')
      .mockResolvedValue({ daftar: async () => [] } as never);
    jest
      .spyOn(layananBelajar, 'buatSoalRepository')
      .mockResolvedValue({ daftar: async () => [] } as never);
    aturSesi('user');
    await render(<LayarPakar />);
    await waitFor(() => expect(mockRedirect).toHaveBeenCalledWith('/(tabs)'));
    mockRedirect.mockClear();
    aturSesi('pakar');
    await render(<LayarPakar />);
    expect(await screen.findByText('Mode Pakar')).toBeTruthy();
    expect(mockRedirect).not.toHaveBeenCalled();
  });

  it('guard admin: pakar dialihkan, admin melihat layar kelola pengguna', async () => {
    // Layar admin kini layar nyata (T-207), bukan placeholder: repo di-spy
    // supaya tes guard tidak membuka DB asli (dynamic import expo-sqlite
    // tidak jalan di Jest).
    jest
      .spyOn(layananAdmin, 'buatUserRepository')
      .mockResolvedValue({ daftarSemua: async () => [] } as never);
    aturSesi('pakar');
    await render(<LayarPengguna />);
    await waitFor(() => expect(mockRedirect).toHaveBeenCalledWith('/(tabs)'));
    mockRedirect.mockClear();
    aturSesi('admin');
    await render(<LayarPengguna />);
    expect(await screen.findByText(ADMIN_JUDUL)).toBeTruthy();
    expect(mockRedirect).not.toHaveBeenCalled();
  });
});
