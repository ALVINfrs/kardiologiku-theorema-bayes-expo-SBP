// Layanan belajar (T-502): factory repository untuk layar Edukasi.
// Pola src/services/riwayat.ts: layar memanggil factory, bukan
// dapatkanDb langsung.
import * as Crypto from 'expo-crypto';
import { buatExecutor, dapatkanDb } from '../data/db';
import {
  ArtikelRepository,
  GamifikasiRepository,
  KuisJawabanRepository,
  MasteryRepository,
  ProgresBacaRepository,
  SoalRepository,
  TopikRepository,
  type Soal,
} from '../data/repositories/belajar';
import type { Pengguna } from '../data/repositories/user';
import { PARAM_BKT, PL_AWAL, perbarui } from '../engine/bkt';
import { benarUntuk, type JawabanSoal } from '../engine/penilaian';
import { keHex } from './kataSandi';

export interface HasilJawab {
  benar: boolean;
  plSebelum: number;
  plSesudah: number;
}

/**
 * Jawab satu soal (T-513): nilai benar/salah, perbarui pL topik itu,
 * simpan mastery + kuis_jawaban bila ada pengguna login (User+);
 * tamu = hitung di memori saja, tanpa tulis DB.
 * repoMastery/repoJawaban dapat disuntik (tes + pemanggil yang sudah
 * memegang instance); bila tidak ada, dibuat lewat factory.
 */
export async function jawabSoal(args: {
  pengguna: Pengguna | null;
  soal: Soal;
  jawaban: JawabanSoal;
  mode: string;
  repoMastery?: MasteryRepository;
  repoJawaban?: KuisJawabanRepository;
}): Promise<HasilJawab> {
  const { pengguna, soal, jawaban, mode, repoMastery, repoJawaban } = args;
  const benar = benarUntuk(soal, jawaban);
  let plSebelum = PL_AWAL;
  let jumlahJawab = 0;
  if (pengguna) {
    const repoM = repoMastery ?? (await buatMasteryRepository());
    const lama = await repoM.muat(pengguna.id, soal.topikId);
    plSebelum = lama?.pl ?? PL_AWAL;
    jumlahJawab = lama?.jumlahJawab ?? 0;
  }
  const plSesudah = perbarui(plSebelum, benar, PARAM_BKT[soal.tipe]);
  if (pengguna) {
    const repoM = repoMastery ?? (await buatMasteryRepository());
    await repoM.simpan(pengguna.id, soal.topikId, plSesudah, jumlahJawab + 1);
    const repoJ = repoJawaban ?? (await buatKuisJawabanRepository());
    await repoJ.catat({
      id: keHex(Crypto.getRandomBytes(12)),
      userId: pengguna.id,
      soalId: soal.id,
      topikId: soal.topikId,
      benar: benar ? 1 : 0,
      mode,
      plSebelum,
      plSesudah,
    });
  }
  return { benar, plSebelum, plSesudah };
}

/** Repository artikel atas DB aplikasi (dipanggil call-site, bukan impor). */
export async function buatArtikelRepository(): Promise<ArtikelRepository> {
  return new ArtikelRepository(buatExecutor(await dapatkanDb()));
}

/** Repository topik atas DB aplikasi (dipanggil call-site, bukan impor). */
export async function buatTopikRepository(): Promise<TopikRepository> {
  return new TopikRepository(buatExecutor(await dapatkanDb()));
}

/** Repository gamifikasi atas DB aplikasi (dipanggil call-site, bukan impor). */
export async function buatGamifikasiRepository(): Promise<GamifikasiRepository> {
  return new GamifikasiRepository(buatExecutor(await dapatkanDb()));
}

/** Repository progres baca atas DB aplikasi (dipanggil call-site, bukan impor). */
export async function buatProgresBacaRepository(): Promise<ProgresBacaRepository> {
  return new ProgresBacaRepository(buatExecutor(await dapatkanDb()));
}

/** Repository soal atas DB aplikasi (dipanggil call-site, bukan impor). */
export async function buatSoalRepository(): Promise<SoalRepository> {
  return new SoalRepository(buatExecutor(await dapatkanDb()));
}

/** Repository penguasaan atas DB aplikasi (dipanggil call-site, bukan impor). */
export async function buatMasteryRepository(): Promise<MasteryRepository> {
  return new MasteryRepository(buatExecutor(await dapatkanDb()));
}

/** Repository jawaban kuis atas DB aplikasi (dipanggil call-site, bukan impor). */
export async function buatKuisJawabanRepository(): Promise<KuisJawabanRepository> {
  return new KuisJawabanRepository(buatExecutor(await dapatkanDb()));
}
