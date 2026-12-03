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
