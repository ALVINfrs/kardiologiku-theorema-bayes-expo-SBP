// Muat GLB HuBMAP (T-405): jantung + pembuluh via expo-asset + GLTFLoader.
// GLTFLoader di-import DINAMIS agar Jest tidak pernah memuat modul three
// beneran (tes mem-spyOn hook ini). Normalisasi ala mockup: Box3 → skala
// agar tinggi jantung 2,9 unit, pusat di tengah.
// T-423: progres BYTE NYATA 0–100 (bukan stage palsu). Berkas remote
// (Metro, dev) diunduh via File.downloadFileAsync (API baru expo-file-system
// 58 — createDownloadResumable dari brief adalah API legacy yang di versi
// ini melempar saat runtime, legacyWarnings.d.ts) dengan callback onProgress;
// berkas lokal (bundled, produksi) disalin Asset.downloadAsync dan langsung
// dilaporkan selesai tahapnya. Unduhan SEQUENTIAL (jantung lalu pembuluh)
// agar bobot 50/50 per tahap jujur (lihat src/sim/muatProgres.ts).
import { useEffect, useState } from 'react';
import type * as THREE from 'three';
import { muatModul } from '../../lib/modulNative';
import type { Titik3 } from '../../sim/heartGeometry';
import { progresMuat } from '../../sim/muatProgres';
import type { FaseMuat } from '../../sim/muatProgres';
import heartGlb from '../../../assets/heart3d/heart.glb';
import vasculatureGlb from '../../../assets/heart3d/blood-vasculature.glb';

export type { FaseMuat } from '../../sim/muatProgres';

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
  label: 'jantung' | 'pembuluh',
  modul: number,
  namaBerkas: string,
  THREE: typeof import('three'),
  laporkan: (ditulis: number, total: number) => void,
  // T-433: dipanggil SEBELUM parse (loadAsync) — pemanggil mengalihkan
  // fase ke 'parse' supaya teks langsung "Memproses model 3D…", bukan
  // "Memuat … 100%" palsu selama parse berjalan.
  saatParseMulai?: () => void,
): Promise<THREE.Group> {
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  // B22: Asset + File dimuat malas — bila modul native-nya hilang di
  // Expo Go HP, lempar ke penangkap useMuatGlb (gagal=true ⇒ fallback
  // Pahatan), bukan redbox saat startup.
  const FS = await muatModul('expo-file-system', () =>
    import('expo-file-system'),
  );
  const EA = await muatModul('expo-asset', () => import('expo-asset'));
  if (!FS || !EA) {
    throw new Error('Muat GLB tidak tersedia: modul file tidak ada');
  }
  const aset = EA.Asset.fromModule(modul);
  const sumber = aset.uri;
  let uri: string;
  // T-433: log waktu tiap tahap (dibaca dari log Metro — laporan Alvin
  // 2 Des 2026: 100% lalu blank 1–2 menit; log ini membedakan stall
  // unduh vs parse vs frame pertama).
  const tUnduh = Date.now();
  if (sumber.startsWith('http://') || sumber.startsWith('https://')) {
    // Remote (Metro, dev) — unduh dengan progres byte nyata.
    const tujuan = new FS.File(FS.Paths.cache, namaBerkas);
    const berkas = await FS.File.downloadFileAsync(sumber, tujuan, {
      idempotent: true,
      onProgress: ({ bytesWritten, totalBytes }) => laporkan(bytesWritten, totalBytes),
    });
    uri = berkas.uri;
  } else {
    // Lokal (bundled, produksi) — salin ke cache tanpa jaringan; tahap
    // langsung penuh (tak ada byte yang diunduh).
    await aset.downloadAsync();
    uri = aset.localUri ?? sumber;
    laporkan(1, 1);
  }
  console.log(`[simulasi-3d] muat ${label}: unduh ${Date.now() - tUnduh}ms`);
  saatParseMulai?.();
  const tParse = Date.now();
  const pemuat = new GLTFLoader();
  const gltf = await pemuat.loadAsync(uri);
  console.log(`[simulasi-3d] muat ${label}: parse ${Date.now() - tParse}ms`);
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

export function useMuatGlb(): {
  data: GlbTermuat | null;
  gagal: boolean;
  progres: number;
  fase: FaseMuat;
} {
  const [data, setData] = useState<GlbTermuat | null>(null);
  const [gagal, setGagal] = useState(false);
  const [progres, setProgres] = useState(0);
  const [fase, setFase] = useState<FaseMuat>('jantung');

  useEffect(() => {
    let batal = false;
    (async () => {
      try {
        // T-433: acuan waktu total muat (log tahap).
        const mulai = Date.now();
        const THREE = await import('three');
        // Sequential (bukan Promise.all) agar bobot progres per tahap jujur.
        setFase('jantung');
        const jantung = await muatSatu(
          'jantung',
          heartGlb,
          'kardiologiku-heart.glb',
          THREE,
          (d, t) => {
            if (!batal) setProgres(progresMuat('jantung', d, t));
          },
          () => {
            if (!batal) setFase('parse');
          },
        );
        if (batal) return;
        setFase('pembuluh');
        const pembuluh = await muatSatu(
          'pembuluh',
          vasculatureGlb,
          'kardiologiku-vasculature.glb',
          THREE,
          (d, t) => {
            if (!batal) setProgres(progresMuat('pembuluh', d, t));
          },
          () => {
            if (!batal) setFase('parse');
          },
        );
        if (batal) return;
        setFase('parse');
        setProgres(100);
        // Normalisasi jantung (mockup): skala dari Box3, pusat di tengah.
        const tNormal = Date.now();
        const kotak = new THREE.Box3().setFromObject(jantung);
        const ukuran = kotak.getSize(new THREE.Vector3());
        const pusat = kotak.getCenter(new THREE.Vector3());
        const skala = TINGGI_NORMAL / (ukuran.y || 1);
        if (!batal) {
          setFase('selesai');
          setData({
            jantung: {
              mesh: daftarMesh(jantung, THREE),
              skala,
              pusat: [pusat.x, pusat.y, pusat.z],
            },
            pembuluh: { mesh: daftarMesh(pembuluh, THREE) },
          });
          console.log(
            `[simulasi-3d] muat: normalisasi+setData ${Date.now() - tNormal}ms (total ${Date.now() - mulai}ms)`,
          );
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

  return { data, gagal, progres, fase };
}
