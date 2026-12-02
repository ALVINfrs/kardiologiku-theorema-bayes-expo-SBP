// T-411: penjaga fps murni — guard fallback 3D→2D (dipakai Adegan3D).
// Delta dalam detik (delta useFrame R3F memakai detik).
// A1: hanya mengukur saat bermain — saat jeda, delta adalah jarak antar
// demand-render (bisa berdetik-detik), bukan kecepatan render.
// A2: delta dijepit 0,1 dtk (satu frame macet — compile shader / upload
// GLB — tidak boleh langsung mengisi akumulasi).
// A3: 2 detik pertama (warm-up) diabaikan — cold start bukan fps rendah.
// T-436: ambang 30 → 15 atas perintah Alvin (2 Des 2026) — HP-nya jalan
// 17–20 fps dan itu dirasa cukup; hanya < 15 selama 3 detik yang alih
// ke 2D. DEC-61 (spike ≥ 30) tidak tersentuh: itu kriteria go/no-go
// spike, bukan ambang fallback.
export const FPS_MIN = 15;
export const FPS_RENDAH_DETIK = 3;

const DELTA_MAKS_DETIK = 0.1;
const PEMANASAN_DETIK = 2;

export function buatPenjagaFps(): {
  perbarui(deltaDetik: number, berjalan: boolean): 'ok' | 'rendah';
} {
  let rataDelta = 1 / 60;
  let detikRendah = 0;
  let totalDetik = 0;
  let sudahRendah = false;

  return {
    perbarui(deltaDetik, berjalan) {
      if (sudahRendah) return 'rendah';
      if (!berjalan) {
        detikRendah = 0;
        return 'ok';
      }
      const delta = Math.min(deltaDetik, DELTA_MAKS_DETIK);
      totalDetik += delta;
      rataDelta = rataDelta * 0.9 + delta * 0.1;
      if (totalDetik < PEMANASAN_DETIK) return 'ok';
      const fpsKini = 1 / Math.max(rataDelta, 0.001);
      if (fpsKini < FPS_MIN) {
        detikRendah += delta;
        if (detikRendah >= FPS_RENDAH_DETIK) {
          sudahRendah = true;
          return 'rendah';
        }
      } else {
        detikRendah = 0;
      }
      return 'ok';
    },
  };
}
