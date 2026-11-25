// Antarmuka UserRepository (T-103). Implementasi di T-202 (Fase 2).
// Bentuk mengikuti kolom tabel `users` (PRD §10.2).
import type { Role } from '../../engine/types';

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
}
