// Antarmuka + implementasi SQLite UserRepository (T-103 antarmuka, T-202
// implementasi). Bentuk mengikuti kolom tabel `users` (PRD §10.2).
import type { Role } from '../../engine/types';
import type { SqlExecutor } from '../db';

export interface PenggunaBaru {
  id: string;
  nama: string;
  email: string;
  passwordHash: string;
  salt: string;
  kdf: string;
  role: Role;
}

export interface Pengguna {
  id: string;
  nama: string;
  email: string;
  passwordHash: string;
  salt: string;
  kdf: string;
  role: Role;
  createdAt: string;
  lastLoginAt: string | null;
  disabled: boolean;
}

export interface UserRepository {
  buat(input: PenggunaBaru): Promise<void>;
  cariBerdasarkanEmail(email: string): Promise<Pengguna | null>;
  cariBerdasarkanId(id: string): Promise<Pengguna | null>;
  ubahRole(id: string, role: Role): Promise<void>;
  nonaktifkan(id: string, nonaktif: boolean): Promise<void>;
  hitung(): Promise<number>;
  hapus(id: string): Promise<void>;
  perbaruiLoginTerakhir(id: string): Promise<void>;
  /** Ganti hash/salt/kdf pengguna (T-206 ganti sandi). */
  perbaruiSandi(id: string, hash: string, salt: string, kdf: string): Promise<void>;
  /** Semua pengguna, urut dibuat paling awal (T-207 kelola pengguna). */
  daftarSemua(): Promise<Pengguna[]>;
}

interface BarisPengguna {
  id: string;
  nama: string;
  email: string;
  password_hash: string;
  salt: string;
  kdf: string;
  role: string;
  created_at: string;
  last_login_at: string | null;
  disabled: number;
}

function petakan(baris: BarisPengguna): Pengguna {
  return {
    id: baris.id,
    nama: baris.nama,
    email: baris.email,
    passwordHash: baris.password_hash,
    salt: baris.salt,
    kdf: baris.kdf,
    role: baris.role as Role,
    createdAt: baris.created_at,
    lastLoginAt: baris.last_login_at,
    disabled: baris.disabled === 1,
  };
}

const KOLOM =
  'id, nama, email, password_hash, salt, kdf, role, created_at, last_login_at, disabled';

export class UserRepositorySqlite implements UserRepository {
  constructor(private readonly ex: SqlExecutor) {}

  async buat(input: PenggunaBaru): Promise<void> {
    await this.ex.runAsync(
      `INSERT INTO users (${KOLOM})
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, 0)`,
      [
        input.id,
        input.nama,
        input.email,
        input.passwordHash,
        input.salt,
        input.kdf,
        input.role,
        new Date().toISOString(),
      ],
    );
  }

  async cariBerdasarkanEmail(email: string): Promise<Pengguna | null> {
    const baris = await this.ex.getFirstAsync<BarisPengguna>(
      `SELECT ${KOLOM} FROM users WHERE email = ?`,
      [email],
    );
    return baris ? petakan(baris) : null;
  }

  async cariBerdasarkanId(id: string): Promise<Pengguna | null> {
    const baris = await this.ex.getFirstAsync<BarisPengguna>(
      `SELECT ${KOLOM} FROM users WHERE id = ?`,
      [id],
    );
    return baris ? petakan(baris) : null;
  }

  async ubahRole(id: string, role: Role): Promise<void> {
    await this.ex.runAsync('UPDATE users SET role = ? WHERE id = ?', [role, id]);
  }

  async nonaktifkan(id: string, nonaktif: boolean): Promise<void> {
    await this.ex.runAsync('UPDATE users SET disabled = ? WHERE id = ?', [
      nonaktif ? 1 : 0,
      id,
    ]);
  }

  async hitung(): Promise<number> {
    const baris = await this.ex.getFirstAsync<{ jumlah: number }>(
      'SELECT COUNT(*) AS jumlah FROM users',
    );
    return baris?.jumlah ?? 0;
  }

  async hapus(id: string): Promise<void> {
    await this.ex.runAsync('DELETE FROM users WHERE id = ?', [id]);
  }

  async perbaruiLoginTerakhir(id: string): Promise<void> {
    await this.ex.runAsync('UPDATE users SET last_login_at = ? WHERE id = ?', [
      new Date().toISOString(),
      id,
    ]);
  }

  async perbaruiSandi(id: string, hash: string, salt: string, kdf: string): Promise<void> {
    await this.ex.runAsync(
      'UPDATE users SET password_hash = ?, salt = ?, kdf = ? WHERE id = ?',
      [hash, salt, kdf, id],
    );
  }

  async daftarSemua(): Promise<Pengguna[]> {
    const baris = await this.ex.getAllAsync<BarisPengguna>(
      'SELECT * FROM users ORDER BY created_at ASC',
    );
    return baris.map(petakan);
  }
}
