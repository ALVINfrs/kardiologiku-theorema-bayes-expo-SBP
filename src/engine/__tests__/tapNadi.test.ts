// T-303: Tap Nadi (PRD §11.5) — analisis deret ketukan.
// Vitest; globals (tanpa import 'vitest').
import { analisisKetukan, ceritaTapNadi } from '../tapNadi';
import { TAP_NADI_BELUM_CUKUP } from '../../content/strings';

/** Deret waktu (ms) dari daftar interval (mulai 0). */
function dariInterval(interval: number[]): number[] {
  const waktu: number[] = [0];
  for (const d of interval) waktu.push(waktu[waktu.length - 1] + d);
  return waktu;
}

describe('tap nadi (T-303)', () => {
  it('teratur (interval rata 800 ms) -> BPM 75, ritme teratur', () => {
    const r = analisisKetukan(dariInterval([800, 800, 800, 800, 800, 800, 800, 800, 800]));
    expect(r.bpm).toBeCloseTo(75, 9);
    expect(r.bpmKategori).toBe('normal_60_100');
    expect(r.ritme).toBe('teratur');
    expect(r.ketukanValid).toBe(9);
  });

  it('loncat (satu pasangan pendek-panjang, sisanya stabil) -> ritme loncat', () => {
    const r = analisisKetukan(
      dariInterval([800, 800, 500, 1200, 800, 800, 800, 800, 800]),
    );
    expect(r.bpm).toBeCloseTo(75, 9);
    expect(r.bpmKategori).toBe('normal_60_100');
    expect(r.ritme).toBe('loncat');
    expect(r.ketukanValid).toBe(9);
  });

  it('kacau (CV > 0,15) -> ritme tidak_teratur', () => {
    const r = analisisKetukan(
      dariInterval([600, 1000, 700, 1100, 650, 950, 750, 1050, 680]),
    );
    expect(r.bpm).toBeCloseTo(80, 9);
    expect(r.bpmKategori).toBe('normal_60_100');
    expect(r.ritme).toBe('tidak_teratur');
    expect(r.ketukanValid).toBe(9);
  });

  it('< 8 ketukan -> bpm dan ritme null', () => {
    const r = analisisKetukan(dariInterval([800, 800, 800, 800]));
    expect(r.bpm).toBeNull();
    expect(r.bpmKategori).toBeNull();
    expect(r.ritme).toBeNull();
    expect(r.ketukanValid).toBe(4);
  });

  it('semua interval terbuang -> bpm dan ritme null, ketukanValid 0', () => {
    const terlaluCepat = analisisKetukan(dariInterval([100, 100, 100, 100, 100, 100, 100]));
    expect(terlaluCepat.bpm).toBeNull();
    expect(terlaluCepat.ritme).toBeNull();
    expect(terlaluCepat.ketukanValid).toBe(0);
    const terlaluLambat = analisisKetukan(
      dariInterval([3000, 3000, 3000, 3000, 3000, 3000, 3000]),
    );
    expect(terlaluLambat.bpm).toBeNull();
    expect(terlaluLambat.ritme).toBeNull();
    expect(terlaluLambat.ketukanValid).toBe(0);
  });

  it('ketukan salah tunggal terbuang, hasil tetap benar', () => {
    // Ketukan ganda: 100 ms lalu 700 ms (seharusnya satu interval 800 ms).
    const r = analisisKetukan(
      dariInterval([800, 800, 100, 700, 800, 800, 800, 800, 800, 800]),
    );
    expect(r.bpm).toBeCloseTo(75, 9);
    expect(r.ritme).toBe('teratur');
    expect(r.ketukanValid).toBe(9);
  });
});

describe('ceritaTapNadi (T-308)', () => {
  it('deret teratur 800 ms ⇒ baris menyebut 75 + teratur', () => {
    const waktu = dariInterval([800, 800, 800, 800, 800, 800, 800, 800, 800]);
    const baris = ceritaTapNadi(analisisKetukan(waktu), waktu);
    const gabung = baris.join(' ');
    expect(gabung).toContain('75');
    expect(gabung).toContain('teratur');
  });

  it('deret < 8 ketukan ⇒ hanya baris belum-cukup, tanpa angka bpm', () => {
    const waktu = dariInterval([800, 800, 800, 800]);
    const baris = ceritaTapNadi(analisisKetukan(waktu), waktu);
    expect(baris).toContain(TAP_NADI_BELUM_CUKUP);
    expect(baris.some((b) => /\d{2,}/.test(b))).toBe(false);
  });

  it('deret dengan 1 interval 100 ms ⇒ baris menyebut 1 ketukan terbuang', () => {
    const waktu = dariInterval([800, 800, 100, 700, 800, 800, 800, 800, 800, 800]);
    const baris = ceritaTapNadi(analisisKetukan(waktu), waktu);
    expect(baris.some((b) => b.includes('1 ketukan terbuang'))).toBe(true);
  });
});
