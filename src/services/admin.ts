// Layanan admin (T-207): kelola pengguna + penjaga admin terakhir.
// Fungsi murni atas UserRepository (repo diinjeksikan) — tanpa import expo,
// supaya bisa dites Vitest dengan repo palsu. Factory `buatUserRepository`
// dipakai komponen (di-spyOn di tes Jest, pola T-205).
import { buatExecutor, dapatkanDb } from '../data/db';
import {
  UserRepositorySqlite,
  type Pengguna,
  type UserRepository,
} from '../data/repositories/user';
import type { Role } from '../engine/types';
import { ADMIN_TERAKHIR } from '../content/strings';

/** Repository pengguna atas DB aplikasi (dipanggil call-site, bukan impor). */
export async function buatUserRepository(): Promise<UserRepository> {
  return new UserRepositorySqlite(buatExecutor(await dapatkanDb()));
}

/** Semua pengguna, urut dibuat paling awal. */
export async function daftarPengguna(repo: UserRepository): Promise<Pengguna[]> {
  return repo.daftarSemua();
}

/** True bila pengguna ini satu-satunya admin yang ada. */
async function adalahAdminTerakhir(repo: UserRepository, id: string): Promise<boolean> {
  const semua = await repo.daftarSemua();
  const admin = semua.filter((p) => p.role === 'admin');
  return admin.length === 1 && admin[0].id === id;
}

/**
 * Ubah role pengguna. Menurunkan role admin TERAKHIR ditolak (admin
 * terakhir harus tetap ada).
 */
export async function ubahRolePengguna(
  repo: UserRepository,
  id: string,
  role: Role,
): Promise<void> {
  if (role !== 'admin' && (await adalahAdminTerakhir(repo, id))) {
    throw new Error(ADMIN_TERAKHIR);
  }
  await repo.ubahRole(id, role);
}

/**
 * Nonaktifkan/aktifkan pengguna. Menonaktifkan admin TERAKHIR ditolak
 * (akun nonaktif tidak bisa login ⇒ sama dengan menghapus admin).
 */
export async function nonaktifkanPengguna(
  repo: UserRepository,
  id: string,
  nonaktif: boolean,
): Promise<void> {
  if (nonaktif && (await adalahAdminTerakhir(repo, id))) {
    throw new Error(ADMIN_TERAKHIR);
  }
  await repo.nonaktifkan(id, nonaktif);
}

/** Hapus pengguna (cascade FK menghapus riwayat + skor). Admin terakhir ditolak. */
export async function hapusPengguna(repo: UserRepository, id: string): Promise<void> {
  if (await adalahAdminTerakhir(repo, id)) {
    throw new Error(ADMIN_TERAKHIR);
  }
  await repo.hapus(id);
}
