// T-413: jalur kisi kertas EKG (DESIGN §10) — kotak kecil 3,5dp, besar 17,5dp.
import { describe, expect, it } from 'vitest';
import { buatJalurKalibrasi, buatJalurKisi, KOTAK_BESAR_MM, MM_DP } from '../kisiEkg';

function hitungGaris(path: string): number {
  return (path.match(/M /g) ?? []).length;
}

describe('buatJalurKisi', () => {
  it('MM 3,5dp; kotak besar 5 kotak', () => {
    expect(MM_DP).toBe(3.5);
    expect(KOTAK_BESAR_MM).toBe(5);
  });

  it('320×140: kecil 92 vertikal + 41 horizontal; tebal 19 + 9', () => {
    const { kecil, tebal } = buatJalurKisi(320, 140);
    expect(hitungGaris(kecil)).toBe(92 + 41);
    expect(hitungGaris(tebal)).toBe(19 + 9);
    // Garis pertama/terakhir tiap arah.
    expect(kecil.startsWith('M 0,0 L 0,140')).toBe(true);
    expect(kecil).toContain('M 318.5,0 L 318.5,140');
    expect(kecil).toContain('M 0,140 L 320,140');
    expect(tebal.startsWith('M 0,0 L 0,140')).toBe(true);
    expect(tebal).toContain('M 315,0 L 315,140');
    expect(tebal).toContain('M 0,140 L 320,140');
  });

  it('tebal menimpa kecil tiap kelipatan 5', () => {
    const { kecil, tebal } = buatJalurKisi(320, 140);
    expect(kecil).toContain('M 17.5,0 L 17.5,140');
    expect(kecil).toContain('M 0,17.5 L 320,17.5');
    expect(tebal).toContain('M 17.5,0 L 17.5,140');
  });

  it('35×35: kecil 11 + 11; tebal 3 + 3', () => {
    const { kecil, tebal } = buatJalurKisi(35, 35);
    expect(hitungGaris(kecil)).toBe(22);
    expect(hitungGaris(tebal)).toBe(6);
  });
});

describe('buatJalurKalibrasi', () => {
  it('tinggi 140: pulsa 1 mV (35dp) × 0,2 dtk (17,5dp) di kiri', () => {
    expect(buatJalurKalibrasi(140)).toBe('M 10,70 L 10,35 L 27.5,35 L 27.5,70');
  });
});
