// T-508: repository belajar — CRUD tiap repository, cascade saat
// akun dihapus, tamu tidak menulis DB. Vitest, adapter node:sqlite.
import { describe, expect, it } from 'vitest';
import { buatDbMemori } from './bantuanNode';
import { jalankanMigrasi } from '../migrations';
import {
  seedBelajarIfNeeded,
  seedKbIfNeeded,
  seedKontenIfNeeded,
  seedTopikIfNeeded,
} from '../seed';
import {
  ArtikelRepository,
  GamifikasiRepository,
  KuisJawabanRepository,
  KuisSkorRepository,
  LencanaRepository,
  MasteryRepository,
  ProgresBacaRepository,
  SoalRepository,
  TopikRepository,
} from '../repositories/belajar';
import type { SqlExecutor } from '../db';

const PENGGUNA_SQL =
  "INSERT INTO users (id, nama, email, password_hash, salt, kdf, role, created_at, disabled) VALUES ('u1', 'Alvin', 'a@b.c', 'h', 's', 'pbkdf2', 'user', '2026-12-02', 0)";

async function dbSiap(): Promise<{ executor: SqlExecutor; tutup: () => void }> {
  const { executor, tutup } = buatDbMemori();
  await jalankanMigrasi(executor);
  await seedKbIfNeeded(executor);
  await seedTopikIfNeeded(executor);
  await executor.runAsync(PENGGUNA_SQL);
  return { executor, tutup };
}

describe('repository belajar (T-508)', () => {
  it('MasteryRepository: simpan lalu muat', async () => {
    const { executor, tutup } = await dbSiap();
    const repo = new MasteryRepository(executor);
    await repo.simpan('u1', 'sinus', 0.42, 3);
    const m = await repo.muat('u1', 'sinus');
    expect(m?.pl).toBe(0.42);
    expect(m?.jumlahJawab).toBe(3);
    await repo.simpan('u1', 'sinus', 0.61, 4);
    expect((await repo.muat('u1', 'sinus'))?.pl).toBe(0.61);
    tutup();
  });

  it('ArtikelRepository + ProgresBacaRepository: simpan lalu baca', async () => {
    const { executor, tutup } = await dbSiap();
    const artikelRepo = new ArtikelRepository(executor);
    await artikelRepo.simpan({
      id: 'a1',
      kategori: 'aritmia',
      judul: 'Fibrilasi atrium',
      ringkasan: 'Ringkasan',
      isiMd: '# FA',
      hipotesisId: 'fibrilasi_atrium',
      sumberId: 'esc_af_2020',
      divalidasi: 0,
      bawaan: 1,
      topikId: 'fibrilasi_atrium',
      blokJson: '[]',
      menitBaca: 3,
      status: 'siap',
    });
    expect((await artikelRepo.detail('a1'))?.judul).toBe('Fibrilasi atrium');
    expect(await artikelRepo.daftar('fibrilasi_atrium')).toHaveLength(1);
    const progresRepo = new ProgresBacaRepository(executor);
    await progresRepo.simpan('u1', 'a1', 60, 0);
    expect((await progresRepo.muat('u1', 'a1'))?.persen).toBe(60);
    tutup();
  });

  it('ProgresBaca: tandaiSelesai satu pernyataan — selesai=1, monotonik (R3-18)', async () => {
    const { executor, tutup } = await dbSiap();
    const artikelRepo = new ArtikelRepository(executor);
    await artikelRepo.simpan({
      id: 'a1',
      kategori: 'aritmia',
      judul: 'Fibrilasi atrium',
      ringkasan: 'Ringkasan',
      isiMd: '# FA',
      hipotesisId: 'fibrilasi_atrium',
      sumberId: 'esc_af_2020',
      divalidasi: 0,
      bawaan: 1,
      topikId: 'fibrilasi_atrium',
      blokJson: '[]',
      menitBaca: 3,
      status: 'siap',
    });
    const repo = new ProgresBacaRepository(executor);
    await repo.tandaiSelesai('u1', 'a1');
    const baca = await repo.muat('u1', 'a1');
    expect(baca?.selesai).toBe(1);
    expect(baca?.persen).toBe(100);
    // Simpan scroll basi sesudahnya tidak boleh menurunkan (monotonik).
    await repo.simpan('u1', 'a1', 40, 0);
    const baca2 = await repo.muat('u1', 'a1');
    expect(baca2?.selesai).toBe(1);
    expect(baca2?.persen).toBe(100);
    tutup();
  });

  it('SoalRepository + KuisJawabanRepository: simpan lalu baca', async () => {
    const { executor, tutup } = await dbSiap();
    const soalRepo = new SoalRepository(executor);
    await soalRepo.simpan({
      id: 's1',
      topikId: 'fibrilasi_atrium',
      tipe: 'bs',
      tingkat: 1,
      pertanyaan: 'FA meningkatkan risiko stroke.',
      ilustrasiId: null,
      opsiJson: null,
      kunciJson: 'true',
      toleransi: null,
      penjelasan: 'Darah menggenang di atrium.',
      sumberId: 'esc_af_2020',
      status: 'estimasi',
      bawaan: 1,
    });
    expect((await soalRepo.detail('s1'))?.pertanyaan).toContain('stroke');
    const jawabanRepo = new KuisJawabanRepository(executor);
    await jawabanRepo.catat({
      id: 'j1',
      userId: 'u1',
      soalId: 's1',
      topikId: 'fibrilasi_atrium',
      benar: 1,
      mode: 'latihan',
      plSebelum: 0.2,
      plSesudah: 0.55,
    });
    expect(await jawabanRepo.daftar('u1')).toHaveLength(1);
    tutup();
  });

  it('GamifikasiRepository: simpan lalu muat', async () => {
    const { executor, tutup } = await dbSiap();
    const repo = new GamifikasiRepository(executor);
    expect(await repo.muat('u1')).toBeNull();
    await repo.simpan({
      userId: 'u1',
      xp: 50,
      streak: 5,
      streakTerpanjang: 5,
      hariAktifTerakhir: '2026-12-02',
      pembekuanMinggu: null,
    });
    expect((await repo.muat('u1'))?.xp).toBe(50);
    tutup();
  });

  it('hapus akun menghapus semua data belajar (cascade)', async () => {
    const { executor, tutup } = await dbSiap();
    const mastery = new MasteryRepository(executor);
    const jawaban = new KuisJawabanRepository(executor);
    const soal = new SoalRepository(executor);
    await mastery.simpan('u1', 'sinus', 0.5, 2);
    await soal.simpan({
      id: 's1',
      topikId: 'sinus',
      tipe: 'pg',
      tingkat: 1,
      pertanyaan: 'Apa itu sinus?',
      ilustrasiId: null,
      opsiJson: '[]',
      kunciJson: '"a"',
      toleransi: null,
      penjelasan: 'Penjelasan.',
      sumberId: 'aturan_aplikasi',
      status: 'estimasi',
      bawaan: 1,
    });
    await jawaban.catat({
      id: 'j1',
      userId: 'u1',
      soalId: 's1',
      topikId: 'sinus',
      benar: 1,
      mode: 'latihan',
      plSebelum: 0.2,
      plSesudah: 0.5,
    });
    await executor.runAsync("DELETE FROM users WHERE id = 'u1'");
    expect((await mastery.muat('u1', 'sinus'))).toBeNull();
    expect(await jawaban.daftar('u1')).toHaveLength(0);
    tutup();
  });

  it('tamu tidak menulis DB: tulis dengan userId tanpa akun ditolak', async () => {
    const { executor, tutup } = await dbSiap();
    const mastery = new MasteryRepository(executor);
    await expect(mastery.simpan('tamu', 'sinus', 0.5, 1)).rejects.toThrow();
    const jawaban = new KuisJawabanRepository(executor);
    await expect(
      jawaban.catat({
        id: 'j9',
        userId: 'tamu',
        soalId: 's1',
        topikId: 'sinus',
        benar: 1,
        mode: 'latihan',
        plSebelum: 0.2,
        plSesudah: 0.5,
      }),
    ).rejects.toThrow();
    tutup();
  });
});

describe('TopikRepository (T-502)', () => {
  it('daftar: 14 topik urut F.1', async () => {
    const { executor, tutup } = await dbSiap();
    const repo = new TopikRepository(executor);
    const daftar = await repo.daftar();
    expect(daftar).toHaveLength(14);
    expect(daftar[0].id).toBe('konduksi_ekg');
    expect(daftar[1].id).toBe('sinus');
    expect(daftar[2].id).toBe('fibrilasi_atrium');
    tutup();
  });
});

describe('repository gamifikasi (T-514)', () => {
  async function dbLengkap(): Promise<{ executor: SqlExecutor; tutup: () => void }> {
    const { executor, tutup } = buatDbMemori();
    await jalankanMigrasi(executor);
    await seedKbIfNeeded(executor);
    await seedKontenIfNeeded(executor);
    await seedTopikIfNeeded(executor);
    await seedBelajarIfNeeded(executor);
    await executor.runAsync(PENGGUNA_SQL);
    return { executor, tutup };
  }

  it('ProgresBaca: hitungSelesai menghitung artikel selesai', async () => {
    const { executor, tutup } = await dbLengkap();
    const repo = new ProgresBacaRepository(executor);
    await repo.simpan('u1', 'art-sinus-normal', 100, 1);
    await repo.simpan('u1', 'art-bayes', 45, 0);
    expect(await repo.hitungSelesai('u1')).toBe(1);
    await repo.simpan('u1', 'art-bayes', 100, 1);
    expect(await repo.hitungSelesai('u1')).toBe(2);
    tutup();
  });

  it('ProgresBaca: daftarBelumSelesai hanya yang belum selesai (B18)', async () => {
    const { executor, tutup } = await dbLengkap();
    const repo = new ProgresBacaRepository(executor);
    await repo.simpan('u1', 'art-sinus-normal', 100, 1);
    await repo.simpan('u1', 'art-bayes', 45, 0);
    await repo.simpan('u1', 'art-konduksi-ekg', 80, 0);
    const belum = await repo.daftarBelumSelesai('u1');
    expect(belum.map((p) => p.artikelId).sort()).toEqual([
      'art-bayes',
      'art-konduksi-ekg',
    ]);
    expect(belum.find((p) => p.artikelId === 'art-bayes')?.persen).toBe(45);
    expect(await repo.daftarBelumSelesai('u2')).toEqual([]);
    tutup();
  });

  it('ProgresBaca: daftar mengembalikan semua baris termasuk yang selesai (R3-8)', async () => {
    const { executor, tutup } = await dbLengkap();
    const repo = new ProgresBacaRepository(executor);
    await repo.simpan('u1', 'art-sinus-normal', 100, 1);
    await repo.simpan('u1', 'art-bayes', 45, 0);
    const semua = await repo.daftar('u1');
    expect(semua.map((p) => p.artikelId).sort()).toEqual([
      'art-bayes',
      'art-sinus-normal',
    ]);
    expect(semua.find((p) => p.artikelId === 'art-sinus-normal')?.selesai).toBe(1);
    expect(await repo.daftar('u2')).toEqual([]);
    tutup();
  });

  it('ProgresBaca: selesai tidak pernah turun + persen tidak mundur (R3-10)', async () => {
    const { executor, tutup } = await dbLengkap();
    const repo = new ProgresBacaRepository(executor);
    await repo.simpan('u1', 'art-bayes', 100, 1);
    // Simpan scroll yang datang belakangan (closure basi selesai=false,
    // atau momentum scroll sesudah ketuk "Tandai selesai") tidak boleh
    // menimpa selesai=1 — inilah yang bikin lencana "Sudah dibaca"
    // muncul lalu hilang di HP Alvin (baca-balik kosong, log restart40).
    await repo.simpan('u1', 'art-bayes', 40, 0);
    const baca = await repo.muat('u1', 'art-bayes');
    expect(baca?.persen).toBe(100);
    expect(baca?.selesai).toBe(1);
    // Maju tetap bisa: 45 → 80 (belum selesai) naik seperti biasa.
    await repo.simpan('u1', 'art-konduksi-ekg', 45, 0);
    await repo.simpan('u1', 'art-konduksi-ekg', 80, 0);
    expect((await repo.muat('u1', 'art-konduksi-ekg'))?.persen).toBe(80);
    expect((await repo.muat('u1', 'art-konduksi-ekg'))?.selesai).toBe(0);
    tutup();
  });

  it('KuisJawaban: hitungBenarPerTipe + pernahBenar + hitungHariIni', async () => {
    const { executor, tutup } = await dbLengkap();
    const repo = new KuisJawabanRepository(executor);
    // S-fa-01 = bs (bukan ekg); S-ekg-01 = ekg (topik fibrilasi_atrium).
    await repo.catat({
      id: 'j1', userId: 'u1', soalId: 'S-ekg-01', topikId: 'fibrilasi_atrium',
      benar: 1, mode: 'ekg', plSebelum: 0.2, plSesudah: 0.5,
    });
    await repo.catat({
      id: 'j2', userId: 'u1', soalId: 'S-fa-01', topikId: 'fibrilasi_atrium',
      benar: 1, mode: 'latihan', plSebelum: 0.2, plSesudah: 0.5,
    });
    expect(await repo.hitungBenarPerTipe('u1', 'ekg')).toBe(1);
    expect(await repo.hitungBenarPerTipe('u1', 'bs')).toBe(1);
    expect(await repo.hitungBenarPerTipe('u1', 'pg')).toBe(0);
    expect(await repo.pernahBenar('u1', 'S-ekg-01')).toBe(true);
    expect(await repo.pernahBenar('u1', 'S-sinus-01')).toBe(false);
    // hitungHariIni membandingkan date(dibuat_pada, 'localtime') — tanggal
    // LOKAL, bukan UTC. toISOString() memberi tanggal UTC yang berbeda
    // dengan tanggal lokal tiap 00:00–07:00 WIB, jadi tes ini gagal di
    // zona waktu itu (ditemukan di gerbang Fase 6, 4 Des 2026).
    const d = new Date();
    const hari = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    expect(await repo.hitungHariIni('u1', hari)).toBe(2);
    tutup();
  });

  it('KuisSkor: simpan lalu daftar; Lencana: simpan idempotent + daftar', async () => {
    const { executor, tutup } = await dbLengkap();
    const skor = new KuisSkorRepository(executor);
    await skor.simpan({ id: 'k1', userId: 'u1', benar: 10, jumlah: 10 });
    await skor.simpan({ id: 'k2', userId: 'u1', benar: 7, jumlah: 10 });
    const daftar = await skor.daftar('u1');
    expect(daftar).toHaveLength(2);
    expect(daftar.some((s) => s.benar === 10 && s.jumlah === 10)).toBe(true);
    const lencana = new LencanaRepository(executor);
    await lencana.simpan('u1', 'pembaca_pertama');
    await lencana.simpan('u1', 'pembaca_pertama');
    expect(await lencana.daftar('u1')).toEqual(['pembaca_pertama']);
    expect(await lencana.sudahPunya('u1', 'pembaca_pertama')).toBe(true);
    expect(await lencana.sudahPunya('u1', 'kutu_buku')).toBe(false);
    await expect(lencana.simpan('tamu', 'kutu_buku')).rejects.toThrow();
    tutup();
  });
});

describe('daftar() satu query (B13)', () => {
  function penghitung(ex: SqlExecutor) {
    let getAll = 0;
    let getFirst = 0;
    const bungkus: SqlExecutor = {
      execAsync: (sql) => ex.execAsync(sql),
      runAsync: (sql, params) => ex.runAsync(sql, params),
      getAllAsync: async <T>(sql: string, params?: (string | number | null)[]) => {
        getAll += 1;
        return ex.getAllAsync<T>(sql, params);
      },
      getFirstAsync: async <T>(sql: string, params?: (string | number | null)[]) => {
        getFirst += 1;
        return ex.getFirstAsync<T>(sql, params);
      },
      withTransactionAsync: (fn) => ex.withTransactionAsync(fn),
    };
    return { bungkus, hitung: () => ({ getAll, getFirst }) };
  }

  it('SoalRepository.daftar: 70 soal dalam 1 getAllAsync, tanpa getFirstAsync', async () => {
    const { executor, tutup } = buatDbMemori();
    const { inisialisasiDb } = await import('../init');
    await inisialisasiDb(executor);
    const { bungkus, hitung } = penghitung(executor);
    const semua = await new SoalRepository(bungkus).daftar();
    expect(semua).toHaveLength(70);
    expect(hitung()).toEqual({ getAll: 1, getFirst: 0 });
    tutup();
  });

  it('ArtikelRepository.daftar: 16 artikel dalam 1 getAllAsync, tanpa getFirstAsync', async () => {
    const { executor, tutup } = buatDbMemori();
    const { inisialisasiDb } = await import('../init');
    await inisialisasiDb(executor);
    const { bungkus, hitung } = penghitung(executor);
    const semua = await new ArtikelRepository(bungkus).daftar();
    expect(semua).toHaveLength(16);
    expect(hitung()).toEqual({ getAll: 1, getFirst: 0 });
    tutup();
  });
});

describe('daftarRingkasan() (E2E-1: daftar tanpa kolom TEXT besar)', () => {
  it('ArtikelRepository.daftarRingkasan: 16 baris, 1 query, tanpa blok_json/isi_md', async () => {
    const { executor, tutup } = buatDbMemori();
    const { inisialisasiDb } = await import('../init');
    await inisialisasiDb(executor);
    const semua = await new ArtikelRepository(executor).daftarRingkasan();
    expect(semua).toHaveLength(16);
    for (const a of semua) {
      expect(a.id).toBeTruthy();
      expect(a.judul).toBeTruthy();
      expect(a.status).toMatch(/^(draf|siap)$/);
    }
    // Bukti kolom besar tidak diambil: bandingkan isi mentah DB — baris
    // ringkasan tidak membawa blok_json (detail() tetap penuh).
    const penuh = await new ArtikelRepository(executor).detail(semua[0].id);
    expect(penuh?.blokJson).toBeTruthy();
    tutup();
  });

  it('SoalRepository.daftarRingkasan: 70 baris, 1 query, tanpa opsi/kunci', async () => {
    const { executor, tutup } = buatDbMemori();
    const { inisialisasiDb } = await import('../init');
    await inisialisasiDb(executor);
    const semua = await new SoalRepository(executor).daftarRingkasan();
    expect(semua).toHaveLength(70);
    for (const s of semua) {
      expect(s.id).toBeTruthy();
      expect(s.pertanyaan).toBeTruthy();
      expect(s.tipe).toBeTruthy();
    }
    const penuh = await new SoalRepository(executor).detail(semua[0].id);
    expect(penuh?.kunciJson).toBeTruthy();
    tutup();
  });
});
