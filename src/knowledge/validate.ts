// Validator basis pengetahuan (T-101, PRD §9.4 + §11.1).
// Skema zod (bentuk/tipe) + aturan konsistensi (port dari
// docs/reference/engine/bayes.ts: validasiBasisPengetahuan).
import { z } from 'zod';
import type { BasisPengetahuan } from '../engine/types';

const skemaKeparahan = z.enum(['rendah', 'sedang', 'tinggi', 'darurat']);
const skemaStatusData = z.enum(['estimasi', 'literatur', 'tervalidasi']);

const skemaHipotesis = z.object({
  id: z.string(),
  urutan: z.number(),
  nama: z.string(),
  ringkas: z.string(),
  deskripsi: z.string(),
  saran: z.string(),
  keparahan: skemaKeparahan,
  prior: z.number(),
  acuan: z.array(z.string()),
});

const skemaVariabelDasar = {
  id: z.string(),
  kelompok: z.enum(['denyut', 'gejala', 'risiko', 'ekg']),
  pertanyaan: z.string(),
  bantuan: z.string().nullable().optional(),
};

const skemaVariabelBiner = z.object({
  ...skemaVariabelDasar,
  tipe: z.literal('biner'),
  pYa: z.array(z.number()),
});

const skemaVariabelKategori = z.object({
  ...skemaVariabelDasar,
  tipe: z.literal('kategori'),
  nilai: z.array(z.object({ id: z.string(), label: z.string() })),
  p: z.array(z.array(z.number())),
});

const skemaVariabel = z.discriminatedUnion('tipe', [
  skemaVariabelBiner,
  skemaVariabelKategori,
]);

export const skemaBasisPengetahuan: z.ZodType<BasisPengetahuan> = z.object({
  versi: z.string(),
  status: skemaStatusData,
  catatan: z.string(),
  acuan: z.record(z.string(), z.string()),
  hipotesis: z.array(skemaHipotesis),
  variabel: z.array(skemaVariabel),
});

/** Parse + validasi; throw Error berisi semua galat bila tidak valid. */
export function parseBasisPengetahuan(data: unknown): BasisPengetahuan {
  const hasil = skemaBasisPengetahuan.safeParse(data);
  if (!hasil.success) {
    const pesan = hasil.error.issues.map(
      (i) => `${i.path.join('.')}: ${i.message}`,
    );
    throw new Error(`Basis pengetahuan tidak valid: ${pesan.join('; ')}`);
  }
  const galat = validasiBasisPengetahuan(hasil.data);
  if (galat.length > 0) {
    throw new Error(`Basis pengetahuan tidak konsisten: ${galat.join('; ')}`);
  }
  return hasil.data;
}

/** Cek konsistensi basis pengetahuan. Mengembalikan daftar galat (kosong = valid). */
export function validasiBasisPengetahuan(kb: BasisPengetahuan): string[] {
  const galat: string[] = [];
  const n = kb.hipotesis.length;
  const TOL = 1e-9;

  const hasilZod = skemaBasisPengetahuan.safeParse(kb);
  if (!hasilZod.success) {
    for (const i of hasilZod.error.issues) {
      galat.push(`${i.path.join('.')}: ${i.message}`);
    }
  }

  const jumlahPrior = kb.hipotesis.reduce((a, h) => a + h.prior, 0);
  if (Math.abs(jumlahPrior - 1) > TOL) {
    galat.push(`Jumlah prior = ${jumlahPrior}, harus 1`);
  }

  const idH = new Set<string>();
  for (const h of kb.hipotesis) {
    if (idH.has(h.id)) galat.push(`ID hipotesis ganda: ${h.id}`);
    idH.add(h.id);
    if (!(h.prior > 0 && h.prior < 1)) galat.push(`Prior ${h.id} di luar (0,1)`);
    for (const a of h.acuan) {
      if (!(a in kb.acuan)) {
        galat.push(`Acuan "${a}" pada ${h.id} tidak ada di daftar acuan`);
      }
    }
  }

  const idV = new Set<string>();
  for (const v of kb.variabel) {
    if (idV.has(v.id)) galat.push(`ID variabel ganda: ${v.id}`);
    idV.add(v.id);
    if (v.tipe === 'biner') {
      if (v.pYa.length !== n) {
        galat.push(`${v.id}: panjang pYa ${v.pYa.length} != ${n}`);
      }
      v.pYa.forEach((p, i) => {
        if (!(p > 0 && p < 1)) galat.push(`${v.id}[${i}] di luar (0,1)`);
      });
    } else {
      if (v.p.length !== n) {
        galat.push(`${v.id}: jumlah baris ${v.p.length} != ${n}`);
      }
      v.p.forEach((baris, i) => {
        if (baris.length !== v.nilai.length) {
          galat.push(`${v.id}[${i}]: panjang baris salah`);
        }
        const jml = baris.reduce((a, b) => a + b, 0);
        if (Math.abs(jml - 1) > TOL) {
          galat.push(`${v.id}[${i}]: jumlah baris = ${jml}, harus 1`);
        }
        baris.forEach((p) => {
          if (!(p > 0 && p < 1)) galat.push(`${v.id}[${i}]: nilai ${p} di luar (0,1)`);
        });
      });
    }
  }
  return galat;
}
