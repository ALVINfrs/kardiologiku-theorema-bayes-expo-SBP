// Layanan berita (T-504, PRD §14, DEC-12): daftar tautan yang
// ditambah Pakar/Admin + feed JSON opsional; seed 8 berita kurasi
// (R3-16, DEC-95). CRUD dikunci kemampuan `validasiKonten`
// (pakar + admin); membaca publik.
// Modul ini memakai acak malas (B22) — dites di Vitest dengan mock
// (rantai impornya merujuk __DEV__ — lihat pelajaran T-513).
import { acakByte } from '../lib/acak';
import { buatExecutor, dapatkanDb } from '../data/db';
import { BeritaRepository, type Berita } from '../data/repositories/berita';
import { SetelanRepository } from '../data/repositories/setelan';
import { BATAS_MUAT_MS, denganBatasWaktu } from '../lib/batasWaktu';
import {
  EDUKASI_BERITA_FEED_TIDAK_VALID,
  EDUKASI_BERITA_JUDUL_WAJIB,
  EDUKASI_BERITA_RINGKASAN_PANJANG,
  EDUKASI_BERITA_SUMBER_WAJIB,
  EDUKASI_BERITA_TIDAK_BOLEH,
  EDUKASI_BERITA_URL_TIDAK_VALID,
  EDUKASI_BERITA_URL_WAJIB,
} from '../content/strings';
import { can, type Peran } from '../lib/rbac';
import { batalkanCacheBerita } from './cacheBelajar';
import { keHex } from './kataSandi';

export type { Berita };

export interface BeritaBaru {
  judul: string;
  ringkasan?: string | null;
  sumberNama: string;
  url: string;
  tanggal?: string | null;
  /** Id ilustrasi kode; null bila tanpa gambar (feed selalu null). */
  ilustrasiId?: string | null;
}

export interface DepsBerita {
  repoBerita?: BeritaRepository;
  repoSetelan?: SetelanRepository;
  ambil?: typeof fetch;
  /** Default: id dari pengguna sesi (dibuat_oleh). */
  penggunaId?: string;
  /** B15: batas waktu fetch feed. Default: BATAS_MUAT_MS (5000). */
  batasMuatMs?: number;
}

export const KUNCI_FEED_BERITA = 'feed_berita_url';
const MAKS_RINGKASAN = 200;

export async function buatBeritaRepository(): Promise<BeritaRepository> {
  return new BeritaRepository(buatExecutor(await dapatkanDb()));
}

export async function buatSetelanRepository(): Promise<SetelanRepository> {
  return new SetelanRepository(buatExecutor(await dapatkanDb()));
}

function hariIni(): string {
  const kini = new Date();
  const bulan = String(kini.getMonth() + 1).padStart(2, '0');
  const hari = String(kini.getDate()).padStart(2, '0');
  return `${kini.getFullYear()}-${bulan}-${hari}`;
}

function pastikanBoleh(peran: Peran): void {
  if (!can(peran, 'validasiKonten')) throw new Error(EDUKASI_BERITA_TIDAK_BOLEH);
}

function validasi(input: BeritaBaru): void {
  if (input.judul.trim() === '') throw new Error(EDUKASI_BERITA_JUDUL_WAJIB);
  if (input.sumberNama.trim() === '') throw new Error(EDUKASI_BERITA_SUMBER_WAJIB);
  if (input.url.trim() === '') throw new Error(EDUKASI_BERITA_URL_WAJIB);
  if (!/^https?:\/\/.+/.test(input.url.trim())) {
    throw new Error(EDUKASI_BERITA_URL_TIDAK_VALID);
  }
  if (input.ringkasan && input.ringkasan.length > MAKS_RINGKASAN) {
    throw new Error(EDUKASI_BERITA_RINGKASAN_PANJANG);
  }
}

async function repo(deps: DepsBerita): Promise<BeritaRepository> {
  return deps.repoBerita ?? (await buatBeritaRepository());
}

export async function daftarBerita(deps: DepsBerita = {}): Promise<Berita[]> {
  return (await repo(deps)).daftar();
}

export async function tambahBerita(
  peran: Peran,
  input: BeritaBaru,
  deps: DepsBerita = {},
): Promise<Berita> {
  pastikanBoleh(peran);
  validasi(input);
  const berita: Berita = {
    id: keHex(acakByte(12)),
    judul: input.judul.trim(),
    ringkasan: input.ringkasan?.trim() ? input.ringkasan.trim() : null,
    sumberNama: input.sumberNama.trim(),
    url: input.url.trim(),
    tanggal: input.tanggal?.trim() ? input.tanggal.trim() : hariIni(),
    dibuatOleh: deps.penggunaId ?? null,
    diambilPada: new Date().toISOString(),
    ilustrasiId: input.ilustrasiId ?? null,
  };
  await (await repo(deps)).simpan(berita);
  // R3-1: daftar berita berubah ⇒ cache berita batal.
  batalkanCacheBerita();
  return berita;
}

export async function ubahBerita(
  peran: Peran,
  id: string,
  patch: Partial<BeritaBaru>,
  deps: DepsBerita = {},
): Promise<Berita> {
  pastikanBoleh(peran);
  const repoBerita = await repo(deps);
  const lama = await repoBerita.detail(id);
  if (!lama) throw new Error(`Berita tidak ditemukan: ${id}`);
  const gabung: BeritaBaru = {
    judul: patch.judul ?? lama.judul,
    ringkasan: patch.ringkasan ?? lama.ringkasan,
    sumberNama: patch.sumberNama ?? lama.sumberNama,
    url: patch.url ?? lama.url,
    tanggal: patch.tanggal ?? lama.tanggal,
    ilustrasiId: patch.ilustrasiId ?? lama.ilustrasiId,
  };
  validasi(gabung);
  const berita: Berita = {
    ...lama,
    judul: gabung.judul.trim(),
    ringkasan: gabung.ringkasan?.trim() ? gabung.ringkasan.trim() : null,
    sumberNama: gabung.sumberNama.trim(),
    url: gabung.url.trim(),
    tanggal: gabung.tanggal?.trim() ? gabung.tanggal.trim() : lama.tanggal,
    ilustrasiId: gabung.ilustrasiId ?? null,
  };
  await repoBerita.simpan(berita);
  // R3-1: daftar berita berubah ⇒ cache berita batal.
  batalkanCacheBerita();
  return berita;
}

export async function hapusBerita(
  peran: Peran,
  id: string,
  deps: DepsBerita = {},
): Promise<void> {
  pastikanBoleh(peran);
  await (await repo(deps)).hapus(id);
  // R3-1: daftar berita berubah ⇒ cache berita batal.
  batalkanCacheBerita();
}

export async function bacaFeedUrl(deps: DepsBerita = {}): Promise<string | null> {
  const repoSetelan = deps.repoSetelan ?? (await buatSetelanRepository());
  return repoSetelan.baca(KUNCI_FEED_BERITA);
}

export async function simpanFeedUrl(url: string, deps: DepsBerita = {}): Promise<void> {
  const repoSetelan = deps.repoSetelan ?? (await buatSetelanRepository());
  await repoSetelan.tulis(KUNCI_FEED_BERITA, url.trim());
}

interface ButirFeed {
  judul?: unknown;
  ringkasan?: unknown;
  sumber_nama?: unknown;
  sumberNama?: unknown;
  url?: unknown;
  tanggal?: unknown;
}

/** Ambil + validasi feed, lalu simpan sebagai cache (id `feed:<url>`). */
export async function muatFeed(
  url: string,
  deps: DepsBerita = {},
): Promise<{ ditambah: number }> {
  const ambil = deps.ambil ?? fetch;
  let data: unknown;
  try {
    // B15: SATU anggaran waktu untuk fetch + parse — timeout ⇒
    // FEED_TIDAK_VALID (bukan menggantung).
    data = await denganBatasWaktu(
      (async (): Promise<unknown> => {
        const res = await ambil(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })(),
      deps.batasMuatMs ?? BATAS_MUAT_MS,
    );
  } catch {
    throw new Error(`${EDUKASI_BERITA_FEED_TIDAK_VALID} Tidak bisa mengambil ${url}.`);
  }
  if (!Array.isArray(data)) {
    throw new Error(`${EDUKASI_BERITA_FEED_TIDAK_VALID} Isi feed harus array JSON.`);
  }
  const butir: BeritaBaru[] = data.map((mentah, i) => {
    const b = mentah as ButirFeed;
    const judul = typeof b.judul === 'string' ? b.judul.trim() : '';
    const sumberNama =
      typeof b.sumber_nama === 'string'
        ? b.sumber_nama.trim()
        : typeof b.sumberNama === 'string'
          ? b.sumberNama.trim()
          : '';
    const tautan = typeof b.url === 'string' ? b.url.trim() : '';
    if (judul === '') {
      throw new Error(`${EDUKASI_BERITA_FEED_TIDAK_VALID} butir ke-${i + 1} tanpa judul.`);
    }
    if (sumberNama === '') {
      throw new Error(
        `${EDUKASI_BERITA_FEED_TIDAK_VALID} butir ke-${i + 1} tanpa sumber.`,
      );
    }
    if (tautan === '') {
      throw new Error(`${EDUKASI_BERITA_FEED_TIDAK_VALID} butir ke-${i + 1} tanpa url.`);
    }
    return {
      judul,
      ringkasan: typeof b.ringkasan === 'string' ? b.ringkasan : null,
      sumberNama,
      url: tautan,
      tanggal: typeof b.tanggal === 'string' ? b.tanggal : null,
    };
  });
  for (const b of butir) validasi(b);
  const repoBerita = await repo(deps);
  const sekarang = new Date().toISOString();
  for (const b of butir) {
    await repoBerita.simpan({
      id: `feed:${b.url}`,
      judul: b.judul,
      ringkasan: b.ringkasan ?? null,
      sumberNama: b.sumberNama,
      url: b.url,
      tanggal: b.tanggal ?? null,
      dibuatOleh: null,
      diambilPada: sekarang,
      ilustrasiId: null,
    });
  }
  // R3-1: feed menambah baris ⇒ cache berita batal.
  batalkanCacheBerita();
  return { ditambah: butir.length };
}
