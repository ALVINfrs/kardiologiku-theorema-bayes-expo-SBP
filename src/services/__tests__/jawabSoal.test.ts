// T-513: jawabSoal — tiap jawaban memperbarui mastery + kuis_jawaban
// (User+), tamu tidak menulis DB. Vitest, adapter node:sqlite +
// repository disuntik (tanpa dapatkanDb). expo-crypto di-mock
// (modul aslinya menarik rantai expo yang butuh __DEV__).
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SOAL } from '../../content/soal';
import { buatDbMemori } from '../../data/__tests__/bantuanNode';
import { jalankanMigrasi } from '../../data/migrations';
import {
  GamifikasiRepository,
  KuisJawabanRepository,
  KuisSkorRepository,
  LencanaRepository,
  MasteryRepository,
  ProgresBacaRepository,
} from '../../data/repositories/belajar';
import type { Pengguna } from '../../data/repositories/user';
import { seedBelajarIfNeeded, seedKbIfNeeded, seedKontenIfNeeded, seedTopikIfNeeded } from '../../data/seed';
import {
  jawabSoal,
  prosesJawabanKuis,
  tungguAntreanKuis,
  xpOptimisUntukJawaban,
} from '../belajar';
import { batalkanCacheBelajar, cachePengguna } from '../cacheBelajar';

vi.mock('expo-crypto', () => ({
  getRandomBytes: (n: number) => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { randomBytes } = require('node:crypto') as typeof import('node:crypto');
    return new Uint8Array(randomBytes(n));
  },
}));

// B17: batas muat dipersingkat supaya tes gantung tidak menunggu 5 detik.
vi.mock('../../lib/batasWaktu', async (imporAsli) => {
  const asli = await imporAsli<typeof import('../../lib/batasWaktu')>();
  return { ...asli, BATAS_MUAT_MS: 50 };
});

const PENGGUNA_SQL =
  "INSERT INTO users (id, nama, email, password_hash, salt, kdf, role, created_at, disabled) VALUES ('u1', 'Alvin', 'a@b.c', 'h', 's', 'pbkdf2', 'user', '2026-12-02', 0)";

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

describe('jawabSoal (T-513)', () => {
  it('jawaban benar ⇒ mastery naik + kuis_jawaban tercatat', async () => {
    const { executor, tutup } = buatDbMemori();
    await jalankanMigrasi(executor);
    await seedKbIfNeeded(executor);
    await seedKontenIfNeeded(executor);
    await seedTopikIfNeeded(executor);
    await seedBelajarIfNeeded(executor);
    await executor.runAsync(PENGGUNA_SQL);
    const repoM = new MasteryRepository(executor);
    const repoJ = new KuisJawabanRepository(executor);
    const soal = SOAL.find((s) => s.id === 'S-sinus-01') as (typeof SOAL)[number];
    const h = await jawabSoal({
      pengguna: PENGGUNA,
      soal,
      jawaban: '60–100 kali/menit',
      mode: 'latihan',
      repoMastery: repoM,
      repoJawaban: repoJ,
    });
    expect(h.benar).toBe(true);
    expect(h.plSebelum).toBe(0.2);
    expect(h.plSesudah).toBeCloseTo(0.5526, 4);
    const m = await repoM.muat('u1', 'sinus');
    expect(m?.pl).toBeCloseTo(0.5526, 4);
    expect(m?.jumlahJawab).toBe(1);
    const daftar = await repoJ.daftar('u1');
    expect(daftar).toHaveLength(1);
    expect(daftar[0].soalId).toBe('S-sinus-01');
    expect(daftar[0].benar).toBe(1);
    tutup();
  });

  it('jawaban salah ⇒ mastery turun; tamu tidak menulis DB', async () => {
    const { executor, tutup } = buatDbMemori();
    await jalankanMigrasi(executor);
    await seedKbIfNeeded(executor);
    await seedKontenIfNeeded(executor);
    await seedTopikIfNeeded(executor);
    await seedBelajarIfNeeded(executor);
    await executor.runAsync(PENGGUNA_SQL);
    const repoM = new MasteryRepository(executor);
    const repoJ = new KuisJawabanRepository(executor);
    const soal = SOAL.find((s) => s.id === 'S-sinus-01') as (typeof SOAL)[number];
    const h = await jawabSoal({
      pengguna: PENGGUNA,
      soal,
      jawaban: '40–60 kali/menit',
      mode: 'latihan',
      repoMastery: repoM,
      repoJawaban: repoJ,
    });
    expect(h.benar).toBe(false);
    expect(h.plSesudah).toBeCloseTo(0.1774, 4);
    const tamu = await jawabSoal({
      pengguna: null,
      soal,
      jawaban: '60–100 kali/menit',
      mode: 'latihan',
      repoMastery: repoM,
      repoJawaban: repoJ,
    });
    expect(tamu.benar).toBe(true);
    expect((await repoJ.daftar('u1')).length).toBe(1);
    tutup();
  });
});

/** B17: satu DB memori + semua repo belajar (dipakai tes best-effort). */
async function siapkanDb() {
  const { executor, tutup } = buatDbMemori();
  await jalankanMigrasi(executor);
  await seedKbIfNeeded(executor);
  await seedKontenIfNeeded(executor);
  await seedTopikIfNeeded(executor);
  await seedBelajarIfNeeded(executor);
  await executor.runAsync(PENGGUNA_SQL);
  return {
    executor,
    tutup,
    repoM: new MasteryRepository(executor),
    repoJ: new KuisJawabanRepository(executor),
    repoG: new GamifikasiRepository(executor),
    repoP: new ProgresBacaRepository(executor),
    repoS: new KuisSkorRepository(executor),
    repoL: new LencanaRepository(executor),
  };
}

const SOAL_SINUS = () =>
  SOAL.find((s) => s.id === 'S-sinus-01') as (typeof SOAL)[number];

describe('jawabSoal (B17: hasil dulu, simpan best-effort)', () => {
  it('muat mastery menolak ⇒ hasil tetap dikembalikan (dari PL_AWAL)', async () => {
    const db = await siapkanDb();
    db.repoM.muat = async () => {
      throw new Error('db rusak');
    };
    const h = await jawabSoal({
      pengguna: PENGGUNA,
      soal: SOAL_SINUS(),
      jawaban: '60–100 kali/menit',
      mode: 'latihan',
      repoMastery: db.repoM,
      repoJawaban: db.repoJ,
    });
    expect(h.benar).toBe(true);
    expect(h.plSebelum).toBe(0.2);
    expect(h.plSesudah).toBeCloseTo(0.5526, 4);
    // Simpan tetap jalan walau muat gagal (cek lewat instance baru).
    const segar = new MasteryRepository(db.executor);
    expect((await segar.muat('u1', 'sinus'))?.pl).toBeCloseTo(0.5526, 4);
    expect((await segar.muat('u1', 'sinus'))?.jumlahJawab).toBe(1);
    db.tutup();
  });

  it('catat jawaban menolak ⇒ hasil tetap dikembalikan + mastery tersimpan', async () => {
    const db = await siapkanDb();
    db.repoJ.catat = async () => {
      throw new Error('db rusak');
    };
    const h = await jawabSoal({
      pengguna: PENGGUNA,
      soal: SOAL_SINUS(),
      jawaban: '60–100 kali/menit',
      mode: 'latihan',
      repoMastery: db.repoM,
      repoJawaban: db.repoJ,
    });
    expect(h.benar).toBe(true);
    expect(h.plSesudah).toBeCloseTo(0.5526, 4);
    const segar = new MasteryRepository(db.executor);
    expect((await segar.muat('u1', 'sinus'))?.pl).toBeCloseTo(0.5526, 4);
    db.tutup();
  });

  it('muat mastery menggantung ⇒ hasil tetap kembali sesudah batas waktu', async () => {
    const db = await siapkanDb();
    db.repoM.muat = () => new Promise<never>(() => {});
    const h = await jawabSoal({
      pengguna: PENGGUNA,
      soal: SOAL_SINUS(),
      jawaban: '60–100 kali/menit',
      mode: 'latihan',
      repoMastery: db.repoM,
      repoJawaban: db.repoJ,
    });
    expect(h.benar).toBe(true);
    expect(h.plSesudah).toBeCloseTo(0.5526, 4);
    db.tutup();
  });
});

describe('prosesJawabanKuis (B17: tidak pernah throw karena DB)', () => {
  it('pernahBenar menolak ⇒ tetap jalan, XP jawaban benar pertama', async () => {
    const db = await siapkanDb();
    db.repoJ.pernahBenar = async () => {
      throw new Error('db rusak');
    };
    const r = await prosesJawabanKuis({
      pengguna: PENGGUNA,
      soal: SOAL_SINUS(),
      jawaban: '60–100 kali/menit',
      mode: 'latihan',
      repoMastery: db.repoM,
      repoJawaban: db.repoJ,
      repoGamifikasi: db.repoG,
      repoProgres: db.repoP,
      repoSkor: db.repoS,
      repoLencana: db.repoL,
      topikIds: ['sinus'],
    });
    expect(r.hasil.benar).toBe(true);
    expect(r.xp).toBe(10);
    db.tutup();
  });

  it('pernahBenar menggantung ⇒ tetap jalan sesudah batas waktu', async () => {
    const db = await siapkanDb();
    db.repoJ.pernahBenar = () => new Promise<never>(() => {});
    const r = await prosesJawabanKuis({
      pengguna: PENGGUNA,
      soal: SOAL_SINUS(),
      jawaban: '60–100 kali/menit',
      mode: 'latihan',
      repoMastery: db.repoM,
      repoJawaban: db.repoJ,
      repoGamifikasi: db.repoG,
      repoProgres: db.repoP,
      repoSkor: db.repoS,
      repoLencana: db.repoL,
      topikIds: ['sinus'],
    });
    expect(r.hasil.benar).toBe(true);
    expect(r.xp).toBe(10);
    db.tutup();
  });

  it('simpan XP menolak ⇒ hasil tetap dikembalikan, xp 0', async () => {
    const db = await siapkanDb();
    db.repoG.simpan = async () => {
      throw new Error('db rusak');
    };
    const r = await prosesJawabanKuis({
      pengguna: PENGGUNA,
      soal: SOAL_SINUS(),
      jawaban: '60–100 kali/menit',
      mode: 'latihan',
      repoMastery: db.repoM,
      repoJawaban: db.repoJ,
      repoGamifikasi: db.repoG,
      repoProgres: db.repoP,
      repoSkor: db.repoS,
      repoLencana: db.repoL,
      topikIds: ['sinus'],
    });
    expect(r.hasil.benar).toBe(true);
    expect(r.xp).toBe(0);
    expect(r.lencanaBaru).toEqual([]);
    db.tutup();
  });
});

describe('prosesJawabanKuis (R3-20: antrean simpan satu jalur)', () => {
  const ARGS = (db: Awaited<ReturnType<typeof siapkanDb>>) => ({
    pengguna: PENGGUNA,
    soal: SOAL_SINUS(),
    jawaban: '60–100 kali/menit',
    mode: 'latihan',
    repoMastery: db.repoM,
    repoJawaban: db.repoJ,
    repoGamifikasi: db.repoG,
    repoProgres: db.repoP,
    repoSkor: db.repoS,
    repoLencana: db.repoL,
    topikIds: ['sinus'],
  });

  it('dua panggilan bersamaan ⇒ rantai kedua mulai sesudah rantai pertama selesai', async () => {
    const db = await siapkanDb();
    const urutan: string[] = [];
    let n = 0;
    const pernahAsli = db.repoJ.pernahBenar.bind(db.repoJ);
    db.repoJ.pernahBenar = async (userId, soalId) => {
      n += 1;
      urutan.push(`pernahBenar-${n}`);
      return pernahAsli(userId, soalId);
    };
    const catatAsli = db.repoJ.catat.bind(db.repoJ);
    db.repoJ.catat = async (j) => {
      urutan.push('catat');
      await new Promise((selesai) => setTimeout(selesai, 30));
      return catatAsli(j);
    };
    const [a, b] = await Promise.all([
      prosesJawabanKuis(ARGS(db)),
      prosesJawabanKuis(ARGS(db)),
    ]);
    expect(a.hasil.benar).toBe(true);
    expect(b.hasil.benar).toBe(true);
    // Tanpa antrean, pernahBenar-2 jalan sebelum catat pertama selesai
    // (dan B dapat XP +10, bukan +4 karena belum melihat jawaban A).
    expect(urutan.indexOf('pernahBenar-2')).toBeGreaterThan(urutan.indexOf('catat'));
    expect(a.xp).toBe(10);
    expect(b.xp).toBe(4);
    db.tutup();
  });

  it('rantai pertama macet (pernahBenar menggantung) ⇒ rantai kedua tetap jalan', async () => {
    const db = await siapkanDb();
    // Hanya panggilan pertama yang menggantung; panggilan berikut
    // memakai pernahBenar asli — jadi B baru dapat +4 (ulang) bila
    // rantai B jalan SESUDAH catat A mendarat (antrean), bukan +10
    // bila B jalan bersamaan sebelum catat A.
    let panggilan = 0;
    const pernahAsli = db.repoJ.pernahBenar.bind(db.repoJ);
    db.repoJ.pernahBenar = (userId, soalId) => {
      panggilan += 1;
      if (panggilan === 1) return new Promise<never>(() => {});
      return pernahAsli(userId, soalId);
    };
    const [a, b] = await Promise.all([
      prosesJawabanKuis(ARGS(db)),
      prosesJawabanKuis(ARGS(db)),
    ]);
    expect(a.hasil.benar).toBe(true);
    expect(b.hasil.benar).toBe(true);
    expect(a.xp).toBe(10);
    expect(b.xp).toBe(4);
    db.tutup();
  });
});

/** XP optimis (R3-24): delta dari aturan yang sama dengan beriXp, tapi
    pernahBenar dibaca dari riwayat yang DIKETAHUI (bukan DB). */
describe('xpOptimisUntukJawaban (R3-24)', () => {
  const soal = SOAL.find((s) => s.id === 'S-sinus-01') as (typeof SOAL)[number];
  it('benar pertama ⇒ +10', () => {
    expect(
      xpOptimisUntukJawaban({ soal, jawaban: '60–100 kali/menit', riwayat: [] }),
    ).toBe(10);
  });
  it('benar ulang (soal ada di riwayat) ⇒ +4', () => {
    expect(
      xpOptimisUntukJawaban({
        soal,
        jawaban: '60–100 kali/menit',
        riwayat: [{ soalId: 'S-sinus-01' }],
      }),
    ).toBe(4);
  });
  it('salah ⇒ +2 walau pernah dijawab', () => {
    expect(
      xpOptimisUntukJawaban({
        soal,
        jawaban: '40–60 kali/menit',
        riwayat: [{ soalId: 'S-sinus-01' }],
      }),
    ).toBe(2);
  });
  it('riwayat belum dimuat (null) ⇒ null (lewati bump)', () => {
    expect(
      xpOptimisUntukJawaban({ soal, jawaban: '60–100 kali/menit', riwayat: null }),
    ).toBeNull();
  });
});

/** jawabSoal tulis-terus (R3-25): tidak lagi menghapus seluruh entri
    cache pengguna — slot lencana/gamifikasi tetap hangat. */
describe('jawabSoal tulis-terus (R3-25)', () => {
  beforeEach(() => batalkanCacheBelajar());
  it('jawabSoal tidak menghapus slot lencana/gamifikasi; mastery + jawaban ditulis-terus', async () => {
    const db = await siapkanDb();
    cachePengguna.set('u1', {
      gamifikasi: {
        userId: 'u1',
        xp: 120,
        streak: 5,
        streakTerpanjang: 5,
        hariAktifTerakhir: '2026-12-02',
        pembekuanMinggu: null,
      },
      lencana: ['kuis_perdana'],
      mastery: [],
      jawabanLalu: [],
    });
    const h = await jawabSoal({
      pengguna: PENGGUNA,
      soal: SOAL_SINUS(),
      jawaban: '60–100 kali/menit',
      mode: 'latihan',
      repoMastery: db.repoM,
      repoJawaban: db.repoJ,
    });
    expect(h.benar).toBe(true);
    const entri = cachePengguna.get('u1');
    expect(entri?.lencana).toEqual(['kuis_perdana']);
    expect(entri?.gamifikasi?.xp).toBe(120);
    expect(entri?.mastery?.find((m) => m.topikId === 'sinus')?.pl).toBeCloseTo(0.5526, 4);
    expect(entri?.jawabanLalu?.some((j) => j.soalId === 'S-sinus-01')).toBe(true);
    db.tutup();
  });
});

/** Kaskade ramping (R3-26): periksaLencana keluar dari tiap jawaban;
    akhir sesi menunggu antrean kosong dulu. */
describe('prosesJawabanKuis tanpa periksaLencana per jawaban (R3-26)', () => {
  beforeEach(() => batalkanCacheBelajar());

  it('satu jawaban ⇒ repo lencana tidak disentuh; XP +10, streak dari beriXp', async () => {
    const db = await siapkanDb();
    let daftarDipanggil = 0;
    let simpanDipanggil = 0;
    db.repoL.daftar = async () => {
      daftarDipanggil += 1;
      return [];
    };
    db.repoL.simpan = async () => {
      simpanDipanggil += 1;
    };
    const r = await prosesJawabanKuis({
      pengguna: PENGGUNA,
      soal: SOAL_SINUS(),
      jawaban: '60–100 kali/menit',
      mode: 'latihan',
      repoMastery: db.repoM,
      repoJawaban: db.repoJ,
      repoGamifikasi: db.repoG,
      repoProgres: db.repoP,
      repoSkor: db.repoS,
      repoLencana: db.repoL,
      topikIds: ['sinus'],
    });
    expect(r.hasil.benar).toBe(true);
    expect(r.xp).toBe(10);
    expect(r.streak).toBe(0);
    expect(r.lencanaBaru).toEqual([]);
    expect(daftarDipanggil).toBe(0);
    expect(simpanDipanggil).toBe(0);
    db.tutup();
  });

  it('tungguAntreanKuis selesai sesudah rantai yang antre, bukan sebelumnya', async () => {
    const db = await siapkanDb();
    let rantaiSelesai = false;
    const janji = prosesJawabanKuis({
      pengguna: PENGGUNA,
      soal: SOAL_SINUS(),
      jawaban: '60–100 kali/menit',
      mode: 'latihan',
      repoMastery: db.repoM,
      repoJawaban: db.repoJ,
      repoGamifikasi: db.repoG,
      repoProgres: db.repoP,
      repoSkor: db.repoS,
      repoLencana: db.repoL,
      topikIds: ['sinus'],
    }).then((r) => {
      rantaiSelesai = true;
      return r;
    });
    // Bila tungguAntreanKuis sekadar Promise.resolve(), callback ini
    // jalan SEBELUM rantai selesai (urutan microtask) ⇒ flag false.
    let tungguSesudahRantai = false;
    const tunggu = tungguAntreanKuis().then(() => {
      tungguSesudahRantai = rantaiSelesai;
    });
    await janji;
    await tunggu;
    expect(tungguSesudahRantai).toBe(true);
    db.tutup();
  });
});
