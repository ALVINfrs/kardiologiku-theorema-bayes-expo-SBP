// Repository cache jurnal PubMed (T-503, PRD §14): tabel
// jurnal_cache (migrasi #1). Cache bersama perangkat, bukan data
// pengguna — simpan tidak butuh akun (tanpa user_id).
import type { SqlExecutor } from '../db';

export interface JurnalTersimpan {
  pmid: string;
  judul: string;
  penulis: string | null;
  jurnal: string | null;
  tahun: number | null;
  doi: string | null;
  url: string;
  hipotesisId: string | null;
  diambilPada: string;
}

export class JurnalCacheRepository {
  constructor(private readonly ex: SqlExecutor) {}

  async simpan(j: JurnalTersimpan): Promise<void> {
    await this.ex.runAsync(
      `INSERT INTO jurnal_cache (pmid, judul, penulis, jurnal, tahun, doi, url, hipotesis_id, diambil_pada)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(pmid) DO UPDATE SET
         judul = excluded.judul, penulis = excluded.penulis, jurnal = excluded.jurnal,
         tahun = excluded.tahun, doi = excluded.doi, url = excluded.url,
         hipotesis_id = excluded.hipotesis_id, diambil_pada = excluded.diambil_pada`,
      [
        j.pmid,
        j.judul,
        j.penulis,
        j.jurnal,
        j.tahun,
        j.doi,
        j.url,
        j.hipotesisId,
        j.diambilPada,
      ],
    );
  }

  /** Cache terbaru dulu; filter per hipotesis bila diisi. */
  async daftar(hipotesisId?: string): Promise<JurnalTersimpan[]> {
    const baris = await this.ex.getAllAsync<{
      pmid: string;
      judul: string;
      penulis: string | null;
      jurnal: string | null;
      tahun: number | null;
      doi: string | null;
      url: string;
      hipotesis_id: string | null;
      diambil_pada: string;
    }>(
      hipotesisId
        ? 'SELECT pmid, judul, penulis, jurnal, tahun, doi, url, hipotesis_id, diambil_pada FROM jurnal_cache WHERE hipotesis_id = ? ORDER BY diambil_pada DESC'
        : 'SELECT pmid, judul, penulis, jurnal, tahun, doi, url, hipotesis_id, diambil_pada FROM jurnal_cache ORDER BY diambil_pada DESC',
      hipotesisId ? [hipotesisId] : [],
    );
    return baris.map((b) => ({
      pmid: b.pmid,
      judul: b.judul,
      penulis: b.penulis,
      jurnal: b.jurnal,
      tahun: b.tahun,
      doi: b.doi,
      url: b.url,
      hipotesisId: b.hipotesis_id,
      diambilPada: b.diambil_pada,
    }));
  }
}
