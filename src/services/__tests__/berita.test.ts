// T-504: berita — CRUD Pakar/Admin (RBAC validasiKonten), daftar
// publik, feed JSON opsional (cache setelah dibuka), seed kosong.
// Vitest; repo asli atas DB memori; fetch di-stub; expo-crypto di-mock
// (rantai impornya merujuk __DEV__ — lihat pelajaran T-513).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buatDbMemori } from '../../data/__tests__/bantuanNode';
import { jalankanMigrasi } from '../../data/migrations';
import { BeritaRepository } from '../../data/repositories/berita';
import { SetelanRepository } from '../../data/repositories/setelan';
import {
  EDUKASI_BERITA_FEED_TIDAK_VALID,
  EDUKASI_BERITA_JUDUL_WAJIB,
  EDUKASI_BERITA_RINGKASAN_PANJANG,
  EDUKASI_BERITA_TIDAK_BOLEH,
  EDUKASI_BERITA_URL_TIDAK_VALID,
} from '../../content/strings';
import {
  bacaFeedUrl,
  daftarBerita,
  hapusBerita,
  muatFeed,
  simpanFeedUrl,
  tambahBerita,
  ubahBerita,
} from '../berita';

vi.mock('expo-crypto', () => ({
  getRandomBytes: (n: number) => new Uint8Array(Array.from({ length: n }, (_, i) => i + 1)),
}));

async function dbSiap() {
  const { executor, tutup } = buatDbMemori();
  await jalankanMigrasi(executor);
  await executor.runAsync(
    `INSERT INTO users (id, nama, email, password_hash, salt, kdf, role, created_at, disabled)
     VALUES ('u1', 'Alvin', 'a@contoh.id', 'hash', 'garam', 'pbkdf2', 'pakar', '2026-12-02', 0)`,
  );
  return {
    executor,
    tutup,
    repoBerita: new BeritaRepository(executor),
    repoSetelan: new SetelanRepository(executor),
  };
}

const INPUT = {
  judul: 'Studi baru soal fibrilasi atrium',
  ringkasan: 'Ringkasan singkat.',
  sumberNama: 'Jurnal Jantung',
  url: 'https://contoh.id/berita/1',
  tanggal: '2026-12-02',
};

describe('berita (T-504)', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('seed kosong: daftar awal []', async () => {
    const d = await dbSiap();
    expect(await daftarBerita({ repoBerita: d.repoBerita })).toEqual([]);
    d.tutup();
  });

  it('RBAC: user biasa ditolak tambah/ubah/hapus; pakar bisa; admin bisa', async () => {
    const d = await dbSiap();
    await expect(
      tambahBerita('user', INPUT, { repoBerita: d.repoBerita }),
    ).rejects.toThrow(EDUKASI_BERITA_TIDAK_BOLEH);
    const dibuat = await tambahBerita('pakar', INPUT, {
      repoBerita: d.repoBerita,
      penggunaId: 'u1',
    });
    expect(dibuat.judul).toBe(INPUT.judul);
    expect(dibuat.dibuatOleh).toBe('u1');
    await expect(
      ubahBerita('user', dibuat.id, { judul: 'X' }, { repoBerita: d.repoBerita }),
    ).rejects.toThrow(EDUKASI_BERITA_TIDAK_BOLEH);
    const diubah = await ubahBerita('admin', dibuat.id, { judul: 'Judul baru' }, {
      repoBerita: d.repoBerita,
    });
    expect(diubah.judul).toBe('Judul baru');
    await expect(
      hapusBerita('user', dibuat.id, { repoBerita: d.repoBerita }),
    ).rejects.toThrow(EDUKASI_BERITA_TIDAK_BOLEH);
    await hapusBerita('admin', dibuat.id, { repoBerita: d.repoBerita });
    expect(await daftarBerita({ repoBerita: d.repoBerita })).toEqual([]);
    d.tutup();
  });

  it('tamu boleh membaca daftar (sumber + tanggal tampil)', async () => {
    const d = await dbSiap();
    await tambahBerita('pakar', INPUT, { repoBerita: d.repoBerita, penggunaId: 'u1' });
    const daftar = await daftarBerita({ repoBerita: d.repoBerita });
    expect(daftar).toHaveLength(1);
    expect(daftar[0].sumberNama).toBe('Jurnal Jantung');
    expect(daftar[0].tanggal).toBe('2026-12-02');
    d.tutup();
  });

  it('validasi: judul kosong, ringkasan > 200, url bukan http(s)', async () => {
    const d = await dbSiap();
    await expect(
      tambahBerita('pakar', { ...INPUT, judul: '  ' }, { repoBerita: d.repoBerita }),
    ).rejects.toThrow(EDUKASI_BERITA_JUDUL_WAJIB);
    await expect(
      tambahBerita('pakar', { ...INPUT, ringkasan: 'x'.repeat(201) }, {
        repoBerita: d.repoBerita,
      }),
    ).rejects.toThrow(EDUKASI_BERITA_RINGKASAN_PANJANG);
    await expect(
      tambahBerita('pakar', { ...INPUT, url: 'ftp://contoh.id/x' }, {
        repoBerita: d.repoBerita,
      }),
    ).rejects.toThrow(EDUKASI_BERITA_URL_TIDAK_VALID);
    d.tutup();
  });

  it('tanggal kosong ⇒ tanggal hari ini', async () => {
    const d = await dbSiap();
    const dibuat = await tambahBerita(
      'pakar',
      { ...INPUT, tanggal: undefined },
      { repoBerita: d.repoBerita, penggunaId: 'u1' },
    );
    expect(dibuat.tanggal).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    d.tutup();
  });

  it('ilustrasiId tersimpan + terbaca kembali (R3-16)', async () => {
    const d = await dbSiap();
    const dibuat = await tambahBerita(
      'pakar',
      { ...INPUT, ilustrasiId: 'il_ekg_normal' },
      { repoBerita: d.repoBerita, penggunaId: 'u1' },
    );
    expect(dibuat.ilustrasiId).toBe('il_ekg_normal');
    const daftar = await daftarBerita({ repoBerita: d.repoBerita });
    expect(daftar).toHaveLength(1);
    expect(daftar[0]?.ilustrasiId).toBe('il_ekg_normal');
    d.tutup();
  });

  it('tanpa ilustrasiId ⇒ null; ubah bisa menambahkannya (R3-16)', async () => {
    const d = await dbSiap();
    const dibuat = await tambahBerita(
      'pakar',
      INPUT,
      { repoBerita: d.repoBerita, penggunaId: 'u1' },
    );
    expect(dibuat.ilustrasiId).toBeNull();
    const diubah = await ubahBerita(
      'pakar',
      dibuat.id,
      { ilustrasiId: 'il_konduksi' },
      { repoBerita: d.repoBerita },
    );
    expect(diubah.ilustrasiId).toBe('il_konduksi');
    d.tutup();
  });

  it('feed JSON valid ⇒ tersimpan (cache); id feed:<url>', async () => {
    const d = await dbSiap();
    const ambil = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => [
        {
          judul: 'Berita feed 1',
          ringkasan: 'Isi.',
          sumber_nama: 'Sumber Feed',
          url: 'https://feed.id/a',
          tanggal: '2026-12-01',
        },
        {
          judul: 'Berita feed 2',
          sumberNama: 'Sumber Lain',
          url: 'https://feed.id/b',
        },
      ],
    }));
    const hasil = await muatFeed('https://feed.id/berita.json', {
      ambil: ambil as unknown as typeof fetch,
      repoBerita: d.repoBerita,
    });
    expect(hasil).toEqual({ ditambah: 2 });
    const daftar = await daftarBerita({ repoBerita: d.repoBerita });
    expect(daftar).toHaveLength(2);
    expect(daftar[0].id).toBe('feed:https://feed.id/a');
    expect(daftar[0].dibuatOleh).toBeNull();
    d.tutup();
  });

  it('feed tak valid ⇒ ditolak dengan pesan jelas, tanpa ada yang tersimpan', async () => {
    const d = await dbSiap();
    const bukanArray = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ judul: 'bukan array' }),
    }));
    await expect(
      muatFeed('https://feed.id/x.json', {
        ambil: bukanArray as unknown as typeof fetch,
        repoBerita: d.repoBerita,
      }),
    ).rejects.toThrow(EDUKASI_BERITA_FEED_TIDAK_VALID);
    const tanpaUrl = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => [{ judul: 'Tanpa tautan', sumber_nama: 'S' }],
    }));
    await expect(
      muatFeed('https://feed.id/y.json', {
        ambil: tanpaUrl as unknown as typeof fetch,
        repoBerita: d.repoBerita,
      }),
    ).rejects.toThrow(/butir ke-1 tanpa url/);
    const gagal = vi.fn(async () => ({ ok: false, status: 500, json: async () => ({}) }));
    await expect(
      muatFeed('https://feed.id/z.json', {
        ambil: gagal as unknown as typeof fetch,
        repoBerita: d.repoBerita,
      }),
    ).rejects.toThrow(EDUKASI_BERITA_FEED_TIDAK_VALID);
    expect(await daftarBerita({ repoBerita: d.repoBerita })).toEqual([]);
    d.tutup();
  });

  it('feed_berita_url: baca null bila belum diatur; simpan lalu baca kembali', async () => {
    const d = await dbSiap();
    expect(await bacaFeedUrl({ repoSetelan: d.repoSetelan })).toBeNull();
    await simpanFeedUrl('https://feed.id/berita.json', { repoSetelan: d.repoSetelan });
    expect(await bacaFeedUrl({ repoSetelan: d.repoSetelan })).toBe(
      'https://feed.id/berita.json',
    );
    d.tutup();
  });

  it('feed menggantung ⇒ timeout lalu tolak FEED_TIDAK_VALID (B15)', async () => {
    const d = await dbSiap();
    const ambil = vi.fn(() => new Promise<never>(() => {}));
    await expect(
      muatFeed('https://feed.id/berita.json', {
        ambil: ambil as unknown as typeof fetch,
        repoBerita: d.repoBerita,
        batasMuatMs: 50,
      }),
    ).rejects.toThrow(EDUKASI_BERITA_FEED_TIDAK_VALID);
    expect(await daftarBerita({ repoBerita: d.repoBerita })).toEqual([]);
    d.tutup();
  });
});
