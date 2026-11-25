// Seeding KB (T-102, PRD §10.3).
// Membandingkan app_meta.kb_seed_versi dengan versi seed; bila lebih baru:
// upsert hanya baris dengan diubah_pakar = 0, sisipkan baris baru, lalu
// catat versi di kb_versi. Baris diubah_pakar = 1 tidak ditimpa.
import { KB } from '../knowledge/seed';
import type { SqlExecutor } from './db';

export interface HasilSeed {
  disisipkan: number;
  dilewati: number;
}

const KUNCI_VERSI_SEED = 'kb_seed_versi';

async function diubahPakar(
  ex: SqlExecutor,
  tabel: string,
  klausaWhere: string,
  params: (string | number | null)[],
): Promise<boolean> {
  const baris = await ex.getFirstAsync<{ diubah_pakar: number }>(
    `SELECT diubah_pakar FROM ${tabel} WHERE ${klausaWhere}`,
    params,
  );
  return (baris?.diubah_pakar ?? 0) === 1;
}

export async function seedKbIfNeeded(ex: SqlExecutor): Promise<HasilSeed> {
  const meta = await ex.getFirstAsync<{ value: string }>(
    'SELECT value FROM app_meta WHERE key = ?',
    [KUNCI_VERSI_SEED],
  );
  if (meta?.value === KB.versi) {
    return { disisipkan: 0, dilewati: 0 };
  }

  let disisipkan = 0;
  let dilewati = 0;
  await ex.withTransactionAsync(async () => {
    // Sumber dari acuan seed (hanya teks sitasi tersedia → jenis 'lainnya').
    for (const [id, sitasi] of Object.entries(KB.acuan)) {
      await ex.runAsync(
        `INSERT INTO sumber (id, jenis, judul) VALUES (?, 'lainnya', ?)
         ON CONFLICT(id) DO UPDATE SET judul = excluded.judul`,
        [id, sitasi],
      );
      disisipkan += 1;
    }

    for (const h of KB.hipotesis) {
      if (
        await diubahPakar(ex, 'hipotesis', 'id = ?', [h.id])
      ) {
        dilewati += 1;
        continue;
      }
      await ex.runAsync(
        `INSERT INTO hipotesis (id, urutan, nama, ringkas, deskripsi, saran, keparahan, prior)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           urutan = excluded.urutan, nama = excluded.nama, ringkas = excluded.ringkas,
           deskripsi = excluded.deskripsi, saran = excluded.saran,
           keparahan = excluded.keparahan, prior = excluded.prior`,
        [h.id, h.urutan, h.nama, h.ringkas, h.deskripsi, h.saran, h.keparahan, h.prior],
      );
      disisipkan += 1;
      for (const sumberId of h.acuan) {
        await ex.runAsync(
          `INSERT OR IGNORE INTO hipotesis_sumber (hipotesis_id, sumber_id) VALUES (?, ?)`,
          [h.id, sumberId],
        );
      }
    }

    for (const [urutanVariabel, v] of KB.variabel.entries()) {
      await ex.runAsync(
        `INSERT INTO variabel (id, urutan, kelompok, tipe, pertanyaan, bantuan)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           urutan = excluded.urutan, kelompok = excluded.kelompok, tipe = excluded.tipe,
           pertanyaan = excluded.pertanyaan, bantuan = excluded.bantuan`,
        [v.id, urutanVariabel, v.kelompok, v.tipe, v.pertanyaan, v.bantuan ?? null],
      );
      disisipkan += 1;

      if (v.tipe === 'biner') {
        await ex.runAsync(
          `INSERT INTO nilai_variabel (variabel_id, nilai_id, label, urutan) VALUES (?, 'ya', 'Ya', 0)
           ON CONFLICT(variabel_id, nilai_id) DO UPDATE SET label = excluded.label, urutan = excluded.urutan`,
          [v.id],
        );
        await ex.runAsync(
          `INSERT INTO nilai_variabel (variabel_id, nilai_id, label, urutan) VALUES (?, 'tidak', 'Tidak', 1)
           ON CONFLICT(variabel_id, nilai_id) DO UPDATE SET label = excluded.label, urutan = excluded.urutan`,
          [v.id],
        );
        for (const [i, pYa] of v.pYa.entries()) {
          const hipId = KB.hipotesis[i].id;
          for (const [nilaiId, p] of [
            ['ya', pYa],
            ['tidak', 1 - pYa],
          ] as const) {
            if (
              await diubahPakar(ex, 'likelihood', 'hipotesis_id = ? AND variabel_id = ? AND nilai_id = ?', [
                hipId,
                v.id,
                nilaiId,
              ])
            ) {
              dilewati += 1;
              continue;
            }
            await ex.runAsync(
              `INSERT INTO likelihood (hipotesis_id, variabel_id, nilai_id, p) VALUES (?, ?, ?, ?)
               ON CONFLICT(hipotesis_id, variabel_id, nilai_id) DO UPDATE SET p = excluded.p`,
              [hipId, v.id, nilaiId, p],
            );
            disisipkan += 1;
          }
        }
      } else {
        for (const [j, nilai] of v.nilai.entries()) {
          await ex.runAsync(
            `INSERT INTO nilai_variabel (variabel_id, nilai_id, label, urutan) VALUES (?, ?, ?, ?)
             ON CONFLICT(variabel_id, nilai_id) DO UPDATE SET label = excluded.label, urutan = excluded.urutan`,
            [v.id, nilai.id, nilai.label, j],
          );
          for (const [i, baris] of v.p.entries()) {
            const hipId = KB.hipotesis[i].id;
            if (
              await diubahPakar(ex, 'likelihood', 'hipotesis_id = ? AND variabel_id = ? AND nilai_id = ?', [
                hipId,
                v.id,
                nilai.id,
              ])
            ) {
              dilewati += 1;
              continue;
            }
            await ex.runAsync(
              `INSERT INTO likelihood (hipotesis_id, variabel_id, nilai_id, p) VALUES (?, ?, ?, ?)
               ON CONFLICT(hipotesis_id, variabel_id, nilai_id) DO UPDATE SET p = excluded.p`,
              [hipId, v.id, nilai.id, baris[j]],
            );
            disisipkan += 1;
          }
        }
      }
    }

    await ex.runAsync(
      `INSERT INTO kb_versi (versi, status, catatan, dibuat_pada) VALUES (?, ?, ?, ?)`,
      [KB.versi, KB.status, KB.catatan, new Date().toISOString()],
    );
    await ex.runAsync(
      `INSERT INTO app_meta (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      [KUNCI_VERSI_SEED, KB.versi],
    );
  });
  return { disisipkan, dilewati };
}
