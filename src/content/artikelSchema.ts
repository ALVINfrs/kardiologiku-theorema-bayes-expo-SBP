// Model blok artikel (T-509, PRD §9.5 + blok `video` DEC-64) + validator
// zod untuk seed (T-511). Blok tak dikenal ditolak skema saat seed;
// pembaca tetap menanganinya saat runtime lewat `uraiBlok` (null ⇒
// notice, bukan crash). Murni, tanpa react-native.
import { z } from 'zod';

export const SkemaBlokJudul = z.object({
  tipe: z.literal('judul'),
  teks: z.string().min(1),
  level: z.union([z.literal(2), z.literal(3)]),
});

export const SkemaBlokParagraf = z.object({
  tipe: z.literal('paragraf'),
  teks: z.string().min(1),
});

export const SkemaBlokGambar = z.object({
  tipe: z.literal('gambar'),
  ilustrasiId: z.string().optional(),
  assetId: z.string().optional(),
  alt: z.string().min(1),
  keterangan: z.string().optional(),
});

export const SkemaBlokCallout = z.object({
  tipe: z.literal('callout'),
  gaya: z.enum(['info', 'peringatan', 'tips']),
  teks: z.string().min(1),
});

export const SkemaBlokDaftar = z.object({
  tipe: z.literal('daftar'),
  butir: z.array(z.string().min(1)).min(1),
  berurut: z.boolean().optional(),
});

export const SkemaBlokInteraktif = z.object({
  tipe: z.literal('interaktif'),
  widget: z.enum(['ekg-slider', 'konduksi', 'bayes-slider', 'nadi-hitung', 'bandingkan-ekg']),
  props: z.record(z.string(), z.unknown()).optional(),
});

export const SkemaBlokCekPaham = z.object({
  tipe: z.literal('cek-paham'),
  soalId: z.string().min(1),
});

export const SkemaBlokSumber = z.object({
  tipe: z.literal('sumber'),
  sumberIds: z.array(z.string().min(1)).min(1),
});

// DEC-64/DEC-65: video YouTube (streaming, butuh internet) atau bundel
// (asset lokal, bila tersedia). Tanpa pemutar inline di T-509: blok
// video dirender sebagai kartu tautan + pesan offline.
export const SkemaBlokVideo = z
  .object({
    tipe: z.literal('video'),
    sumber: z.enum(['youtube', 'bundel']),
    url: z.string().url().optional(),
    assetId: z.string().optional(),
    judul: z.string().min(1),
    durasi: z.string().optional(),
  })
  .refine((b) => (b.sumber === 'youtube' ? !!b.url : !!b.assetId), {
    message: 'video youtube butuh url; video bundel butuh assetId',
  });

// B5/DEC-78: GIF animasi bundel (buatan sendiri via Remotion, offline).
// Dipakai di artikel; keterangan tampil sebagai caption.
export const SkemaBlokGif = z.object({
  tipe: z.literal('gif'),
  asetId: z.string().min(1),
  keterangan: z.string().optional(),
});

export const SkemaBlokArtikel = z.discriminatedUnion('tipe', [
  SkemaBlokJudul,
  SkemaBlokParagraf,
  SkemaBlokGambar,
  SkemaBlokCallout,
  SkemaBlokDaftar,
  SkemaBlokInteraktif,
  SkemaBlokCekPaham,
  SkemaBlokSumber,
  SkemaBlokVideo,
  SkemaBlokGif,
]);

export type BlokArtikel = z.infer<typeof SkemaBlokArtikel>;

// Artikel seed: klaim medis wajib punya sumber (sumberId wajib) —
// Review Focus 2: artikel tanpa sumber ditolak saat seed.
export const SkemaArtikel = z.object({
  id: z.string().min(1),
  judul: z.string().min(1),
  topikId: z.string().min(1),
  blok: z.array(SkemaBlokArtikel).min(1),
  sumberId: z.string().min(1),
  status: z.enum(['draf', 'siap']),
  menitBaca: z.number().int().positive(),
});

export type ArtikelSeed = z.infer<typeof SkemaArtikel>;

/**
 * Urai satu blok dari JSON (runtime, defensif): blok valid ⇒ objek
 * terurai; blok tak dikenal/rusak ⇒ null (pembaca menampilkan notice).
 */
export function uraiBlok(nilai: unknown): BlokArtikel | null {
  const hasil = SkemaBlokArtikel.safeParse(nilai);
  return hasil.success ? hasil.data : null;
}
