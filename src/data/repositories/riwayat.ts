// Antarmuka RiwayatRepository (T-103). Implementasi di T-205 (Fase 2).
// Bentuk mengikuti kolom tabel `riwayat` (PRD §10.2).
import type {
  Bukti,
  HasilInferensi,
  Mode,
  RedFlag,
  StatusData,
} from '../../engine/types';

export interface SimpanRiwayatInput {
  id: string;
  userId: string;
  mode: Mode;
  bukti: Bukti;
  hasil: HasilInferensi;
  topHipotesisId: string;
  topPosterior: number;
  flags: RedFlag[];
  kbVersi: string;
  statusData: StatusData;
}

export interface RiwayatTersimpan {
  id: string;
  userId: string;
  mode: Mode;
  bukti: Bukti;
  hasil: HasilInferensi;
  topHipotesisId: string;
  topPosterior: number;
  flags: RedFlag[];
  kbVersi: string;
  statusData: string;
  dibuatPada: string;
}

export interface RiwayatRepository {
  simpan(input: SimpanRiwayatInput): Promise<void>;
  daftar(userId: string): Promise<RiwayatTersimpan[]>;
  detail(id: string): Promise<RiwayatTersimpan | null>;
  hapus(id: string): Promise<void>;
}
