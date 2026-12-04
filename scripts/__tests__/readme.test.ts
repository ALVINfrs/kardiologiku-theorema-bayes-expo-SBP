// T-604 Task 3: tes README super-lengkap.
// - ke-12 id hipotesis muncul
// - tabel ## Prior sama dengan seed (toleransi 1e-9)
// - cara jalanin menyebut Expo Go dan APK (EAS)
// - angka T-601 sama dengan HASIL.md
// README super-lengkap (pasca-Fase 6, perintah Alvin 4 Des 2026):
// - status mutakhir (Fase 6 ditutup, 1241 tes)
// - minimal 7 blok diagram Mermaid
// - contoh hitung G01 lengkap (12 baris: likelihood = seed, skor = hasil kali, posterior = infer())
// - contoh hitung G02 vs G04: pemenang + persentase + skor top-5 = infer()
// - tabel hipotesis lengkap (id + nama dari seed)
// - daftar isi memuat bagian-bagian baru
import { readFileSync } from 'node:fs';
import { KB } from '../../src/knowledge/seed';
import { infer, kemungkinanBukti } from '../../src/engine/bayes';
import type { Bukti } from '../../src/engine/types';

const TEKS_README = readFileSync(
  new URL('../../README.md', import.meta.url),
  'utf8',
);
const TEKS_HASIL = readFileSync(
  new URL('../../docs/eval/HASIL.md', import.meta.url),
  'utf8',
);

function ambilBagian(teks: string, judul: string): string {
  const mulai = teks.indexOf(`## ${judul}`);
  if (mulai === -1) throw new Error(`bagian ## ${judul} tidak ditemukan`);
  const sisa = teks.slice(mulai);
  const akhir = sisa.indexOf('\n## ', 1);
  return akhir === -1 ? sisa : sisa.slice(0, akhir);
}

function ambilSubbagian(teks: string, judul: string): string {
  const mulai = teks.indexOf(`### ${judul}`);
  if (mulai === -1) throw new Error(`subbagian ### ${judul} tidak ditemukan`);
  const sisa = teks.slice(mulai);
  const akhir = sisa.search(/\n#{2,3} /);
  return akhir === -1 ? sisa : sisa.slice(0, akhir);
}

/** 81.9 -> "81,9" (format Indonesia seperti di README). */
function persenKoma(pct: number): string {
  return pct.toFixed(1).replace('.', ',');
}

describe('README.md', () => {
  it('menyebut ke-12 id hipotesis', () => {
    for (const h of KB.hipotesis) {
      expect(TEKS_README).toContain(h.id);
    }
  });

  it('tabel ## Prior sama dengan seed (toleransi 1e-9)', () => {
    const bagian = ambilBagian(TEKS_README, 'Prior');
    const baris = [...bagian.matchAll(/^\|\s*([a-z_]+)\s*\|\s*([0-9.]+)\s*\|/gm)];
    expect(baris.length).toBe(12);
    for (const [, id, prior] of baris) {
      const h = KB.hipotesis.find((x) => x.id === id);
      expect(h).toBeDefined();
      expect(Math.abs(Number(prior) - (h?.prior ?? 0))).toBeLessThan(1e-9);
    }
  });

  it('cara jalanin menyebut Expo Go dan APK (EAS)', () => {
    expect(TEKS_README).toContain('Expo Go');
    expect(TEKS_README).toContain('APK');
    expect(TEKS_README).toContain('EAS');
  });

  it('hasil evaluasi T-601 sama dengan HASIL.md', () => {
    const top1 = TEKS_HASIL.match(/top-1: (\d+\/\d+)/)?.[1];
    const top3 = TEKS_HASIL.match(/top-3: (\d+\/\d+)/)?.[1];
    expect(top1).toBeDefined();
    expect(top3).toBeDefined();
    expect(TEKS_README).toContain(`top-1: ${top1}`);
    expect(TEKS_README).toContain(`top-3: ${top3}`);
  });

  it('status mutakhir: Fase 6 ditutup + 1241 tes', () => {
    expect(TEKS_README).toContain('fase-6-selesai');
    expect(TEKS_README).toContain('1241');
  });

  it('diagram Mermaid: minimal 7 blok + judul kunci', () => {
    const blok = TEKS_README.match(/```mermaid/g) ?? [];
    expect(blok.length).toBeGreaterThanOrEqual(7);
    for (const judul of [
      'Arsitektur aplikasi',
      'Peta navigasi',
      'Alur deteksi',
      'Sequence inferensi',
      'Graf konduksi',
      'Gamifikasi',
      'Model belajar',
    ]) {
      expect(TEKS_README).toContain(judul);
    }
  });

  it('contoh hitung G01 lengkap: likelihood = seed, skor = hasil kali, posterior = infer()', () => {
    const bukti: Bukti = { bpm: 'lebih_100', ritme: 'tidak_teratur', berdebar: true };
    const hasil = infer(KB, bukti);
    const sub = ambilSubbagian(TEKS_README, 'Contoh hitung G01');
    const baris = [
      ...sub.matchAll(
        /^\|\s*([a-z_]+)\s*\|\s*([0-9.]+)\s*\|\s*([0-9.]+)\s*\|\s*([0-9.]+)\s*\|\s*([0-9.]+)\s*\|\s*([0-9.]+)\s*\|\s*([0-9.]+)\s*\|$/gm,
      ),
    ];
    expect(baris.length).toBe(12);
    const galat: string[] = [];
    const kunci = ['bpm', 'ritme', 'berdebar'];
    for (const [, id, prior, l1, l2, l3, skor, posterior] of baris) {
      const i = KB.hipotesis.findIndex((x) => x.id === id);
      if (i < 0) {
        galat.push(`${id}: id tidak dikenal`);
        continue;
      }
      if (Math.abs(Number(prior) - KB.hipotesis[i].prior) > 1e-9) {
        galat.push(`${id}: prior ${prior} != seed ${KB.hipotesis[i].prior}`);
      }
      const like = [l1, l2, l3].map(Number);
      kunci.forEach((k, j) => {
        const v = KB.variabel.find((x) => x.id === k)!;
        const nilai = bukti[k]!;
        const kBukti = kemungkinanBukti(v, nilai);
        const benar = kBukti?.p[i] ?? NaN;
        if (Math.abs(like[j] - benar) > 1e-9) {
          galat.push(`${id}: likelihood ${k} ${like[j]} != seed ${benar}`);
        }
      });
      const produk =
        KB.hipotesis[i].prior * like[0] * like[1] * like[2];
      if (Math.abs(Number(skor) - produk) > 1e-6) {
        galat.push(`${id}: skor ${skor} != hasil kali ${produk}`);
      }
      const d = hasil.daftar.find((x) => x.id === id);
      if (!d || Math.abs(Number(posterior) - d.posterior * 100) > 0.15) {
        galat.push(`${id}: posterior ${posterior} != infer ${d?.posterior}`);
      }
    }
    expect(galat).toEqual([]);
  });

  it('contoh hitung G02 vs G04: pemenang + skor top-5 = infer()', () => {
    const kasus: { id: string; bukti: Bukti }[] = [
      {
        id: 'G02',
        bukti: { onset_mendadak: true, ritme: 'teratur', bpm: 'lebih_100' },
      },
      {
        id: 'G04',
        bukti: { bpm: 'lebih_100', ritme: 'teratur', kafein_stres: true },
      },
    ];
    const galat: string[] = [];
    for (const { id, bukti } of kasus) {
      const hasil = infer(KB, bukti);
      const atas = hasil.daftar[0];
      const kalimat = `**${atas.id} ${persenKoma(atas.posterior * 100)}%**`;
      if (!TEKS_README.includes(kalimat)) {
        galat.push(`${id}: kalimat pemenang ${kalimat} tidak ditemukan`);
      }
      const sub = ambilSubbagian(TEKS_README, `Contoh hitung ${id}`);
      const baris = [
        ...sub.matchAll(
          /^\|\s*(\d+)\s*\|\s*([a-z_]+)\s*\|\s*([0-9.]+)\s*\|\s*([0-9.]+)\s*\|$/gm,
        ),
      ];
      if (baris.length < 5) {
        galat.push(`${id}: tabel top-5 kurang dari 5 baris (${baris.length})`);
        continue;
      }
      for (const [, peringkat, hid, skor, posterior] of baris) {
        const d = hasil.daftar[Number(peringkat) - 1];
        if (!d || d.id !== hid) {
          galat.push(`${id}: peringkat ${peringkat} ${hid} != infer ${d?.id}`);
          continue;
        }
        if (Math.abs(Number(skor) - d.skor) > 1e-6) {
          galat.push(`${id}: skor ${hid} ${skor} != infer ${d.skor}`);
        }
        if (Math.abs(Number(posterior) - d.posterior * 100) > 0.15) {
          galat.push(`${id}: posterior ${hid} ${posterior} != infer ${d.posterior}`);
        }
      }
    }
    expect(galat).toEqual([]);
  });

  it('tabel hipotesis lengkap: id + nama dari seed', () => {
    for (const h of KB.hipotesis) {
      expect(TEKS_README).toContain(h.id);
      expect(TEKS_README).toContain(h.nama);
    }
  });

  it('daftar isi memuat bagian-bagian baru', () => {
    expect(TEKS_README).toContain('Daftar isi');
    for (const jangkar of [
      '#teorema-bayes',
      '#basis-pengetahuan',
      '#simulasi',
      '#belajar-dan-gamifikasi',
      '#pengujian',
    ]) {
      expect(TEKS_README).toContain(jangkar);
    }
  });

  it('dokumen: link ke hasil tes dan .md lain', () => {
    expect(TEKS_README).toContain('## Dokumen');
    expect(TEKS_README).toContain('#dokumen');
    for (const tautan of [
      'docs/eval/HASIL.md',
      'docs/eval/kasus-rujukan.csv',
      'docs/SIM-VALIDASI.md',
      'docs/PRD.md',
      'docs/DESIGN.md',
      'docs/AGENTS.md',
      'docs/kb-seed.v0.1.json',
      'docs/PROGRESS.md',
      'docs/DECISIONS.md',
      'docs/ATTRIBUTION.md',
      'docs/diagram/',
      'docs/superpowers/plans/2026-12-03-fase-6.md',
      'docs/superpowers/specs/2026-12-03-fase-6-design.md',
      'docs/superpowers/gates/',
    ]) {
      expect(TEKS_README).toContain(tautan);
    }
  });
});
