// Tes layanan admin (T-207): penjaga admin terakhir. Vitest, logika murni
// atas repo palsu in-memory (tanpa expo).
import { describe, expect, it } from 'vitest';
import {
  daftarPengguna,
  hapusPengguna,
  nonaktifkanPengguna,
  ubahRolePengguna,
} from '../admin';
import { ADMIN_TERAKHIR } from '../../content/strings';
import type { Pengguna, UserRepository } from '../../data/repositories/user';

function buatRepoPalsu(): UserRepository & { semua: Map<string, Pengguna> } {
  const semua = new Map<string, Pengguna>();
  const tambah = (id: string, email: string, role: Pengguna['role']) => {
    semua.set(id, {
      id,
      nama: `Pengguna ${id}`,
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
  tambah('a1', 'admin1@contoh.id', 'admin');
  tambah('a2', 'admin2@contoh.id', 'admin');
  tambah('u1', 'user@contoh.id', 'user');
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

describe('layanan admin (T-207)', () => {
  it('daftarPengguna mengembalikan semua pengguna', async () => {
    const repo = buatRepoPalsu();
    const daftar = await daftarPengguna(repo);
    expect(daftar).toHaveLength(3);
    expect(daftar.map((p) => p.id)).toEqual(['a1', 'a2', 'u1']);
  });

  it('turunkan role admin A berhasil bila masih ada admin lain', async () => {
    const repo = buatRepoPalsu();
    await ubahRolePengguna(repo, 'a1', 'user');
    expect((await repo.cariBerdasarkanId('a1'))?.role).toBe('user');
    expect((await repo.cariBerdasarkanId('a2'))?.role).toBe('admin');
  });

  it('turunkan admin TERAKHIR ⇒ throw ADMIN_TERAKHIR', async () => {
    const repo = buatRepoPalsu();
    await ubahRolePengguna(repo, 'a1', 'user');
    await expect(ubahRolePengguna(repo, 'a2', 'user')).rejects.toThrow(ADMIN_TERAKHIR);
    expect((await repo.cariBerdasarkanId('a2'))?.role).toBe('admin');
  });

  it('hapus admin terakhir ⇒ throw; hapus user biasa ⇒ berhasil', async () => {
    const repo = buatRepoPalsu();
    await ubahRolePengguna(repo, 'a1', 'user');
    await expect(hapusPengguna(repo, 'a2')).rejects.toThrow(ADMIN_TERAKHIR);
    expect(await repo.hitung()).toBe(3);
    await hapusPengguna(repo, 'u1');
    expect(await repo.hitung()).toBe(2);
    expect(await repo.cariBerdasarkanId('u1')).toBeNull();
  });

  it('nonaktifkan user ⇒ flag tersimpan; nonaktifkan admin terakhir ⇒ throw', async () => {
    const repo = buatRepoPalsu();
    await nonaktifkanPengguna(repo, 'u1', true);
    expect((await repo.cariBerdasarkanId('u1'))?.disabled).toBe(true);
    await nonaktifkanPengguna(repo, 'u1', false);
    expect((await repo.cariBerdasarkanId('u1'))?.disabled).toBe(false);
    await ubahRolePengguna(repo, 'a1', 'user');
    await expect(nonaktifkanPengguna(repo, 'a2', true)).rejects.toThrow(ADMIN_TERAKHIR);
    expect((await repo.cariBerdasarkanId('a2'))?.disabled).toBe(false);
  });

  it('ubah role user ⇒ pakar berhasil; naikkan ke admin berhasil', async () => {
    const repo = buatRepoPalsu();
    await ubahRolePengguna(repo, 'u1', 'pakar');
    expect((await repo.cariBerdasarkanId('u1'))?.role).toBe('pakar');
    await ubahRolePengguna(repo, 'u1', 'admin');
    expect((await repo.cariBerdasarkanId('u1'))?.role).toBe('admin');
  });
});
