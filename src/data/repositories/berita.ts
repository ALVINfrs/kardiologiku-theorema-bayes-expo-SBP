// Repository berita (T-504, PRD §14): tabel berita (migrasi #1).
// Seed: 8 berita kurasi (R3-16, DEC-95) + baris Pakar/Admin atau feed.
// Kolom ilustrasi_id (migrasi #3): id ilustrasi kode, boleh null.
import type { SqlExecutor } from '../db';

export interface Berita {
  id: string;
  judul: string;
  ringkasan: string | null;
  sumberNama: string;
  url: string;
  tanggal: string | null;
  dibuatOleh: string | null;
  diambilPada: string | null;
  /** Id ilustrasi kode (lihat src/ui/belajar/ilustrasi), null bila tanpa gambar. */
  ilustrasiId: string | null;
}

export class BeritaRepository {
  constructor(private readonly ex: SqlExecutor) {}

  async daftar(): Promise<Berita[]> {
    const baris = await this.ex.getAllAsync<{
      id: string;
      judul: string;
      ringkasan: string | null;
      sumber_nama: string;
      url: string;
      tanggal: string | null;
      dibuat_oleh: string | null;
      diambil_pada: string | null;
      ilustrasi_id: string | null;
    }>(
      `SELECT id, judul, ringkasan, sumber_nama, url, tanggal, dibuat_oleh, diambil_pada, ilustrasi_id
       FROM berita ORDER BY COALESCE(tanggal, '') DESC, diambil_pada DESC`,
    );
    return baris.map((b) => ({
      id: b.id,
      judul: b.judul,
      ringkasan: b.ringkasan,
      sumberNama: b.sumber_nama,
      url: b.url,
      tanggal: b.tanggal,
      dibuatOleh: b.dibuat_oleh,
      diambilPada: b.diambil_pada,
      ilustrasiId: b.ilustrasi_id,
    }));
  }

  async detail(id: string): Promise<Berita | null> {
    const b = await this.ex.getFirstAsync<{
      id: string;
      judul: string;
      ringkasan: string | null;
      sumber_nama: string;
      url: string;
      tanggal: string | null;
      dibuat_oleh: string | null;
      diambil_pada: string | null;
      ilustrasi_id: string | null;
    }>(
      'SELECT id, judul, ringkasan, sumber_nama, url, tanggal, dibuat_oleh, diambil_pada, ilustrasi_id FROM berita WHERE id = ?',
      [id],
    );
    if (!b) return null;
    return {
      id: b.id,
      judul: b.judul,
      ringkasan: b.ringkasan,
      sumberNama: b.sumber_nama,
      url: b.url,
      tanggal: b.tanggal,
      dibuatOleh: b.dibuat_oleh,
      diambilPada: b.diambil_pada,
      ilustrasiId: b.ilustrasi_id,
    };
  }

  async simpan(b: Berita): Promise<void> {
    await this.ex.runAsync(
      `INSERT INTO berita (id, judul, ringkasan, sumber_nama, url, tanggal, dibuat_oleh, diambil_pada, ilustrasi_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         judul = excluded.judul, ringkasan = excluded.ringkasan,
         sumber_nama = excluded.sumber_nama, url = excluded.url,
         tanggal = excluded.tanggal, dibuat_oleh = excluded.dibuat_oleh,
         diambil_pada = excluded.diambil_pada, ilustrasi_id = excluded.ilustrasi_id`,
      [
        b.id,
        b.judul,
        b.ringkasan,
        b.sumberNama,
        b.url,
        b.tanggal,
        b.dibuatOleh,
        b.diambilPada,
        b.ilustrasiId,
      ],
    );
  }

  async hapus(id: string): Promise<void> {
    await this.ex.runAsync('DELETE FROM berita WHERE id = ?', [id]);
  }
}
