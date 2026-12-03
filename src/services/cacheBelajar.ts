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
 */
export function aturGamifikasiLokal(penggunaId: string, baris: Gamifikasi): void {
  const entri = cachePengguna.get(penggunaId) ?? {};
  entri.gamifikasi = baris;
  cachePengguna.set(penggunaId, entri);
}
