// Tes AuthService (T-202). Jest — SecureStore + expo-crypto di-mock pola
// DEC-40 (factory __esModule, jest.fn() DI DALAM factory); repository,
// penyimpanan sesi, dan penyimpanan kunci palsu (in-memory) diinjeksikan.
// Urutan: import dulu, jest.mock sesudahnya (Jest menaikkan mock secara
// otomatis — lihat pola T-111); import di bawah mock memicu peringatan
// lint import/first.
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { AuthService, type PenyimpananKunci, type PenyimpananSesi } from '../../services/auth';
import {
  AUTH_ADMIN_SUDAH_ADA,
  AUTH_EMAIL_SUDAH_ADA,
  AUTH_GAGAL,
  AUTH_TERKUNCI,
} from '../../content/strings';
import type { Pengguna, UserRepository } from '../../data/repositories/user';
import { useSesi } from '../../store/sesi';

// Tiap tes menjalankan beberapa PBKDF2 100.000 iterasi; di bawah beban
// full-suite (3 worker berbagi 1,5 CPU) satu tes bisa melewati batas
// default Jest 5 detik — terbukti flaky (gagal timeout di full-suite,
// lolos saat dijalankan sendiri). Naikkan batas file ini, bukan iterasi
// (iterasi 100.000 adalah spek PRD §6.4).
jest.setTimeout(30000);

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

describe('AuthService', () => {
  beforeEach(() => {
    useSesi.setState({ pengguna: null, tamu: false });
  });

  it('daftar menyimpan hash (bukan plaintext) + salt unik per pengguna', async () => {
    const repo = buatRepoPalsu();
    const auth = new AuthService(repo, buatSesiPalsu(), buatKunciPalsu());
    const a = await auth.daftar('Alvin', 'a@contoh.id', 'Rahasia123');
    const b = await auth.daftar('Budi', 'b@contoh.id', 'Rahasia123');
    expect(a.role).toBe('user');
    expect(repo.semua.get(a.id)?.passwordHash).not.toContain('Rahasia123');
    expect(a.salt).not.toBe(b.salt);
    expect(a.passwordHash).not.toBe(b.passwordHash);
  });

  it('daftar email ganda ditolak', async () => {
    const auth = new AuthService(buatRepoPalsu(), buatSesiPalsu(), buatKunciPalsu());
    await auth.daftar('Alvin', 'a@contoh.id', 'Rahasia123');
    await expect(auth.daftar('Alvin', 'a@contoh.id', 'Rahasia123')).rejects.toThrow(
      AUTH_EMAIL_SUDAH_ADA,
    );
  });

  it('login benar menulis sesi ~30 hari + sesiAktif mengembalikannya', async () => {
    const repo = buatRepoPalsu();
    const sesi = buatSesiPalsu();
    const auth = new AuthService(repo, sesi, buatKunciPalsu());
    await auth.daftar('Alvin', 'a@contoh.id', 'Rahasia123');
    await auth.logout();
    const pengguna = await auth.login('a@contoh.id', 'Rahasia123');
    expect(pengguna.email).toBe('a@contoh.id');
    const mentah = await sesi.baca();
    expect(mentah).not.toBeNull();
    const { userId, expiresAt } = JSON.parse(mentah as string) as {
      userId: string;
      expiresAt: string;
    };
    expect(userId).toBe(pengguna.id);
    const sisaHari = (Date.parse(expiresAt) - Date.now()) / (24 * 60 * 60 * 1000);
    expect(sisaHari).toBeGreaterThan(29);
    expect(sisaHari).toBeLessThan(31);
    expect((await repo.cariBerdasarkanId(pengguna.id))?.lastLoginAt).not.toBeNull();
    const authBaru = new AuthService(repo, sesi, buatKunciPalsu());
    expect((await authBaru.sesiAktif())?.id).toBe(pengguna.id);
  });

  it('sesi kedaluwarsa dianggap tidak ada + kunci basi dihapus', async () => {
    const repo = buatRepoPalsu();
    const sesi = buatSesiPalsu();
    const auth = new AuthService(repo, sesi, buatKunciPalsu());
    const pengguna = await auth.daftar('Alvin', 'a@contoh.id', 'Rahasia123');
    await sesi.simpan(
      JSON.stringify({ userId: pengguna.id, expiresAt: new Date(Date.now() - 1000).toISOString() }),
    );
    expect(await auth.sesiAktif()).toBeNull();
    expect(await sesi.baca()).toBeNull();
  });

  it('5 gagal ⇒ ke-6 (sandi benar) terkunci; setelah kunci lewat, login berhasil', async () => {
    const repo = buatRepoPalsu();
    const sesi = buatSesiPalsu();
    const kunci = buatKunciPalsu();
    const auth = new AuthService(repo, sesi, kunci);
    await auth.daftar('Alvin', 'a@contoh.id', 'Rahasia123');
    await auth.logout();
    for (let i = 0; i < 5; i += 1) {
      await expect(auth.login('a@contoh.id', 'Salah1234')).rejects.toThrow(AUTH_GAGAL);
    }
    await expect(auth.login('a@contoh.id', 'Rahasia123')).rejects.toThrow(AUTH_TERKUNCI);
    expect(await auth.sisaDetikKunci('a@contoh.id')).toBeGreaterThan(0);
    // Lewatkan kunci secara manual (tanpa menunggu 30 detik).
    await kunci.tulisKunci('a@contoh.id', new Date(Date.now() - 1000).toISOString());
    expect((await auth.login('a@contoh.id', 'Rahasia123')).email).toBe('a@contoh.id');
  });

  it('email tak dikenal memberi pesan generik SAMA dengan sandi salah', async () => {
    const auth = new AuthService(buatRepoPalsu(), buatSesiPalsu(), buatKunciPalsu());
    await auth.daftar('Alvin', 'a@contoh.id', 'Rahasia123');
    let pesanTakDikenal = '';
    let pesanSalah = '';
    try {
      await auth.login('tidak@ada.id', 'Rahasia123');
    } catch (e) {
      pesanTakDikenal = (e as Error).message;
    }
    try {
      await auth.login('a@contoh.id', 'Salah1234');
    } catch (e) {
      pesanSalah = (e as Error).message;
    }
    expect(pesanTakDikenal).toBe(AUTH_GAGAL);
    expect(pesanSalah).toBe(AUTH_GAGAL);
    expect(pesanTakDikenal).toBe(pesanSalah);
  });

  it('pengguna nonaktif tidak bisa login', async () => {
    const repo = buatRepoPalsu();
    const auth = new AuthService(repo, buatSesiPalsu(), buatKunciPalsu());
    const pengguna = await auth.daftar('Alvin', 'a@contoh.id', 'Rahasia123');
    await repo.nonaktifkan(pengguna.id, true);
    await expect(auth.login('a@contoh.id', 'Rahasia123')).rejects.toThrow(AUTH_GAGAL);
  });

  it('logout menghapus sesi + membersihkan store', async () => {
    const sesi = buatSesiPalsu();
    const auth = new AuthService(buatRepoPalsu(), sesi, buatKunciPalsu());
    await auth.daftar('Alvin', 'a@contoh.id', 'Rahasia123');
    expect(useSesi.getState().pengguna?.email).toBe('a@contoh.id');
    await auth.logout();
    expect(await sesi.baca()).toBeNull();
    expect(useSesi.getState().pengguna).toBeNull();
    expect(useSesi.getState().tamu).toBe(false);
  });

  it('setupAdmin hanya saat users kosong + hasilnya admin yang langsung masuk', async () => {
    const repo = buatRepoPalsu();
    const sesi = buatSesiPalsu();
    const auth = new AuthService(repo, sesi, buatKunciPalsu());
    const admin = await auth.setupAdmin('Admin', 'admin@contoh.id', 'Rahasia123');
    expect(admin.role).toBe('admin');
    expect((await sesi.baca()) ?? '').toContain(admin.id);
    await expect(auth.setupAdmin('Admin2', 'a2@contoh.id', 'Rahasia123')).rejects.toThrow(
      AUTH_ADMIN_SUDAH_ADA,
    );
  });

  it('masukTamu hanya menyalakan flag memori, tanpa sesi tersimpan', async () => {
    const sesi = buatSesiPalsu();
    const auth = new AuthService(buatRepoPalsu(), sesi, buatKunciPalsu());
    auth.masukTamu();
    expect(useSesi.getState().tamu).toBe(true);
    expect(useSesi.getState().pengguna).toBeNull();
    expect(await sesi.baca()).toBeNull();
  });
});

describe('AuthService login berprogres (B14)', () => {
  it('login meneruskan onKemajuan: dipanggil naik, berakhir 1', async () => {
    const repo = buatRepoPalsu();
    const auth = new AuthService(repo, buatSesiPalsu(), buatKunciPalsu());
    await auth.daftar('Alvin', 'a@contoh.id', 'Rahasia123');
    await auth.logout();
    const nilai: number[] = [];
    await auth.login('a@contoh.id', 'Rahasia123', (p) => {
      nilai.push(p);
    });
    expect(nilai.length).toBeGreaterThan(0);
    expect(nilai[nilai.length - 1]).toBe(1);
  });
});
