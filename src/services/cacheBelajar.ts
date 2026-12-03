// Cache belajar di memori (R3-1): data lokal dimuat sekali di startup,
// layar baca dari memori — tanpa antrean DB per layar. Modul ini hanya
// menyimpan state (tanpa impor layanan) supaya penulis di layanan mana
// pun bisa membatalkannya tanpa siklus impor. `undefined` = belum
// dimuat; nilai (termasuk null / []) = sudah dimuat.
import type {
  ArtikelRingkasan,
  Gamifikasi,
  Mastery,
  ProgresBaca,
  Soal,
  Topik,
} from '../data/repositories/belajar';
import type { Berita } from '../data/repositories/berita';
import type { RiwayatTersimpan } from '../data/repositories/riwayat';

/** Cache statik (sama untuk semua pengguna). */
export const cacheStatik: {
  topik: Topik[] | undefined;
  artikel: ArtikelRingkasan[] | undefined;
  soal: Soal[] | undefined;
  berita: Berita[] | undefined;
  peta: Record<string, string[]> | undefined;
} = {
  topik: undefined,
  artikel: undefined,
  soal: undefined,
  berita: undefined,
  peta: undefined,
};

/** Cache dinamis per pengguna (kunci = userId). `progres` = SELURUH baris
    (selesai + belum; R3-8) — pembaca butuh baris selesai, hub memfilter. */
export interface CachePengguna {
  gamifikasi?: Gamifikasi | null;
  progres?: ProgresBaca[];
  riwayatTerbaru?: RiwayatTersimpan | null;
  mastery?: Mastery[];
  lencana?: string[];
  /** Riwayat jawaban kuis (soal + waktu) — dipakai pemilih soal (R3-9). */
  jawabanLalu?: { soalId: string; dijawabPada: string }[];
}

export const cachePengguna = new Map<string, CachePengguna>();

export function batalkanCacheTopik(): void {
  cacheStatik.topik = undefined;
}

export function batalkanCacheArtikel(): void {
  cacheStatik.artikel = undefined;
}

export function batalkanCacheSoal(): void {
  cacheStatik.soal = undefined;
}

export function batalkanCacheBerita(): void {
  cacheStatik.berita = undefined;
}

export function batalkanCachePeta(): void {
  cacheStatik.peta = undefined;
}

/** Batalkan semua cache dinamis satu pengguna (tulis mastery/XP/progres). */
export function batalkanCachePengguna(penggunaId: string): void {
  cachePengguna.delete(penggunaId);
}

/** Kosongkan seluruh cache (tes + reset). */
export function batalkanCacheBelajar(): void {
  cacheStatik.topik = undefined;
  cacheStatik.artikel = undefined;
  cacheStatik.soal = undefined;
  cacheStatik.berita = undefined;
  cacheStatik.peta = undefined;
  cachePengguna.clear();
}

/**
 * Baca progres satu artikel HANYA dari memori (R3-18): sinkron, tanpa
 * DB, tanpa timeout. Dipakai pembungkus tandai-selesai untuk
 * `sudahSelesaiSebelumnya` — satu putaran DB lebih sedikit di tiap
 * percobaan. null bila slot progres belum dimuat (pemanggil anggap
 * belum selesai; gerbang memuat slot ini 12/12 dalam kondisi normal).
 */
export function bacaProgresLokal(
  penggunaId: string,
  artikelId: string,
): ProgresBaca | null {
  const entri = cachePengguna.get(penggunaId);
  return entri?.progres?.find((p) => p.artikelId === artikelId) ?? null;
}

/**
 * Tulis lokal dulu (R3-18): tandai selesai=1 di cache progres SEKETIKA
 * (sinkron) — buka-ulang artikel di sesi yang sama membaca lencana,
 * bukan tombol, walau tulis SQLite-nya masih dalam antrean. Hanya
 * mengubah bila slot progres sudah dimuat; tanpa slot ⇒ no-op (tidak
 * membuat daftar palsu — daftar lengkap datang dari gerbang/DB).
 */
export function tandaiProgresLokal(penggunaId: string, artikelId: string): void {
  const entri = cachePengguna.get(penggunaId);
  if (!entri?.progres) return;
  const ada = entri.progres.find((p) => p.artikelId === artikelId);
  if (ada) {
    ada.persen = 100;
    ada.selesai = 1;
    ada.diperbarui = new Date().toISOString();
  } else {
    entri.progres.push({
      userId: penggunaId,
      artikelId,
      persen: 100,
      selesai: 1,
      diperbarui: new Date().toISOString(),
    });
  }
}

/**
 * Tulis-terus gamifikasi ke cache (R3-22): sesudah beriXp /
 * tandaiHariAktif berhasil menyimpan baris baru ke DB, cache langsung
 * memegang baris itu — hub tidak perlu muat-ulang DB (yang bisa macet
 * di antrean) untuk menampilkan XP terbaru. Berbeda dengan progres
 * (tandaiProgresLokal): baris gamifikasi ditulis walau slot belum ada,
 * karena ini baris LENGKAP yang baru saja dibaca dari DB + disimpan —
 * bukan fabrikasi sebagian.
 * R3-24: monotonik pada xp — baris DB yang LEBIH RENDAH tidak pernah
 * menurunkan cache. Alasannya: bump optimis (tambahXpLokal) sudah
 * menaikkan cache di depan; tulis DB mendarat di belakang dan bisa
 * memuat total yang lebih kecil (kaskade yang lebih dulu antre).
 * Field lain (streak, hariAktifTerakhir) tetap dari baris DB.
 */
export function aturGamifikasiLokal(penggunaId: string, baris: Gamifikasi): void {
  const entri = cachePengguna.get(penggunaId) ?? {};
  const xpLama = entri.gamifikasi?.xp ?? 0;
  entri.gamifikasi = { ...baris, xp: Math.max(baris.xp, xpLama) };
  cachePengguna.set(penggunaId, entri);
}

/**
 * Bump XP optimis (R3-24): naikkan XP di cache SEKETIKA (sinkron) saat
 * soal dijawab — hub yang dibaca sesudah kuis langsung menampilkan XP
 * baru tanpa menunggu simpan DB mendarat. No-op (null) bila slot
 * gamifikasi belum dimuat — tanpa basis, tidak bisa menebak angka.
 * Slot null (pengguna tanpa baris) ⇒ baris baru dari 0 + delta, sama
 * seperti beriXp untuk lama=null.
 */
export function tambahXpLokal(penggunaId: string, delta: number): Gamifikasi | null {
  const entri = cachePengguna.get(penggunaId);
  if (!entri || entri.gamifikasi === undefined) return null;
  const lama = entri.gamifikasi;
  const baris: Gamifikasi = {
    userId: penggunaId,
    xp: (lama?.xp ?? 0) + delta,
    streak: lama?.streak ?? 0,
    streakTerpanjang: lama?.streakTerpanjang ?? 0,
    hariAktifTerakhir: lama?.hariAktifTerakhir ?? null,
    pembekuanMinggu: lama?.pembekuanMinggu ?? null,
  };
  entri.gamifikasi = baris;
  return baris;
}

/**
 * Baca riwayat jawaban HANYA dari memori (R3-24): sinkron, tanpa DB —
 * dipakai CekPaham untuk `pernahBenar` optimis. null bila slot belum
 * dimuat (pemanggil melewati bump).
 */
export function bacaJawabanLaluLokal(
  penggunaId: string,
): { soalId: string; dijawabPada: string }[] | null {
  return cachePengguna.get(penggunaId)?.jawabanLalu ?? null;
}
