// Muat awal + pembaca cache (R3-1): data lokal dimuat sekali di startup
// (antrean DB masih kosong ⇒ cepat), layar baca dari memori. Pembaca
// melempar bila DB gagal — pemanggil menangkapnya sebagai fallback
// (pola layar yang sudah ada). Jalur DI (deps) hanya untuk tes.
import {
  BATAS_MUAT_KB_MS,
  BATAS_MUAT_MS,
  denganBatasWaktu,
} from '../lib/batasWaktu';
import type {
  ArtikelRingkasan,
  Gamifikasi,
  KuisJawabanRepository,
  LencanaRepository,
  Mastery,
  MasteryRepository,
  ProgresBaca,
  ProgresBacaRepository,
  Soal,
  SoalRingkasan,
  SoalRepository,
  Topik,
  TopikRepository,
} from '../data/repositories/belajar';
import {
  ArtikelRepository,
  GamifikasiRepository,
} from '../data/repositories/belajar';
import type { Berita } from '../data/repositories/berita';
import type {
  RiwayatRepository,
  RiwayatTersimpan,
} from '../data/repositories/riwayat';
import {
  buatArtikelRepository,
  buatGamifikasiRepository,
  buatKuisJawabanRepository,
  buatLencanaRepository,
  buatMasteryRepository,
  buatProgresBacaRepository,
  buatSoalRepository,
  buatTopikRepository,
} from './belajar';
import { daftarBerita } from './berita';
import { muatKb } from './kb';
import { buatRiwayatRepository } from './riwayat';
import {
  batalkanCacheBelajar,
  cachePengguna,
  cacheStatik,
  type CachePengguna,
} from './cacheBelajar';

export { batalkanCacheBelajar };

export interface DepsCacheAwal {
  repoTopik?: TopikRepository;
  repoArtikel?: ArtikelRepository;
  repoSoal?: SoalRepository;
  repoGamifikasi?: GamifikasiRepository;
  repoProgres?: ProgresBacaRepository;
  repoRiwayat?: RiwayatRepository;
  repoMastery?: MasteryRepository;
  repoLencana?: LencanaRepository;
  repoJawaban?: KuisJawabanRepository;
  daftarBeritaFn?: () => Promise<Berita[]>;
}

/** Entri cache pengguna (buat bila belum ada). */
function entri(penggunaId: string): CachePengguna {
  let e = cachePengguna.get(penggunaId);
  if (!e) {
    e = {};
    cachePengguna.set(penggunaId, e);
  }
  return e;
}

function ringkasSoal(s: Soal): SoalRingkasan {
  return {
    id: s.id,
    topikId: s.topikId,
    tipe: s.tipe,
    tingkat: s.tingkat,
    pertanyaan: s.pertanyaan,
    ilustrasiId: s.ilustrasiId,
    toleransi: s.toleransi,
    sumberId: s.sumberId,
    status: s.status,
    bawaan: s.bawaan,
  };
}

/**
 * Muat semua data layar ke cache (R3-1). Dipanggil Gerbang sekali
 * sesudah sesi pulih. Satu butir gagal tidak menggagalkan yang lain
 * (layar tetap bisa baca dari DB sebagai fallback). Mengembalikan
 * butir yang berhasil + yang gagal (untuk log dan tes).
 */
export async function muatCacheAwal(
  penggunaId: string | null,
  deps: DepsCacheAwal = {},
): Promise<{ dimuat: string[]; gagal: string[] }> {
  const mulai = Date.now();
  const dimuat: string[] = [];
  const gagal: string[] = [];

  async function muatSatu(
    nama: string,
    muat: () => Promise<void>,
    batasMs: number = BATAS_MUAT_MS,
  ): Promise<void> {
    try {
      await denganBatasWaktu(muat(), batasMs);
      dimuat.push(nama);
    } catch {
      console.warn(`[cache] ${nama} gagal dimuat`);
      gagal.push(nama);
    }
  }

  // R3-7: butir kb memakai anggaran KB sendiri (DEC-84) — muat KB =
  // 8 SELECT + rakit 600 baris likelihood, rantai terpanjang; di
  // anggaran 30 dtk butir ini bisa timeout di preload (11 butir
  // berebut satu koneksi) sehingga kbCache kosong dan Mode Pakar
  // harus muat ulang dari DB yang sibuk.
  const statik: [string, () => Promise<void>, number?][] = [
    ['kb', async () => {
      await muatKb();
    }, BATAS_MUAT_KB_MS],
    ['topik', async () => {
      const repo = deps.repoTopik ?? (await buatTopikRepository());
      cacheStatik.topik = await repo.daftar();
    }],
    ['artikel', async () => {
      const repo = deps.repoArtikel ?? (await buatArtikelRepository());
      cacheStatik.artikel = await repo.daftarRingkasan();
    }],
    ['soal', async () => {
      const repo = deps.repoSoal ?? (await buatSoalRepository());
      cacheStatik.soal = await repo.daftar();
    }],
    ['berita', async () => {
      cacheStatik.berita = await (deps.daftarBeritaFn ?? daftarBerita)();
    }],
    ['peta', async () => {
      const repo = deps.repoTopik ?? (await buatTopikRepository());
      cacheStatik.peta = await repo.petaHipotesis();
    }],
  ];
  const semua: [string, () => Promise<void>, number?][] = [...statik];
  if (penggunaId !== null) {
    const id = penggunaId;
    semua.push(
      ['gamifikasi', async () => {
        const repo = deps.repoGamifikasi ?? (await buatGamifikasiRepository());
        entri(id).gamifikasi = await repo.muat(id);
      }],
      ['progres', async () => {
        const repo = deps.repoProgres ?? (await buatProgresBacaRepository());
        entri(id).progres = await repo.daftar(id);
      }],
      ['riwayat', async () => {
        const repo = deps.repoRiwayat ?? (await buatRiwayatRepository());
        entri(id).riwayatTerbaru = await repo.terbaru(id);
      }],
      ['mastery', async () => {
        const repo = deps.repoMastery ?? (await buatMasteryRepository());
        entri(id).mastery = await repo.daftar(id);
      }],
      ['lencana', async () => {
        const repo = deps.repoLencana ?? (await buatLencanaRepository());
        entri(id).lencana = await repo.daftar(id);
      }],
      ['jawaban', async () => {
        const repo = deps.repoJawaban ?? (await buatKuisJawabanRepository());
        entri(id).jawabanLalu = (await repo.daftar(id)).map((j) => ({
          soalId: j.soalId,
          dijawabPada: j.dibuatPada,
        }));
      }],
    );
  }
  await Promise.all(semua.map(([nama, muat, batas]) => muatSatu(nama, muat, batas)));
  console.log(
    '[cache] muat-awal',
    `${Date.now() - mulai}ms`,
    `${dimuat.length}/${semua.length} butir`,
  );
  return { dimuat, gagal };
}

export async function bacaTopik(deps: DepsCacheAwal = {}): Promise<Topik[]> {
  if (cacheStatik.topik !== undefined) return cacheStatik.topik;
  const repo = deps.repoTopik ?? (await buatTopikRepository());
  const daftar = await denganBatasWaktu(repo.daftar(), BATAS_MUAT_MS);
  cacheStatik.topik = daftar;
  return daftar;
}

export async function bacaArtikelRingkasan(
  deps: DepsCacheAwal = {},
): Promise<ArtikelRingkasan[]> {
  if (cacheStatik.artikel !== undefined) return cacheStatik.artikel;
  const repo = deps.repoArtikel ?? (await buatArtikelRepository());
  const daftar = await denganBatasWaktu(repo.daftarRingkasan(), BATAS_MUAT_MS);
  cacheStatik.artikel = daftar;
  return daftar;
}

/** Bank soal penuh (kuis butuh opsi + kunci). */
export async function bacaBankSoal(deps: DepsCacheAwal = {}): Promise<Soal[]> {
  if (cacheStatik.soal !== undefined) return cacheStatik.soal;
  const repo = deps.repoSoal ?? (await buatSoalRepository());
  const daftar = await denganBatasWaktu(repo.daftar(), BATAS_MUAT_MS);
  cacheStatik.soal = daftar;
  return daftar;
}

/** Daftar ringkas soal (hub Pakar): turunan bank penuh, tanpa query baru. */
export async function bacaSoalRingkasan(
  deps: DepsCacheAwal = {},
): Promise<SoalRingkasan[]> {
  const bank = await bacaBankSoal(deps);
  return bank.map(ringkasSoal);
}

export async function bacaBerita(deps: DepsCacheAwal = {}): Promise<Berita[]> {
  if (cacheStatik.berita !== undefined) return cacheStatik.berita;
  const daftar = await denganBatasWaktu(
    (deps.daftarBeritaFn ?? daftarBerita)(),
    BATAS_MUAT_MS,
  );
  cacheStatik.berita = daftar;
  return daftar;
}

export async function bacaPetaHipotesis(
  deps: DepsCacheAwal = {},
): Promise<Record<string, string[]>> {
  if (cacheStatik.peta !== undefined) return cacheStatik.peta;
  const repo = deps.repoTopik ?? (await buatTopikRepository());
  const peta = await denganBatasWaktu(repo.petaHipotesis(), BATAS_MUAT_MS);
  cacheStatik.peta = peta;
  return peta;
}

export async function bacaGamifikasi(
  penggunaId: string,
  deps: DepsCacheAwal = {},
): Promise<Gamifikasi | null> {
  const cached = cachePengguna.get(penggunaId)?.gamifikasi;
  if (cached !== undefined) return cached;
  const repo = deps.repoGamifikasi ?? (await buatGamifikasiRepository());
  const baris = await denganBatasWaktu(repo.muat(penggunaId), BATAS_MUAT_MS);
  entri(penggunaId).gamifikasi = baris;
  return baris;
}

/** Seluruh progres pengguna (selesai + belum) — dari cache bila ada. */
async function bacaProgres(
  penggunaId: string,
  deps: DepsCacheAwal = {},
): Promise<ProgresBaca[]> {
  const cached = cachePengguna.get(penggunaId)?.progres;
  if (cached !== undefined) return cached;
  const repo = deps.repoProgres ?? (await buatProgresBacaRepository());
  const daftar = await denganBatasWaktu(repo.daftar(penggunaId), BATAS_MUAT_MS);
  entri(penggunaId).progres = daftar;
  return daftar;
}

export async function bacaProgresBelumSelesai(
  penggunaId: string,
  deps: DepsCacheAwal = {},
): Promise<ProgresBaca[]> {
  const semua = await bacaProgres(penggunaId, deps);
  return semua.filter((p) => p.selesai === 0);
}

/** Progres satu artikel (pembaca): null bila belum pernah dibaca. */
export async function bacaProgresArtikel(
  penggunaId: string,
  artikelId: string,
  deps: DepsCacheAwal = {},
): Promise<ProgresBaca | null> {
  const semua = await bacaProgres(penggunaId, deps);
  return semua.find((p) => p.artikelId === artikelId) ?? null;
}

export async function bacaRiwayatTerbaru(
  penggunaId: string,
  deps: DepsCacheAwal = {},
): Promise<RiwayatTersimpan | null> {
  const cached = cachePengguna.get(penggunaId)?.riwayatTerbaru;
  if (cached !== undefined) return cached;
  const repo = deps.repoRiwayat ?? (await buatRiwayatRepository());
  const baris = await denganBatasWaktu(repo.terbaru(penggunaId), BATAS_MUAT_MS);
  entri(penggunaId).riwayatTerbaru = baris;
  return baris;
}

export async function bacaMastery(
  penggunaId: string,
  deps: DepsCacheAwal = {},
): Promise<Mastery[]> {
  const cached = cachePengguna.get(penggunaId)?.mastery;
  if (cached !== undefined) return cached;
  const repo = deps.repoMastery ?? (await buatMasteryRepository());
  const daftar = await denganBatasWaktu(repo.daftar(penggunaId), BATAS_MUAT_MS);
  entri(penggunaId).mastery = daftar;
  return daftar;
}

export async function bacaLencana(
  penggunaId: string,
  deps: DepsCacheAwal = {},
): Promise<string[]> {
  const cached = cachePengguna.get(penggunaId)?.lencana;
  if (cached !== undefined) return cached;
  const repo = deps.repoLencana ?? (await buatLencanaRepository());
  const daftar = await denganBatasWaktu(repo.daftar(penggunaId), BATAS_MUAT_MS);
  entri(penggunaId).lencana = daftar;
  return daftar;
}

/** Riwayat jawaban kuis (pemilih soal hindari pengulangan) — dari cache. */
export async function bacaJawabanLalu(
  penggunaId: string,
  deps: DepsCacheAwal = {},
): Promise<{ soalId: string; dijawabPada: string }[]> {
  const cached = cachePengguna.get(penggunaId)?.jawabanLalu;
  if (cached !== undefined) return cached;
  const repo = deps.repoJawaban ?? (await buatKuisJawabanRepository());
  const daftar = await denganBatasWaktu(repo.daftar(penggunaId), BATAS_MUAT_MS);
  const lalu = daftar.map((j) => ({ soalId: j.soalId, dijawabPada: j.dibuatPada }));
  entri(penggunaId).jawabanLalu = lalu;
  return lalu;
}
