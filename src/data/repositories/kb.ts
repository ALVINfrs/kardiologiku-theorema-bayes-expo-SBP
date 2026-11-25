// Repository KB (T-103, PRD §10.2): rakit BasisPengetahuan dari SQLite.
import { VERSI_KB } from '../../knowledge/seed';
import type {
  BasisPengetahuan,
  Hipotesis,
  Variabel,
} from '../../engine/types';
import type { SqlExecutor } from '../db';

interface BarisHipotesis {
  id: string;
  urutan: number;
  nama: string;
  ringkas: string | null;
  deskripsi: string | null;
  saran: string | null;
  keparahan: string;
  prior: number;
}

interface BarisVariabel {
  id: string;
  kelompok: string;
  tipe: string;
  pertanyaan: string;
  bantuan: string | null;
}

export class KbRepository {
  constructor(private readonly ex: SqlExecutor) {}

  async muat(): Promise<BasisPengetahuan> {
    const versi = await this.ex.getFirstAsync<{
      versi: string;
      status: string;
      catatan: string | null;
    }>('SELECT versi, status, catatan FROM kb_versi ORDER BY id DESC LIMIT 1');

    const sumberRows = await this.ex.getAllAsync<{ id: string; judul: string }>(
      'SELECT id, judul FROM sumber',
    );
    const acuan: Record<string, string> = {};
    for (const s of sumberRows) acuan[s.id] = s.judul;

    const hipRows = await this.ex.getAllAsync<BarisHipotesis>(
      'SELECT id, urutan, nama, ringkas, deskripsi, saran, keparahan, prior FROM hipotesis ORDER BY urutan',
    );
    const hsRows = await this.ex.getAllAsync<{
      hipotesis_id: string;
      sumber_id: string;
    }>(
      // ORDER BY rowid = urutan penyisipan (urutan acuan di seed).
      'SELECT hipotesis_id, sumber_id FROM hipotesis_sumber ORDER BY rowid',
    );
    const acuanPerHip = new Map<string, string[]>();
    for (const r of hsRows) {
      const daftar = acuanPerHip.get(r.hipotesis_id) ?? [];
      daftar.push(r.sumber_id);
      acuanPerHip.set(r.hipotesis_id, daftar);
    }
    const hipotesis: Hipotesis[] = hipRows.map((h) => ({
      id: h.id,
      urutan: h.urutan,
      nama: h.nama,
      ringkas: h.ringkas ?? '',
      deskripsi: h.deskripsi ?? '',
      saran: h.saran ?? '',
      keparahan: h.keparahan as Hipotesis['keparahan'],
      prior: h.prior,
      acuan: acuanPerHip.get(h.id) ?? [],
    }));

    const varRows = await this.ex.getAllAsync<BarisVariabel>(
      'SELECT id, kelompok, tipe, pertanyaan, bantuan FROM variabel ORDER BY urutan',
    );
    const nilaiRows = await this.ex.getAllAsync<{
      variabel_id: string;
      nilai_id: string;
      label: string;
    }>(
      'SELECT variabel_id, nilai_id, label FROM nilai_variabel ORDER BY variabel_id, urutan',
    );
    const likeRows = await this.ex.getAllAsync<{
      hipotesis_id: string;
      variabel_id: string;
      nilai_id: string;
      p: number;
    }>('SELECT hipotesis_id, variabel_id, nilai_id, p FROM likelihood');
    const nilaiPerVariabel = new Map<string, { id: string; label: string }[]>();
    for (const n of nilaiRows) {
      const daftar = nilaiPerVariabel.get(n.variabel_id) ?? [];
      daftar.push({ id: n.nilai_id, label: n.label });
      nilaiPerVariabel.set(n.variabel_id, daftar);
    }
    const pPerKunci = new Map<string, number>();
    for (const l of likeRows) {
      pPerKunci.set(`${l.hipotesis_id}|${l.variabel_id}|${l.nilai_id}`, l.p);
    }
    const variabel: Variabel[] = varRows.map((v) => {
      const dasar = {
        id: v.id,
        kelompok: v.kelompok as Variabel['kelompok'],
        pertanyaan: v.pertanyaan,
        bantuan: v.bantuan,
      };
      if (v.tipe === 'biner') {
        return {
          ...dasar,
          tipe: 'biner' as const,
          pYa: hipotesis.map(
            (h) => pPerKunci.get(`${h.id}|${v.id}|ya`) ?? 0,
          ),
        };
      }
      const nilai = nilaiPerVariabel.get(v.id) ?? [];
      return {
        ...dasar,
        tipe: 'kategori' as const,
        nilai,
        p: hipotesis.map((h) =>
          nilai.map((n) => pPerKunci.get(`${h.id}|${v.id}|${n.id}`) ?? 0),
        ),
      };
    });

    return {
      versi: versi?.versi ?? VERSI_KB,
      status: (versi?.status ?? 'estimasi') as BasisPengetahuan['status'],
      catatan: versi?.catatan ?? '',
      acuan,
      hipotesis,
      variabel,
    };
  }
}
