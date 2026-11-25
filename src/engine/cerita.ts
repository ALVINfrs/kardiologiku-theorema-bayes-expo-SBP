// Cerita hasil di Kenapa (T-311) — penjelasan bahasa awam yang dibangun
// HANYA dari angka Bayes (pendorong), saran seed, dan acuan seed.
// Tanpa klaim medis baru, tanpa nama obat spesifik (DEC-52).
// Param `deteksi` bertipe struktural { hasil, flags } (= HasilDeteksi) agar
// engine tidak mengimpor services — pola yang sama dengan saran.ts (T-307).
import { pendorong } from './bayes';
import { saranUntuk } from './saran';
import type { BasisPengetahuan, HasilInferensi, RedFlag } from './types';
import { PENJELASAN_IRAMA } from '../content/penjelasanIrama';
import {
  CERITA_JUDUL_UTAMA,
  CERITA_PENDORONG,
  CERITA_PENDORONG_KUAT,
  CERITA_PELEMAH,
  CERITA_PELEMAH_KUAT,
} from '../content/strings';
import { formatPersen } from '../lib/format';

export interface KalimatCerita {
  variabelId: string;
  kalimat: string;
}

export interface CeritaHasil {
  judulUtama: string;
  kalimatPendorong: KalimatCerita[];
  kalimatPelemah: KalimatCerita[];
  artiJudul: string;
  artiIsi: string;
  tentang: { judul: string; isi: string; acuan: string[] };
  hidupSehat: { teks: string; sumberId: string }[];
}

/** Kata kunci kalimat saran seed yang masuk daftar hidup sehat. */
const KATA_KUNCI_HIDUP_SEHAT = [
  'pola hidup sehat',
  'kafein',
  'stres',
  'istirahat',
  'cairan',
  'pemicu',
];

function isiTemplate(template: string, nilai: Record<string, string>): string {
  let hasil = template;
  for (const [kunci, v] of Object.entries(nilai)) {
    hasil = hasil.replace(`{${kunci}}`, v);
  }
  return hasil;
}

/** Pecah saran seed menjadi kalimat-kalimat (dengan titik di ujung). */
function kalimatSaran(saran: string): string[] {
  return saran
    .split('.')
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
    .map((s) => `${s}.`);
}

export function ceritaHasil(
  kb: BasisPengetahuan,
  deteksi: { hasil: HasilInferensi; flags: RedFlag[] },
): CeritaHasil {
  const daftar = deteksi.hasil.daftar;
  const teratas = daftar[0];
  const kedua = daftar[1];
  const nama = teratas.nama;
  const persen = formatPersen(teratas.posterior * 100);

  const judulUtama = isiTemplate(CERITA_JUDUL_UTAMA, { nama, persen });

  // Pendorong / pelemah dari pendorong() (T-110), sudah urut menurun rasio.
  const semua =
    teratas && kedua ? pendorong(deteksi.hasil, kb, teratas.id, kedua.id) : [];
  const kalimatPendorong: KalimatCerita[] = [];
  const kalimatPelemah: KalimatCerita[] = [];
  for (const p of semua) {
    if (p.rasio >= 1) {
      const template = p.rasio >= 2 ? CERITA_PENDORONG_KUAT : CERITA_PENDORONG;
      kalimatPendorong.push({
        variabelId: p.variabelId,
        kalimat: isiTemplate(template, {
          pertanyaan: p.pertanyaan,
          nilai: p.nilaiLabel,
          nama,
        }),
      });
    } else {
      const template = p.rasio <= 0.5 ? CERITA_PELEMAH_KUAT : CERITA_PELEMAH;
      kalimatPelemah.push({
        variabelId: p.variabelId,
        kalimat: isiTemplate(template, {
          pertanyaan: p.pertanyaan,
          nilai: p.nilaiLabel,
          nama,
        }),
      });
    }
  }

  // Arti: pakai saranUntuk() (T-307) — jangan duplikasi pemetaan tingkat.
  const saran = saranUntuk(kb, deteksi);

  // Tentang irama teratas — dari PENJELASAN_IRAMA (acuan = seed persis).
  const penjelasan = PENJELASAN_IRAMA[teratas.id];
  const tentang = {
    judul: `Tentang ${nama}`,
    isi: penjelasan.apa,
    acuan: penjelasan.acuan,
  };

  // Hidup sehat: kalimat saran seed yang mengandung kata kunci + selalu
  // "Jaga pola hidup sehat." (dari saran normal, sumberId 'normal').
  const hidupSehat: { teks: string; sumberId: string }[] = [];
  for (const h of kb.hipotesis) {
    for (const kalimat of kalimatSaran(h.saran)) {
      const kecil = kalimat.toLowerCase();
      if (
        KATA_KUNCI_HIDUP_SEHAT.some((k) => kecil.includes(k)) &&
        !hidupSehat.some((x) => x.teks === kalimat)
      ) {
        hidupSehat.push({ teks: kalimat, sumberId: h.id });
      }
    }
  }
  if (!hidupSehat.some((x) => x.teks === 'Jaga pola hidup sehat.')) {
    hidupSehat.unshift({ teks: 'Jaga pola hidup sehat.', sumberId: 'normal' });
  }

  return {
    judulUtama,
    kalimatPendorong,
    kalimatPelemah,
    artiJudul: saran.judul,
    artiIsi: saran.isi,
    tentang,
    hidupSehat,
  };
}
