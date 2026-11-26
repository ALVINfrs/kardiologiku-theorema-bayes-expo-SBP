// T-431: proyeksi label 3D → 2D — murni.
// Paritas mockup (index.html ~2463): jangkar dunia =
// anchor.applyMatrix4(group.matrixWorld), lalu .project(camera).
// Di sini dihitung murni (tanpa THREE): rotasi grup + translate
// (0, 0.3, 0) dari posisiDunia, lalu transform view + proyeksi
// perspektif fov 40. Dipakai penulis proyeksi di useFrame Adegan3D;
// diuji vitest MELAWAN THREE.Vector3.project (kamera + grup sama).
import { posisiDunia } from './konduksi';
import type { Titik3 } from './heartGeometry';

// FOV kamera 3D (mockup + app: PerspectiveCamera fov 40).
export const FOV_KAMERA = 40;
// Pusat jantung di layar — acuan arah dorong label (mockup:
// local (0, 0.15, 0) diproyeksi; beda dengan pusat grup (0, 0.30, 0)
// yang dipakai arah ledak).
export const PUSAT_LABEL_LOKAL: Titik3 = [0, 0.15, 0];

export interface KameraProyeksi {
  posisi: Titik3; // posisi kamera di dunia
  // Arah pandang kamera (vektor satuan, dunia) — dibaca dari kamera
  // itu sendiri (bukan dari titik lookAt): setelah ikuti-impuls
  // selesai, orientasi lookAt terakhir TETAP di kamera (posisi saja
  // yang dipulihkan), jadi lihat=null akan salah ~6 px. Maju (0,0,-1)
  // = arah -Z bawaan (tanpa lookAt).
  maju: Titik3;
}

export interface HasilProyeksi {
  ax: number; // px dari kiri panggung
  ay: number; // px dari atas panggung
  diBelakang: boolean; // di belakang kamera (mockup: tmpV.z > 1)
}

function dot(a: Titik3, b: Titik3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function cross(a: Titik3, b: Titik3): Titik3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function normalisasi(a: Titik3): Titik3 {
  const panjang = Math.hypot(a[0], a[1], a[2]);
  if (panjang < 1e-9) return [0, 0, 0];
  return [a[0] / panjang, a[1] / panjang, a[2] / panjang];
}

// Proyeksikan jangkar lokal (frame E.3 — masukan yang sama dengan
// posisiDunia) ke px panggung, lewat rotasi grup kini + kamera kini.
export function proyeksikan(
  jangkar: Titik3,
  putaranX: number,
  putaranY: number,
  kamera: KameraProyeksi,
  lebar: number,
  tinggi: number,
): HasilProyeksi {
  const dunia = posisiDunia(jangkar, putaranX, putaranY);
  const [px, py, pz] = kamera.posisi;
  const maju = normalisasi(kamera.maju);
  let kanan = cross(maju, [0, 1, 0]);
  if (Math.hypot(kanan[0], kanan[1], kanan[2]) < 1e-6) {
    // Kamera menatap lurus ke atas/bawah — pakai acuan darurat.
    kanan = [1, 0, 0];
  } else {
    kanan = normalisasi(kanan);
  }
  const atas = cross(kanan, maju);
  const rel: Titik3 = [dunia[0] - px, dunia[1] - py, dunia[2] - pz];
  const xKamera = dot(rel, kanan);
  const yKamera = dot(rel, atas);
  const zKamera = dot(rel, maju); // > 0 = di depan kamera
  if (zKamera <= 0) return { ax: 0, ay: 0, diBelakang: true };
  const tanSetengah = Math.tan(((FOV_KAMERA / 2) * Math.PI) / 180);
  const aspek = lebar / tinggi;
  const xNdc = xKamera / (zKamera * tanSetengah * aspek);
  const yNdc = yKamera / (zKamera * tanSetengah);
  return {
    ax: (xNdc * 0.5 + 0.5) * lebar,
    ay: (-yNdc * 0.5 + 0.5) * tinggi,
    diBelakang: false,
  };
}

// Pusat jantung di layar (px) — acuan arah dorong label di tataLabel.
export function pusatLayar(
  putaranX: number,
  putaranY: number,
  kamera: KameraProyeksi,
  lebar: number,
  tinggi: number,
): { x: number; y: number } {
  const p = proyeksikan(
    PUSAT_LABEL_LOKAL,
    putaranX,
    putaranY,
    kamera,
    lebar,
    tinggi,
  );
  return { x: p.ax, y: p.ay };
}

// Aturan menghadap mockup (hanya label NON-jalur; jalur selalu tampil):
// jangkar yang jaraknya 0.35–1.15 dari pusat jantung dan menghadap
// menjauhi kamera (facing < -0.10) disembunyikan; facing < 0.25
// diredupkan (opacity 0.55).
export function menghadap(
  jangkar: Titik3,
  putaranX: number,
  putaranY: number,
  posisiKamera: Titik3,
): { sembunyi: boolean; redup: boolean } {
  const dunia = posisiDunia(jangkar, putaranX, putaranY);
  const pusat = posisiDunia(PUSAT_LABEL_LOKAL, putaranX, putaranY);
  const jarak = Math.hypot(
    dunia[0] - pusat[0],
    dunia[1] - pusat[1],
    dunia[2] - pusat[2],
  );
  if (jarak < 0.35 || jarak > 1.15) {
    return { sembunyi: false, redup: false };
  }
  const arah = normalisasi([
    dunia[0] - pusat[0],
    dunia[1] - pusat[1],
    dunia[2] - pusat[2],
  ]);
  const keKamera = normalisasi([
    posisiKamera[0] - dunia[0],
    posisiKamera[1] - dunia[1],
    posisiKamera[2] - dunia[2],
  ]);
  const facing = dot(arah, keKamera);
  if (facing < -0.1) return { sembunyi: true, redup: false };
  if (facing < 0.25) return { sembunyi: false, redup: true };
  return { sembunyi: false, redup: false };
}
