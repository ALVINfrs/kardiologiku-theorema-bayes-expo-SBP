// B10: teks opsi/kunci soal → id hipotesis. Bank soal memakai bentuk
// singkat ('Fibrilasi atrium', 'SVT', 'WPW'), bukan nama KB persis —
// pencocokan nama persis gagal untuk semua soal EKG bank (strip selalu
// normal). Normalisasi: huruf kecil, buang isi kurung, buang 'sindrom '.
import { KB } from '../knowledge/seed';

const ALIAS: Record<string, string> = {
  svt: 'svt',
  pvc: 'pvc',
  wpw: 'wpw',
  vt: 'vt',
  'long qt': 'long_qt',
  brugada: 'brugada',
  'blok av': 'blok_av',
  normal: 'normal',
  'irama sinus normal': 'normal',
};

function normalisasi(teks: string): string {
  return teks
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .replace('sindrom ', '')
    .replace(/\s+/g, ' ')
    .trim();
}

const PETA: Record<string, string> = (() => {
  const peta: Record<string, string> = { ...ALIAS };
  for (const h of KB.hipotesis) {
    peta[normalisasi(h.nama)] = h.id;
  }
  return peta;
})();

export function hipotesisDariTeks(teks: string): string | null {
  return PETA[normalisasi(teks)] ?? null;
}
