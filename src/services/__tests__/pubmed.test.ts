// T-503: klien PubMed (PRD §14) — esearch + esummary, tanpa abstrak
// (DEC-13), batas ≤ 3/detik, cache 7 hari + label "data tersimpan".
// Vitest; fetch di-stub global; cache = repository asli atas DB memori.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buatDbMemori } from '../../data/__tests__/bantuanNode';
import { jalankanMigrasi } from '../../data/migrations';
import { JurnalCacheRepository } from '../../data/repositories/jurnal';
import { seedKbIfNeeded } from '../../data/seed';
import { buatKlienPubMed, kueriHipotesis } from '../pubmed';

function tanggapanJson(data: unknown): Response {
  return { ok: true, status: 200, json: async () => data } as Response;
}

const ESEARCH_FA = {
  esearchresult: { count: '2', retmax: '10', idlist: ['123', '456'] },
};

const ESUMMARY_FA = {
  result: {
    uids: ['123', '456'],
    '123': {
      uid: '123',
      title: 'Atrial fibrillation: a review',
      authors: [{ name: 'Smith J' }, { name: 'Doe A' }, { name: 'Lee K' }, { name: 'Tan M' }],
      source: 'Heart Rhythm',
      pubdate: '2021 Jan 5',
      elocationid: 'doi: 10.1016/j.hrthm.2021.01.001',
    },
    '456': {
      uid: '456',
      title: 'Managing AF in practice',
      authors: [{ name: 'Roe P' }],
      source: 'Lancet',
      pubdate: '2020',
      elocationid: '',
    },
  },
};

async function dbSiap() {
  const { executor, tutup } = buatDbMemori();
  await jalankanMigrasi(executor);
  // FK jurnal_cache.hipotesis_id ⇒ hipotesis harus ada (seed KB).
  await seedKbIfNeeded(executor);
  return { executor, tutup, repoCache: new JurnalCacheRepository(executor) };
}

describe('kueriHipotesis (T-503, PRD §14)', () => {
  it('per hipotesis: "<kata kunci>"[Title] AND review[pt]; normal ⇒ cardiac arrhythmia', () => {
    expect(kueriHipotesis('fibrilasi_atrium')).toBe(
      '"atrial fibrillation"[Title] AND review[pt]',
    );
    expect(kueriHipotesis('normal')).toBe('"cardiac arrhythmia"[Title] AND review[pt]');
    expect(kueriHipotesis('wpw')).toBe(
      '"Wolff-Parkinson-White syndrome"[Title] AND review[pt]',
    );
    expect(kueriHipotesis('sinus_takikardia')).toBe(
      '"sinus tachycardia"[Title] AND review[pt]',
    );
    expect(kueriHipotesis('blok_av')).toBe('"atrioventricular block"[Title] AND review[pt]');
  });
});

describe('cariJurnal + ringkasanJurnal (T-503)', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('esearch lalu esummary ⇒ judul/penulis/jurnal/tahun/tautan, tanpa abstrak', async () => {
    const d = await dbSiap();
    const ambil = vi.fn(async (url: string) => {
      if (url.includes('esearch.fcgi')) return tanggapanJson(ESEARCH_FA);
      return tanggapanJson(ESUMMARY_FA);
    });
    const klien = buatKlienPubMed({
      ambil: ambil as unknown as typeof fetch,
      repoCache: d.repoCache,
    });
    const hasil = await klien.cariJurnal(
      kueriHipotesis('fibrilasi_atrium'),
      'fibrilasi_atrium',
    );
    expect(hasil.dariCache).toBe(false);
    expect(hasil.jurnal).toHaveLength(2);
    expect(hasil.jurnal[0]).toEqual({
      pmid: '123',
      judul: 'Atrial fibrillation: a review',
      penulis: 'Smith J, Doe A, Lee K dkk.',
      jurnal: 'Heart Rhythm',
      tahun: 2021,
      doi: '10.1016/j.hrthm.2021.01.001',
      url: 'https://pubmed.ncbi.nlm.nih.gov/123/',
    });
    expect(hasil.jurnal[1].tahun).toBe(2020);
    expect(hasil.jurnal[1].doi).toBeNull();
    expect('abstrak' in (hasil.jurnal[0] as unknown as Record<string, unknown>)).toBe(false);
    expect(ambil).toHaveBeenCalledTimes(2);
    expect(ambil.mock.calls[0][0] as string).toContain('esearch.fcgi');
    expect(ambil.mock.calls[0][0] as string).toContain('retmax=10');
    expect(ambil.mock.calls[0][0] as string).toContain('sort=relevance');
    expect(ambil.mock.calls[1][0] as string).toContain('esummary.fcgi');
    expect(ambil.mock.calls[1][0] as string).toContain('id=123%2C456');
    d.tutup();
  });

  it('esearch kosong ⇒ [] tanpa memanggil esummary', async () => {
    const d = await dbSiap();
    const ambil = vi.fn(async () =>
      tanggapanJson({ esearchresult: { count: '0', idlist: [] } }),
    );
    const klien = buatKlienPubMed({
      ambil: ambil as unknown as typeof fetch,
      repoCache: d.repoCache,
    });
    const hasil = await klien.cariJurnal(kueriHipotesis('brugada'), 'brugada');
    expect(hasil.jurnal).toEqual([]);
    expect(hasil.dariCache).toBe(false);
    expect(ambil).toHaveBeenCalledTimes(1);
    d.tutup();
  });

  it('hasil tersimpan ke cache (dengan hipotesis_id)', async () => {
    const d = await dbSiap();
    const ambil = vi.fn(async (url: string) => {
      if (url.includes('esearch.fcgi')) return tanggapanJson(ESEARCH_FA);
      return tanggapanJson(ESUMMARY_FA);
    });
    const klien = buatKlienPubMed({
      ambil: ambil as unknown as typeof fetch,
      repoCache: d.repoCache,
    });
    await klien.cariJurnal(kueriHipotesis('fibrilasi_atrium'), 'fibrilasi_atrium');
    const tersimpan = await d.repoCache.daftar('fibrilasi_atrium');
    expect(tersimpan).toHaveLength(2);
    expect(tersimpan[0].pmid).toBe('123');
    expect(tersimpan[0].hipotesisId).toBe('fibrilasi_atrium');
    d.tutup();
  });

  it('offline ⇒ cache segar (≤ 7 hari) + dariCache true; cache basi dibuang', async () => {
    const d = await dbSiap();
    const sekarang = new Date('2026-12-02T10:00:00.000Z');
    await d.repoCache.simpan({
      pmid: '123',
      judul: 'Atrial fibrillation: a review',
      penulis: 'Smith J',
      jurnal: 'Heart Rhythm',
      tahun: 2021,
      doi: null,
      url: 'https://pubmed.ncbi.nlm.nih.gov/123/',
      hipotesisId: 'fibrilasi_atrium',
      diambilPada: '2026-12-01T10:00:00.000Z',
    });
    await d.repoCache.simpan({
      pmid: '999',
      judul: 'Artikel basi',
      penulis: null,
      jurnal: null,
      tahun: null,
      doi: null,
      url: 'https://pubmed.ncbi.nlm.nih.gov/999/',
      hipotesisId: 'fibrilasi_atrium',
      diambilPada: '2026-11-20T10:00:00.000Z',
    });
    const ambil = vi.fn(async () => {
      throw new Error('jaringan mati');
    });
    const klien = buatKlienPubMed({
      ambil: ambil as unknown as typeof fetch,
      repoCache: d.repoCache,
      kini: () => sekarang.getTime(),
    });
    const hasil = await klien.cariJurnal(
      kueriHipotesis('fibrilasi_atrium'),
      'fibrilasi_atrium',
    );
    expect(hasil.dariCache).toBe(true);
    expect(hasil.jurnal).toHaveLength(1);
    expect(hasil.jurnal[0].pmid).toBe('123');
    d.tutup();
  });

  it('offline tanpa cache ⇒ [] + dariCache true', async () => {
    const d = await dbSiap();
    const ambil = vi.fn(async () => {
      throw new Error('jaringan mati');
    });
    const klien = buatKlienPubMed({
      ambil: ambil as unknown as typeof fetch,
      repoCache: d.repoCache,
    });
    const hasil = await klien.cariJurnal(kueriHipotesis('svt'), 'svt');
    expect(hasil).toEqual({ jurnal: [], dariCache: true });
    d.tutup();
  });

  it('batas laju: panggilan kedua menunggu ≥ 334 ms', async () => {
    const d = await dbSiap();
    let jam = 1000000;
    const jeda: number[] = [];
    const ambil = vi.fn(async (url: string) => {
      if (url.includes('esearch.fcgi')) return tanggapanJson(ESEARCH_FA);
      return tanggapanJson(ESUMMARY_FA);
    });
    const klien = buatKlienPubMed({
      ambil: ambil as unknown as typeof fetch,
      repoCache: d.repoCache,
      kini: () => jam,
      tunggu: async (ms: number) => {
        jeda.push(ms);
        jam += ms;
      },
    });
    await klien.cariJurnal(kueriHipotesis('fibrilasi_atrium'), 'fibrilasi_atrium');
    await klien.cariJurnal(kueriHipotesis('svt'), 'svt');
    expect(jeda).toContain(334);
    d.tutup();
  });

  it('ringkasanJurnal(pmids) memanggil esummary saja', async () => {
    const d = await dbSiap();
    const ambil = vi.fn(async (_url: string) => tanggapanJson(ESUMMARY_FA));
    const klien = buatKlienPubMed({
      ambil: ambil as unknown as typeof fetch,
      repoCache: d.repoCache,
    });
    const hasil = await klien.ringkasanJurnal(['123', '456']);
    expect(hasil).toHaveLength(2);
    expect(hasil[0].pmid).toBe('123');
    expect(ambil).toHaveBeenCalledTimes(1);
    expect(ambil.mock.calls[0][0] as string).toContain('id=123%2C456');
    d.tutup();
  });

  it('fetch menggantung ⇒ timeout lalu cache segar + dariCache true (B15)', async () => {
    const d = await dbSiap();
    const sekarang = new Date('2026-12-02T10:00:00.000Z');
    await d.repoCache.simpan({
      pmid: '123',
      judul: 'Atrial fibrillation: a review',
      penulis: 'Smith J',
      jurnal: 'Heart Rhythm',
      tahun: 2021,
      doi: null,
      url: 'https://pubmed.ncbi.nlm.nih.gov/123/',
      hipotesisId: 'fibrilasi_atrium',
      diambilPada: '2026-12-01T10:00:00.000Z',
    });
    const ambil = vi.fn(() => new Promise<never>(() => {}));
    const klien = buatKlienPubMed({
      ambil: ambil as unknown as typeof fetch,
      repoCache: d.repoCache,
      kini: () => sekarang.getTime(),
      batasMuatMs: 50,
    });
    const hasil = await klien.cariJurnal(
      kueriHipotesis('fibrilasi_atrium'),
      'fibrilasi_atrium',
    );
    expect(hasil.dariCache).toBe(true);
    expect(hasil.jurnal).toHaveLength(1);
    expect(hasil.jurnal[0].pmid).toBe('123');
    d.tutup();
  });
});

describe('R3-19: Jurnal — cache dulu, semua fase berbatas, tanpa spinner tanpa ujung', () => {
  it('simpan cache menggantung ⇒ hasil jaringan tetap kembali', async () => {
    const d = await dbSiap();
    const ambil = vi.fn(async (url: string) => {
      if (url.includes('esearch.fcgi')) return tanggapanJson(ESEARCH_FA);
      return tanggapanJson(ESUMMARY_FA);
    });
    const repoGantung = {
      simpan: vi.fn(() => new Promise<never>(() => {})),
      daftar: vi.fn(async () => []),
    } as never;
    // Pembatas laju 334 ms (esearch → esummary) harus instan di tes —
    // kalau pakai waktu asli, anggaran 50 ms habis di jeda itu, bukan
    // di simpan cache yang sedang diuji.
    let jam = 1000000;
    const klien = buatKlienPubMed({
      ambil: ambil as unknown as typeof fetch,
      repoCache: repoGantung,
      kini: () => jam,
      tunggu: async (ms: number) => {
        jam += ms;
      },
      batasMuatMs: 50,
    });
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const hasil = await klien.cariJurnal(
      kueriHipotesis('fibrilasi_atrium'),
      'fibrilasi_atrium',
    );
    expect(hasil.dariCache).toBe(false);
    expect(hasil.jurnal).toHaveLength(2);
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('[jurnal]'),
      expect.anything(),
    );
    warn.mockRestore();
    d.tutup();
  });

  it('baca cache menggantung saat offline ⇒ [] + dariCache true', async () => {
    const ambil = vi.fn(async () => {
      throw new Error('jaringan mati');
    });
    const repoGantung = {
      simpan: vi.fn(async () => {}),
      daftar: vi.fn(() => new Promise<never>(() => {})),
    } as never;
    const klien = buatKlienPubMed({
      ambil: ambil as unknown as typeof fetch,
      repoCache: repoGantung,
      batasMuatMs: 50,
    });
    const hasil = await klien.cariJurnal(kueriHipotesis('svt'), 'svt');
    expect(hasil).toEqual({ jurnal: [], dariCache: true });
  });

  it('bacaJurnalCache: segar dikembalikan, basi dibuang; repo gagal ⇒ []', async () => {
    const d = await dbSiap();
    const sekarang = new Date('2026-12-02T10:00:00.000Z');
    await d.repoCache.simpan({
      pmid: '123',
      judul: 'Atrial fibrillation: a review',
      penulis: 'Smith J',
      jurnal: 'Heart Rhythm',
      tahun: 2021,
      doi: null,
      url: 'https://pubmed.ncbi.nlm.nih.gov/123/',
      hipotesisId: 'fibrilasi_atrium',
      diambilPada: '2026-12-01T10:00:00.000Z',
    });
    await d.repoCache.simpan({
      pmid: '999',
      judul: 'Artikel basi',
      penulis: null,
      jurnal: null,
      tahun: null,
      doi: null,
      url: 'https://pubmed.ncbi.nlm.nih.gov/999/',
      hipotesisId: 'fibrilasi_atrium',
      diambilPada: '2026-11-20T10:00:00.000Z',
    });
    const klien = buatKlienPubMed({
      repoCache: d.repoCache,
      kini: () => sekarang.getTime(),
    });
    const segar = await klien.bacaJurnalCache('fibrilasi_atrium');
    expect(segar).toHaveLength(1);
    expect(segar[0].pmid).toBe('123');
    const klienRusak = buatKlienPubMed({
      repoCache: {
        daftar: vi.fn(async () => {
          throw new Error('db mati');
        }),
        simpan: vi.fn(),
      } as never,
    });
    expect(await klienRusak.bacaJurnalCache('fibrilasi_atrium')).toEqual([]);
    d.tutup();
  });
});
