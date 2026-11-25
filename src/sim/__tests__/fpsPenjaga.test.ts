// T-411: penjaga fps murni — guard fallback 3D→2D (A1+A2+A3).
// Vitest: buatPenjagaFps. Waktu pakai detik (delta useFrame R3F detik).
// Frame 1/64 dtk (64fps) dan 1/16 dtk (16fps) eksak biner — tanpa risiko
// pembulatan di ambang.
import { describe, expect, it } from 'vitest';
import { buatPenjagaFps } from '../fpsPenjaga';

const CEPAT = 1 / 64; // 64 fps — eksak biner
const LAMBAT = 1 / 16; // 16 fps — eksak biner

describe('fpsPenjaga (T-411)', () => {
  it('fps tinggi terus-menerus → ok', () => {
    const jaga = buatPenjagaFps();
    for (let i = 0; i < 300; i += 1) {
      expect(jaga.perbarui(CEPAT, true)).toBe('ok');
    }
  });

  it('2 detik pertama diabaikan walau fps rendah (warm-up)', () => {
    const jaga = buatPenjagaFps();
    // 16 fps × 2 dtk = 32 frame — semuanya ok walau fps < 30.
    for (let i = 0; i < 32; i += 1) {
      expect(jaga.perbarui(LAMBAT, true)).toBe('ok');
    }
  });

  it('fps rendah terus-menerus ≥ 3 detik setelah warm-up → rendah', () => {
    const jaga = buatPenjagaFps();
    for (let i = 0; i < 32; i += 1) jaga.perbarui(LAMBAT, true);
    // Frame ke-32 sudah mengevaluasi (totalDetik = 2,0 tepat): detikRendah
    // mulai terakumulasi. 46 frame lagi: detikRendah 0,0625..2,9375 — ok.
    for (let i = 0; i < 46; i += 1) {
      expect(jaga.perbarui(LAMBAT, true)).toBe('ok');
    }
    // Frame ke-79 total: detikRendah = 48 × 0,0625 = 3,0 tepat.
    expect(jaga.perbarui(LAMBAT, true)).toBe('rendah');
  });

  it('delta demand saat jeda tidak terakumulasi (berjalan=false)', () => {
    const jaga = buatPenjagaFps();
    // Demand-render berjarak detik saat jeda — pemicu palsu T-405.
    for (let i = 0; i < 5; i += 1) {
      expect(jaga.perbarui(2, false)).toBe('ok');
    }
    // Sesudahnya fps normal → tetap ok (tidak ada sisa akumulasi).
    for (let i = 0; i < 60; i += 1) {
      expect(jaga.perbarui(CEPAT, true)).toBe('ok');
    }
  });

  it('delta dijepit 0,1 dtk: 10 frame 0,5 dtk tidak menembak', () => {
    const jaga = buatPenjagaFps();
    for (let i = 0; i < 128; i += 1) jaga.perbarui(CEPAT, true);
    // Tanpa jepit, 10 × 0,5 = 5,0 ≥ 3 → rendah. Dengan jepit 0,1:
    // paling banyak ~0,7 detik terakumulasi → tetap ok.
    for (let i = 0; i < 10; i += 1) {
      expect(jaga.perbarui(0.5, true)).toBe('ok');
    }
  });

  it('sekali rendah, tetap rendah walau fps pulih (terkunci)', () => {
    const jaga = buatPenjagaFps();
    for (let i = 0; i < 80; i += 1) jaga.perbarui(LAMBAT, true);
    expect(jaga.perbarui(LAMBAT, true)).toBe('rendah');
    for (let i = 0; i < 10; i += 1) {
      expect(jaga.perbarui(CEPAT, true)).toBe('rendah');
    }
  });
});
