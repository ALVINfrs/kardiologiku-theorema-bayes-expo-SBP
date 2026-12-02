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

  // --- Tulis Mode Pakar (T-506) -------------------------------------------
  // Tiap UPDATE mengembalikan jumlah baris (layanan memeriksa = 1).

  async detailHipotesis(id: string): Promise<DetailHipotesis | null> {
    const baris = await this.ex.getFirstAsync<{
      id: string;
      urutan: number;
      nama: string;
      ringkas: string | null;
      deskripsi: string | null;
      saran: string | null;
      keparahan: string;
      prior: number;
      status: string;
    }>(
      `SELECT id, urutan, nama, ringkas, deskripsi, saran, keparahan, prior, status
       FROM hipotesis WHERE id = ?`,
      [id],
    );
    if (!baris) return null;
    const acuan = await this.ex.getAllAsync<{ sumber_id: string }>(
      'SELECT sumber_id FROM hipotesis_sumber WHERE hipotesis_id = ? ORDER BY rowid',
      [id],
    );
    return {
      id: baris.id,
      urutan: baris.urutan,
      nama: baris.nama,
      ringkas: baris.ringkas ?? '',
      deskripsi: baris.deskripsi ?? '',
      saran: baris.saran ?? '',
      keparahan: baris.keparahan as Hipotesis['keparahan'],
      prior: baris.prior,
      status: baris.status as BasisPengetahuan['status'],
      acuan: acuan.map((a) => a.sumber_id),
    };
  }

  async detailVariabel(id: string): Promise<DetailVariabel | null> {
    const baris = await this.ex.getFirstAsync<{
      id: string;
      kelompok: string;
      tipe: string;
      pertanyaan: string;
      bantuan: string | null;
    }>(
      'SELECT id, kelompok, tipe, pertanyaan, bantuan FROM variabel WHERE id = ?',
      [id],
    );
    if (!baris) return null;
    const nilai = await this.ex.getAllAsync<{ nilai_id: string; label: string }>(
      'SELECT nilai_id, label FROM nilai_variabel WHERE variabel_id = ? ORDER BY urutan',
      [id],
    );
    const likelihood = await this.ex.getAllAsync<{
      hipotesis_id: string;
      nilai_id: string;
      p: number;
      sumber_id: string | null;
      status: string;
    }>(
      `SELECT hipotesis_id, nilai_id, p, sumber_id, status FROM likelihood
       WHERE variabel_id = ? ORDER BY hipotesis_id, nilai_id`,
      [id],
    );
    return {
      id: baris.id,
      kelompok: baris.kelompok as Variabel['kelompok'],
      tipe: baris.tipe as Variabel['tipe'],
      pertanyaan: baris.pertanyaan,
      bantuan: baris.bantuan,
      nilai: nilai.map((n) => ({ id: n.nilai_id, label: n.label })),
      likelihood: likelihood.map((l) => ({
        hipotesisId: l.hipotesis_id,
        nilaiId: l.nilai_id,
        p: l.p,
        sumberId: l.sumber_id,
        status: l.status,
      })),
    };
  }

  async ubahHipotesis(id: string, patch: PatchHipotesisDb): Promise<number> {
    const kolom: string[] = [];
    const nilai: (string | number)[] = [];
    if (patch.prior !== undefined) {
      kolom.push('prior = ?');
      nilai.push(patch.prior);
    }
    if (patch.nama !== undefined) {
      kolom.push('nama = ?');
      nilai.push(patch.nama);
    }
    if (patch.ringkas !== undefined) {
      kolom.push('ringkas = ?');
      nilai.push(patch.ringkas);
    }
    if (patch.deskripsi !== undefined) {
      kolom.push('deskripsi = ?');
      nilai.push(patch.deskripsi);
    }
    if (patch.saran !== undefined) {
      kolom.push('saran = ?');
      nilai.push(patch.saran);
    }
    if (patch.keparahan !== undefined) {
      kolom.push('keparahan = ?');
      nilai.push(patch.keparahan);
    }
    if (patch.status !== undefined) {
      kolom.push('status = ?');
      nilai.push(patch.status);
    }
    kolom.push('diubah_pakar = 1');
    const hasil = await this.ex.runAsync(
      `UPDATE hipotesis SET ${kolom.join(', ')} WHERE id = ?`,
      [...nilai, id],
    );
    return hasil.changes;
  }

  async gantiAcuan(hipotesisId: string, sumberIds: string[]): Promise<void> {
    await this.ex.runAsync('DELETE FROM hipotesis_sumber WHERE hipotesis_id = ?', [
      hipotesisId,
    ]);
    for (const sumberId of sumberIds) {
      await this.ex.runAsync(
        'INSERT INTO hipotesis_sumber (hipotesis_id, sumber_id) VALUES (?, ?)',
        [hipotesisId, sumberId],
      );
    }
  }

  async ubahVariabel(id: string, patch: PatchVariabelDb): Promise<number> {
    const kolom: string[] = [];
    const nilai: (string | null)[] = [];
    if (patch.pertanyaan !== undefined) {
      kolom.push('pertanyaan = ?');
      nilai.push(patch.pertanyaan);
    }
    if (patch.bantuan !== undefined) {
      kolom.push('bantuan = ?');
      nilai.push(patch.bantuan);
    }
    if (kolom.length === 0) return 0;
    const hasil = await this.ex.runAsync(
      `UPDATE variabel SET ${kolom.join(', ')} WHERE id = ?`,
      [...nilai, id],
    );
    return hasil.changes;
  }

  async ubahLikelihood(
    hipotesisId: string,
    variabelId: string,
    nilaiId: string,
    patch: { p?: number; sumberId?: string | null },
  ): Promise<number> {
    const kolom: string[] = [];
    const nilai: (number | string | null)[] = [];
    if (patch.p !== undefined) {
      kolom.push('p = ?');
      nilai.push(patch.p);
    }
    if (patch.sumberId !== undefined) {
      kolom.push('sumber_id = ?');
      nilai.push(patch.sumberId);
    }
    kolom.push('diubah_pakar = 1');
    const hasil = await this.ex.runAsync(
      `UPDATE likelihood SET ${kolom.join(', ')}
       WHERE hipotesis_id = ? AND variabel_id = ? AND nilai_id = ?`,
      [...nilai, hipotesisId, variabelId, nilaiId],
    );
    return hasil.changes;
  }

  async catatLog(e: EntriLogBaru): Promise<void> {
    await this.ex.runAsync(
      `INSERT INTO log_perubahan_kb (user_id, waktu, entitas, entitas_ref, nilai_lama, nilai_baru, alasan)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        e.userId,
        e.waktu,
        e.entitas,
        e.entitasRef,
        e.nilaiLama,
        e.nilaiBaru,
        e.alasan,
      ],
    );
  }

  async versiTerbaru(): Promise<{ versi: string; status: string }> {
    const baris = await this.ex.getFirstAsync<{ versi: string; status: string }>(
      'SELECT versi, status FROM kb_versi ORDER BY id DESC LIMIT 1',
    );
    return { versi: baris?.versi ?? VERSI_KB, status: baris?.status ?? 'estimasi' };
  }

  async naikkanVersi(catatan: string): Promise<string> {
    const { versi, status } = await this.versiTerbaru();
    const baru = naikkanPatch(versi);
    await this.ex.runAsync(
      'INSERT INTO kb_versi (versi, status, catatan, dibuat_pada) VALUES (?, ?, ?, ?)',
      [baru, status, catatan, new Date().toISOString()],
    );
    return baru;
  }

  async daftarLog(batas = 20): Promise<EntriLog[]> {
    const baris = await this.ex.getAllAsync<{
      id: number;
      user_id: string | null;
      waktu: string;
      entitas: string;
      entitas_ref: string;
      nilai_lama: string | null;
      nilai_baru: string | null;
      alasan: string | null;
    }>(
      `SELECT id, user_id, waktu, entitas, entitas_ref, nilai_lama, nilai_baru, alasan
       FROM log_perubahan_kb ORDER BY id DESC LIMIT ?`,
      [batas],
    );
    return baris.map((b) => ({
      id: b.id,
      userId: b.user_id,
      waktu: b.waktu,
      entitas: b.entitas,
      entitasRef: b.entitas_ref,
      nilaiLama: b.nilai_lama,
      nilaiBaru: b.nilai_baru,
      alasan: b.alasan,
    }));
  }
}

/** Naikkan patch semver ('0.1.0' ⇒ '0.1.1'); bila bukan semver, tambah '.1'. */
export function naikkanPatch(versi: string): string {
  const cocok = /^(\d+)\.(\d+)\.(\d+)$/.exec(versi);
  if (!cocok) return `${versi}.1`;
  return `${cocok[1]}.${cocok[2]}.${Number(cocok[3]) + 1}`;
}

export interface DetailHipotesis {
  id: string;
  urutan: number;
  nama: string;
  ringkas: string;
  deskripsi: string;
  saran: string;
  keparahan: Hipotesis['keparahan'];
  prior: number;
  status: BasisPengetahuan['status'];
  acuan: string[];
}

export interface DetailVariabel {
  id: string;
  kelompok: Variabel['kelompok'];
  tipe: Variabel['tipe'];
  pertanyaan: string;
  bantuan: string | null;
  nilai: { id: string; label: string }[];
  likelihood: {
    hipotesisId: string;
    nilaiId: string;
    p: number;
    sumberId: string | null;
    status: string;
  }[];
}

export interface PatchHipotesisDb {
  prior?: number;
  nama?: string;
  ringkas?: string;
  deskripsi?: string;
  saran?: string;
  keparahan?: Hipotesis['keparahan'];
  status?: BasisPengetahuan['status'];
}

export interface PatchVariabelDb {
  pertanyaan?: string;
  bantuan?: string | null;
}

export interface EntriLogBaru {
  userId: string | null;
  waktu: string;
  entitas: string;
  entitasRef: string;
  nilaiLama: string | null;
  nilaiBaru: string | null;
  alasan: string | null;
}

export interface EntriLog {
  id: number;
  userId: string | null;
  waktu: string;
  entitas: string;
  entitasRef: string;
  nilaiLama: string | null;
  nilaiBaru: string | null;
  alasan: string | null;
}
