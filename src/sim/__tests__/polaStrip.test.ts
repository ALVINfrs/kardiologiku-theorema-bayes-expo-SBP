// T-306: pola strip EKG mini (fungsi murni, src/sim).
// Vitest: polaStrip + buatSvgStrip.
// Puncak QRS = maks lokal > 0,5 (P 0,15 / T 0,25 / gigi gergaji 0,2 semua
// di bawah ambang, jadi hanya QRS yang terhitung sebagai denyut).
import { describe, expect, it } from 'vitest';
import {
  buatSvgStrip,
  polaIrama,
  polaStrip,
  stripKetukan,
  type PolaStrip,
} from '../polaStrip';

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
  'irama_normal',
  'irama_sinus_takikardia',
  'irama_sinus_bradikardia',
  'irama_fa',
  'irama_flutter',
  'irama_svt',
  'irama_pvc',
  'irama_vt',
  'irama_wpw',
  'irama_long_qt',
  'irama_brugada',
  'irama_blok_av',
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

/** Lebar paruh-maksimum di sekitar satu puncak R tertentu. */
function lebarParuhPada(y: number[], posisi: number): number {
  let kiri = posisi;
  while (kiri > 0 && y[kiri - 1] > 0.5) kiri--;
  let kanan = posisi;
  while (kanan < y.length - 1 && y[kanan + 1] > 0.5) kanan++;
  return kanan - kiri + 1;
}

describe('pola irama (T-310)', () => {
  it('sinus_takikardia ⇒ 4 puncak R; sinus_bradikardia ⇒ 2 puncak R', () => {
    expect(puncak(polaStrip('irama_sinus_takikardia'), 0.5).length).toBe(4);
    expect(puncak(polaStrip('irama_sinus_bradikardia'), 0.5).length).toBe(2);
    expect(puncak(polaStrip('irama_normal'), 0.5).length).toBe(3);
  });

  it('irama_fa ⇒ tanpa gelombang P + jarak denyut tak seragam', () => {
    const fa = polaStrip('irama_fa');
    const qrs = puncak(fa, 0.5)[0];
    const maksSebelum = Math.max(...fa.slice(Math.max(0, qrs - 13), qrs - 5));
    expect(maksSebelum).toBeLessThan(0.05);
    const jarak = jarakAntarPuncak(fa);
    expect(jarak.length).toBe(2);
    expect(Math.max(...jarak) - Math.min(...jarak)).toBeGreaterThan(0);
  });

  it('irama_flutter ⇒ gigi gergaji berulang (banyak maks lokal)', () => {
    expect(puncak(polaStrip('irama_flutter'), 0.08).length).toBeGreaterThan(15);
  });

  it('irama_vt ⇒ 4 puncak R + QRS lebar', () => {
    expect(puncak(polaStrip('irama_vt'), 0.5).length).toBe(4);
    expect(lebarParuh(polaStrip('irama_vt'))).toBeGreaterThan(
      lebarParuh(polaStrip('qrs_sempit')) + 2,
    );
  });

  it('irama_svt ⇒ 5 puncak R, tanpa gelombang P', () => {
    const svt = polaStrip('irama_svt');
    expect(puncak(svt, 0.5).length).toBe(5);
    const qrs = puncak(svt, 0.5)[0];
    const maksSebelum = Math.max(...svt.slice(Math.max(0, qrs - 13), qrs - 5));
    expect(maksSebelum).toBeLessThan(0.05);
  });

  it('irama_pvc ⇒ denyut tengah datang lebih cepat DAN lebih lebar', () => {
    const pvc = polaStrip('irama_pvc');
    const p = puncak(pvc, 0.5);
    expect(p.length).toBe(3);
    expect(p[1] - p[0]).toBeLessThan(p[2] - p[1]);
    expect(lebarParuhPada(pvc, p[1])).toBeGreaterThan(lebarParuhPada(pvc, p[0]) + 2);
  });

  it('irama_wpw ⇒ gelombang delta + QRS lebar sebelum puncak R pertama', () => {
    const wpw = polaStrip('irama_wpw');
    const normal = polaStrip('irama_normal');
    // 4 sampel sebelum R pertama: delta (0,2) + ekor QRS lebar.
    expect(wpw[20]).toBeGreaterThan(0.4);
    expect(normal[20]).toBeLessThan(0.1);
  });

  it('irama_brugada ⇒ dataran ST terangkat setelah QRS pertama', () => {
    const brugada = polaStrip('irama_brugada');
    const normal = polaStrip('irama_normal');
    // 6 sampel setelah R pertama: plateau ST (0,3).
    expect(brugada[30]).toBeGreaterThan(0.25);
    expect(normal[30]).toBeLessThan(0.1);
  });

  it('irama_blok_av ⇒ ada gelombang P tanpa QRS pada denyut tengah', () => {
    const blok = polaStrip('irama_blok_av');
    // Denyut tengah: QRS di 64 (dihilangkan), P di 54.
    expect(blok[54]).toBeGreaterThanOrEqual(0.1);
    expect(blok[64]).toBeLessThan(0.05);
    // Denyut pertama dan ketiga tetap ada.
    expect(puncak(blok, 0.5).length).toBe(2);
  });

  it('irama_long_qt ⇒ puncak T lebih jauh dari R dibanding irama_normal', () => {
    const qrs = puncak(polaStrip('irama_normal'), 0.5)[0];
    const posisiT = (pola: PolaStrip) =>
      argmax(polaStrip(pola), qrs + 8, qrs + 35);
    expect(posisiT('irama_long_qt')).toBeGreaterThan(posisiT('irama_normal') + 5);
  });

  it('polaIrama memetakan 12 id hipotesis; id tak dikenal ⇒ irama_normal', () => {
    const pemetaan: [string, PolaStrip][] = [
      ['normal', 'irama_normal'],
      ['sinus_takikardia', 'irama_sinus_takikardia'],
      ['sinus_bradikardia', 'irama_sinus_bradikardia'],
      ['fibrilasi_atrium', 'irama_fa'],
      ['atrial_flutter', 'irama_flutter'],
      ['svt', 'irama_svt'],
      ['pvc', 'irama_pvc'],
      ['vt', 'irama_vt'],
      ['wpw', 'irama_wpw'],
      ['long_qt', 'irama_long_qt'],
      ['brugada', 'irama_brugada'],
      ['blok_av', 'irama_blok_av'],
    ];
    for (const [id, pola] of pemetaan) {
      expect(polaIrama(id)).toBe(pola);
    }
    expect(polaIrama('vt')).toBe('irama_vt');
    expect(polaIrama('tak_ada')).toBe('irama_normal');
  });
});
