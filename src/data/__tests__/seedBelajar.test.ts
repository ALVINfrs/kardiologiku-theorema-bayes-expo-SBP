// T-511: seed artikel + soal — DB segar terisi 16 artikel + 70 soal,
// cek-paham merujuk soal yang ada, dan idempotent. Vitest, adapter
// node:sqlite.
import { describe, expect, it } from 'vitest';
import { ID_ASET_VIDEO } from '../../ui/belajar/videoAset';
import { ID_ASET_GIF } from '../../content/gif';
import { buatDbMemori } from './bantuanNode';
import { inisialisasiDb } from '../init';

describe('seed belajar (T-511)', () => {
  it('DB segar: 16 artikel + 70 soal', async () => {
    const { executor, tutup } = buatDbMemori();
    await inisialisasiDb(executor);
    const a = await executor.getFirstAsync<{ n: number }>(
      'SELECT COUNT(*) AS n FROM artikel',
    );
    const s = await executor.getFirstAsync<{ n: number }>(
      'SELECT COUNT(*) AS n FROM soal',
    );
    expect(a?.n).toBe(16);
    expect(s?.n).toBe(70);
    tutup();
  });

  it('setiap cek-paham merujuk soal yang ada', async () => {
    const { executor, tutup } = buatDbMemori();
    await inisialisasiDb(executor);
    const baris = await executor.getAllAsync<{ blok_json: string }>(
      'SELECT blok_json FROM artikel',
    );
    const soal = await executor.getAllAsync<{ id: string }>('SELECT id FROM soal');
    const idSoal = new Set(soal.map((x) => x.id));
    for (const b of baris) {
      const blok = JSON.parse(b.blok_json) as { tipe: string; soalId?: string }[];
      for (const blokSatu of blok) {
        if (blokSatu.tipe === 'cek-paham') {
          expect(idSoal.has(blokSatu.soalId as string)).toBe(true);
        }
      }
    }
    tutup();
  });

  it('artikel konduksi punya 2 blok video bundel + assetId terdaftar', async () => {
    const { executor, tutup } = buatDbMemori();
    await inisialisasiDb(executor);
    const baris = await executor.getFirstAsync<{ blok_json: string }>(
      "SELECT blok_json FROM artikel WHERE id = 'art-konduksi-ekg'",
    );
    const blok = JSON.parse(baris?.blok_json ?? '[]') as {
      tipe: string;
      sumber?: string;
      assetId?: string;
    }[];
    const video = blok.filter((b) => b.tipe === 'video' && b.sumber === 'bundel');
    expect(video.map((b) => b.assetId)).toEqual(['konduksi', 'ekg-dasar']);
    for (const b of video) {
      expect(b.sumber).toBe('bundel');
      expect(
        (ID_ASET_VIDEO as readonly string[]).includes(b.assetId as string),
      ).toBe(true);
    }
    tutup();
  });

  it('artikel konduksi + tanda bahaya punya blok video youtube (DEC-79)', async () => {
    const { executor, tutup } = buatDbMemori();
    await inisialisasiDb(executor);
    for (const [id, url] of [
      [
        'art-konduksi-ekg',
        [
          'https://www.youtube.com/watch?v=RYZ4daFwMa8',
          'https://www.youtube.com/watch?v=j8Y8ONy9Fpw',
        ],
      ],
      [
        'art-tanda-bahaya',
        ['https://www.youtube.com/watch?v=i58_MiLjAIg'],
      ],
    ] as [string, string[]][]) {
      const baris = await executor.getFirstAsync<{ blok_json: string }>(
        `SELECT blok_json FROM artikel WHERE id = '${id}'`,
      );
      const blok = JSON.parse(baris?.blok_json ?? '[]') as {
        tipe: string;
        sumber?: string;
        url?: string;
      }[];
      const yt = blok.filter(
        (b) => b.tipe === 'video' && b.sumber === 'youtube',
      );
      expect(yt.map((b) => b.url)).toEqual(url);
    }
    tutup();
  });

  it('artikel konduksi + sinus normal punya blok gif + assetId terdaftar', async () => {
    const { executor, tutup } = buatDbMemori();
    await inisialisasiDb(executor);
    for (const [id, gif] of [
      ['art-konduksi-ekg', ['konduksi', 'strip-ekg']],
      ['art-sinus-normal', ['jantung']],
    ] as [string, string[]][]) {
      const baris = await executor.getFirstAsync<{ blok_json: string }>(
        `SELECT blok_json FROM artikel WHERE id = '${id}'`,
      );
      const blok = JSON.parse(baris?.blok_json ?? '[]') as {
        tipe: string;
        asetId?: string;
      }[];
      const gifBlok = blok.filter((b) => b.tipe === 'gif');
      expect(gifBlok.map((b) => b.asetId)).toEqual(gif);
      for (const b of gifBlok) {
        expect(
          (ID_ASET_GIF as readonly string[]).includes(b.asetId as string),
        ).toBe(true);
      }
    }
    tutup();
  });

  it('artikel tanda bahaya punya blok video bundel nadi-bahaya', async () => {
    const { executor, tutup } = buatDbMemori();
    await inisialisasiDb(executor);
    const baris = await executor.getFirstAsync<{ blok_json: string }>(
      "SELECT blok_json FROM artikel WHERE id = 'art-tanda-bahaya'",
    );
    const blok = JSON.parse(baris?.blok_json ?? '[]') as {
      tipe: string;
      sumber?: string;
      assetId?: string;
    }[];
    const video = blok.filter((b) => b.tipe === 'video' && b.sumber === 'bundel');
    expect(video.map((b) => b.assetId)).toEqual(['nadi-bahaya']);
    for (const b of video) {
      expect(b.sumber).toBe('bundel');
      expect(
        (ID_ASET_VIDEO as readonly string[]).includes(b.assetId as string),
      ).toBe(true);
    }
    tutup();
  });

  it('idempotent: seed kedua tidak menambah baris', async () => {
    const { executor, tutup } = buatDbMemori();
    await inisialisasiDb(executor);
    await inisialisasiDb(executor);
    const a = await executor.getFirstAsync<{ n: number }>(
      'SELECT COUNT(*) AS n FROM artikel',
    );
    const s = await executor.getFirstAsync<{ n: number }>(
      'SELECT COUNT(*) AS n FROM soal',
    );
    expect(a?.n).toBe(16);
    expect(s?.n).toBe(70);
    tutup();
  });
});
