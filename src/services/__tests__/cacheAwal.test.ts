// R3-1: Cache layanan — muat sekali di startup, layar baca dari memori.
// Vitest, adapter node:sqlite. TDD: tes ditulis dulu (cacheAwal belum ada).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SOAL } from '../../content/soal';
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
  ArtikelRepository,
  GamifikasiRepository,
  KuisJawabanRepository,
  MasteryRepository,
  ProgresBacaRepository,
  TopikRepository,
} from '../../data/repositories/belajar';
import { BeritaRepository } from '../../data/repositories/berita';
import type { Pengguna } from '../../data/repositories/user';
import { PL_AWAL } from '../../engine/bkt';
import { DeteksiService } from '../deteksi';
import { KB, VERSI_KB } from '../../knowledge/seed';
import {
  bacaArtikelRingkasan,
  bacaBankSoal,
  bacaBerita,
  bacaGamifikasi,
  bacaJawabanLalu,
  bacaLencana,
  bacaMastery,
  bacaPetaHipotesis,
  bacaProgresArtikel,
  bacaProgresBelumSelesai,
  bacaRiwayatTerbaru,
  bacaSoalRingkasan,
  bacaTopik,
  batalkanCacheBelajar,
  muatCacheAwal,
} from '../cacheAwal';
import {
  beriXp,
  jawabSoal,
  tandaiArtikelSelesai,
  tandaiArtikelSelesaiDenganCobaUlang,
} from '../belajar';
import { cachePengguna, tandaiProgresLokal } from '../cacheBelajar';
import { tambahBerita } from '../berita';
import { batalkanCacheKb, ubahStatusArtikel } from '../kb';

vi.mock('expo-crypto', () => ({
  getRandomBytes: (n: number) => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { randomBytes } = require('node:crypto') as typeof import('node:crypto');
    return new Uint8Array(randomBytes(n));
  },
}));

// B17: batas muat dipersingkat supaya tes gantung tidak menunggu lama.
vi.mock('../../lib/batasWaktu', async (imporAsli) => {
  const asli = await imporAsli<typeof import('../../lib/batasWaktu')>();
  return { ...asli, BATAS_MUAT_MS: 50 };
});

// E2E-1: jalur default memakai dapatkanDb() (dynamic import expo-sqlite
// — tidak ada di Node); mock agar cache bisa dites tanpa modul native.
const mockDapatkanDb = vi.hoisted(() => vi.fn());
vi.mock('../../data/db', async (imporAsli) => {
  const asli = await imporAsli<typeof import('../../data/db')>();
  return { ...asli, dapatkanDb: mockDapatkanDb };
});

const PENGGUNA: Pengguna = {
  id: 'u1',
  nama: 'Alvin',
  email: 'a@b.c',
  passwordHash: 'h',
  salt: 's',
  kdf: 'pbkdf2',
  role: 'user',
  createdAt: '2026-12-02',
  lastLoginAt: null,
  disabled: false,
};

let tutupDb: () => void = () => undefined;
let ex: SqlExecutor;

async function dbSiap(): Promise<SqlExecutor> {
  const { executor, tutup } = buatDbMemori();
  tutupDb = tutup;
  await jalankanMigrasi(executor);
  await seedKbIfNeeded(executor);
  await seedKontenIfNeeded(executor);
  await seedTopikIfNeeded(executor);
  await seedBelajarIfNeeded(executor);
  await executor.runAsync(
    `INSERT INTO users (id, nama, email, password_hash, salt, kdf, role, created_at, disabled) VALUES
     ('u1', 'Alvin', 'a@b.c', 'h', 's', 'pbkdf2', 'user', '2026-12-02', 0),
     ('u2', 'Pakar', 'pakar@contoh.id', 'h', 'g', 'pbkdf2', 'pakar', '2026-12-02', 0)`,
  );
  await executor.runAsync(
    `INSERT INTO gamifikasi (user_id, xp, streak, streak_terpanjang, hari_aktif_terakhir, pembekuan_minggu)
     VALUES ('u1', 57, 1, 1, '2026-12-03', NULL)`,
  );
  await executor.runAsync(
    `INSERT INTO mastery (user_id, topik_id, pl, jumlah_jawab, diperbarui)
     VALUES ('u1', 'bayes', 0.35, 3, '2026-12-03T00:00:00.000Z')`,
  );
  await executor.runAsync(
    `INSERT INTO belajar_progres (user_id, artikel_id, persen, selesai, diperbarui)
     VALUES ('u1', 'art-bayes', 40, 0, '2026-12-03T00:00:00.000Z')`,
  );
  const hasil = DeteksiService.hitung({
    bpm: 'lebih_100',
    ritme: 'tidak_teratur',
    berdebar: true,
  });
  const teratas = hasil.hasil.daftar[0];
  await executor.runAsync(
    `INSERT INTO riwayat (id, user_id, mode, bukti_json, hasil_json, top_hipotesis_id, top_posterior, flags_json, kb_versi, status_data, dibuat_pada)
     VALUES ('r1', 'u1', 'awam', ?, ?, ?, ?, ?, ?, ?, '2026-12-03T00:00:00.000Z')`,
    [
      JSON.stringify({ bpm: 'lebih_100', ritme: 'tidak_teratur', berdebar: true }),
      JSON.stringify(hasil.hasil),
      teratas.id,
      teratas.posterior,
      JSON.stringify(hasil.flags),
      VERSI_KB,
      KB.status,
    ],
  );
  await executor.runAsync(
    `INSERT INTO lencana_user (user_id, lencana_id, diraih_pada)
     VALUES ('u1', 'penguasa_bayes', '2026-12-03T00:00:00.000Z')`,
  );
  return executor;
}

beforeEach(async () => {
  ex = await dbSiap();
  batalkanCacheBelajar();
  mockDapatkanDb.mockReset();
  mockDapatkanDb.mockResolvedValue(ex as never);
});

afterEach(() => {
  batalkanCacheBelajar();
  mockDapatkanDb.mockReset();
  tutupDb();
  vi.restoreAllMocks();
});

describe('cacheAwal (R3-1) — muat sekali, baca dari memori', () => {
  it('muatCacheAwal(u1) memuat 12 butir; pembaca mengembalikan data cache', async () => {
    const ringkasan = await muatCacheAwal('u1');
    expect(ringkasan.gagal).toEqual([]);
    expect(ringkasan.dimuat).toHaveLength(12);
    expect((await bacaTopik()).length).toBe(14);
    expect((await bacaArtikelRingkasan()).length).toBe(16);
    expect((await bacaBankSoal()).length).toBe(70);
    expect((await bacaSoalRingkasan()).length).toBe(70);
    expect((await bacaSoalRingkasan())[0]).not.toHaveProperty('opsiJson');
    expect(await bacaBerita()).toEqual([]);
    expect(Object.keys(await bacaPetaHipotesis()).length).toBeGreaterThan(0);
    expect((await bacaGamifikasi('u1'))?.xp).toBe(57);
    expect(await bacaProgresBelumSelesai('u1')).toHaveLength(1);
    expect((await bacaRiwayatTerbaru('u1'))?.id).toBe('r1');
    expect(await bacaMastery('u1')).toHaveLength(1);
    expect(await bacaLencana('u1')).toEqual(['penguasa_bayes']);
    expect(await bacaJawabanLalu('u1')).toEqual([]);
  });

  it('R3-9: preload memuat riwayat jawaban kuis (pemilih soal)', async () => {
    await new KuisJawabanRepository(ex).catat({
      id: 'j1',
      userId: 'u1',
      soalId: 'S-sinus-01',
      topikId: 'sinus',
      benar: 1,
      mode: 'latihan',
      plSebelum: 0.2,
      plSesudah: 0.35,
    });
    const ringkasan = await muatCacheAwal('u1');
    expect(ringkasan.dimuat).toContain('jawaban');
    const lalu = await bacaJawabanLalu('u1');
    expect(lalu).toHaveLength(1);
    expect(lalu[0].soalId).toBe('S-sinus-01');
    expect(typeof lalu[0].dijawabPada).toBe('string');
  });

  it('pembaca cache: repo hanya dipanggil 1x untuk 2x baca', async () => {
    const spyTopik = vi.spyOn(TopikRepository.prototype, 'daftar');
    const spyArtikel = vi.spyOn(ArtikelRepository.prototype, 'daftarRingkasan');
    await bacaTopik();
    await bacaTopik();
    await bacaArtikelRingkasan();
    await bacaArtikelRingkasan();
    expect(spyTopik).toHaveBeenCalledTimes(1);
    expect(spyArtikel).toHaveBeenCalledTimes(1);
  });

  it('muatCacheAwal(null) hanya memuat statik (6 butir); dinamis on-demand', async () => {
    const ringkasan = await muatCacheAwal(null);
    expect(ringkasan.dimuat).toHaveLength(6);
    expect(ringkasan.dimuat).not.toContain('gamifikasi');
    expect((await bacaTopik()).length).toBe(14);
    expect((await bacaGamifikasi('u1'))?.xp).toBe(57);
  });

  it('jawabSoal membatalkan cache mastery ⇒ bacaMastery baca ulang', async () => {
    await muatCacheAwal('u1');
    const soal = SOAL.find((s) => s.id === 'S-sinus-01') as (typeof SOAL)[number];
    await jawabSoal({
      pengguna: PENGGUNA,
      soal,
      jawaban: '60–100 kali/menit',
      mode: 'latihan',
      repoMastery: new MasteryRepository(ex),
      repoJawaban: new KuisJawabanRepository(ex),
    });
    const sesudah = await bacaMastery('u1');
    const baris = sesudah.find((m) => m.topikId === soal.topikId);
    expect(baris?.jumlahJawab).toBe(1);
    expect(baris?.pl).not.toBe(PL_AWAL);
  });

  it('tandaiArtikelSelesai membatalkan cache progres', async () => {
    await muatCacheAwal('u1');
    expect(await bacaProgresBelumSelesai('u1')).toHaveLength(1);
    await tandaiArtikelSelesai({
      pengguna: PENGGUNA,
      artikelId: 'art-bayes',
      repoProgres: new ProgresBacaRepository(ex),
    });
    expect(await bacaProgresBelumSelesai('u1')).toHaveLength(0);
  });

  it('R3-8: bacaProgresArtikel mengembalikan baris selesai; belum-selesai memfilternya', async () => {
    await muatCacheAwal('u1');
    expect(
      (await bacaProgresArtikel('u1', 'art-bayes'))?.selesai,
    ).toBe(0);
    await tandaiArtikelSelesai({
      pengguna: PENGGUNA,
      artikelId: 'art-bayes',
      repoProgres: new ProgresBacaRepository(ex),
    });
    expect(
      (await bacaProgresArtikel('u1', 'art-bayes'))?.selesai,
    ).toBe(1);
    expect(
      (await bacaProgresArtikel('u1', 'art-bayes'))?.persen,
    ).toBe(100);
    expect(await bacaProgresBelumSelesai('u1')).toHaveLength(0);
    expect(await bacaProgresArtikel('u1', 'art-tak-ada')).toBeNull();
  });

  it('beriXp membatalkan cache gamifikasi (57 + 20 = 77)', async () => {
    await muatCacheAwal('u1');
    expect((await bacaGamifikasi('u1'))?.xp).toBe(57);
    await beriXp({
      pengguna: PENGGUNA,
      kejadian: { jenis: 'artikel_selesai' },
      repoGamifikasi: new GamifikasiRepository(ex),
    });
    expect((await bacaGamifikasi('u1'))?.xp).toBe(77);
  });

  it('tambahBerita membatalkan cache berita', async () => {
    await muatCacheAwal('u1');
    expect(await bacaBerita()).toEqual([]);
    await tambahBerita(
      'admin',
      {
        judul: 'Studi baru soal fibrilasi atrium',
        ringkasan: 'Ringkasan singkat.',
        sumberNama: 'Jurnal Jantung',
        url: 'https://contoh.id/berita/1',
        tanggal: '2026-12-02',
      },
      { repoBerita: new BeritaRepository(ex) },
    );
    const daftar = await bacaBerita();
    expect(daftar).toHaveLength(1);
    expect(daftar[0].judul).toBe('Studi baru soal fibrilasi atrium');
  });

  it('ubahStatusArtikel membatalkan cache artikel (siap → draf)', async () => {
    await muatCacheAwal('u1');
    expect(
      (await bacaArtikelRingkasan()).find((a) => a.id === 'art-bayes')?.status,
    ).toBe('siap');
    await ubahStatusArtikel('pakar', 'art-bayes', 'draf', 'Validasi', 'u1', { ex });
    expect(
      (await bacaArtikelRingkasan()).find((a) => a.id === 'art-bayes')?.status,
    ).toBe('draf');
  });

  it('muatCacheAwal: satu butir gagal ⇒ lainnya tetap dimuat, tidak throw', async () => {
    const repoTopikGagal = {
      daftar: async () => {
        throw new Error('gagal');
      },
    } as unknown as TopikRepository;
    const ringkasan = await muatCacheAwal('u1', { repoTopik: repoTopikGagal });
    expect(ringkasan.gagal).toContain('topik');
    expect(ringkasan.dimuat).toContain('artikel');
    expect((await bacaArtikelRingkasan()).length).toBe(16);
  });

  it('bacaTopik tanpa cache + DB gagal ⇒ throw (pemanggil fallback)', async () => {
    const repoTopikGagal = {
      daftar: async () => {
        throw new Error('gagal');
      },
    } as unknown as TopikRepository;
    await expect(bacaTopik({ repoTopik: repoTopikGagal })).rejects.toThrow('gagal');
  });

  it('terbaru(): hanya riwayat terbaru (r2 lebih baru dari r1)', async () => {
    const hasil = DeteksiService.hitung({
      bpm: 'lebih_100',
      ritme: 'tidak_teratur',
      berdebar: true,
    });
    const teratas = hasil.hasil.daftar[0];
    await ex.runAsync(
      `INSERT INTO riwayat (id, user_id, mode, bukti_json, hasil_json, top_hipotesis_id, top_posterior, flags_json, kb_versi, status_data, dibuat_pada)
       VALUES ('r2', 'u1', 'awam', ?, ?, ?, ?, ?, ?, ?, '2026-12-03T01:00:00.000Z')`,
      [
        JSON.stringify({ bpm: 'lebih_100', ritme: 'tidak_teratur', berdebar: true }),
        JSON.stringify(hasil.hasil),
        teratas.id,
        teratas.posterior,
        JSON.stringify(hasil.flags),
        VERSI_KB,
        KB.status,
      ],
    );
    await muatCacheAwal('u1');
    expect((await bacaRiwayatTerbaru('u1'))?.id).toBe('r2');
  });

  it('R3-7: butir kb memakai anggaran KB 60 dtk, bukan 30 dtk (Mode Pakar)', async () => {
    // Akar Mode Pakar tidak bisa dibuka: butir kb di preload memakai
    // BATAS_MUAT_MS (50 di tes) — muat KB yang lambat timeout padahal
    // DEC-84 sudah memberi KB anggaran sendiri 60 dtk.
    batalkanCacheKb();
    mockDapatkanDb.mockImplementation(async () => {
      await new Promise((selesai) => setTimeout(selesai, 120));
      return ex as never;
    });
    const ringkasan = await muatCacheAwal('u1');
    expect(ringkasan.dimuat).toContain('kb');
    expect(ringkasan.gagal).not.toContain('kb');
  });
});

describe('R3-18: tandai selesai satu pernyataan + tulis lokal dulu', () => {
  function repoProgresPalsu(gagalSebanyak: number) {
    let gagalTersisa = gagalSebanyak;
    const hitung = { tandaiSelesai: 0, muat: 0, simpan: 0 };
    const repo = {
      // R3-18: percobaan hanya memanggil tandaiSelesai (SATU
      // pernyataan) — muat (baca-balik) + simpan tidak boleh dipanggil.
      tandaiSelesai: vi.fn(async () => {
        hitung.tandaiSelesai += 1;
        if (gagalTersisa > 0) {
          gagalTersisa -= 1;
          throw new Error('batas-waktu');
        }
      }),
      muat: vi.fn(async () => {
        hitung.muat += 1;
        return null;
      }),
      simpan: vi.fn(async () => {
        hitung.simpan += 1;
      }),
    } as never;
    return { repo, hitung };
  }

  function seedCacheProgres(persen: number, selesai: number) {
    cachePengguna.set('u1', {
      progres: [
        {
          userId: 'u1',
          artikelId: 'art-bayes',
          persen,
          selesai,
          diperbarui: '',
        },
      ],
    });
  }

  it('gagal 2× lalu berhasil ⇒ tersimpan, percobaan 3, tanpa muat/baca-balik', async () => {
    const { repo, hitung } = repoProgresPalsu(2);
    const hasil = await tandaiArtikelSelesaiDenganCobaUlang({
      pengguna: PENGGUNA,
      artikelId: 'art-bayes',
      repoProgres: repo,
      jedaMs: 0,
    });
    expect(hasil).toEqual({
      sudahSelesaiSebelumnya: false,
      tersimpan: true,
      percobaan: 3,
    });
    expect(hitung.tandaiSelesai).toBe(3);
    expect(hitung.muat).toBe(0);
    expect(hitung.simpan).toBe(0);
  });

  it('selalu gagal ⇒ tersimpan false sesudah 5 percobaan', async () => {
    const { repo, hitung } = repoProgresPalsu(99);
    const hasil = await tandaiArtikelSelesaiDenganCobaUlang({
      pengguna: PENGGUNA,
      artikelId: 'art-bayes',
      repoProgres: repo,
      jedaMs: 0,
    });
    expect(hasil.tersimpan).toBe(false);
    expect(hasil.percobaan).toBe(5);
    expect(hitung.tandaiSelesai).toBe(5);
  });

  it('berhasil ⇒ cache lokal jadi selesai=1 (baca-ulang tanpa DB)', async () => {
    seedCacheProgres(40, 0);
    const { repo } = repoProgresPalsu(0);
    const hasil = await tandaiArtikelSelesaiDenganCobaUlang({
      pengguna: PENGGUNA,
      artikelId: 'art-bayes',
      repoProgres: repo,
      jedaMs: 0,
    });
    expect(hasil.tersimpan).toBe(true);
    const baca = await bacaProgresArtikel('u1', 'art-bayes');
    expect(baca?.selesai).toBe(1);
    expect(baca?.persen).toBe(100);
  });

  it('cache sudah selesai=1 ⇒ sudahSelesaiSebelumnya true', async () => {
    seedCacheProgres(100, 1);
    const { repo } = repoProgresPalsu(0);
    const hasil = await tandaiArtikelSelesaiDenganCobaUlang({
      pengguna: PENGGUNA,
      artikelId: 'art-bayes',
      repoProgres: repo,
      jedaMs: 0,
    });
    expect(hasil.sudahSelesaiSebelumnya).toBe(true);
    expect(hasil.tersimpan).toBe(true);
  });

  it('tandaiProgresLokal tanpa slot progres ⇒ no-op, tidak membuat daftar palsu', () => {
    tandaiProgresLokal('u1', 'art-bayes');
    expect(cachePengguna.has('u1')).toBe(false);
  });
});
