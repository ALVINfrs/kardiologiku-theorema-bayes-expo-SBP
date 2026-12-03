// Layanan riwayat (T-205): simpan otomatis bila login (no-op bila tamu)
// + factory repository untuk layar daftar/detail.
import { acakByte } from '../lib/acak';
import { buatExecutor, dapatkanDb } from '../data/db';
import {
  RiwayatRepositorySqlite,
  type RiwayatRepository,
} from '../data/repositories/riwayat';
import type { Bukti, Mode } from '../engine/types';
import { KB, VERSI_KB } from '../knowledge/seed';
import { useSesi } from '../store/sesi';
import type { HasilDeteksi } from './deteksi';
import { batalkanCachePengguna } from './cacheBelajar';
import { keHex } from './kataSandi';

/** Repository riwayat atas DB aplikasi (dipanggil call-site, bukan impor). */
export async function buatRiwayatRepository(): Promise<RiwayatRepository> {
  return new RiwayatRepositorySqlite(buatExecutor(await dapatkanDb()));
}

/**
 * Simpan hasil deteksi ke riwayat bila ada pengguna login; tamu = no-op
 * (tidak ada baris DB untuk tamu). Dipanggil sekali oleh LayarHasil
 * (guard ref di komponen).
 */
export async function simpanRiwayatJikaLogin(
  hasil: HasilDeteksi,
  bukti: Bukti,
  mode: Mode,
): Promise<void> {
  const pengguna = useSesi.getState().pengguna;
  if (!pengguna) return;
  const repo = await buatRiwayatRepository();
  const teratas = hasil.hasil.daftar[0];
  await repo.simpan({
    // B22: acak malas — expo-crypto hilang ⇒ fallback JS, bukan crash.
    id: keHex(acakByte(12)),
    userId: pengguna.id,
    mode,
    bukti,
    hasil: hasil.hasil,
    topHipotesisId: teratas.id,
    topPosterior: teratas.posterior,
    flags: hasil.flags,
    kbVersi: VERSI_KB,
    statusData: KB.status,
  });
  // R3-1: riwayat terbaru berubah ⇒ cache pengguna batal.
  batalkanCachePengguna(pengguna.id);
}
