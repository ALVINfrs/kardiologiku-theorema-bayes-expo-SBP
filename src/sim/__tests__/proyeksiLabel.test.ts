// Tes proyeksi label (T-431) — fungsi murni dibandingkan MELAWAN
// THREE.Vector3.project (kamera + grup yang sama). Selisih < 0.5 px
// = proyeksi app identik dengan mockup (yang memakai .project()).
import { Group, PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import type { Titik3 } from '../heartGeometry';
import {
  menghadap,
  proyeksikan,
  pusatLayar,
  type KameraProyeksi,
} from '../proyeksiLabel';

const LEBAR = 358;
const TINGGI = 320;

// Referensi THREE: grup putar (rotasi Euler XYZ + posisi y 0.3) +
// kamera perspektif fov 40, persis Adegan3D. Arah pandang dibaca dari
// quaternion kamera (arah -Z lokal) — sama seperti penulis proyeksi.
function tiga(
  jangkar: Titik3,
  putaranX: number,
  putaranY: number,
  kamera: KameraProyeksi,
): { ax: number; ay: number; z: number } {
  const camera = new PerspectiveCamera(40, LEBAR / TINGGI, 0.1, 100);
  camera.position.set(kamera.posisi[0], kamera.posisi[1], kamera.posisi[2]);
  if (kamera.maju) {
    // Arahkan kamera searah maju (lookAt titik di depan kamera).
    camera.lookAt(
      new Vector3(
        kamera.posisi[0] + kamera.maju[0],
        kamera.posisi[1] + kamera.maju[1],
        kamera.posisi[2] + kamera.maju[2],
      ),
    );
  }
  camera.updateMatrixWorld();
  const group = new Group();
  group.rotation.set(putaranX, putaranY, 0);
  group.position.set(0, 0.3, 0);
  group.updateMatrixWorld();
  const v = new Vector3(jangkar[0], jangkar[1], jangkar[2])
    .applyMatrix4(group.matrixWorld)
    .project(camera);
  return { ax: (v.x * 0.5 + 0.5) * LEBAR, ay: (-v.y * 0.5 + 0.5) * TINGGI, z: v.z };
}

function bandingkan(
  jangkar: Titik3,
  putaranX: number,
  putaranY: number,
  kamera: KameraProyeksi,
): void {
  const got = proyeksikan(jangkar, putaranX, putaranY, kamera, LEBAR, TINGGI);
  const ref = tiga(jangkar, putaranX, putaranY, kamera);
  expect(got.diBelakang).toBe(false);
  expect(Math.abs(got.ax - ref.ax)).toBeLessThan(0.5);
  expect(Math.abs(got.ay - ref.ay)).toBeLessThan(0.5);
}

describe('proyeksikan vs THREE (T-431)', () => {
  const rumah: KameraProyeksi = { posisi: [0, 0.28, 7.6], maju: [0, 0, -1] };

  it('pose istirahat (putaran -0.30) = THREE', () => {
    bandingkan([-0.66, 1.02, 0.08], 0, -0.3, rumah);
    bandingkan([0.3, -0.47, -0.05], 0, -0.3, rumah);
    bandingkan([0.55, -1.06, -0.02], 0, -0.3, rumah);
  });

  it('diputar (y 0.8, x 0.3) = THREE', () => {
    bandingkan([-0.66, 1.02, 0.08], 0.3, 0.8, rumah);
    bandingkan([0.3, -0.47, -0.05], 0.3, 0.8, rumah);
    bandingkan([-0.2, -0.52, 0.14], -0.4, -1.2, rumah);
  });

  it('zoom dekat (z 4) + zoom jauh (z 12) = THREE', () => {
    bandingkan(
      [-0.66, 1.02, 0.08],
      0,
      -0.3,
      { posisi: [0, 0.28, 4], maju: [0, 0, -1] },
    );
    bandingkan(
      [0.3, -0.47, -0.05],
      0.2,
      0.5,
      { posisi: [0, 0.28, 12], maju: [0, 0, -1] },
    );
  });

  it('ikuti-impuls (kamera menatap titik impuls) = THREE', () => {
    bandingkan([-0.66, 1.02, 0.08], 0, -0.3, {
      posisi: [0.55, 0.63, 2.1],
      // Maju = normalize(titik impuls - posisi kamera).
      maju: [-0.219, -0.063, -0.974],
    });
    bandingkan([0.3, -0.47, -0.05], 0.4, 0.6, {
      posisi: [-0.3, 0.1, 3.4],
      maju: [0.031, -0.124, -0.992],
    });
  });

  it('titik di belakang kamera → diBelakang (mockup: z > 1)', () => {
    // Kamera di z -5 menatap -Z (ke z -6); jangkar di z 0 ada DI
    // BELAKANG kamera → disembunyikan.
    const belakang = proyeksikan(
      [0, 0, 0],
      0,
      0,
      { posisi: [0, 0.28, -5], maju: [0, 0, -1] },
      LEBAR,
      TINGGI,
    );
    expect(belakang.diBelakang).toBe(true);
    // Titik yang sama, kamera normal di z 7.6 menatap jantung → tampil.
    const depan = proyeksikan(
      [0, 0, 0],
      0,
      0,
      { posisi: [0, 0.28, 7.6], maju: [0, 0, -1] },
      LEBAR,
      TINGGI,
    );
    expect(depan.diBelakang).toBe(false);
  });
});

describe('pusatLayar (T-431)', () => {
  it('pusat jantung di tengah panggung saat istirahat', () => {
    const p = pusatLayar(0, -0.3, { posisi: [0, 0.28, 7.6], maju: [0, 0, -1] }, LEBAR, TINGGI);
    expect(Math.abs(p.x - LEBAR / 2)).toBeLessThan(20);
    expect(p.y).toBeGreaterThan(TINGGI * 0.3);
    expect(p.y).toBeLessThan(TINGGI * 0.7);
  });

  it('pusat bergeser saat zoom (mengikuti perspektif)', () => {
    const jauh = pusatLayar(0, -0.3, { posisi: [0, 0.28, 7.6], maju: [0, 0, -1] }, LEBAR, TINGGI);
    const dekat = pusatLayar(0, -0.3, { posisi: [0, 0.28, 4], maju: [0, 0, -1] }, LEBAR, TINGGI);
    // Pusat di atas garis pandang kamera (y 0.45 vs kamera 0.28) —
    // makin dekat kamera, makin jauh dari tengah layar.
    expect(Math.abs(dekat.y - jauh.y)).toBeGreaterThan(5);
  });
});

describe('menghadap (T-431)', () => {
  const kamera: Titik3 = [0, 0.28, 7.6];

  it('jangkar depan (arah keluar menuju kamera) → tampil penuh', () => {
    // Titik di depan jantung (z +1, jarak 1.01 dari pusat) — arah
    // keluarnya menunjuk ke kamera.
    expect(menghadap([0, 0.3, 1.0], 0, -0.3, kamera)).toEqual({
      sembunyi: false,
      redup: false,
    });
  });

  it('jangkar belakang (arah keluar menjauhi kamera) → sembunyi', () => {
    // Titik di belakang jantung (z -1) — arah keluarnya menjauhi kamera.
    expect(menghadap([0, 0.3, -1.0], 0, -0.3, kamera)).toEqual({
      sembunyi: true,
      redup: false,
    });
  });

  it('jangkar terlalu dekat pusat (< 0.35) → aturan tidak berlaku', () => {
    // Pusat label sendiri (0, 0.15, 0) — jarak 0.
    expect(menghadap([0, 0.15, 0], 0, -0.3, kamera)).toEqual({
      sembunyi: false,
      redup: false,
    });
  });
});
