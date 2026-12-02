// T-506: KbService — editor Mode Pakar. Vitest, adapter node:sqlite.
// TDD: tes ini ditulis dulu (KbService belum ada) — harus FAIL.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buatDbMemori } from '../../data/__tests__/bantuanNode';
import { jalankanMigrasi } from '../../data/migrations';
import {
  seedBelajarIfNeeded,
  seedKbIfNeeded,
  seedKontenIfNeeded,
  seedTopikIfNeeded,
} from '../../data/seed';
import type { SqlExecutor } from '../../data/db';
import {
  PAKAR_ALASAN_WAJIB,
  PAKAR_P_TIDAK_VALID,
  PAKAR_SUMBER_TIDAK_ADA,
  PAKAR_TIDAK_BOLEH_KB,
  PAKAR_TIDAK_BOLEH_KONTEN,
  PAKAR_TIDAK_DITEMUKAN,
} from '../../content/strings';
import {
  daftarLog,
  tambahSoal,
  ubahHipotesis,
  ubahStatusArtikel,
  ubahStatusSoal,
  ubahVariabel,
  versiKb,
} from '../kb';

// expo-crypto dirujuk rantai impor kb.ts (__DEV__); mock sesudah impor
// (pola T-504/T-513 — vi.mock di-hoist vitest walau di bawah impor).
vi.mock('expo-crypto', () => ({
  getRandomBytes: (n: number) => new Uint8Array(n).map((_, i) => i + 1),
}));

let tutupDb: () => void = () => undefined;

async function dbSiap(): Promise<SqlExecutor> {
  const { executor, tutup } = buatDbMemori();
  tutupDb = tutup;
  await jalankanMigrasi(executor);
  await seedKbIfNeeded(executor);
  await seedKontenIfNeeded(executor);
  await seedTopikIfNeeded(executor);
  await seedBelajarIfNeeded(executor);
  await executor.runAsync(
    `INSERT INTO users (id, nama, email, password_hash, salt, kdf, role, created_at) VALUES
     ('u1', 'Pakar', 'pakar@contoh.id', 'h', 'g', 'pbkdf2', 'pakar', '2026-12-02'),
     ('u2', 'User', 'user@contoh.id', 'h', 'g', 'pbkdf2', 'user', '2026-12-02')`,
  );
  return executor;
}

afterEach(() => {
  tutupDb();
  vi.restoreAllMocks();
});

describe('KbService — ubahHipotesis (T-506)', () => {
  let ex: SqlExecutor;
  beforeEach(async () => {
    ex = await dbSiap();
  });

  it('pakar ubah prior: nilai + diubah_pakar + log + versi naik', async () => {
    await ubahHipotesis('pakar', 'normal', { prior: 0.35 }, 'Koreksi prior', 'u1', { ex });
    const baris = await ex.getFirstAsync<{ prior: number; diubah_pakar: number }>(
      'SELECT prior, diubah_pakar FROM hipotesis WHERE id = ?',
      ['normal'],
    );
    expect(baris?.prior).toBeCloseTo(0.35);
    expect(baris?.diubah_pakar).toBe(1);
    const log = await daftarLog({ ex });
    expect(log).toHaveLength(1);
    expect(log[0].entitas).toBe('hipotesis');
    expect(log[0].entitasRef).toBe('normal');
    expect(log[0].userId).toBe('u1');
    expect(log[0].alasan).toBe('Koreksi prior');
    expect(JSON.parse(log[0].nilaiLama ?? '{}').prior).toBeCloseTo(0.3);
    expect(JSON.parse(log[0].nilaiBaru ?? '{}').prior).toBeCloseTo(0.35);
    expect(await versiKb({ ex })).toBe('0.1.1');
  });

  it('prior di luar (0,1) ditolak', async () => {
    for (const p of [0, 1, 1.5, -0.1, Number.NaN]) {
      await expect(
        ubahHipotesis('pakar', 'normal', { prior: p }, 'x', 'u1', { ex }),
      ).rejects.toThrow(PAKAR_P_TIDAK_VALID);
    }
  });

  it('tanpa alasan ditolak', async () => {
    await expect(
      ubahHipotesis('pakar', 'normal', { prior: 0.35 }, '   ', 'u1', { ex }),
    ).rejects.toThrow(PAKAR_ALASAN_WAJIB);
  });

  it('user biasa ditolak (ubahKb)', async () => {
    await expect(
      ubahHipotesis('user', 'normal', { prior: 0.35 }, 'x', 'u2', { ex }),
    ).rejects.toThrow(PAKAR_TIDAK_BOLEH_KB);
  });

  it('hipotesis tak ada ditolak (jumlah baris 0)', async () => {
    await expect(
      ubahHipotesis('pakar', 'tidak-ada', { prior: 0.35 }, 'x', 'u1', { ex }),
    ).rejects.toThrow(PAKAR_TIDAK_DITEMUKAN);
  });

  it('ganti acuan: sumber tak ada ditolak; sumber ada tersimpan', async () => {
    await expect(
      ubahHipotesis('pakar', 'normal', { acuan: ['tidak-ada'] }, 'x', 'u1', { ex }),
    ).rejects.toThrow(PAKAR_SUMBER_TIDAK_ADA);
    await ubahHipotesis(
      'pakar',
      'normal',
      { acuan: ['esc_af_2020'] },
      'Ganti acuan',
      'u1',
      { ex },
    );
    const rows = await ex.getAllAsync<{ sumber_id: string }>(
      'SELECT sumber_id FROM hipotesis_sumber WHERE hipotesis_id = ?',
      ['normal'],
    );
    expect(rows.map((r) => r.sumber_id)).toEqual(['esc_af_2020']);
  });

  it('seed ulang tidak menimpa prior yang diubah pakar', async () => {
    await ubahHipotesis('pakar', 'normal', { prior: 0.35 }, 'Koreksi', 'u1', { ex });
    await seedKbIfNeeded(ex);
    const baris = await ex.getFirstAsync<{ prior: number }>(
      'SELECT prior FROM hipotesis WHERE id = ?',
      ['normal'],
    );
    expect(baris?.prior).toBeCloseTo(0.35);
  });
});

describe('KbService — ubahVariabel (T-506)', () => {
  let ex: SqlExecutor;
  beforeEach(async () => {
    ex = await dbSiap();
  });

  it('pakar ubah pertanyaan + p biner: ya berubah, tidak dicerminkan', async () => {
    await ubahVariabel(
      'pakar',
      'onset_mendadak',
      {
        pertanyaan: 'Apakah debarannya mulai dan berhenti secara mendadak?',
        likelihood: [{ hipotesisId: 'normal', nilaiId: 'ya', p: 0.6 }],
      },
      'Koreksi likelihood',
      'u1',
      { ex },
    );
    const ya = await ex.getFirstAsync<{ p: number; diubah_pakar: number }>(
      `SELECT p, diubah_pakar FROM likelihood
       WHERE hipotesis_id = ? AND variabel_id = ? AND nilai_id = ?`,
      ['normal', 'onset_mendadak', 'ya'],
    );
    expect(ya?.p).toBeCloseTo(0.6);
    expect(ya?.diubah_pakar).toBe(1);
    const tidak = await ex.getFirstAsync<{ p: number }>(
      `SELECT p FROM likelihood
       WHERE hipotesis_id = ? AND variabel_id = ? AND nilai_id = ?`,
      ['normal', 'onset_mendadak', 'tidak'],
    );
    expect(tidak?.p).toBeCloseTo(0.4);
    const log = await daftarLog({ ex });
    expect(log.some((l) => l.entitas === 'variabel')).toBe(true);
    expect(log.some((l) => l.entitas === 'likelihood')).toBe(true);
    expect(await versiKb({ ex })).toBe('0.1.1');
  });

  it('p likelihood di luar (0,1) ditolak', async () => {
    await expect(
      ubahVariabel(
        'pakar',
        'onset_mendadak',
        { likelihood: [{ hipotesisId: 'normal', nilaiId: 'ya', p: 1 }] },
        'x',
        'u1',
        { ex },
      ),
    ).rejects.toThrow(PAKAR_P_TIDAK_VALID);
  });

  it('seed ulang tidak menimpa likelihood yang diubah pakar', async () => {
    await ubahVariabel(
      'pakar',
      'onset_mendadak',
      { likelihood: [{ hipotesisId: 'normal', nilaiId: 'ya', p: 0.6 }] },
      'Koreksi',
      'u1',
      { ex },
    );
    await seedKbIfNeeded(ex);
    const ya = await ex.getFirstAsync<{ p: number }>(
      `SELECT p FROM likelihood
       WHERE hipotesis_id = ? AND variabel_id = ? AND nilai_id = ?`,
      ['normal', 'onset_mendadak', 'ya'],
    );
    expect(ya?.p).toBeCloseTo(0.6);
  });

  it('versi naik berurutan: dua edit ⇒ 0.1.2', async () => {
    await ubahHipotesis('pakar', 'normal', { prior: 0.35 }, 'a', 'u1', { ex });
    await ubahHipotesis('pakar', 'svt', { prior: 0.1 }, 'b', 'u1', { ex });
    expect(await versiKb({ ex })).toBe('0.1.2');
  });
});

describe('KbService — status artikel/soal + tambah soal (T-506)', () => {
  let ex: SqlExecutor;
  beforeEach(async () => {
    ex = await dbSiap();
  });

  it('pakar: artikel draf → siap + divalidasi, tercatat di log', async () => {
    await ubahStatusArtikel('pakar', 'art-bayes', 'siap', 'Sudah dicek', 'u1', { ex });
    const baris = await ex.getFirstAsync<{ status: string; divalidasi: number }>(
      'SELECT status, divalidasi FROM artikel WHERE id = ?',
      ['art-bayes'],
    );
    expect(baris?.status).toBe('siap');
    expect(baris?.divalidasi).toBe(1);
    const log = await daftarLog({ ex });
    expect(log[0].entitas).toBe('artikel');
    expect(log[0].entitasRef).toBe('art-bayes');
  });

  it('status artikel tak valid ditolak; user ditolak (validasiKonten)', async () => {
    await expect(
      ubahStatusArtikel('pakar', 'art-bayes', 'ngawur' as never, 'x', 'u1', { ex }),
    ).rejects.toThrow();
    await expect(
      ubahStatusArtikel('user', 'art-bayes', 'siap', 'x', 'u2', { ex }),
    ).rejects.toThrow(PAKAR_TIDAK_BOLEH_KONTEN);
  });

  it('pakar: soal estimasi → tervalidasi, tercatat di log', async () => {
    await ubahStatusSoal('pakar', 'S-bayes-01', 'tervalidasi', 'Sudah dicek', 'u1', { ex });
    const baris = await ex.getFirstAsync<{ status: string }>(
      'SELECT status FROM soal WHERE id = ?',
      ['S-bayes-01'],
    );
    expect(baris?.status).toBe('tervalidasi');
    const log = await daftarLog({ ex });
    expect(log[0].entitas).toBe('soal');
  });

  it('tambah soal: tersimpan sebagai draf bawaan 0 + log + versi', async () => {
    const id = await tambahSoal(
      'pakar',
      {
        topikId: 'bayes',
        tipe: 'pg',
        tingkat: 1,
        pertanyaan: 'Soal baru dari pakar?',
        ilustrasiId: null,
        opsiJson: JSON.stringify(['Ya', 'Tidak']),
        kunciJson: JSON.stringify('Ya'),
        toleransi: null,
        penjelasan: 'Karena Bayes.',
        sumberId: 'wiki_bayes',
      },
      'Soal tambahan',
      'u1',
      { ex },
    );
    const baris = await ex.getFirstAsync<{ status: string; bawaan: number }>(
      'SELECT status, bawaan FROM soal WHERE id = ?',
      [id],
    );
    expect(baris?.status).toBe('draf');
    expect(baris?.bawaan).toBe(0);
    expect(await versiKb({ ex })).toBe('0.1.1');
  });

  it('tambah soal: sumber/topik tak ada atau pertanyaan kosong ditolak', async () => {
    const dasar = {
      topikId: 'bayes',
      tipe: 'pg' as const,
      tingkat: 1 as const,
      pertanyaan: 'Soal baru?',
      ilustrasiId: null,
      opsiJson: JSON.stringify(['Ya', 'Tidak']),
      kunciJson: JSON.stringify('Ya'),
      toleransi: null,
      penjelasan: 'Karena Bayes.',
      sumberId: 'wiki_bayes',
    };
    await expect(
      tambahSoal('pakar', { ...dasar, sumberId: 'tidak-ada' }, 'x', 'u1', { ex }),
    ).rejects.toThrow(PAKAR_SUMBER_TIDAK_ADA);
    await expect(
      tambahSoal('pakar', { ...dasar, topikId: 'tidak-ada' }, 'x', 'u1', { ex }),
    ).rejects.toThrow(PAKAR_TIDAK_DITEMUKAN);
    await expect(
      tambahSoal('pakar', { ...dasar, pertanyaan: '  ' }, 'x', 'u1', { ex }),
    ).rejects.toThrow();
  });
});
