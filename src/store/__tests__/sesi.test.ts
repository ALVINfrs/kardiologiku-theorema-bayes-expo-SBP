// Tes store sesi (T-202). Vitest — zustand murni, tanpa React.
import { describe, expect, it } from 'vitest';
import { useSesi } from '../sesi';
import type { Pengguna } from '../../data/repositories/user';

const PENGGUNA: Pengguna = {
  id: 'u1',
  nama: 'Alvin',
  email: 'a@contoh.id',
  passwordHash: 'hash',
  salt: 'salt',
  kdf: 'pbkdf2-sha256:100000:32',
  role: 'user',
  createdAt: '2026-11-25T00:00:00.000Z',
  lastLoginAt: null,
  disabled: false,
};

describe('useSesi', () => {
  it('aturSesi menyimpan pengguna dan mematikan tamu', () => {
    useSesi.getState().aturTamu();
    useSesi.getState().aturSesi(PENGGUNA);
    expect(useSesi.getState().pengguna).toEqual(PENGGUNA);
    expect(useSesi.getState().tamu).toBe(false);
  });

  it('aturTamu mengosongkan pengguna dan menyalakan tamu', () => {
    useSesi.getState().aturSesi(PENGGUNA);
    useSesi.getState().aturTamu();
    expect(useSesi.getState().pengguna).toBeNull();
    expect(useSesi.getState().tamu).toBe(true);
  });

  it('bersihkan mengosongkan keduanya', () => {
    useSesi.getState().aturSesi(PENGGUNA);
    useSesi.getState().bersihkan();
    expect(useSesi.getState().pengguna).toBeNull();
    expect(useSesi.getState().tamu).toBe(false);
  });
});
