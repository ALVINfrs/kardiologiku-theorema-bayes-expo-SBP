// T-512: rekomendasi belajar dari hasil deteksi (§11.10). Vitest.
import { describe, expect, it } from 'vitest';
import { susun } from '../rekomendasi';

const PETA = {
  fibrilasi_atrium: ['fibrilasi_atrium'],
  sinus: ['normal', 'sinus_takikardia', 'sinus_bradikardia'],
  wpw: ['wpw'],
};

const MASTERY = [
  { topikId: 'fibrilasi_atrium', pL: 0.2 },
  { topikId: 'sinus', pL: 0.2 },
  { topikId: 'wpw', pL: 0.9 },
];

describe('rekomendasi belajar (T-512)', () => {
  it('topik posterior tinggi + pL rendah naik ke atas', () => {
    const posterior = [
      { hipotesisId: 'fibrilasi_atrium', nama: 'Fibrilasi Atrium', posterior: 0.8 },
      { hipotesisId: 'normal', nama: 'Irama Sinus Normal', posterior: 0.05 },
      { hipotesisId: 'wpw', nama: 'Sindrom WPW', posterior: 0.05 },
    ];
    const hasil = susun(posterior, MASTERY, Object.keys(PETA), PETA);
    expect(hasil[0].topikId).toBe('fibrilasi_atrium');
    expect(hasil[0].kebutuhan).toBeCloseTo(0.76, 4);
    // wpw: posterior tinggi tapi pL sudah 0,9 ⇒ kebutuhan kecil.
    expect(hasil[hasil.length - 1].topikId).toBe('wpw');
  });

  it('tanpa deteksi ≤ 7 hari ⇒ bobot 0 (urut dari pL terendah)', () => {
    const hasil = susun(null, MASTERY, Object.keys(PETA), PETA);
    // kebutuhan = 0,15 × (1 − pL): FA & sinus sama (0,12), wpw 0,015.
    expect(hasil[hasil.length - 1].topikId).toBe('wpw');
    expect(hasil[0].kebutuhan).toBeCloseTo(0.12, 4);
  });

  it('paling banyak 3 teratas', () => {
    const banyak = Array.from({ length: 5 }, (_, i) => ({
      topikId: `topik_${i}`,
      pL: 0.2,
    }));
    const peta: Record<string, string[]> = {};
    for (const t of banyak) peta[t.topikId] = [];
    const hasil = susun(null, banyak, banyak.map((t) => t.topikId), peta);
    expect(hasil).toHaveLength(3);
  });

  it('alasan menyebut nama hipotesis deteksi', () => {
    const posterior = [
      { hipotesisId: 'fibrilasi_atrium', nama: 'Fibrilasi Atrium', posterior: 0.8 },
    ];
    const hasil = susun(posterior, MASTERY, Object.keys(PETA), PETA);
    expect(hasil[0].alasan).toContain('Fibrilasi Atrium');
  });
});
