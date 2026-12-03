// T-604 Task 3: tes README super-lengkap.
// - ke-12 id hipotesis muncul
// - tabel ## Prior sama dengan seed (toleransi 1e-9)
// - cara jalanin menyebut Expo Go dan APK (EAS)
// - angka T-601 sama dengan HASIL.md
import { readFileSync } from 'node:fs';
import { KB } from '../../src/knowledge/seed';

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
});
