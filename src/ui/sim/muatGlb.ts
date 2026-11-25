// Muat GLB HuBMAP (T-405): jantung + pembuluh via expo-asset + GLTFLoader.
// GLTFLoader di-import DINAMIS agar Jest tidak pernah memuat modul three
// beneran (tes mem-spyOn hook ini). Normalisasi ala mockup: Box3 → skala
// agar tinggi jantung 2,9 unit, pusat di tengah.
import { useEffect, useState } from 'react';
import { Asset } from 'expo-asset';
import type * as THREE from 'three';
import type { Titik3 } from '../../sim/heartGeometry';
import heartGlb from '../../../assets/heart3d/heart.glb';
import vasculatureGlb from '../../../assets/heart3d/blood-vasculature.glb';

export interface MeshGlb {
  nama: string;
  geometri: THREE.BufferGeometry;
  material: THREE.Material | THREE.Material[];
  pusat: Titik3;
}

export interface GlbTermuat {
  jantung: { mesh: MeshGlb[]; skala: number; pusat: Titik3 };
  pembuluh: { mesh: MeshGlb[] };
}

const TINGGI_NORMAL = 2.9;

async function muatSatu(
  modul: number,
  THREE: typeof import('three'),
): Promise<THREE.Group> {
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  const aset = Asset.fromModule(modul);
  await aset.downloadAsync();
  const uri = aset.localUri ?? aset.uri;
  const pemuat = new GLTFLoader();
  const gltf = await pemuat.loadAsync(uri);
  return gltf.scene as THREE.Group;
}

function daftarMesh(
  scene: THREE.Group,
  THREE: typeof import('three'),
): MeshGlb[] {
  const keluar: MeshGlb[] = [];
  scene.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const kotak = new THREE.Box3().setFromObject(mesh);
    const pusat = kotak.getCenter(new THREE.Vector3());
    keluar.push({
      nama: mesh.name,
      geometri: mesh.geometry,
      material: mesh.material,
      pusat: [pusat.x, pusat.y, pusat.z],
    });
  });
  return keluar;
}

export function useMuatGlb(): { data: GlbTermuat | null; gagal: boolean } {
  const [data, setData] = useState<GlbTermuat | null>(null);
  const [gagal, setGagal] = useState(false);

  useEffect(() => {
    let batal = false;
    (async () => {
      try {
        const THREE = await import('three');
        const [jantung, pembuluh] = await Promise.all([
          muatSatu(heartGlb, THREE),
          muatSatu(vasculatureGlb, THREE),
        ]);
        // Normalisasi jantung (mockup): skala dari Box3, pusat di tengah.
        const kotak = new THREE.Box3().setFromObject(jantung);
        const ukuran = kotak.getSize(new THREE.Vector3());
        const pusat = kotak.getCenter(new THREE.Vector3());
        const skala = TINGGI_NORMAL / (ukuran.y || 1);
        if (!batal) {
          setData({
            jantung: {
              mesh: daftarMesh(jantung, THREE),
              skala,
              pusat: [pusat.x, pusat.y, pusat.z],
            },
            pembuluh: { mesh: daftarMesh(pembuluh, THREE) },
          });
        }
      } catch (galat) {
        // T-411: galat TIDAK dibuang — tercatat di log Metro agar fallback
        // 3D→2D tidak silent (laporan Alvin 22:21 WIB).
        console.warn('[simulasi-3d] GLB gagal dimuat', galat);
        if (!batal) setGagal(true);
      }
    })();
    return () => {
      batal = true;
    };
  }, []);

  return { data, gagal };
}
