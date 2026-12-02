// T-513: jawabSoal — tiap jawaban memperbarui mastery + kuis_jawaban
// (User+), tamu tidak menulis DB. Vitest, adapter node:sqlite +
// repository disuntik (tanpa dapatkanDb). expo-crypto di-mock
// (modul aslinya menarik rantai expo yang butuh __DEV__).
import { describe, expect, it, vi } from 'vitest';
import { SOAL } from '../../content/soal';
import { buatDbMemori } from '../../data/__tests__/bantuanNode';
import { jalankanMigrasi } from '../../data/migrations';
import {
  KuisJawabanRepository,
  MasteryRepository,
} from '../../data/repositories/belajar';
import type { Pengguna } from '../../data/repositories/user';
import { seedBelajarIfNeeded, seedKbIfNeeded, seedKontenIfNeeded, seedTopikIfNeeded } from '../../data/seed';
import { jawabSoal } from '../belajar';

vi.mock('expo-crypto', () => ({
  getRandomBytes: (n: number) => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { randomBytes } = require('node:crypto') as typeof import('node:crypto');
    return new Uint8Array(randomBytes(n));
  },
}));

const PENGGUNA_SQL =
  "INSERT INTO users (id, nama, email, password_hash, salt, kdf, role, created_at, disabled) VALUES ('u1', 'Alvin', 'a@b.c', 'h', 's', 'pbkdf2', 'user', '2026-12-02', 0)";

const PENGGUNA: Pengguna = {
  id: 'u1',
  nama: 'Alvin',
  email: 'a@b.c',
  passwordHash: 'h',
  salt: 's',
  kdf: 'pbkdf2',
  role: 'user',
  createdAt: '2026-12-02',
  lastLoginAt: null,
  disabled: false,
};

describe('jawabSoal (T-513)', () => {
  it('jawaban benar ⇒ mastery naik + kuis_jawaban tercatat', async () => {
    const { executor, tutup } = buatDbMemori();
    await jalankanMigrasi(executor);
    await seedKbIfNeeded(executor);
    await seedKontenIfNeeded(executor);
    await seedTopikIfNeeded(executor);
    await seedBelajarIfNeeded(executor);
    await executor.runAsync(PENGGUNA_SQL);
    const repoM = new MasteryRepository(executor);
    const repoJ = new KuisJawabanRepository(executor);
    const soal = SOAL.find((s) => s.id === 'S-sinus-01') as (typeof SOAL)[number];
    const h = await jawabSoal({
      pengguna: PENGGUNA,
      soal,
      jawaban: '60–100 kali/menit',
      mode: 'latihan',
      repoMastery: repoM,
      repoJawaban: repoJ,
    });
    expect(h.benar).toBe(true);
    expect(h.plSebelum).toBe(0.2);
    expect(h.plSesudah).toBeCloseTo(0.5526, 4);
    const m = await repoM.muat('u1', 'sinus');
    expect(m?.pl).toBeCloseTo(0.5526, 4);
    expect(m?.jumlahJawab).toBe(1);
    const daftar = await repoJ.daftar('u1');
    expect(daftar).toHaveLength(1);
    expect(daftar[0].soalId).toBe('S-sinus-01');
    expect(daftar[0].benar).toBe(1);
    tutup();
  });

  it('jawaban salah ⇒ mastery turun; tamu tidak menulis DB', async () => {
    const { executor, tutup } = buatDbMemori();
    await jalankanMigrasi(executor);
    await seedKbIfNeeded(executor);
    await seedKontenIfNeeded(executor);
    await seedTopikIfNeeded(executor);
    await seedBelajarIfNeeded(executor);
    await executor.runAsync(PENGGUNA_SQL);
    const repoM = new MasteryRepository(executor);
    const repoJ = new KuisJawabanRepository(executor);
    const soal = SOAL.find((s) => s.id === 'S-sinus-01') as (typeof SOAL)[number];
    const h = await jawabSoal({
      pengguna: PENGGUNA,
      soal,
      jawaban: '40–60 kali/menit',
      mode: 'latihan',
      repoMastery: repoM,
      repoJawaban: repoJ,
    });
    expect(h.benar).toBe(false);
    expect(h.plSesudah).toBeCloseTo(0.1774, 4);
    const tamu = await jawabSoal({
      pengguna: null,
      soal,
      jawaban: '60–100 kali/menit',
      mode: 'latihan',
      repoMastery: repoM,
      repoJawaban: repoJ,
    });
    expect(tamu.benar).toBe(true);
    expect((await repoJ.daftar('u1')).length).toBe(1);
    tutup();
  });
});
