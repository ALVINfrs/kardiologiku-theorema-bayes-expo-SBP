// Implementasi RiwayatRepository (T-205) di atas SQLite (PRD §10.2).
// Bentuk mengikuti kolom tabel `riwayat` (PRD §10.2).
import type {
  Bukti,
  HasilInferensi,
  Mode,
  RedFlag,
  StatusData,
} from '../../engine/types';
import type { SqlExecutor } from '../db';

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
  /** Riwayat terbaru saja (R3-1: hub hanya memakai [0] dari daftar). */
  terbaru(userId: string): Promise<RiwayatTersimpan | null>;
  detail(id: string): Promise<RiwayatTersimpan | null>;
  hapus(id: string): Promise<void>;
}

interface BarisRiwayat {
  id: string;
  user_id: string;
  mode: Mode;
  bukti_json: string;
  hasil_json: string;
  top_hipotesis_id: string;
  top_posterior: number;
  flags_json: string;
  kb_versi: string;
  status_data: string;
  dibuat_pada: string;
}

function petakan(baris: BarisRiwayat): RiwayatTersimpan {
  return {
    id: baris.id,
    userId: baris.user_id,
    mode: baris.mode,
    bukti: JSON.parse(baris.bukti_json) as Bukti,
    hasil: JSON.parse(baris.hasil_json) as HasilInferensi,
    topHipotesisId: baris.top_hipotesis_id,
    topPosterior: baris.top_posterior,
    flags: JSON.parse(baris.flags_json) as RedFlag[],
    kbVersi: baris.kb_versi,
    statusData: baris.status_data,
    dibuatPada: baris.dibuat_pada,
  };
}

export class RiwayatRepositorySqlite implements RiwayatRepository {
  constructor(private readonly ex: SqlExecutor) {}

  async simpan(input: SimpanRiwayatInput): Promise<void> {
    await this.ex.runAsync(
      `INSERT INTO riwayat
        (id, user_id, mode, bukti_json, hasil_json, top_hipotesis_id,
         top_posterior, flags_json, kb_versi, status_data, dibuat_pada)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        input.id,
        input.userId,
        input.mode,
        JSON.stringify(input.bukti),
        JSON.stringify(input.hasil),
        input.topHipotesisId,
        input.topPosterior,
        JSON.stringify(input.flags),
        input.kbVersi,
        input.statusData,
        new Date().toISOString(),
      ],
    );
  }

  async daftar(userId: string): Promise<RiwayatTersimpan[]> {
    const baris = await this.ex.getAllAsync<BarisRiwayat>(
      'SELECT * FROM riwayat WHERE user_id = ? ORDER BY dibuat_pada DESC',
      [userId],
    );
    return baris.map(petakan);
  }

  async terbaru(userId: string): Promise<RiwayatTersimpan | null> {
    const baris = await this.ex.getFirstAsync<BarisRiwayat>(
      'SELECT * FROM riwayat WHERE user_id = ? ORDER BY dibuat_pada DESC LIMIT 1',
      [userId],
    );
    return baris ? petakan(baris) : null;
  }

  async detail(id: string): Promise<RiwayatTersimpan | null> {
    const baris = await this.ex.getFirstAsync<BarisRiwayat>(
      'SELECT * FROM riwayat WHERE id = ?',
      [id],
    );
    return baris ? petakan(baris) : null;
  }

  async hapus(id: string): Promise<void> {
    await this.ex.runAsync('DELETE FROM riwayat WHERE id = ?', [id]);
  }
}
