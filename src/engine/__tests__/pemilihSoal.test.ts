// T-512: pemilih soal adaptif (§11.9) — information gain. Vitest.
import { describe, expect, it } from 'vitest';
import { SOAL } from '../../content/soal';
import { gainInformasi, pilihBerikutnya } from '../pemilihSoal';

const TOPIK = [
  'konduksi_ekg',
  'sinus',
  'fibrilasi_atrium',
  'atrial_flutter',
  'svt',
  'pvc',
  'vt',
  'wpw',
  'long_qt',
  'brugada',
  'blok_av',
  'tanda_bahaya',
  'gaya_hidup',
  'bayes',
];

/** Semua topik di pL yang sama, kecuali yang disebut. */
function masterySemua(pL: number, kecuali: Record<string, number> = {}) {
  return TOPIK.map((topikId) => ({ topikId, pL: kecuali[topikId] ?? pL }));
}

describe('pemilih soal adaptif (T-512)', () => {
  it('IG ≥ 0 dan terbesar dekat pL ≈ 0,5', () => {
    const g = 0.25;
    const s = 0.1;
    for (const pL of [0.01, 0.2, 0.5, 0.8, 0.99]) {
      expect(gainInformasi(pL, g, s)).toBeGreaterThanOrEqual(0);
    }
    const igTengah = gainInformasi(0.5, g, s);
    expect(igTengah).toBeGreaterThan(gainInformasi(0.2, g, s));
    expect(igTengah).toBeGreaterThan(gainInformasi(0.8, g, s));
  });

  it('tingkat menyesuaikan pL: <0,40 → 1; 0,40–0,75 → 2; >0,75 → 3', () => {
    const rendah = pilihBerikutnya(masterySemua(0.99, { sinus: 0.2 }), SOAL, {});
    expect(rendah.topikId).toBe('sinus');
    expect(rendah.tingkat).toBe(1);

    const tengah = pilihBerikutnya(masterySemua(0.99, { konduksi_ekg: 0.5 }), SOAL, {});
    expect(tengah.topikId).toBe('konduksi_ekg');
    expect(tengah.tingkat).toBe(2);

    const tinggi = pilihBerikutnya(
      masterySemua(0.99, { fibrilasi_atrium: 0.9 }),
      SOAL,
      {},
    );
    expect(tinggi.topikId).toBe('fibrilasi_atrium');
    expect(tinggi.tingkat).toBe(3);
  });

  it('tingkat jatuh ke yang terdekat bila tidak ada', () => {
    // sinus tidak punya soal tingkat 3; pL 0,9 ⇒ target 3 ⇒ jatuh ke 2.
    const soal = pilihBerikutnya(masterySemua(0.99, { sinus: 0.9 }), SOAL, {});
    expect(soal.topikId).toBe('sinus');
    expect(soal.tingkat).toBe(2);
  });

  it('menghindari soal 7 hari terakhir; bila habis, yang paling lama tak dijawab', () => {
    const mastery = masterySemua(0.99, { konduksi_ekg: 0.5 });
    const sekarang = new Date('2026-12-02T12:00:00+07:00');
    const kemarin = new Date('2026-12-01T12:00:00+07:00').toISOString();
    const sepuluhHariLalu = new Date('2026-11-22T12:00:00+07:00').toISOString();
    // 4 dari 5 soal konduksi dijawab kemarin; S-konduksi-03 dijawab 10 hari lalu.
    const lalu = SOAL.filter((s) => s.topikId === 'konduksi_ekg').map((s) => ({
      soalId: s.id,
      dijawabPada: s.id === 'S-konduksi-03' ? sepuluhHariLalu : kemarin,
    }));
    const soal = pilihBerikutnya(mastery, SOAL, {}, lalu, [], sekarang);
    expect(soal.id).toBe('S-konduksi-03');

    // Semua dijawab kemarin ⇒ kembali yang paling lama tak dijawab (S-konduksi-01, paling awal).
    const semuaKemarin = SOAL.filter((s) => s.topikId === 'konduksi_ekg').map(
      (s, i) => ({
        soalId: s.id,
        dijawabPada: new Date(sekarang.getTime() - (i + 1) * 3600_000).toISOString(),
      }),
    );
    const soal2 = pilihBerikutnya(mastery, SOAL, {}, semuaKemarin, [], sekarang);
    expect(soal2.id).toBe('S-konduksi-05');
  });

  it('boost deteksi menaikkan skor topik', () => {
    // Dua topik pL sama (0,5); yang ber-boost menang.
    const mastery = masterySemua(0.99, { sinus: 0.5, pvc: 0.5 });
    const soal = pilihBerikutnya(mastery, SOAL, { pvc: 0.5 });
    expect(soal.topikId).toBe('pvc');
  });

  it('topik 2× berturut-turut kena ×0,5 (variasi)', () => {
    const mastery = masterySemua(0.99, { sinus: 0.5, pvc: 0.5 });
    const soal = pilihBerikutnya(mastery, SOAL, {}, [], ['sinus', 'sinus']);
    expect(soal.topikId).toBe('pvc');
  });

  it('pemilihan < 100 ms untuk bank penuh', () => {
    const mastery = masterySemua(0.5);
    const mulai = performance.now();
    pilihBerikutnya(mastery, SOAL, {});
    const selesai = performance.now();
    expect(selesai - mulai).toBeLessThan(100);
  });
});
