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
import { parseBasisPengetahuan } from '../../knowledge/validate';
import type { BasisPengetahuan } from '../../engine/types';
import {
  batalkanCacheKb,
  daftarLog,
  eksporKb,
  imporKb,
  muatKb,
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

// E2E-1: jalur default muatKb() memanggil dapatkanDb() (dynamic import
// expo-sqlite — tidak ada di Node); mock agar cache bisa dites tanpa modul
// native. Tes yang ada memakai DI ({ ex }) sehingga tidak tersentuh mock ini.
// vi.hoisted: pabrik vi.mock di-hoist di atas deklarasi const biasa.
const mockDapatkanDb = vi.hoisted(() => vi.fn());
vi.mock('../../data/db', async (imporAsli) => {
  const asli = await imporAsli<typeof import('../../data/db')>();
  return { ...asli, dapatkanDb: mockDapatkanDb };
});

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

describe('KbService — ekspor/impor KB JSON (T-507)', () => {
  let ex: SqlExecutor;
  beforeEach(async () => {
    ex = await dbSiap();
  });

  async function priorDariDb(id: string): Promise<number> {
    const baris = await ex.getFirstAsync<{ prior: number }>(
      'SELECT prior FROM hipotesis WHERE id = ?',
      [id],
    );
    return baris?.prior ?? -1;
  }

  it('ekspor menghasilkan JSON sesuai skema seed', async () => {
    const json = await eksporKb({ ex });
    const kb = parseBasisPengetahuan(JSON.parse(json));
    expect(kb.hipotesis).toHaveLength(12);
    expect(kb.variabel).toHaveLength(24);
    expect(kb.hipotesis[0].prior).toBeCloseTo(0.3);
    expect(kb.versi).toBe('0.1.0');
  });

  it('ekspor → impor menghasilkan KB identik (versi naik 1)', async () => {
    const json = await eksporKb({ ex });
    const diekspor = parseBasisPengetahuan(JSON.parse(json));
    await ubahHipotesis('pakar', 'normal', { prior: 0.35 }, 'Ubah dulu', 'u1', { ex });
    expect(await priorDariDb('normal')).toBeCloseTo(0.35);
    const hasil = await imporKb('pakar', json, 'Kembalikan dari ekspor', 'u1', { ex });
    expect(hasil.ok).toBe(true);
    expect(await priorDariDb('normal')).toBeCloseTo(0.3);
    expect(await versiKb({ ex })).toBe('0.1.2');
    const sesudah = await muatKb({ ex });
    expect({ ...sesudah, versi: diekspor.versi }).toEqual(diekspor);
    const log = await daftarLog({ ex });
    expect(log[0].entitas).toBe('kb');
  });

  it('impor dengan prior diubah (jumlah tetap 1) ⇒ prior baru tersimpan', async () => {
    const json = await eksporKb({ ex });
    const data = JSON.parse(json) as { hipotesis: { id: string; prior: number }[] };
    for (const h of data.hipotesis) {
      if (h.id === 'normal') h.prior = 0.25;
      if (h.id === 'svt') h.prior = 0.14;
    }
    const hasil = await imporKb('pakar', JSON.stringify(data), 'Koreksi prior', 'u1', {
      ex,
    });
    expect(hasil.ok).toBe(true);
    expect(await priorDariDb('normal')).toBeCloseTo(0.25);
    expect(await priorDariDb('svt')).toBeCloseTo(0.14);
  });

  it('data rusak ditolak dengan pesan jelas; DB tidak berubah', async () => {
    const rusak: [string, string][] = [
      ['bukan json', 'JSON'],
      ['{"versi":"0.1.0"}', 'tidak valid'],
      [JSON.stringify({ ...(JSON.parse(await eksporKb({ ex })) as object), hipotesis: [] }), 'Jumlah prior'],
    ];
    for (const [json, kata] of rusak) {
      const hasil = await imporKb('pakar', json, 'x', 'u1', { ex });
      expect(hasil.ok).toBe(false);
      if (!hasil.ok) expect(hasil.galat).toContain(kata);
    }
    const data = JSON.parse(await eksporKb({ ex })) as {
      hipotesis: { id: string; prior: number }[];
    };
    for (const h of data.hipotesis) {
      if (h.id === 'normal') h.prior = 0.5;
    }
    const hasil = await imporKb('pakar', JSON.stringify(data), 'x', 'u1', { ex });
    expect(hasil.ok).toBe(false);
    if (!hasil.ok) expect(hasil.galat).toContain('Jumlah prior');
    expect(await priorDariDb('normal')).toBeCloseTo(0.3);
    expect(await versiKb({ ex })).toBe('0.1.0');
  });

  it('ubah ID hipotesis atau variabel saat impor ditolak', async () => {
    // Ganti ID (bukan hapus): parse lolos (jumlah prior tetap 1, panjang
    // baris tetap 12) — yang menolak harus pemeriksaan struktur.
    const data = JSON.parse(await eksporKb({ ex })) as {
      hipotesis: { id: string; prior: number }[];
      variabel: { id: string }[];
    };
    data.hipotesis[data.hipotesis.length - 1].id = 'blok_av_baru';
    const hasil = await imporKb('pakar', JSON.stringify(data), 'x', 'u1', { ex });
    expect(hasil.ok).toBe(false);
    if (!hasil.ok) expect(hasil.galat).toContain('tidak boleh');
    const data2 = JSON.parse(await eksporKb({ ex })) as {
      hipotesis: { id: string; prior: number }[];
      variabel: { id: string }[];
    };
    data2.variabel[0].id = 'bpm_baru';
    const hasil2 = await imporKb('pakar', JSON.stringify(data2), 'x', 'u1', { ex });
    expect(hasil2.ok).toBe(false);
    if (!hasil2.ok) expect(hasil2.galat).toContain('tidak boleh');
    expect(await priorDariDb('normal')).toBeCloseTo(0.3);
  });

  it('impor sebagai user atau tanpa alasan ditolak', async () => {
    const json = await eksporKb({ ex });
    const sebagaiUser = await imporKb('user', json, 'x', 'u2', { ex });
    expect(sebagaiUser.ok).toBe(false);
    const tanpaAlasan = await imporKb('pakar', json, '   ', 'u1', { ex });
    expect(tanpaAlasan.ok).toBe(false);
    expect(await versiKb({ ex })).toBe('0.1.0');
  });
});

describe('KbService — cache KB di memori (E2E-1: Mode Pakar ≤5 dtk)', () => {
  let ex: SqlExecutor;
  let spyMuat: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    ex = await dbSiap();
    batalkanCacheKb();
    mockDapatkanDb.mockReset();
    mockDapatkanDb.mockResolvedValue(ex as never);
    const { KbRepository } = await import('../../data/repositories/kb');
    spyMuat = vi.spyOn(KbRepository.prototype, 'muat');
  });

  afterEach(() => {
    batalkanCacheKb();
    mockDapatkanDb.mockReset();
  });

  it('muatKb() 2x jalur default ⇒ repo.muat 1x (cache)', async () => {
    const a = await muatKb();
    const b = await muatKb();
    expect(a.versi).toBe(b.versi);
    expect(a.hipotesis).toHaveLength(12);
    expect(spyMuat).toHaveBeenCalledTimes(1);
  });

  it('muatKb() jalur DI tidak memakai cache (2x ⇒ repo 2x)', async () => {
    await muatKb({ ex });
    await muatKb({ ex });
    expect(spyMuat).toHaveBeenCalledTimes(2);
  });

  it('ubahHipotesis membatalkan cache ⇒ muatKb() baca ulang', async () => {
    await muatKb();
    expect(spyMuat).toHaveBeenCalledTimes(1);
    await ubahHipotesis('pakar', 'normal', { prior: 0.35 }, 'Koreksi', 'u1', { ex });
    await muatKb();
    expect(spyMuat).toHaveBeenCalledTimes(2);
  });

  it('ubahStatusArtikel membatalkan cache ⇒ muatKb() baca ulang', async () => {
    await muatKb();
    await ubahStatusArtikel('pakar', 'art-bayes', 'siap', 'Validasi', 'u1', { ex });
    await muatKb();
    expect(spyMuat).toHaveBeenCalledTimes(2);
  });

  it('R2-4: dua muatKb() bersamaan berbagi satu janji (repo.muat 1x)', async () => {
    let selesaikanMuat: (kb: BasisPengetahuan) => void = () => {};
    const janjiMuat = new Promise<BasisPengetahuan>((selesai) => {
      selesaikanMuat = selesai;
    });
    spyMuat.mockImplementation(() => janjiMuat);
    const a = muatKb();
    const b = muatKb();
    // Beri waktu konteks selesai: muat pertama jalan, muat kedua harus
    // berbagi janji yang sama — dengan kode lama repo.muat dipanggil 2x.
    // (Identitas janji tidak bisa dites: muatKb() async membungkus janji
    // dalam janji baru, jadi yang dites adalah efeknya — 1x muat.)
    await new Promise((selesai) => setTimeout(selesai, 0));
    expect(spyMuat).toHaveBeenCalledTimes(1);
    const kbPalsu = {
      versi: '0.1.0',
      status: 'estimasi',
      catatan: '',
      acuan: {},
      hipotesis: [],
      variabel: [],
      likelihood: [],
    } as unknown as BasisPengetahuan;
    selesaikanMuat(kbPalsu);
    await expect(a).resolves.toBe(kbPalsu);
    await expect(b).resolves.toBe(kbPalsu);
    expect(spyMuat).toHaveBeenCalledTimes(1);
    // Sesudah selesai, muat berikut kena cache (bukan muat ulang).
    await expect(muatKb()).resolves.toBe(kbPalsu);
    expect(spyMuat).toHaveBeenCalledTimes(1);
  });
});
