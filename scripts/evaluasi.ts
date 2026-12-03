// T-601 Task 2: evaluasi akurasi engine vs kasus rujukan.
// Jalankan: node scripts/evaluasi.ts  (menulis docs/eval/HASIL.md)
// Gagal keras pada kunci/nilai/label tak dikenal — evaluasi tidak boleh
// diam-diam melewatkan kasus yang salah ketik.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { infer } from '../src/engine/bayes.ts';
import { parseBasisPengetahuan } from '../src/knowledge/validate.ts';
import type { BasisPengetahuan, Bukti } from '../src/engine/types.ts';

export interface KasusRujukan {
  id: string;
  sumber: string;
  bukti: Bukti;
  label: string;
}

export interface SkorKasus {
  id: string;
  label: string;
  top1: string;
  top3: string[];
  benarTop1: boolean;
  benarTop3: boolean;
}

export interface HasilSkor {
  total: number;
  top1Benar: number;
  top3Benar: number;
  perKasus: SkorKasus[];
  /** matriks[label sebenarnya][prediksi top-1] = jumlah kasus. */
  matriks: Record<string, Record<string, number>>;
}

/** Parser CSV minimal: dukung field dikutip "..." (bukti JSON mengandung koma dan "). */
function pecahCsv(teks: string): string[][] {
  const baris: string[][] = [];
  let kolom: string[] = [];
  let field = '';
  let dalamKutip = false;
  for (let i = 0; i < teks.length; i += 1) {
    const c = teks[i];
    if (dalamKutip) {
      if (c === '"') {
        if (teks[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          dalamKutip = false;
        }
      } else {
        field += c;
      }
    } else if (c === '"') {
      dalamKutip = true;
    } else if (c === ',') {
      kolom.push(field);
      field = '';
    } else if (c === '\n') {
      kolom.push(field);
      field = '';
      baris.push(kolom);
      kolom = [];
    } else if (c !== '\r') {
      field += c;
    }
  }
  if (field !== '' || kolom.length > 0) {
    kolom.push(field);
    baris.push(kolom);
  }
  return baris.filter((b) => !(b.length === 1 && b[0] === ''));
}

export function parseKasusCsv(teks: string, kb: BasisPengetahuan): KasusRujukan[] {
  const baris = pecahCsv(teks);
  const header = baris[0];
  if (
    !header ||
    header.length !== 4 ||
    header[0] !== 'id' ||
    header[1] !== 'sumber' ||
    header[2] !== 'bukti' ||
    header[3] !== 'label'
  ) {
    throw new Error('header CSV harus id,sumber,bukti,label');
  }
  const hipotesis = new Set(kb.hipotesis.map((h) => h.id));
  const variabel = new Map(kb.variabel.map((v) => [v.id, v]));
  const kasus: KasusRujukan[] = [];
  for (const [id, sumber, buktiJson, label] of baris.slice(1)) {
    if (!hipotesis.has(label)) {
      throw new Error(`kasus ${id}: label tak dikenal ${label}`);
    }
    if (sumber.trim().length === 0) {
      throw new Error(`kasus ${id}: sumber kosong`);
    }
    const bukti = JSON.parse(buktiJson) as Record<string, unknown>;
    for (const [kunci, nilai] of Object.entries(bukti)) {
      const v = variabel.get(kunci);
      if (!v) {
        throw new Error(`kasus ${id}: variabel tak dikenal ${kunci}`);
      }
      if (v.tipe === 'kategori') {
        if (!v.nilai.some((n) => n.id === nilai)) {
          throw new Error(
            `kasus ${id}: nilai tak dikenal ${String(nilai)} untuk ${kunci}`,
          );
        }
      } else if (typeof nilai !== 'boolean') {
        throw new Error(`kasus ${id}: ${kunci} harus boolean`);
      }
    }
    kasus.push({ id, sumber, bukti: bukti as Bukti, label });
  }
  return kasus;
}

export function hitungSkor(
  kasus: KasusRujukan[],
  kb: BasisPengetahuan,
): HasilSkor {
  const perKasus: SkorKasus[] = [];
  const matriks: Record<string, Record<string, number>> = {};
  let top1Benar = 0;
  let top3Benar = 0;
  for (const k of kasus) {
    const hasil = infer(kb, k.bukti);
    const top3 = hasil.daftar.slice(0, 3).map((d) => d.id);
    const top1 = top3[0];
    const benarTop1 = top1 === k.label;
    const benarTop3 = top3.includes(k.label);
    if (benarTop1) top1Benar += 1;
    if (benarTop3) top3Benar += 1;
    perKasus.push({ id: k.id, label: k.label, top1, top3, benarTop1, benarTop3 });
    matriks[k.label] ??= {};
    matriks[k.label][top1] = (matriks[k.label][top1] ?? 0) + 1;
  }
  return { total: kasus.length, top1Benar, top3Benar, perKasus, matriks };
}

function persen(pembilang: number, penyebut: number): string {
  return penyebut === 0 ? '0,0%' : `${((pembilang / penyebut) * 100).toFixed(1).replace('.', ',')}%`;
}

export function rangkumHasilMd(
  hasil: HasilSkor,
  tanggal: string = new Date().toLocaleDateString('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }),
): string {
  const baris: string[] = [];
  baris.push('# Hasil evaluasi T-601');
  baris.push('');
  baris.push(`Tanggal: ${tanggal}`);
  baris.push('');
  baris.push('Metode: engine `infer()` (Teorema Bayes, `src/engine/bayes.ts`) dijalankan pada 30 kasus rujukan (`docs/eval/kasus-rujukan.csv`): 12 kasus emas PRD Lampiran B + 18 kasus literatur bersumber (guideline ESC/AHA + buku teks Hampton dan Marriott). Label tiap kasus adalah diagnosis dari sumbernya; engine tidak melihat label saat inferensi. Hasil dilaporkan apa adanya.');
  baris.push('');
  baris.push('## Ringkasan');
  baris.push('');
  baris.push(`- top-1: ${hasil.top1Benar}/${hasil.total} (${persen(hasil.top1Benar, hasil.total)})`);
  baris.push(`- top-3: ${hasil.top3Benar}/${hasil.total} (${persen(hasil.top3Benar, hasil.total)})`);
  baris.push('');
  baris.push('## Per kasus');
  baris.push('');
  baris.push('| id | label | prediksi top-1 | top-3 | benar |');
  baris.push('| --- | --- | --- | --- | --- |');
  for (const p of hasil.perKasus) {
    baris.push(
      `| ${p.id} | ${p.label} | ${p.top1} | ${p.top3.join(', ')} | ${p.benarTop1 ? 'top-1' : p.benarTop3 ? 'top-3' : 'meleset'} |`,
    );
  }
  baris.push('');
  baris.push('## Matriks kebingungan (baris = label sebenarnya, kolom = prediksi top-1)');
  baris.push('');
  const labelUrut = Object.keys(hasil.matriks).sort();
  const prediksiUrut = Array.from(
    new Set(hasil.perKasus.map((p) => p.top1)),
  ).sort();
  baris.push(`| label \\ prediksi | ${prediksiUrut.join(' | ')} |`);
  baris.push(`| --- | ${prediksiUrut.map(() => '---').join(' | ')} |`);
  for (const label of labelUrut) {
    const sel = prediksiUrut.map((pr) => String(hasil.matriks[label][pr] ?? 0));
    baris.push(`| ${label} | ${sel.join(' | ')} |`);
  }
  baris.push('');
  const melesetTop1 = hasil.perKasus.filter((p) => !p.benarTop1);
  baris.push('## Kasus meleset (top-1)');
  baris.push('');
  if (melesetTop1.length === 0) {
    baris.push('Tidak ada — semua kasus tepat di top-1.');
  } else {
    for (const p of melesetTop1) {
      baris.push(
        `- ${p.id}: label ${p.label}, prediksi ${p.top1} (top-3: ${p.top3.join(', ')})`,
      );
    }
  }
  baris.push('');
  const meleset = hasil.perKasus.filter((p) => !p.benarTop3);
  baris.push('## Kasus meleset (di luar top-3)');
  baris.push('');
  if (meleset.length === 0) {
    baris.push('Tidak ada — semua kasus masuk top-3.');
  } else {
    for (const p of meleset) {
      baris.push(
        `- ${p.id}: label ${p.label}, prediksi ${p.top1} (top-3: ${p.top3.join(', ')})`,
      );
    }
  }
  baris.push('');
  baris.push('## Catatan');
  baris.push('');
  baris.push('Basis pengetahuan berstatus `estimasi` (belum tervalidasi pakar) — angka di atas mengukur engine terhadap kasus rujukan literatur, bukan akurasi diagnosis klinis. Kasus rujukan memakai bukti yang tersedia di 24 variabel KB; gambaran klinis lengkap (mis. gambaran EKG penuh, hasil lab) tidak tercakup, jadi meleset pada kasus ambigu adalah temuan evaluasi, bukan cacat yang harus ditutup-tutupi.');
  return `${baris.join('\n')}\n`;
}

export function main(): void {
  const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
  const teksCsv = readFileSync(join(root, 'docs/eval/kasus-rujukan.csv'), 'utf8');
  const dokumenKb = JSON.parse(
    readFileSync(join(root, 'docs/kb-seed.v0.1.json'), 'utf8'),
  ) as unknown;
  const kb = parseBasisPengetahuan(dokumenKb);
  const kasus = parseKasusCsv(teksCsv, kb);
  const hasil = hitungSkor(kasus, kb);
  const md = rangkumHasilMd(hasil);
  writeFileSync(join(root, 'docs/eval/HASIL.md'), md, 'utf8');
  console.log(
    `T-601: ${kasus.length} kasus — top-1 ${hasil.top1Benar}/${hasil.total}, top-3 ${hasil.top3Benar}/${hasil.total} → docs/eval/HASIL.md`,
  );
}

if (process.argv[1]?.endsWith('evaluasi.ts')) {
  main();
}
