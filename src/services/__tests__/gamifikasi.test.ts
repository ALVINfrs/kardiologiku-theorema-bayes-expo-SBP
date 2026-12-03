// T-514: layanan gamifikasi — beriXp, streak + bonus, lencana,
// selesaikanArtikel, prosesJawabanKuis. Vitest, adapter node:sqlite +
// repository disuntik (tanpa dapatkanDb). expo-crypto di-mock.
import { describe, expect, it, vi } from 'vitest';
import { SOAL } from '../../content/soal';
import { buatDbMemori } from '../../data/__tests__/bantuanNode';
import { jalankanMigrasi } from '../../data/migrations';
import {
  bacaGamifikasi,
} from '../cacheAwal';
import { batalkanCacheBelajar } from '../cacheBelajar';
import {
  GamifikasiRepository,
  KuisJawabanRepository,
  KuisSkorRepository,
  LencanaRepository,
  MasteryRepository,
  ProgresBacaRepository,
} from '../../data/repositories/belajar';
import type { Pengguna } from '../../data/repositories/user';
import {
  seedBelajarIfNeeded,
  seedKbIfNeeded,
  seedKontenIfNeeded,
  seedTopikIfNeeded,
} from '../../data/seed';
import {
  beriXp,
  periksaLencana,
  prosesJawabanKuis,
  selesaikanArtikel,
  simpanSkorSesi,
  tandaiHariAktif,
} from '../belajar';

vi.mock('expo-crypto', () => ({
  getRandomBytes: (n: number) => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { randomBytes } = require('node:crypto') as typeof import('node:crypto');
    return new Uint8Array(randomBytes(n));
  },
}));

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

const TOPIK_14 = [
  'konduksi_ekg',
  'sinus',
  'fibrilasi_atrium',
  'atrial_flutter',
  'svt',
  'pvc',
  'vt',
  'wpw',
  'long_qt',
  'brugada',
  'blok_av',
  'tanda_bahaya',
  'gaya_hidup',
  'bayes',
];

async function dbSiap() {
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
    repoGamifikasi: new GamifikasiRepository(executor),
    repoProgres: new ProgresBacaRepository(executor),
    repoMastery: new MasteryRepository(executor),
    repoJawaban: new KuisJawabanRepository(executor),
    repoSkor: new KuisSkorRepository(executor),
    repoLencana: new LencanaRepository(executor),
  };
}

describe('beriXp + tandaiHariAktif (T-514)', () => {
  it('artikel +20 (level 1); tambah 30 ⇒ level 2, naikLevel true', async () => {
    const d = await dbSiap();
    const a = await beriXp({
      pengguna: PENGGUNA,
      kejadian: { jenis: 'artikel_selesai' },
      repoGamifikasi: d.repoGamifikasi,
    });
    expect(a.xp).toBe(20);
    expect(a.ditambah).toBe(20);
    expect(a.level).toBe(1);
    expect(a.naikLevel).toBe(false);
    const b = await beriXp({
      pengguna: PENGGUNA,
      kejadian: { jenis: 'ujian_selesai' },
      repoGamifikasi: d.repoGamifikasi,
    });
    expect(b.xp).toBe(35);
    const c = await beriXp({
      pengguna: PENGGUNA,
      kejadian: { jenis: 'harian_selesai' },
      repoGamifikasi: d.repoGamifikasi,
    });
    expect(c.xp).toBe(50);
    expect(c.level).toBe(2);
    expect(c.naikLevel).toBe(true);
    d.tutup();
  });

  it('hari aktif pertama +5 bonus; hari yang sama tanpa bonus; besok +10', async () => {
    const d = await dbSiap();
    const a = await tandaiHariAktif({
      pengguna: PENGGUNA,
      hari: '2026-12-02',
      repoGamifikasi: d.repoGamifikasi,
    });
    expect(a.streak).toBe(1);
    expect(a.pertamaKaliHariIni).toBe(true);
    expect(a.bonus).toBe(5);
    const b = await tandaiHariAktif({
      pengguna: PENGGUNA,
      hari: '2026-12-02',
      repoGamifikasi: d.repoGamifikasi,
    });
    expect(b.pertamaKaliHariIni).toBe(false);
    expect(b.bonus).toBe(0);
    const c = await tandaiHariAktif({
      pengguna: PENGGUNA,
      hari: '2026-12-03',
      repoGamifikasi: d.repoGamifikasi,
    });
    expect(c.streak).toBe(2);
    expect(c.bonus).toBe(10);
    d.tutup();
  });
});

describe('periksaLencana + selesaikanArtikel (T-514)', () => {
  it('1 artikel selesai ⇒ pembaca_pertama; panggilan kedua kosong', async () => {
    const d = await dbSiap();
    await d.repoProgres.simpan('u1', 'art-sinus-normal', 100, 1);
    const pertama = await periksaLencana({
      pengguna: PENGGUNA,
      topikIds: TOPIK_14,
      repoMastery: d.repoMastery,
      repoGamifikasi: d.repoGamifikasi,
      repoProgres: d.repoProgres,
      repoJawaban: d.repoJawaban,
      repoSkor: d.repoSkor,
      repoLencana: d.repoLencana,
    });
    expect(pertama).toEqual(['pembaca_pertama']);
    const kedua = await periksaLencana({
      pengguna: PENGGUNA,
      topikIds: TOPIK_14,
      repoMastery: d.repoMastery,
      repoGamifikasi: d.repoGamifikasi,
      repoProgres: d.repoProgres,
      repoJawaban: d.repoJawaban,
      repoSkor: d.repoSkor,
      repoLencana: d.repoLencana,
    });
    expect(kedua).toEqual([]);
    d.tutup();
  });

  it('mastery 0,9 ⇒ penguasa_sinus; skor 10/10 ⇒ kuis_perdana + skor_sempurna', async () => {
    const d = await dbSiap();
    await d.repoMastery.simpan('u1', 'sinus', 0.9, 12);
    await simpanSkorSesi({ pengguna: PENGGUNA, benar: 10, jumlah: 10, repoSkor: d.repoSkor });
    const baru = await periksaLencana({
      pengguna: PENGGUNA,
      topikIds: TOPIK_14,
      repoMastery: d.repoMastery,
      repoGamifikasi: d.repoGamifikasi,
      repoProgres: d.repoProgres,
      repoJawaban: d.repoJawaban,
      repoSkor: d.repoSkor,
      repoLencana: d.repoLencana,
    });
    expect(baru).toContain('penguasa_sinus');
    expect(baru).toContain('kuis_perdana');
    expect(baru).toContain('skor_sempurna');
    d.tutup();
  });

  it('selesaikanArtikel: +20 XP + bonus hari pertama; kedua kali 0 XP', async () => {
    const d = await dbSiap();
    const pertama = await selesaikanArtikel({
      pengguna: PENGGUNA,
      artikelId: 'art-sinus-normal',
      progres: 100,
      waktuBacaMs: 120000,
      menitBaca: 3,
      topikIds: TOPIK_14,
      repoProgres: d.repoProgres,
      repoGamifikasi: d.repoGamifikasi,
      repoMastery: d.repoMastery,
      repoJawaban: d.repoJawaban,
      repoSkor: d.repoSkor,
      repoLencana: d.repoLencana,
    });
    expect(pertama.xp).toBe(25);
    expect(pertama.lencanaBaru).toContain('pembaca_pertama');
    expect(pertama.sudahSelesaiSebelumnya).toBe(false);
    const kedua = await selesaikanArtikel({
      pengguna: PENGGUNA,
      artikelId: 'art-sinus-normal',
      progres: 100,
      waktuBacaMs: 120000,
      menitBaca: 3,
      topikIds: TOPIK_14,
      repoProgres: d.repoProgres,
      repoGamifikasi: d.repoGamifikasi,
      repoMastery: d.repoMastery,
      repoJawaban: d.repoJawaban,
      repoSkor: d.repoSkor,
      repoLencana: d.repoLencana,
    });
    expect(kedua.xp).toBe(0);
    expect(kedua.sudahSelesaiSebelumnya).toBe(true);
    d.tutup();
  });

  it('selesaikanArtikel: gulir < 90% ⇒ tanpa +20 XP (tetap tandai selesai)', async () => {
    const d = await dbSiap();
    const hasil = await selesaikanArtikel({
      pengguna: PENGGUNA,
      artikelId: 'art-bayes',
      progres: 50,
      waktuBacaMs: 120000,
      menitBaca: 3,
      topikIds: TOPIK_14,
      repoProgres: d.repoProgres,
      repoGamifikasi: d.repoGamifikasi,
      repoMastery: d.repoMastery,
      repoJawaban: d.repoJawaban,
      repoSkor: d.repoSkor,
      repoLencana: d.repoLencana,
    });
    expect(hasil.xp).toBe(5);
    expect((await d.repoProgres.muat('u1', 'art-bayes'))?.selesai).toBe(1);
    d.tutup();
  });
});

describe('prosesJawabanKuis (T-514)', () => {
  it('benar pertama +10, ulang +4, salah +2; tamu tanpa tulis DB', async () => {
    const d = await dbSiap();
    const soal = SOAL.find((s) => s.id === 'S-sinus-01') as (typeof SOAL)[number];
    const hari = new Date().toISOString().slice(0, 10);
    const repos = {
      repoMastery: d.repoMastery,
      repoJawaban: d.repoJawaban,
      repoGamifikasi: d.repoGamifikasi,
      repoProgres: d.repoProgres,
      repoSkor: d.repoSkor,
      repoLencana: d.repoLencana,
      topikIds: TOPIK_14,
    };
    const pertama = await prosesJawabanKuis({
      pengguna: PENGGUNA,
      soal,
      jawaban: '60–100 kali/menit',
      mode: 'latihan',
      hari,
      ...repos,
    });
    expect(pertama.hasil.benar).toBe(true);
    expect(pertama.xp).toBe(10);
    const ulang = await prosesJawabanKuis({
      pengguna: PENGGUNA,
      soal,
      jawaban: '60–100 kali/menit',
      mode: 'latihan',
      hari,
      ...repos,
    });
    expect(ulang.xp).toBe(4);
    const salah = await prosesJawabanKuis({
      pengguna: PENGGUNA,
      soal,
      jawaban: '40–60 kali/menit',
      mode: 'latihan',
      hari,
      ...repos,
    });
    expect(salah.xp).toBe(2);
    const tamu = await prosesJawabanKuis({
      pengguna: null,
      soal,
      jawaban: '60–100 kali/menit',
      mode: 'latihan',
      hari,
      ...repos,
    });
    expect(tamu.xp).toBe(10);
    expect((await d.repoGamifikasi.muat('u1'))?.xp).toBe(16);
    d.tutup();
  });
});

describe('gamifikasi tulis-terus ke cache (R3-22)', () => {
  beforeEach(() => {
    batalkanCacheBelajar();
  });

  it('beriXp ⇒ bacaGamifikasi mengembalikan XP baru TANPA putaran DB', async () => {
    const d = await dbSiap();
    const hasil = await beriXp({
      pengguna: PENGGUNA,
      kejadian: { jenis: 'artikel_selesai' },
      repoGamifikasi: d.repoGamifikasi,
    });
    expect(hasil.xp).toBe(20);
    // Repo yang melempar bila dipanggil: bila nilai datang dari cache,
    // muat() tidak pernah dipanggil dan tes lolos.
    const repoMelempar = {
      muat: async () => {
        throw new Error('tidak boleh baca DB');
      },
      simpan: async () => undefined,
    } as never;
    const dariCache = await bacaGamifikasi('u1', { repoGamifikasi: repoMelempar });
    expect(dariCache?.xp).toBe(20);
    expect(dariCache?.streak).toBe(0);
    d.tutup();
  });

  it('tandaiHariAktif ⇒ streak + bonus XP baru ada di cache', async () => {
    const d = await dbSiap();
    const a = await tandaiHariAktif({
      pengguna: PENGGUNA,
      hari: '2026-12-02',
      repoGamifikasi: d.repoGamifikasi,
    });
    expect(a.streak).toBe(1);
    expect(a.bonus).toBe(5);
    const repoMelempar = {
      muat: async () => {
        throw new Error('tidak boleh baca DB');
      },
      simpan: async () => undefined,
    } as never;
    const dariCache = await bacaGamifikasi('u1', { repoGamifikasi: repoMelempar });
    expect(dariCache?.streak).toBe(1);
    expect(dariCache?.xp).toBe(5);
    d.tutup();
  });
});
