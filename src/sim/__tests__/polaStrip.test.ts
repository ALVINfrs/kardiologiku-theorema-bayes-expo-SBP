// T-306: pola strip EKG mini (fungsi murni, src/sim).
// Vitest: polaStrip + buatSvgStrip.
// Puncak QRS = maks lokal > 0,5 (P 0,15 / T 0,25 / gigi gergaji 0,2 semua
// di bawah ambang, jadi hanya QRS yang terhitung sebagai denyut).
import { describe, expect, it } from 'vitest';
import { buatSvgStrip, polaStrip, stripKetukan, type PolaStrip } from '../polaStrip';

const SEMUA_POLA: PolaStrip[] = [
  'teratur',
  'loncat',
  'tidak_teratur',
  'normal',
  'tidak_ada',
  'gergaji',
  'bpm_lambat',
  'bpm_normal',
  'bpm_cepat',
  'qrs_sempit',
  'qrs_lebar',
  'pr_pendek',
  'pr_normal',
  'pr_panjang',
  'qtc_normal',
  'qtc_memanjang',
];

/** Indeks maks lokal di atas ambang (puncak QRS bila ambang 0,5). */
function puncak(y: number[], ambang: number): number[] {
  const hasil: number[] = [];
  for (let i = 0; i < y.length; i++) {
    const kiri = i === 0 ? -Infinity : y[i - 1];
    const kanan = i === y.length - 1 ? -Infinity : y[i + 1];
    if (y[i] > ambang && y[i] >= kiri && y[i] >= kanan) hasil.push(i);
  }
  return hasil;
}

function jarakAntarPuncak(y: number[]): number[] {
  const p = puncak(y, 0.5);
  return p.slice(1).map((v, i) => v - p[i]);
}

describe('polaStrip (T-306)', () => {
  it('(a) teratur ⇒ jarak antar puncak seragam', () => {
    const jarak = jarakAntarPuncak(polaStrip('teratur'));
    expect(jarak.length).toBe(2);
    expect(Math.max(...jarak) - Math.min(...jarak)).toBe(0);
  });

  it('(b) loncat ⇒ satu jeda pendek lalu panjang', () => {
    const jarak = jarakAntarPuncak(polaStrip('loncat'));
    expect(jarak.length).toBe(2);
    expect(jarak[0]).toBeLessThan(jarak[1]);
  });

  it('(c) tidak_teratur ⇒ jarak tidak seragam', () => {
    const jarak = jarakAntarPuncak(polaStrip('tidak_teratur'));
    expect(jarak.length).toBe(2);
    expect(Math.max(...jarak) - Math.min(...jarak)).toBeGreaterThan(0);
  });

  it('(d) gergaji ⇒ gigi gergaji berulang (banyak maks lokal); normal ⇒ sedikit', () => {
    const gigi = puncak(polaStrip('gergaji'), 0.08).length;
    const normal = puncak(polaStrip('normal'), 0.08).length;
    expect(gigi).toBeGreaterThan(15);
    expect(normal).toBeLessThanOrEqual(12);
  });

  it('(e) tidak_ada ⇒ datar sebelum QRS (tanpa gelombang P); normal ⇒ ada P', () => {
    const datar = polaStrip('tidak_ada');
    const normal = polaStrip('normal');
    const qrsDatar = puncak(datar, 0.5)[0];
    const qrsNormal = puncak(normal, 0.5)[0];
    // Jendela di sekitar pusat gelombang P (10 sebelum QRS), tanpa tepi
    // naik QRS (5 sampel terakhir sebelum puncak sudah 0,8 — bukan P).
    const maksSebelum = (y: number[], qrs: number) =>
      Math.max(...y.slice(Math.max(0, qrs - 13), qrs - 5));
    expect(maksSebelum(datar, qrsDatar)).toBeLessThan(0.05);
    expect(maksSebelum(normal, qrsNormal)).toBeGreaterThanOrEqual(0.1);
  });

  it('(f) semua pola mengembalikan array tak kosong dalam rentang [0, 1]', () => {
    for (const pola of SEMUA_POLA) {
      const y = polaStrip(pola);
      expect(y.length).toBeGreaterThan(0);
      for (const v of y) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe('buatSvgStrip (T-306)', () => {
  it('mengembalikan path M…L… dengan satu L per titik setelah yang pertama', () => {
    const nilai = [0, 0.5, 1, 0.5, 0];
    const svg = buatSvgStrip(nilai, 100, 40);
    expect(svg.startsWith('M ')).toBe(true);
    expect(svg.split(' L ').length - 1).toBe(nilai.length - 1);
    // Titik terakhir di x = lebar; puncak (y=1) di atas, dasar (y=0) di bawah.
    expect(svg).toContain('100,');
  });

  it('array kosong ⇒ string kosong', () => {
    expect(buatSvgStrip([], 100, 40)).toBe('');
  });
});

describe('stripKetukan (T-308)', () => {
  it('10 ketukan 800 ms ⇒ 10 puncak, jarak antar puncak seragam (±1 sampel)', () => {
    const waktu = [0, 800, 1600, 2400, 3200, 4000, 4800, 5600, 6400, 7200];
    const p = puncak(stripKetukan(waktu), 0.5);
    expect(p.length).toBe(10);
    const jarak = p.slice(1).map((v, i) => v - p[i]);
    expect(Math.max(...jarak) - Math.min(...jarak)).toBeLessThanOrEqual(1);
  });

  it('< 2 ketukan ⇒ []', () => {
    expect(stripKetukan([])).toEqual([]);
    expect(stripKetukan([1000])).toEqual([]);
  });

  it('ketukan 100 ms di tengah deret 800 ms tetap menghasilkan puncak di posisinya (tidak digeser)', () => {
    const waktu = [0, 800, 1600, 1700, 2400, 3200, 4000, 4800, 5600, 6400, 7200];
    const p = puncak(stripKetukan(waktu), 0.5);
    expect(p.length).toBe(11);
    // Ketukan 1700 ms: posisi ternormalisasi 1700/7200*119 ≈ 28.
    expect(p.some((x) => Math.abs(x - 28) <= 1)).toBe(true);
  });
});

/** Lebar paruh-maksimum puncak R pertama (jumlah sampel > 0,5 di sekitarnya). */
function lebarParuh(y: number[]): number {
  const p = puncak(y, 0.5)[0];
  let kiri = p;
  while (kiri > 0 && y[kiri - 1] > 0.5) kiri--;
  let kanan = p;
  while (kanan < y.length - 1 && y[kanan + 1] > 0.5) kanan++;
  return kanan - kiri + 1;
}

/** Indeks argmax dalam jendela (dipakai mencari pusat P / T). */
function argmax(y: number[], dari: number, sampai: number): number {
  let terbaik = dari;
  for (let i = dari + 1; i <= sampai; i++) {
    if (y[i] > y[terbaik]) terbaik = i;
  }
  return terbaik;
}

describe('pola nilai (T-309)', () => {
  it('bpm_cepat ⇒ 4 puncak R; bpm_lambat ⇒ 2 puncak R', () => {
    expect(puncak(polaStrip('bpm_cepat'), 0.5).length).toBe(4);
    expect(puncak(polaStrip('bpm_lambat'), 0.5).length).toBe(2);
    expect(puncak(polaStrip('bpm_normal'), 0.5).length).toBe(3);
  });

  it('qrs_lebar lebih lebar dari qrs_sempit (lebar paruh-maksimum)', () => {
    const lebar = lebarParuh(polaStrip('qrs_lebar'));
    const sempit = lebarParuh(polaStrip('qrs_sempit'));
    expect(lebar).toBeGreaterThan(sempit + 2);
  });

  it('pr_panjang: P lebih jauh dari QRS dibanding pr_pendek', () => {
    const qrs = puncak(polaStrip('pr_panjang'), 0.5)[0];
    const posisiP = (pola: PolaStrip) =>
      argmax(polaStrip(pola), qrs - 22, qrs - 6);
    expect(posisiP('pr_panjang')).toBeLessThan(posisiP('pr_pendek') - 8);
  });

  it('qtc_memanjang: puncak T lebih jauh dari R dibanding qtc_normal', () => {
    const qrs = puncak(polaStrip('qtc_normal'), 0.5)[0];
    const posisiT = (pola: PolaStrip) =>
      argmax(polaStrip(pola), qrs + 8, qrs + 35);
    expect(posisiT('qtc_memanjang')).toBeGreaterThan(posisiT('qtc_normal') + 5);
  });
});
