// Ekspor PDF (T-305, PRD §11.7): HTML hasil deteksi → PDF via expo-print,
// dibagikan via expo-sharing.
// `buatHtmlPdf` + `namaFilePdf` murni (Vitest). expo-print/expo-sharing/
// expo-file-system diimpor statis (pola T-202: modul Expo di-mock di tes —
// vi.mock di Vitest, jest.mock di Jest) agar `eksporPdf` bisa dites di
// kedua runner.
// Layout mengikuti token DESIGN (light).
// Follow-up T-305 (DEC-57, dikoreksi DEC-58, dikoreksi lagi DEC-59):
// berkas hasil print hidup di cache mentah aplikasi (cacheDir/Print) —
// di Expo Go expo-sharing TIDAK boleh membacanya ("Not allowed to read
// file under given URL", log Metro 25 Nov 2026). DEC-57 memindah ke
// Paths.cache — ternyata itu pohon cache mentah yang sama, tetap
// ditolak di HP pemilik. DEC-58 memindah ke Paths.document —
// FileSystemFile.move JUGA ditolak di HP pemilik ("Missing 'READ'
// permission for accessing the file", log Metro 25 Nov 2026): setiap
// operasi FileSystemFile memvalidasi izin via FilePermissionService,
// dan membaca sumber di cacheDir/Print di luar lingkup experience.
// DEC-59: eksporPdf TIDAK membaca berkas print sama sekali. Ia minta
// base64 dari printToFileAsync (dikembalikan lewat bridge JS, tanpa
// lewat pemeriksaan izin berkas), lalu menulis ulang base64 itu ke
// dokumen experience (Paths.document — di Expo Go itulah direktori
// experience yang diizinkan) dengan nama file PRD
// (kardiologiku-YYYYMMDD-HHmm.pdf), baru dibagikan dari sana.
// Ini sekaligus menutup butir nama-file DEC-54 yang sempat ditunda.
// Berkas print yang tertinggal di cacheDir/Print dibiarkan (cache —
// sistem boleh menghapusnya; menghapusnya pun butuh izin yang sama).
import { muatModul } from '../lib/modulNative';
import { kemungkinanBukti } from '../engine/bayes';
import type { Bukti, Mode } from '../engine/types';
import type { HasilDeteksi } from './deteksi';
import { KB, VERSI_KB } from '../knowledge/seed';
import { formatPersen, formatTanggal } from '../lib/format';
import { tema } from '../ui/theme';
import {
  DISCLAIMER_LONG,
  MODE_AWAM_LABEL,
  MODE_LANJUTAN_LABEL,
  PDF_FLAG,
  PDF_HASIL,
  PDF_JAWABAN,
  PDF_JUDUL,
  PDF_MODE,
  PDF_NAMA,
  PDF_REFERENSI,
  PDF_SARAN,
  PDF_SARAN_UMUM,
  PDF_STATUS,
  PDF_TAMU,
  PDF_TANGGAL,
  PDF_TANPA_FLAG,
  PDF_VERSI,
} from '../content/strings';

export interface EksporPdfInput {
  hasil: HasilDeteksi;
  bukti: Bukti;
  mode: Mode;
  namaPengguna?: string | null;
  tanggal?: Date;
}

function loloskan(teks: string): string {
  return teks
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function duaDigit(n: number): string {
  return String(n).padStart(2, '0');
}

function formatJamMenit(tanggal: Date): string {
  return `${duaDigit(tanggal.getHours())}:${duaDigit(tanggal.getMinutes())}`;
}

export function namaFilePdf(tanggal: Date): string {
  return (
    `kardiologiku-${tanggal.getFullYear()}${duaDigit(tanggal.getMonth() + 1)}` +
    `${duaDigit(tanggal.getDate())}-${duaDigit(tanggal.getHours())}` +
    `${duaDigit(tanggal.getMinutes())}.pdf`
  );
}

export function buatHtmlPdf(input: EksporPdfInput): string {
  const tanggal = input.tanggal ?? new Date();
  const nama = input.namaPengguna?.trim() ? input.namaPengguna.trim() : PDF_TAMU;
  const modeLabel = input.mode === 'lanjutan' ? MODE_LANJUTAN_LABEL : MODE_AWAM_LABEL;
  const warna = tema.light;

  const barisJawaban: { pertanyaan: string; jawaban: string }[] = [];
  for (const v of KB.variabel) {
    const nilai = input.bukti[v.id];
    if (nilai === undefined) continue;
    const label = kemungkinanBukti(v, nilai)?.label ?? String(nilai);
    barisJawaban.push({ pertanyaan: v.pertanyaan, jawaban: label });
  }

  const top3 = input.hasil.hasil.daftar.slice(0, 3);
  const teratas = top3[0];
  const hip = teratas ? KB.hipotesis.find((h) => h.id === teratas.id) : undefined;

  const kunciReferensi = [
    ...new Set(top3.flatMap((b) => KB.hipotesis.find((h) => h.id === b.id)?.acuan ?? [])),
  ];
  const referensi = kunciReferensi
    .map((k) => KB.acuan[k])
    .filter((s): s is string => typeof s === 'string');

  const saran: string[] = [];
  if (hip?.saran) saran.push(hip.saran);
  for (const f of input.hasil.flags) saran.push(f.pesan);
  if (saran.length === 0) saran.push(PDF_SARAN_UMUM);

  const tabelJawaban = barisJawaban
    .map(
      (b) =>
        `<tr><td>${loloskan(b.pertanyaan)}</td><td>${loloskan(b.jawaban)}</td></tr>`,
    )
    .join('\n');

  const daftarTop3 = top3
    .map((b) => `<li>${loloskan(b.nama)} — ${formatPersen(b.posterior * 100)}</li>`)
    .join('\n');

  const daftarFlag =
    input.hasil.flags.length === 0
      ? `<p>${loloskan(PDF_TANPA_FLAG)}</p>`
      : `<ul>${input.hasil.flags
          .map((f) => `<li><strong>${loloskan(f.judul)}:</strong> ${loloskan(f.pesan)}</li>`)
          .join('\n')}</ul>`;

  const daftarSaran = `<ul>${saran.map((s) => `<li>${loloskan(s)}</li>`).join('\n')}</ul>`;

  const seksiReferensi =
    referensi.length === 0
      ? ''
      : `<h2>${loloskan(PDF_REFERENSI)}</h2><ol>${referensi
          .map((r) => `<li>${loloskan(r)}</li>`)
          .join('\n')}</ol>`;

  return `<!doctype html>
<html lang="id">
<head><meta charset="utf-8" />
<style>
body{font-family:sans-serif;color:${warna.ink};background:${warna.paper};margin:24px;font-size:14px;line-height:1.5}
h1{color:${warna.trace};font-size:22px}
h2{font-size:16px;margin-top:24px;border-bottom:1px solid ${warna.line};padding-bottom:4px}
table{border-collapse:collapse;width:100%}
th,td{border:1px solid ${warna.line};padding:6px 8px;text-align:left;vertical-align:top}
th{background:${warna.traceSoft}}
.kecil{color:${warna.inkMuted};font-size:12px}
</style></head>
<body>
<h1>${loloskan(PDF_JUDUL)}</h1>
<p><strong>${loloskan(PDF_TANGGAL)}:</strong> ${loloskan(formatTanggal(tanggal))}, ${formatJamMenit(tanggal)}</p>
<p><strong>${loloskan(PDF_NAMA)}:</strong> ${loloskan(nama)}</p>
<p><strong>${loloskan(PDF_MODE)}:</strong> ${loloskan(modeLabel)}</p>
<p><strong>${loloskan(PDF_STATUS)}:</strong> ${loloskan(KB.status)} &middot; <strong>${loloskan(PDF_VERSI)}:</strong> ${loloskan(VERSI_KB)}</p>
<h2>${loloskan(PDF_JAWABAN)}</h2>
<table><thead><tr><th>Pertanyaan</th><th>Jawaban</th></tr></thead><tbody>
${tabelJawaban}
</tbody></table>
<h2>${loloskan(PDF_HASIL)}</h2>
<ol>
${daftarTop3}
</ol>
<h2>${loloskan(PDF_FLAG)}</h2>
${daftarFlag}
<h2>${loloskan(PDF_SARAN)}</h2>
${daftarSaran}
${seksiReferensi}
<p class="kecil">${loloskan(DISCLAIMER_LONG)}</p>
</body>
</html>`;
}

export async function eksporPdf(input: EksporPdfInput): Promise<void> {
  const tanggal = input.tanggal ?? new Date();
  const html = buatHtmlPdf({ ...input, tanggal });
  const nama = namaFilePdf(tanggal);
  // DEC-59: jangan baca berkas hasil print (move/copy ditolak di Expo
  // Go — "Missing 'READ' permission" — karena cacheDir/Print di luar
  // lingkup experience). Minta base64 dari print, tulis ulang ke
  // dokumen experience, lalu bagikan dari sana.
  // B22: Print/Sharing/File dimuat malas — bila modul native-nya hilang
  // di Expo Go HP, ekspor melempar galat ramah (ditangkap LayarHasil
  // jadi Toast), bukan redbox saat startup.
  const Print = await muatModul('expo-print', () => import('expo-print'));
  const Sharing = await muatModul('expo-sharing', () =>
    import('expo-sharing'),
  );
  const FS = await muatModul('expo-file-system', () =>
    import('expo-file-system'),
  );
  if (!Print || !Sharing || !FS) {
    throw new Error('Ekspor PDF tidak tersedia di perangkat ini');
  }
  const { base64 } = await Print.printToFileAsync({ html, base64: true });
  if (!base64) {
    throw new Error('printToFileAsync tidak mengembalikan base64');
  }
  const tujuan = new FS.File(FS.Paths.document, nama);
  await tujuan.write(base64, { encoding: 'base64' });
  await Sharing.shareAsync(tujuan.uri, {
    mimeType: 'application/pdf',
    dialogTitle: nama,
  });
}
