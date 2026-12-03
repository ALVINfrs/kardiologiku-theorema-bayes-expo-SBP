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

  it('R3-21: posterior kecil bukan teratas ⇒ tanpa "condong ke" (kasus Alvin 3 Des 19:17 WIB)', () => {
    // Hasil: Normal 98,3% — tapi kartu PVC (0,9%) dan WPW (0,5%)
    // mengklaim "condong ke". Sinus sudah dikuasai (pL 0,95) sehingga
    // topiknya tidak masuk 3 teratas — dan TIDAK ADA kartu yang boleh
    // mengklaim "condong", karena yang teratas (Normal) tidak ada di
    // antara ketiganya.
    const peta = {
      sinus: ['normal', 'sinus_takikardia', 'sinus_bradikardia'],
      pvc: ['pvc'],
      wpw: ['wpw'],
      konduksi_ekg: [],
    };
    const posterior = [
      { hipotesisId: 'normal', nama: 'Irama Sinus Normal', posterior: 0.983 },
      { hipotesisId: 'pvc', nama: 'Kontraksi Prematur Ventrikel', posterior: 0.009 },
      { hipotesisId: 'wpw', nama: 'Sindrom WPW', posterior: 0.005 },
      { hipotesisId: 'sinus_takikardia', nama: 'Sinus Takikardia', posterior: 0.003 },
    ];
    const mastery = [
      { topikId: 'sinus', pL: 0.95 },
      { topikId: 'pvc', pL: 0.2 },
      { topikId: 'wpw', pL: 0.2 },
      { topikId: 'konduksi_ekg', pL: 0.2 },
    ];
    const hasil = susun(posterior, mastery, Object.keys(peta), peta);
    // Urutan rekomendasi tetap (yang belum dikuasai): PVC, WPW, konduksi.
    expect(hasil.map((r) => r.topikId)).toEqual(['pvc', 'wpw', 'konduksi_ekg']);
    for (const r of hasil) {
      expect(r.alasan).not.toContain('condong');
      expect(r.alasan).toBe('Topik ini belum kamu kuasai.');
    }
  });

  it('R3-21: hanya topik hipotesis teratas yang menyebut "condong ke"', () => {
    const posterior = [
      { hipotesisId: 'fibrilasi_atrium', nama: 'Fibrilasi Atrium', posterior: 0.8 },
      { hipotesisId: 'normal', nama: 'Irama Sinus Normal', posterior: 0.05 },
      { hipotesisId: 'wpw', nama: 'Sindrom WPW', posterior: 0.05 },
    ];
    const hasil = susun(posterior, MASTERY, Object.keys(PETA), PETA);
    expect(hasil[0].alasan).toContain('condong ke Fibrilasi Atrium');
    const sinus = hasil.find((r) => r.topikId === 'sinus');
    expect(sinus?.alasan).toBe('Topik ini belum kamu kuasai.');
    const wpw = hasil.find((r) => r.topikId === 'wpw');
    expect(wpw?.alasan).toBe('Topik ini belum kamu kuasai.');
  });
});
