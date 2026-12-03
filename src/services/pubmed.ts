// Klien PubMed E-utilities (T-503, PRD §14, DEC-13): esearch lalu
// esummary (retmax 10, sort relevance), tanpa kunci API, tanpa abstrak
// — hanya metadata + tautan. Batas ≤ 3 permintaan/detik. Cache
// jurnal_cache 7 hari; offline ⇒ cache + dariCache true.
// B15: fase jaringan dibatasi BATAS_MUAT_MS — fetch menggantung ⇒
// timeout ⇒ cache (bukan Muatan selamanya). R3-19: SEMUA fase DB
// (baca cache, simpan cache) ikut berbatas + ber-log `[jurnal]` —
// B15 saja tidak cukup: di HP Alvin layar Jurnal muter selamanya
// karena simpan cache (10× tanpa batas) atau baca cache saat offline
// menggantung di antrean DB macet, BUKAN karena fetch-nya. Modul
// murni jaringan + cache: tanpa react/react-native.
import { buatExecutor, dapatkanDb } from '../data/db';
import { JurnalCacheRepository } from '../data/repositories/jurnal';
import { BATAS_MUAT_MS, denganBatasWaktu } from '../lib/batasWaktu';

/** Satu jurnal PubMed — metadata saja, tanpa abstrak (DEC-13). */
export interface Jurnal {
  pmid: string;
  judul: string;
  penulis: string | null;
  jurnal: string | null;
  tahun: number | null;
  doi: string | null;
  url: string;
}

export interface HasilJurnal {
  jurnal: Jurnal[];
  /** true bila hasil berasal dari cache (offline) — UI menampilkan label "data tersimpan". */
  dariCache: boolean;
}

/** Kata kunci per hipotesis (PRD §14); `normal` memakai `cardiac arrhythmia`. */
export const KATA_KUNCI_HIPOTESIS: Record<string, string> = {
  normal: 'cardiac arrhythmia',
  sinus_takikardia: 'sinus tachycardia',
  sinus_bradikardia: 'sinus bradycardia',
  fibrilasi_atrium: 'atrial fibrillation',
  atrial_flutter: 'atrial flutter',
  svt: 'supraventricular tachycardia',
  pvc: 'premature ventricular contraction',
  vt: 'ventricular tachycardia',
  wpw: 'Wolff-Parkinson-White syndrome',
  long_qt: 'long QT syndrome',
  brugada: 'Brugada syndrome',
  blok_av: 'atrioventricular block',
};

/** `"<kata kunci>"[Title] AND review[pt]` untuk satu hipotesis. */
export function kueriHipotesis(hipotesisId: string): string {
  const kata = KATA_KUNCI_HIPOTESIS[hipotesisId] ?? 'cardiac arrhythmia';
  return `"${kata}"[Title] AND review[pt]`;
}

export interface DepsPubMed {
  /** Default: fetch global. */
  ambil?: typeof fetch;
  /** Default: Date.now. */
  kini?: () => number;
  /** Default: setTimeout. */
  tunggu?: (ms: number) => Promise<void>;
  /** Default: repository atas DB aplikasi (dibuat malas). */
  repoCache?: JurnalCacheRepository;
  /** B15: batas waktu fase jaringan. Default: BATAS_MUAT_MS. */
  batasMuatMs?: number;
}

const EUTILS = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils';
const BATAS_PER_DETIK = 3;
const JEDA_MIN_MS = Math.ceil(1000 / BATAS_PER_DETIK);
const CACHE_MS = 7 * 24 * 60 * 60 * 1000;

const tungguBawaan = (ms: number): Promise<void> =>
  new Promise((selesai) => setTimeout(selesai, ms));

/** Repository cache atas DB aplikasi (dipanggil call-site, bukan impor). */
export async function buatJurnalCacheRepository(): Promise<JurnalCacheRepository> {
  return new JurnalCacheRepository(buatExecutor(await dapatkanDb()));
}

interface RingkasanMentah {
  uid?: string;
  title?: string;
  authors?: { name?: string }[];
  source?: string;
  pubdate?: string;
  elocationid?: string;
}

function tahunDariPubdate(pubdate: string | undefined): number | null {
  if (!pubdate) return null;
  const cocok = pubdate.match(/(\d{4})/);
  return cocok ? Number(cocok[1]) : null;
}

function penulisDari(authors: { name?: string }[] | undefined): string | null {
  if (!authors || authors.length === 0) return null;
  const nama = authors.map((a) => a.name ?? '').filter((n) => n !== '');
  if (nama.length === 0) return null;
  const tampil = nama.slice(0, 3).join(', ');
  return nama.length > 3 ? `${tampil} dkk.` : tampil;
}

function doiDari(elocationid: string | undefined): string | null {
  if (!elocationid) return null;
  return elocationid.startsWith('doi: ') ? elocationid.slice(5) : null;
}

function jurnalDari(pmid: string, mentah: RingkasanMentah): Jurnal {
  return {
    pmid,
    judul: mentah.title ?? '',
    penulis: penulisDari(mentah.authors),
    jurnal: mentah.source ?? null,
    tahun: tahunDariPubdate(mentah.pubdate),
    doi: doiDari(mentah.elocationid),
    url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
  };
}

export interface KlienPubMed {
  cariJurnal: (query: string, hipotesisId?: string) => Promise<HasilJurnal>;
  ringkasanJurnal: (pmids: string[]) => Promise<Jurnal[]>;
  /** R3-19: cache segar (≤ 7 hari) saja — layar tampil duluan. */
  bacaJurnalCache: (hipotesisId?: string) => Promise<Jurnal[]>;
}

/** Klien dengan pembatas laju sendiri (satu instance = satu antrean). */
export function buatKlienPubMed(deps: DepsPubMed = {}): KlienPubMed {
  const ambil = deps.ambil ?? fetch;
  const kini = deps.kini ?? Date.now;
  const tunggu = deps.tunggu ?? tungguBawaan;
  let terakhirPanggilMs = 0;

  async function batasiLaju(): Promise<void> {
    const sekarang = kini();
    const jeda = JEDA_MIN_MS - (sekarang - terakhirPanggilMs);
    if (jeda > 0) await tunggu(jeda);
    terakhirPanggilMs = kini();
  }

  async function ambilJson<T>(url: string): Promise<T> {
    await batasiLaju();
    const res = await ambil(url);
    if (!res.ok) throw new Error(`PubMed ${res.status}`);
    return (await res.json()) as T;
  }

  async function repo(): Promise<JurnalCacheRepository> {
    return deps.repoCache ?? (await buatJurnalCacheRepository());
  }

  async function ringkasanJurnal(pmids: string[]): Promise<Jurnal[]> {
    if (pmids.length === 0) return [];
    const data = await ambilJson<{
      result?: { uids?: string[]; [uid: string]: unknown };
    }>(
      `${EUTILS}/esummary.fcgi?db=pubmed&retmode=json&id=${encodeURIComponent(pmids.join(','))}`,
    );
    const hasil = data.result ?? {};
    const uids = hasil.uids ?? pmids;
    return uids
      .map((uid) => jurnalDari(uid, (hasil[uid] as RingkasanMentah | undefined) ?? {}))
      .filter((j) => j.judul !== '');
  }

  async function cariJurnal(query: string, hipotesisId?: string): Promise<HasilJurnal> {
    console.log('[jurnal] cari', hipotesisId ?? '?');
    try {
      // B15: SATU anggaran waktu untuk fase jaringan (esearch +
      // esummary) — timeout ⇒ catch di bawah ⇒ cache segar.
      const daftar = await denganBatasWaktu(
        (async () => {
          const data = await ambilJson<{
            esearchresult?: { idlist?: string[] };
          }>(
            `${EUTILS}/esearch.fcgi?db=pubmed&retmode=json&retmax=10&sort=relevance&term=${encodeURIComponent(query)}`,
          );
          const idlist = data.esearchresult?.idlist ?? [];
          if (idlist.length === 0) return [];
          return ringkasanJurnal(idlist);
        })(),
        deps.batasMuatMs ?? BATAS_MUAT_MS,
      );
      if (daftar.length === 0) return { jurnal: [], dariCache: false };
      // R3-19: simpan cache best-effort + berbatas — antrean DB macet
      // tidak boleh menahan hasil jaringan (dulu: 10 simpan tanpa
      // batas ⇒ layar Muatan selamanya di HP Alvin).
      try {
        const repoCache = await denganBatasWaktu(
          repo(),
          deps.batasMuatMs ?? BATAS_MUAT_MS,
        );
        const sekarangIso = new Date(kini()).toISOString();
        await denganBatasWaktu(
          (async () => {
            for (const j of daftar) {
              await repoCache.simpan({
                ...j,
                hipotesisId: hipotesisId ?? null,
                diambilPada: sekarangIso,
              });
            }
          })(),
          deps.batasMuatMs ?? BATAS_MUAT_MS,
        );
      } catch (e) {
        console.warn('[jurnal] simpan cache gagal', e);
      }
      console.log('[jurnal] dapat', daftar.length, 'jurnal');
      return { jurnal: daftar, dariCache: false };
    } catch (e) {
      // Offline / galat jaringan / timeout ⇒ cache segar + label.
      console.warn('[jurnal] jaringan gagal — pakai cache', e);
      return { jurnal: await bacaCacheSegar(hipotesisId), dariCache: true };
    }
  }

  /** Cache segar (≤ 7 hari) — SEMUA fase berbatas (R3-19); gagal ⇒ []. */
  async function bacaCacheSegar(hipotesisId?: string): Promise<Jurnal[]> {
    try {
      const repoCache = await denganBatasWaktu(
        repo(),
        deps.batasMuatMs ?? BATAS_MUAT_MS,
      );
      const segar = await denganBatasWaktu(
        repoCache.daftar(hipotesisId),
        deps.batasMuatMs ?? BATAS_MUAT_MS,
      );
      return segar
        .filter((j) => kini() - new Date(j.diambilPada).getTime() <= CACHE_MS)
        .map((j) => ({
          pmid: j.pmid,
          judul: j.judul,
          penulis: j.penulis,
          jurnal: j.jurnal,
          tahun: j.tahun,
          doi: j.doi,
          url: j.url,
        }));
    } catch (e) {
      console.warn('[jurnal] baca cache gagal', e);
      return [];
    }
  }

  return { cariJurnal, ringkasanJurnal, bacaJurnalCache: bacaCacheSegar };
}

/** Klien bawaan (dipakai layar): fetch asli + cache DB aplikasi. */
const klienBawaan = buatKlienPubMed();

export async function cariJurnal(query: string, hipotesisId?: string): Promise<HasilJurnal> {
  return klienBawaan.cariJurnal(query, hipotesisId);
}

/** R3-19: cache segar saja — layar Jurnal tampil duluan. */
export async function bacaJurnalCache(hipotesisId?: string): Promise<Jurnal[]> {
  return klienBawaan.bacaJurnalCache(hipotesisId);
}

export async function ringkasanJurnal(pmids: string[]): Promise<Jurnal[]> {
  return klienBawaan.ringkasanJurnal(pmids);
}
