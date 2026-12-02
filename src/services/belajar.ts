// Layanan belajar (T-502): factory repository untuk layar Edukasi.
// Pola src/services/riwayat.ts: layar memanggil factory, bukan
// dapatkanDb langsung.
import { buatExecutor, dapatkanDb } from '../data/db';
import {
  ArtikelRepository,
  GamifikasiRepository,
  ProgresBacaRepository,
  TopikRepository,
} from '../data/repositories/belajar';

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
