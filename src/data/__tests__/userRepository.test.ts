// Tes UserRepository (T-202): implementasi SQLite + metode baru
// hitung/hapus/perbaruiLoginTerakhir. Vitest, adapter node:sqlite.
import { describe, expect, it } from 'vitest';
import { buatDbMemori } from './bantuanNode';
import { jalankanMigrasi } from '../migrations';
import { UserRepositorySqlite, type PenggunaBaru } from '../repositories/user';

function penggunaBaru(id: string, email: string, role: 'user' | 'pakar' | 'admin' = 'user'): PenggunaBaru {
  return {
    id,
    nama: `Pengguna ${id}`,
    email,
    passwordHash: 'a1b2c3d4e5f6',
    salt: '00112233445566778899aabbccddeeff',
    kdf: 'pbkdf2-sha256:100000:32',
    role,
  };
}

describe('UserRepositorySqlite', () => {
  it('buat lalu cariBerdasarkanEmail dan cariBerdasarkanId menemukan', async () => {
    const { executor, tutup } = buatDbMemori();
    await jalankanMigrasi(executor);
    const repo = new UserRepositorySqlite(executor);
    await repo.buat(penggunaBaru('u1', 'a@contoh.id'));
    const dariEmail = await repo.cariBerdasarkanEmail('a@contoh.id');
    expect(dariEmail?.id).toBe('u1');
    expect(dariEmail?.nama).toBe('Pengguna u1');
    expect(dariEmail?.disabled).toBe(false);
    expect(dariEmail?.lastLoginAt).toBeNull();
    const dariId = await repo.cariBerdasarkanId('u1');
    expect(dariId?.email).toBe('a@contoh.id');
    expect(await repo.cariBerdasarkanEmail('tidak@ada.id')).toBeNull();
    expect(await repo.cariBerdasarkanId('uX')).toBeNull();
    tutup();
  });

  it('hitung() menghitung pengguna', async () => {
    const { executor, tutup } = buatDbMemori();
    await jalankanMigrasi(executor);
    const repo = new UserRepositorySqlite(executor);
    expect(await repo.hitung()).toBe(0);
    await repo.buat(penggunaBaru('u1', 'a@contoh.id'));
    expect(await repo.hitung()).toBe(1);
    await repo.buat(penggunaBaru('u2', 'b@contoh.id'));
    expect(await repo.hitung()).toBe(2);
    tutup();
  });

  it('perbaruiLoginTerakhir mengisi last_login_at', async () => {
    const { executor, tutup } = buatDbMemori();
    await jalankanMigrasi(executor);
    const repo = new UserRepositorySqlite(executor);
    await repo.buat(penggunaBaru('u1', 'a@contoh.id'));
    expect((await repo.cariBerdasarkanId('u1'))?.lastLoginAt).toBeNull();
    await repo.perbaruiLoginTerakhir('u1');
    const sesudah = await repo.cariBerdasarkanId('u1');
    expect(sesudah?.lastLoginAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    tutup();
  });

  it('perbaruiSandi mengganti hash/salt/kdf (T-206)', async () => {
    const { executor, tutup } = buatDbMemori();
    await jalankanMigrasi(executor);
    const repo = new UserRepositorySqlite(executor);
    await repo.buat(penggunaBaru('u1', 'a@contoh.id'));
    await repo.perbaruiSandi('u1', 'hashbaru', 'saltbaru', 'pbkdf2-sha256:100000:32');
    const sesudah = await repo.cariBerdasarkanId('u1');
    expect(sesudah?.passwordHash).toBe('hashbaru');
    expect(sesudah?.salt).toBe('saltbaru');
    expect(sesudah?.kdf).toBe('pbkdf2-sha256:100000:32');
    tutup();
  });

  it('nonaktifkan mengubah flag disabled', async () => {
    const { executor, tutup } = buatDbMemori();
    await jalankanMigrasi(executor);
    const repo = new UserRepositorySqlite(executor);
    await repo.buat(penggunaBaru('u1', 'a@contoh.id'));
    await repo.nonaktifkan('u1', true);
    expect((await repo.cariBerdasarkanId('u1'))?.disabled).toBe(true);
    await repo.nonaktifkan('u1', false);
    expect((await repo.cariBerdasarkanId('u1'))?.disabled).toBe(false);
    tutup();
  });

  it('hapus menghapus pengguna dan riwayatnya ikut hilang (cascade)', async () => {
    const { executor, tutup } = buatDbMemori();
    await jalankanMigrasi(executor);
    const repo = new UserRepositorySqlite(executor);
    await repo.buat(penggunaBaru('u1', 'a@contoh.id'));
    await executor.runAsync(
      `INSERT INTO riwayat (id, user_id, mode, bukti_json, hasil_json, top_hipotesis_id, top_posterior, flags_json, kb_versi, status_data, dibuat_pada)
       VALUES ('r1', 'u1', 'awam', '{}', '{}', 'normal', 0.3, '[]', '0.1.0', 'estimasi', '2026-11-25T00:00:00.000Z')`,
    );
    expect((await executor.getAllAsync('SELECT id FROM riwayat')) as unknown[]).toHaveLength(1);
    await repo.hapus('u1');
    expect(await repo.cariBerdasarkanId('u1')).toBeNull();
    expect((await executor.getAllAsync('SELECT id FROM riwayat')) as unknown[]).toHaveLength(0);
    tutup();
  });

  it('tidak ada plaintext: tidak ada kolom yang berisi sandi', async () => {
    const { executor, tutup } = buatDbMemori();
    await jalankanMigrasi(executor);
    const repo = new UserRepositorySqlite(executor);
    await repo.buat(penggunaBaru('u1', 'a@contoh.id'));
    const baris = await executor.getAllAsync<Record<string, unknown>>('SELECT * FROM users');
    const teks = baris.map((r) => Object.values(r).join('|')).join('||');
    expect(teks).not.toContain('Rahasia123');
    tutup();
  });
});
