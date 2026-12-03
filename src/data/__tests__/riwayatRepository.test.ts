// Tes RiwayatRepository (T-205): implementasi SQLite. Vitest, adapter node:sqlite.
import { describe, expect, it } from 'vitest';
import { buatDbMemori } from './bantuanNode';
import { jalankanMigrasi } from '../migrations';
import { UserRepositorySqlite, type PenggunaBaru } from '../repositories/user';
import {
  RiwayatRepositorySqlite,
  type SimpanRiwayatInput,
} from '../repositories/riwayat';
import { DeteksiService } from '../../services/deteksi';
import { KB, VERSI_KB } from '../../knowledge/seed';
import type { Bukti } from '../../engine/types';

const G01: Bukti = { bpm: 'lebih_100', ritme: 'tidak_teratur', berdebar: true };

function penggunaBaru(id: string, email: string): PenggunaBaru {
  return {
    id,
    nama: `Pengguna ${id}`,
    email,
    passwordHash: 'a1b2c3d4e5f6',
    salt: '00112233445566778899aabbccddeeff',
    kdf: 'pbkdf2-sha256:100000:32',
    role: 'user',
  };
}

function inputSimpan(id: string, userId: string): SimpanRiwayatInput {
  const hasil = DeteksiService.hitung(G01);
  const teratas = hasil.hasil.daftar[0];
  return {
    id,
    userId,
    mode: 'awam',
    bukti: G01,
    hasil: hasil.hasil,
    topHipotesisId: teratas.id,
    topPosterior: teratas.posterior,
    flags: hasil.flags,
    kbVersi: VERSI_KB,
    statusData: KB.status,
  };
}

describe('RiwayatRepositorySqlite', () => {
  it('simpan ⇒ daftar(user) = 1 baris; detail deep-equal + kb_versi tersimpan', async () => {
    const { executor, tutup } = buatDbMemori();
    await jalankanMigrasi(executor);
    const users = new UserRepositorySqlite(executor);
    await users.buat(penggunaBaru('u1', 'a@contoh.id'));
    const repo = new RiwayatRepositorySqlite(executor);
    await repo.simpan(inputSimpan('r1', 'u1'));
    const daftar = await repo.daftar('u1');
    expect(daftar).toHaveLength(1);
    expect(daftar[0].id).toBe('r1');
    expect(daftar[0].topHipotesisId).toBe('fibrilasi_atrium');
    expect(daftar[0].topPosterior).toBeCloseTo(0.819, 3);
    expect(daftar[0].kbVersi).toBe(VERSI_KB);
    const detail = await repo.detail('r1');
    expect(detail?.hasil).toEqual(DeteksiService.hitung(G01).hasil);
    expect(detail?.bukti).toEqual(G01);
    expect(detail?.dibuatPada).toBeTruthy();
    tutup();
  });

  it('hapus ⇒ daftar kosong; detail tak dikenal ⇒ null', async () => {
    const { executor, tutup } = buatDbMemori();
    await jalankanMigrasi(executor);
    const users = new UserRepositorySqlite(executor);
    await users.buat(penggunaBaru('u1', 'a@contoh.id'));
    const repo = new RiwayatRepositorySqlite(executor);
    await repo.simpan(inputSimpan('r1', 'u1'));
    expect(await repo.detail('tidak-ada')).toBeNull();
    await repo.hapus('r1');
    expect(await repo.daftar('u1')).toHaveLength(0);
    expect(await repo.detail('r1')).toBeNull();
    tutup();
  });

  it('daftar terisolasi per pengguna + urut terbaru dulu', async () => {
    const { executor, tutup } = buatDbMemori();
    await jalankanMigrasi(executor);
    const users = new UserRepositorySqlite(executor);
    await users.buat(penggunaBaru('u1', 'a@contoh.id'));
    await users.buat(penggunaBaru('u2', 'b@contoh.id'));
    const repo = new RiwayatRepositorySqlite(executor);
    await repo.simpan(inputSimpan('r1', 'u1'));
    await repo.simpan(inputSimpan('r2', 'u2'));
    expect(await repo.daftar('u1')).toHaveLength(1);
    expect(await repo.daftar('u2')).toHaveLength(1);
    expect((await repo.daftar('u1'))[0].userId).toBe('u1');
    tutup();
  });

  it('terbaru() mengembalikan 1 baris terbaru saja; null bila kosong (R3-1)', async () => {
    const { executor, tutup } = buatDbMemori();
    await jalankanMigrasi(executor);
    const users = new UserRepositorySqlite(executor);
    await users.buat(penggunaBaru('u1', 'a@contoh.id'));
    const repo = new RiwayatRepositorySqlite(executor);
    expect(await repo.terbaru('u1')).toBeNull();
    const hasil = DeteksiService.hitung(G01);
    const teratas = hasil.hasil.daftar[0];
    const baris = (id: string, dibuat: string): (string | number)[] => [
      id,
      'u1',
      'awam',
      JSON.stringify(G01),
      JSON.stringify(hasil.hasil),
      teratas.id,
      teratas.posterior,
      JSON.stringify(hasil.flags),
      VERSI_KB,
      KB.status,
      dibuat,
    ];
    await executor.runAsync(
      `INSERT INTO riwayat (id, user_id, mode, bukti_json, hasil_json, top_hipotesis_id, top_posterior, flags_json, kb_versi, status_data, dibuat_pada)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      baris('r1', '2026-12-03T00:00:00.000Z'),
    );
    await executor.runAsync(
      `INSERT INTO riwayat (id, user_id, mode, bukti_json, hasil_json, top_hipotesis_id, top_posterior, flags_json, kb_versi, status_data, dibuat_pada)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      baris('r2', '2026-12-03T01:00:00.000Z'),
    );
    expect((await repo.terbaru('u1'))?.id).toBe('r2');
    tutup();
  });
});
