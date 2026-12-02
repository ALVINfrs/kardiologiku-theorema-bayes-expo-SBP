// HeartView 3D (T-405): GLB HuBMAP + jalur konduksi + gestur, fallback 2D.
// Kamera/skala paritas mockup (DEC-62): GLB dinormalisasi Box3 ke tinggi
// 2,9, kamera home (0; 0,28; 7,6) fov 40, zoom 3,4–12. Jalur konduksi
// memakai koordinat E.3 apa adanya di grup luar (ala mockup). Satu useFrame;
// tanpa setState per frame. Label overlay statis (persentase, posisi istirahat)
// — belum mengikuti putaran (catatan T-409).
// T-414: panggung gelap + material GLB ala mockup (MeshPhysicalMaterial,
// warna asli GLB, clearcoat, opacity 1/0.22/0.13) + overlay jalur emas
// (pathwayGroup mockup: tube emas + simpul emas + bola impuls + halo,
// depthTest false, selalu terlihat) + label chip gelap. Jalur + penanda
// kini DI DALAM grup putar (sebelumnya di luar → tidak ikut putar dan
// 0.3 unit terlalu rendah); skala hanya pada grup mesh.
/* eslint-disable react/no-unknown-property -- R3F memakai properti JSX 3D */
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  PanResponder,
  Pressable,
  Text,
  View,
} from 'react-native';
import { Canvas, useFrame, useThree } from '@react-three/fiber/native';
import {
  CatmullRomCurve3,
  Color,
  DataTexture,
  DoubleSide,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  RGBAFormat,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from 'three';
import type * as THREE from 'three';
import { useMuatGlb } from './muatGlb';
import type { MeshGlb } from './muatGlb';
import {
  BAGIAN,
  FOKUS_EKTOPIK,
  JALUR,
  LOOP_AVRT,
  NODE_AV,
  NODE_SA,
  PEMBULUH,
  titikLoopFlutter,
} from '../../sim/heartGeometry';
import type { BagianJantung, Titik3 } from '../../sim/heartGeometry';
import {
  bagianAktif,
  detakKini,
  JARI_BOLA_IMPULS,
  JARI_BOLA_IMPULS_DALAM,
  JARI_HALO_IMPULS,
  JEJAK_IMPULS,
  jejakPerbarui,
  jendelaDelta,
  jendelaEktopik,
  jendelaNodus,
  jendelaTerblokir,
  posisiDunia,
  posisiImpuls,
  posisiImpulsKedua,
  posisiWaveletAf,
  skalaHalo,
  skalaNodus,
} from '../../sim/konduksi';
import type { PosisiImpuls } from '../../sim/konduksi';
import { ikutiSelesai, posisiKameraIkuti } from '../../sim/ikuti';
import { arahLedak, langkahLedak, offsetLedak } from '../../sim/ledakan';
import {
  LABEL_PAHATAN,
  opacityPahatanBilik,
  opacityPahatanPembuluh,
  pusatPahatan,
} from '../../sim/pahatan';
import type { SumberJantung } from '../../sim/pahatan';
import type { BeatKind, BeatSchedule } from '../../sim/beatSchedule';
import type { ModeSimulasi } from '../../sim/rhythms';
import { buatPenjagaFps } from '../../sim/fpsPenjaga';
import { jarakCubit } from '../../sim/cubit';
import {
  UKURAN_TEKSTUR_GRADASI,
  dataGradasiPanggung,
} from '../../sim/gradasiPanggung';
import {
  jepitZoom,
  KAMERA_RUMAH_Z,
  PUTAR_X_BATAS,
  PUTAR_Y_AWAL,
  PUTAR_Y_BATAS,
  putarBaru,
  zoomRasio,
  zoomTombol,
} from '../../sim/kamera';
import {
  FAKTOR_KILAU,
  halusLangkah,
  inersiaLangkah,
  KEKAKUAN_PUTAR_PER_DETIK,
  mendekat,
  mulaSeret,
} from '../../sim/gerakanHalus';
import { tataLabel } from '../../sim/tataLabel';
import type { LabelTata, LabelTataMasuk } from '../../sim/tataLabel';
import {
  menghadap,
  proyeksikan,
  pusatLayar,
} from '../../sim/proyeksiLabel';
import type { KameraProyeksi } from '../../sim/proyeksiLabel';
import { Circle, G, Line, Svg } from 'react-native-svg';
import { useTema } from '../useTema';
import { WARNA_LABEL_CHIP, warnaSimulasi } from '../theme';
import { useReduceMotion } from '../useReduceMotion';
import {
  NAMA_BAGIAN_JANTUNG,
  SIMULASI_GLB_GAGAL,
  SIMULASI_MEMUAT,
  SIMULASI_MEMUAT_JANTUNG,
  SIMULASI_MEMUAT_PARSE,
  SIMULASI_MEMUAT_PEMBULUH,
  SIMULASI_MEMUAT_TAMPIL,
  SIMULASI_MUAT_STATUS_JANTUNG,
  SIMULASI_MUAT_STATUS_PARSE,
  SIMULASI_MUAT_STATUS_PEMBULUH,
  SIMULASI_MUAT_STATUS_TAMPIL,
  SIMULASI_ZOOM_KELUAR,
  SIMULASI_ZOOM_MASUK,
} from '../../content/strings';

// DEC-62: kamera/skala paritas mockup (bukan E.4/E.6 yang ditulis untuk primitif).
// T-415: angka kamera pindah ke src/sim/kamera.ts (modul murni, dites Vitest).
const KAMERA_RUMAH: [number, number, number] = [0, 0.28, KAMERA_RUMAH_Z];

export const PEMETA_MESH_GLB: Record<string, BagianJantung> = {
  VH_F_left_ventricle: 'ventricle_l',
  VH_F_right_ventricle: 'ventricle_r',
  VH_F_left_cardiac_atrium: 'atrium_l',
  VH_F_right_cardiac_atrium: 'atrium_r',
};

interface KlasifikasiMesh {
  jenis: 'bilik' | 'katup' | 'septum' | 'papilaris' | 'lain';
  id: string;
}

// Regex ala GLB_NAME_MAP mockup (urutan penting: katup dulu, lalu septum).
function klasifikasiMesh(nama: string): KlasifikasiMesh {
  const bilik = PEMETA_MESH_GLB[nama];
  if (bilik) return { jenis: 'bilik', id: bilik };
  if (/mitral/i.test(nama)) return { jenis: 'katup', id: 'katup_mitral' };
  if (/tricuspid/i.test(nama)) return { jenis: 'katup', id: 'katup_trikuspid' };
  if (/aortic/i.test(nama)) return { jenis: 'katup', id: 'katup_aorta' };
  if (/pulmonary/i.test(nama)) return { jenis: 'katup', id: 'katup_pulmonal' };
  if (/septum/i.test(nama)) return { jenis: 'septum', id: 'septum' };
  if (/papillary/i.test(nama))
    return { jenis: 'papilaris', id: 'otot_papilaris' };
  return { jenis: 'lain', id: nama };
}

// Kelompok warna pembuluh (urutan = VESSEL_MAP mockup; pertama cocok menang).
function kelompokPembuluh(nama: string): 'art' | 'ven' | 'cor' | null {
  if (/ascending_aorta|aortic_arch/i.test(nama)) return 'art';
  if (/pulmonary_trunk|pulmonary_artery/i.test(nama)) return 'art';
  if (/superior_vena_cava|inferior_vena_cava/i.test(nama)) return 'ven';
  if (/pulmonary_vein/i.test(nama)) return 'ven';
  if (/left_coronary_artery/i.test(nama)) return 'cor';
  if (/anterior_descending|diagonal_branch/i.test(nama)) return 'cor';
  if (
    /circumflex|marginal_branch|posterior_descending|posterior_left_ventricular/i.test(
      nama,
    )
  )
    return 'cor';
  if (/right_coronary|right_marginal/i.test(nama)) return 'cor';
  if (/coronary_sinus/i.test(nama)) return 'ven';
  if (/cardiac_vein|marginal_vein|posterior_vein|oblique_vein/i.test(nama))
    return 'ven';
  return null;
}

// T-414: label jalur listrik (PATH_LABELS mockup) — posisi frame E.3,
// teks sama persis dengan mockup. T-425: chip tappable (Pressable) —
// membuka kartu detail bagian (nodus/simpul/jalur); 'cabang-berkas'
// memakai entri gabungan cabang_berkas.
const LABEL_JALUR: { id: string; teks: string; posisi: Titik3 }[] = [
  { id: 'nodus-sa', teks: 'Nodus SA', posisi: [-0.66, 1.02, 0.08] },
  { id: 'nodus-av', teks: 'Nodus AV', posisi: [-0.22, 0.34, 0.03] },
  { id: 'berkas-his', teks: 'Berkas His', posisi: [-0.1, 0.06, 0.05] },
  { id: 'cabang-berkas', teks: 'Cabang berkas', posisi: [-0.2, -0.52, 0.14] },
  {
    id: 'serabut-purkinje',
    teks: 'Serabut Purkinje',
    posisi: [0.55, -1.06, -0.02],
  },
];

// T-414: warna dasar bilik dibaca dari material GLB mesh itu (ala mockup:
// baseCol dari old.material.color, fallback heartRest bila tidak ada).
// Data palsu Jest memakai material {} — fallback menanganinya.
function warnaDasarGlb(mesh: MeshGlb): Color {
  const bahan = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  const warna = (bahan as { color?: Color } | undefined)?.color;
  if (warna && typeof warna.clone === 'function') return warna.clone();
  return new Color(warnaSimulasi.heartRest);
}

// T-414: vertexColors hanya bila geometri punya COLOR_0 (mockup: 3 mesh
// jantung memilikinya). Data palsu Jest memakai geometri {} — aman.
function punyaWarnaVertex(mesh: MeshGlb): boolean {
  const atribut = (mesh.geometri as { attributes?: Record<string, unknown> })
    .attributes;
  return atribut !== undefined && atribut.COLOR_0 !== undefined;
}

// T-414: opacity bilik/dalam/pembuluh mengikuti setView mockup
// (realistis 1 / konduksi 0.22 / katup 0.13; pembuluh konduksi 0.5,
// katup 0.92) + aturan depthWrite mockup (true bila opacity >= 0.99).
function opacityBilik(tembusPandang: boolean, potongan: boolean): number {
  if (potongan) return 0.13;
  return tembusPandang ? 0.22 : 1;
}

function opacityPembuluh(tembusPandang: boolean, potongan: boolean): number {
  if (potongan) return 0.92;
  return tembusPandang ? 0.5 : 1;
}

export interface HeartView3DProps {
  schedule: BeatSchedule;
  getTime: () => number;
  mode: ModeSimulasi;
  tampilkanLabel: boolean;
  tembusPandang: boolean;
  onFpsRendah?: () => void;
  onPilihBagian?: (id: string) => void;
  tampilkanPembuluh?: boolean;
  potongan?: boolean;
  ikutiImpuls?: boolean;
  tampilkanJalur?: boolean;
  sorotan?: BeatKind;
  berjalan?: boolean;
  /** T-406: naik tiap kali pemutar meminta reset kamera (luar). */
  resetSignal?: number;
  /** T-411: id bagian terpilih (dari onPilihBagian) — penanda emas. */
  bagianDipilih?: string | null;
  /** T-415: dipanggil tombol zoom/reset — akhiri ikuti-impuls (endFollow mockup). */
  onAkhiriIkuti?: () => void;
  /** T-420: ledakkan bagian (mockup btnExplode) — true = bagian menjauh. */
  ledakkan?: boolean;
  /** T-421: sumber 3D (mockup btnSrcGlb/btnSrcProc) — default GLB. */
  sumber?: SumberJantung;
  /** T-421: dipanggil sekali saat GLB gagal dimuat (mockup glbFail). */
  onGlbGagal?: () => void;
}

interface Putaran {
  y: number;
  x: number;
  z: number;
}

// T-431: jangkar label 3D (frame E.3 — masukan proyeksikan) + hasil
// proyeksi per frame (ditulis useFrame Adegan3D, dibaca LapisanLabel
// lewat rAF — tanpa re-render Canvas; label mengikuti putaran/zoom/
// ikuti-impuls seperti mockup). DefinisiLabel = LabelTataMasuk +
// jangkar (dipakai first paint statis + proyeksi).
interface JangkarLabel {
  id: string;
  teks: string;
  jalur: boolean;
  jenis: 'bagian' | 'pahatan' | 'jalur';
  jangkar: Titik3;
}

interface ProyeksiLabel {
  id: string;
  ax: number;
  ay: number;
  sembunyi: boolean;
  redup: boolean;
}

interface ProyeksiPanggung {
  versi: number;
  pusat: { x: number; y: number };
  label: ProyeksiLabel[];
}

interface DefinisiLabel extends LabelTataMasuk {
  jangkar: Titik3;
}

function nodeAktif(
  schedule: BeatSchedule,
  tMs: number,
): { sa: boolean; av: boolean } {
  // T-416: delegasi ke jendelaNodus (konduksi.ts) — versi lama menunggu
  // AV_EXIT lewat dulu sehingga nodus AV praktis tidak pernah menyala.
  return jendelaNodus(schedule, tMs);
}

function Adegan3D({
  schedule,
  getTime,
  mode,
  tembusPandang,
  tampilkanJalur,
  tampilkanPembuluh,
  potongan,
  ikutiImpuls,
  sorotan,
  putaran,
  menyeret,
  onFpsRendah,
  onFramePertama,
  onPilihBagian,
  berjalan = true,
  bagianDipilih,
  data,
  ledakkan,
  onAkhiriIkuti,
  sumber = 'glb',
  jangkarLabel,
  proyeksiRef,
  ukuranPanggung,
}: HeartView3DProps & {
  putaran: React.MutableRefObject<Putaran>;
  // T-427: sedang diseret (PanResponder) — useFrame membedakan seretan
  // aktif (catat kecepatan) dari lepas (luncur inersia).
  menyeret: React.MutableRefObject<boolean>;
  // T-421: boleh null — Pahatan tidak butuh data GLB (render saat GLB
  // masih memuat / gagal).
  data: ReturnType<typeof useMuatGlb>['data'];
  // T-431: jangkar label 3D + ref tulis proyeksi + ukuran panggung
  // (ditulis useFrame, dibaca LapisanLabel).
  jangkarLabel: JangkarLabel[];
  proyeksiRef: React.MutableRefObject<ProyeksiPanggung | null>;
  ukuranPanggung: { lebar: number; tinggi: number };
  // T-433: frame pertama Canvas sudah keluar (sekali) — sinyal "siap"
  // untuk overlay loading (pola sudahPanggilFps T-411).
  onFramePertama?: () => void;
}) {
  const warna = useTema();
  const reduceMotion = useReduceMotion();
  const { camera } = useThree();
  const grupRef = useRef<THREE.Group>(null);
  const impulsRef = useRef<THREE.Mesh>(null);
  // T-414: bola impuls emas + halo overlay (pathwayGroup mockup).
  const impulsEmasRef = useRef<THREE.Mesh>(null);
  // T-416: bola emas kedua (impBall2 mockup).
  const impulsKeduaRef = useRef<THREE.Mesh>(null);
  const haloRef = useRef<THREE.Mesh>(null);
  // T-428: jejak bola — antre posisi lokal + mesh hantu (di grup putar
  // yang sama dengan bola, jadi ikut berputar).
  const jejakRef = useRef<PosisiImpuls[]>([]);
  const jejakMeshRef = useRef<(THREE.Mesh | null)[]>([]);
  const nodeSaRef = useRef<THREE.Mesh>(null);
  const nodeAvRef = useRef<THREE.Mesh>(null);
  // Penanda mode khusus (T-407): visible di-update useFrame per jendela waktu.
  const deltaRef = useRef<THREE.Mesh>(null);
  const ektopikRef = useRef<THREE.Mesh>(null);
  const blokRef = useRef<THREE.Mesh>(null);
  // T-411: penjaga fps murni (clamp + warm-up + hanya saat bermain);
  // onFpsRendah dipanggil sekali (penjaga mengunci 'rendah' sesudahnya).
  const penjagaFps = useRef(buatPenjagaFps());
  const sudahPanggilFps = useRef(false);
  // T-433: frame pertama dilaporkan sekali (pola onFpsRendah di atas).
  const sudahLaporFrame = useRef(false);
  // T-435: frame kedua = bukti frame pertama terpresentasi (loop maju).
  const sudahLaporFrameKedua = useRef(false);
  const jumlahFrameRef = useRef(0);
  const tFramePertamaRef = useRef(0);
  // T-427: putar halus + inersia (useFrame) + kilau merapat (mockup ×0,35).
  const putaranHalusRef = useRef({ x: 0, y: PUTAR_Y_AWAL });
  const kecPutarRef = useRef({ x: 0, y: 0 });
  const targetTerakhirRef = useRef({ x: 0, y: PUTAR_Y_AWAL });
  const kilauBilikRef = useRef<Partial<Record<BagianJantung, number>>>({});
  const kilauPembuluhRef = useRef(0);
  const kilauSimpulRef = useRef(0.1);
  // Kamera + material dimutasi di useFrame — react-hooks/immutability melarang
  // mutasi nilai hasil hook di sana, jadi cerminkan ke ref lewat effect
  // (ref memang wadah mutabel; grupRef/impulsRef sudah lolos dengan cara ini).
  const kameraRef = useRef<THREE.Camera | null>(null);
  // T-431: cermin daftar jangkar + ukuran panggung untuk penulis proyeksi
  // di useFrame (pola kameraRef).
  const jangkarLabelRef = useRef(jangkarLabel);
  const ukuranRef = useRef(ukuranPanggung);
  const matBilikRef = useRef<Record<
    BagianJantung,
    MeshPhysicalMaterial
  > | null>(null);
  const matNodeRef = useRef<MeshStandardMaterial | null>(null);
  // T-414: pembuluh ikut berdenyut (emissive mengikuti detak, ala mockup).
  const matPembuluhRef = useRef<{
    art: MeshPhysicalMaterial;
    ven: MeshPhysicalMaterial;
    cor: MeshStandardMaterial;
  } | null>(null);
  // T-421: cermin material Pahatan untuk useFrame (pola matBilikRef).
  const matPahatanRef = useRef<Record<
    BagianJantung,
    MeshPhysicalMaterial
  > | null>(null);
  const matPahatanPembuluhRef = useRef<{
    art: MeshPhysicalMaterial;
    ven: MeshPhysicalMaterial;
    cor: MeshStandardMaterial;
  } | null>(null);
  // T-420: ikuti-impuls (mockup btnFollow) — snapshot kamera awal + detak
  // awal/RR saat mulai; pulihkan kamera saat berakhir (satu detak RR /
  // 7 detik) atau saat dimatikan dari luar. Follow HANYA menggerakkan
  // kamera — putaran tidak disentuh, jadi reset kamera tidak bentrok
  // dengan pemulihan (reset mengatur putaran, useFrame mengatur z).
  const ikutiRef = useRef<{
    kameraAwal: Titik3;
    beatStartMs: number;
    beatRRMs: number;
    t0Ms: number;
  } | null>(null);
  // T-420: ledakkan bagian — mesh bilik/katup/septum/papilaris + pusat
  // ternormalisasi tiap bagian (sekali, dari data GLB).
  const meshLedakRef = useRef(new Map<string, THREE.Mesh>());
  const ledakCurRef = useRef(0);
  const pusatBilik = useMemo(() => {
    const keluar = new Map<string, Titik3>();
    if (!data) return keluar;
    const c = data.jantung.pusat;
    const s = data.jantung.skala;
    for (const m of data.jantung.mesh) {
      const k = klasifikasiMesh(m.nama);
      if (k.jenis === 'lain') continue;
      keluar.set(k.id, [
        (m.pusat[0] - c[0]) * s,
        (m.pusat[1] - c[1]) * s + 0.3,
        (m.pusat[2] - c[2]) * s,
      ]);
    }
    return keluar;
  }, [data]);

  // T-421: data GLB boleh null (Pahatan) — semua pemakaian GLB menjaga.
  const jantung = data?.jantung ?? null;
  const pembuluh = data?.pembuluh ?? null;
  const tampilKent = mode === 'wpw' || mode === 'avrt';
  const tampilJalurNyata = tampilkanJalur && tembusPandang;

  // Material milik komponen (T-414: ala mockup — MeshPhysicalMaterial,
  // warna asli GLB, clearcoat, opacity mengikuti setView mockup).
  // T-421: tanpa data GLB (Pahatan), matBilik kosong — mesh GLB tidak
  // dirender, jadi nilainya tak dipakai; useFrame menjaga null.
  const matBilik = useMemo(() => {
    const keluar = {} as Record<BagianJantung, MeshPhysicalMaterial>;
    const op = opacityBilik(tembusPandang, potongan ?? false);
    if (!data) return keluar;
    for (const id of Object.keys(BAGIAN) as BagianJantung[]) {
      const mesh = data.jantung.mesh.find(
        (m) => klasifikasiMesh(m.nama).id === id,
      );
      const dasar = mesh
        ? warnaDasarGlb(mesh)
        : new Color(warnaSimulasi.heartRest);
      keluar[id] = new MeshPhysicalMaterial({
        color: dasar,
        vertexColors: mesh ? punyaWarnaVertex(mesh) : false,
        roughness: 0.38,
        metalness: 0,
        clearcoat: 0.5,
        clearcoatRoughness: 0.5,
        transparent: true,
        opacity: op,
        depthWrite: op >= 0.99,
        side: DoubleSide,
        emissive: dasar,
        emissiveIntensity: 0,
      });
    }
    return keluar;
  }, [tembusPandang, potongan, data]);

  const matDalam = useMemo(() => {
    const meshDalam = data?.jantung.mesh.find((m) => {
      const k = klasifikasiMesh(m.nama);
      return (
        k.jenis === 'katup' || k.jenis === 'septum' || k.jenis === 'papilaris'
      );
    });
    const dasar = meshDalam
      ? warnaDasarGlb(meshDalam)
      : new Color(warnaSimulasi.heartRest);
    return new MeshPhysicalMaterial({
      color: dasar,
      roughness: 0.38,
      metalness: 0,
      clearcoat: 0.5,
      clearcoatRoughness: 0.5,
      transparent: true,
      opacity: 1,
      depthWrite: true,
      side: DoubleSide,
    });
  }, [data]);

  const matPembuluh = useMemo(() => {
    const op = opacityPembuluh(tembusPandang, potongan ?? false);
    const tulis = op >= 0.99;
    return {
      art: new MeshPhysicalMaterial({
        color: warnaSimulasi.vesselArt,
        roughness: 0.32,
        metalness: 0,
        clearcoat: 0.55,
        clearcoatRoughness: 0.45,
        transparent: true,
        opacity: op,
        depthWrite: tulis,
        emissive: new Color(warnaSimulasi.vesselArt),
        emissiveIntensity: 0,
      }),
      ven: new MeshPhysicalMaterial({
        color: warnaSimulasi.vesselVen,
        roughness: 0.38,
        metalness: 0,
        clearcoat: 0.45,
        clearcoatRoughness: 0.5,
        transparent: true,
        opacity: op,
        depthWrite: tulis,
        emissive: new Color(warnaSimulasi.vesselVen),
        emissiveIntensity: 0,
      }),
      cor: new MeshStandardMaterial({
        color: warnaSimulasi.vesselCor,
        roughness: 0.42,
        metalness: 0,
        transparent: true,
        opacity: op,
        depthWrite: tulis,
        emissive: new Color(warnaSimulasi.vesselCor),
        emissiveIntensity: 0,
      }),
    };
  }, [tembusPandang, potongan]);

  // T-431: tekstur gradasi panggung (mockup `.heart-stage`) — bidang
  // latar di belakang jantung (bukan alpha Canvas — tidak andal di
  // expo-gl, lihat T-426). DataTexture dari dataGradasiPanggung
  // (baris 0 = atas, jadi flipY true); MeshBasicMaterial = tidak
  // kena cahaya (warnanya persis gradasi CSS).
  const teksturGradasi = useMemo(() => {
    const data = dataGradasiPanggung();
    const t = new DataTexture(
      data,
      UKURAN_TEKSTUR_GRADASI,
      UKURAN_TEKSTUR_GRADASI,
      RGBAFormat,
    );
    t.flipY = true;
    t.needsUpdate = true;
    return t;
  }, []);

  useEffect(() => {
    return () => {
      teksturGradasi.dispose();
    };
  }, [teksturGradasi]);

  // T-421: material Pahatan (mockup proc setView) — satu material per
  // ruang (emissive per ruang, seperti matBilik) + pembuluh proc.
  const matPahatan = useMemo(() => {
    const keluar = {} as Record<BagianJantung, MeshPhysicalMaterial>;
    const op = opacityPahatanBilik(tembusPandang, potongan ?? false);
    const dasar = new Color(warnaSimulasi.heartRest);
    for (const id of Object.keys(BAGIAN) as BagianJantung[]) {
      keluar[id] = new MeshPhysicalMaterial({
        color: dasar,
        roughness: 0.42,
        metalness: 0,
        clearcoat: 0.55,
        clearcoatRoughness: 0.5,
        transparent: true,
        opacity: op,
        depthWrite: op >= 0.99,
        side: DoubleSide,
        emissive: dasar,
        emissiveIntensity: 0,
      });
    }
    return keluar;
  }, [tembusPandang, potongan]);

  const matPahatanPembuluh = useMemo(() => {
    const op = opacityPahatanPembuluh(tembusPandang, potongan ?? false);
    const tulis = op >= 0.99;
    return {
      art: new MeshPhysicalMaterial({
        color: warnaSimulasi.vesselArt,
        roughness: 0.32,
        metalness: 0,
        clearcoat: 0.55,
        clearcoatRoughness: 0.45,
        transparent: true,
        opacity: op,
        depthWrite: tulis,
        emissive: new Color(warnaSimulasi.vesselArt),
        emissiveIntensity: 0,
      }),
      ven: new MeshPhysicalMaterial({
        color: warnaSimulasi.vesselVen,
        roughness: 0.38,
        metalness: 0,
        clearcoat: 0.45,
        clearcoatRoughness: 0.5,
        transparent: true,
        opacity: op,
        depthWrite: tulis,
        emissive: new Color(warnaSimulasi.vesselVen),
        emissiveIntensity: 0,
      }),
      cor: new MeshStandardMaterial({
        color: warnaSimulasi.vesselCor,
        roughness: 0.42,
        metalness: 0,
        transparent: true,
        opacity: op,
        depthWrite: tulis,
        emissive: new Color(warnaSimulasi.vesselCor),
        emissiveIntensity: 0,
      }),
    };
  }, [tembusPandang, potongan]);

  // T-421: geometri Pahatan (sekali, dari E.2) — bola per ruang
  // (skala/pos/rotZ) + tube per pembuluh dekoratif.
  const geometriPahatan = useMemo(() => {
    const bola = (Object.keys(BAGIAN) as BagianJantung[]).map((id) => ({
      id,
      geometri: new SphereGeometry(1, BAGIAN[id].segmen[0], BAGIAN[id].segmen[1]),
    }));
    const tabung = Object.entries(PEMBULUH).map(([id, p]) => ({
      id,
      geometri: new TubeGeometry(
        new CatmullRomCurve3(p.titik.map((t) => new Vector3(t[0], t[1], t[2]))),
        40,
        p.radius,
        8,
        false,
      ),
    }));
    return { bola, tabung };
  }, []);

  useEffect(
    () => () => {
      for (const b of geometriPahatan.bola) b.geometri.dispose();
      for (const t of geometriPahatan.tabung) t.geometri.dispose();
    },
    [geometriPahatan],
  );

  // T-414: jalur dalam pucat (condGroup mockup) — warna tetap di panggung
  // gelap kedua tema (bukan conductionIdle tema yang gelap di mode gelap).
  const matJalur = useMemo(
    () => new MeshBasicMaterial({ color: warnaSimulasi.jalurRedup }),
    [],
  );
  // T-414: overlay emas (pathwayGroup mockup) — depthTest mati supaya
  // terbaca di semua mode, termasuk Realistis.
  const matEmas = useMemo(
    () =>
      new MeshBasicMaterial({
        color: warnaSimulasi.jalurAktif,
        transparent: true,
        opacity: 0.95,
        depthTest: false,
      }),
    [],
  );
  const matSimpulEmas = useMemo(
    () =>
      new MeshBasicMaterial({
        color: warnaSimulasi.simpulEmas,
        transparent: true,
        opacity: 0.98,
        depthTest: false,
      }),
    [],
  );
  const matImpulsEmas = useMemo(
    () =>
      new MeshBasicMaterial({
        color: warnaSimulasi.impulsTerang,
        depthTest: false,
      }),
    [],
  );
  const matHalo = useMemo(
    () =>
      new MeshBasicMaterial({
        color: warnaSimulasi.jalurAktif,
        transparent: true,
        opacity: 0.35,
        depthTest: false,
      }),
    [],
  );
  // T-428: material hantu jejak — emas sama dengan bola, memudar per hantu.
  const matJejak = useMemo(
    () =>
      JEJAK_IMPULS.map(
        (j) =>
          new MeshBasicMaterial({
            color: warnaSimulasi.impulsTerang,
            transparent: true,
            opacity: j.alfa,
            depthTest: false,
          }),
      ),
    [],
  );
  const matKent = useMemo(
    () => new MeshBasicMaterial({ color: warnaSimulasi.accessory }),
    [],
  );
  const matImpuls = useMemo(
    () => new MeshBasicMaterial({ color: warnaSimulasi.impulse }),
    [],
  );
  // Material mode khusus (T-407): ektopik ungu, penanda blokir merah trace.
  const matEktopik = useMemo(
    () => new MeshBasicMaterial({ color: warnaSimulasi.ectopic }),
    [],
  );
  const matBlok = useMemo(
    () => new MeshBasicMaterial({ color: warna.trace }),
    [warna.trace],
  );
  const matNode = useMemo(
    () =>
      new MeshStandardMaterial({
        color: warnaSimulasi.nodeGlow,
        emissive: warnaSimulasi.nodeGlow,
        emissiveIntensity: 0.1,
      }),
    [],
  );

  // Geometri tube jalur konduksi (sekali, dari heartGeometry.ts).
  const tubeJalur = useMemo(() => {
    const keluar: { id: string; geometri: TubeGeometry; kent: boolean }[] = [];
    for (const j of JALUR) {
      if (j.id === 'accessory_kent') {
        const kurva = new CatmullRomCurve3(
          j.titik.map((p) => new Vector3(p[0], p[1], p[2])),
        );
        keluar.push({
          id: j.id,
          geometri: new TubeGeometry(kurva, 40, j.radius, 8, false),
          kent: true,
        });
        continue;
      }
      if (j.id === 'purkinje_r' || j.id === 'purkinje_l') {
        const akar = j.titik[0];
        for (let i = 1; i < j.titik.length; i++) {
          const kurva = new CatmullRomCurve3([
            new Vector3(akar[0], akar[1], akar[2]),
            new Vector3(j.titik[i][0], j.titik[i][1], j.titik[i][2]),
          ]);
          keluar.push({
            id: j.id,
            geometri: new TubeGeometry(kurva, 12, j.radius, 6, false),
            kent: false,
          });
        }
        continue;
      }
      const kurva = new CatmullRomCurve3(
        j.titik.map((p) => new Vector3(p[0], p[1], p[2])),
      );
      keluar.push({
        id: j.id,
        geometri: new TubeGeometry(kurva, 40, j.radius, 8, false),
        kent: false,
      });
    }
    return keluar;
  }, []);

  useEffect(
    () => () => {
      for (const t of tubeJalur) t.geometri.dispose();
    },
    [tubeJalur],
  );

  // Tube loop mode khusus (T-407, sekali): AVRT tertutup sepanjang
  // LOOP_AVRT; flutter tertutup dari 16 titik elips.
  const tubeLoop = useMemo(() => {
    const avrt = new TubeGeometry(
      new CatmullRomCurve3(
        LOOP_AVRT.map((p) => new Vector3(p[0], p[1], p[2])),
        true,
      ),
      80,
      0.03,
      6,
      true,
    );
    const titikFlutter: Vector3[] = [];
    for (let i = 0; i < 16; i++) {
      const p = titikLoopFlutter((2 * Math.PI * i) / 16);
      titikFlutter.push(new Vector3(p[0], p[1], p[2]));
    }
    const flutter = new TubeGeometry(
      new CatmullRomCurve3(titikFlutter, true),
      64,
      0.03,
      6,
      true,
    );
    return { avrt, flutter };
  }, []);

  useEffect(
    () => () => {
      tubeLoop.avrt.dispose();
      tubeLoop.flutter.dispose();
    },
    [tubeLoop],
  );

  // Cermin ke ref (lihat komentar di deklarasi ref): effect jalan sebelum
  // frame pertama, jadi useFrame selalu melihat nilai terbaru.
  useEffect(() => {
    kameraRef.current = camera;
    matBilikRef.current = matBilik;
    matNodeRef.current = matNode;
    matPembuluhRef.current = matPembuluh;
    matPahatanRef.current = matPahatan;
    matPahatanPembuluhRef.current = matPahatanPembuluh;
  }, [camera, matBilik, matNode, matPembuluh, matPahatan, matPahatanPembuluh]);

  // T-431: cermin jangkar + ukuran untuk penulis proyeksi di useFrame.
  useEffect(() => {
    jangkarLabelRef.current = jangkarLabel;
  }, [jangkarLabel]);
  useEffect(() => {
    ukuranRef.current = ukuranPanggung;
  }, [ukuranPanggung]);

  // eslint-disable-next-line react-hooks/immutability -- T-427: useFrame menulis balik posisi luncuran inersia ke putaran (ref milik induk) supaya seretan berikutnya mulai dari posisi yang terlihat; ref tidak dipakai untuk render.
  useFrame((_, delta) => {
    // T-433: frame pertama keluar — laporkan sekali, DI AWAL (render
    // frame ini mengikuti langsung; overlay hilang tepat saat piksel
    // pertama muncul). Di sini, bukan di akhir callback, supaya sinyal
    // tidak tergantung pada blok kerja frame di bawahnya.
    if (!sudahLaporFrame.current) {
      sudahLaporFrame.current = true;
      tFramePertamaRef.current = Date.now();
      onFramePertama?.();
    }
    // T-435: frame kedua = frame pertama selesai dipresentasikan
    // (loop maju; siklus frame 1 = biaya presentasi frame pertama —
    // diagnostik blank 1–2 menit: bila siklus ini 1–2 menit, stall-nya
    // di compile shader/upload frame pertama, bukan di unduh/parse).
    jumlahFrameRef.current += 1;
    if (jumlahFrameRef.current === 2 && !sudahLaporFrameKedua.current) {
      sudahLaporFrameKedua.current = true;
      console.log(
        `[simulasi-3d] frame pertama terpresentasi (siklus frame 1: ${Date.now() - tFramePertamaRef.current}ms)`,
      );
    }
    const tMs = getTime() * 1000;
    // T-414: posisi impuls dihitung sekali — dipakai lookAt + ketiga bola.
    const pImpuls = posisiImpuls(schedule, tMs);
    const grup = grupRef.current;
    const kamera = kameraRef.current;
    if (grup) {
      // T-427: putar halus + inersia. Target (putaran.current) ditulis
      // PanResponder; grup mengejarnya dengan lerp eksponensial, dan
      // saat lepas meluncur mengikuti kecepatan sisa yang diredam.
      // Lompatan besar (reset kamera) langsung dijepret tanpa luncuran;
      // reduceMotion ⇒ tanpa lerp/inersia (langsung ke target).
      const dtMs = Math.min(100, delta * 1000);
      const target = putaran.current;
      const terakhir = targetTerakhirRef.current;
      const lompat =
        Math.abs(target.y - terakhir.y) > 0.5 ||
        Math.abs(target.x - terakhir.x) > 0.5;
      if (lompat) {
        putaranHalusRef.current = { x: target.x, y: target.y };
        kecPutarRef.current = { x: 0, y: 0 };
      } else if (menyeret.current) {
        // Seretan aktif: catat kecepatan dari gerak target antar frame.
        if (dtMs > 0) {
          kecPutarRef.current = {
            x: (target.x - terakhir.x) / dtMs,
            y: (target.y - terakhir.y) / dtMs,
          };
        }
      } else if (kecPutarRef.current.x !== 0 || kecPutarRef.current.y !== 0) {
        // Lepas: meluncur mengikuti kecepatan sisa — tulis balik ke
        // target supaya reset/zoom membaca posisi luncuran yang benar.
        const cx = inersiaLangkah(target.x, kecPutarRef.current.x, dtMs, PUTAR_X_BATAS);
        const cy = inersiaLangkah(target.y, kecPutarRef.current.y, dtMs, PUTAR_Y_BATAS);
        kecPutarRef.current = { x: cx.kec, y: cy.kec };
        /* eslint-disable react-hooks/immutability -- T-427: tulis balik posisi luncuran ke target (ref milik induk); lihat komentar di useFrame. */
        target.x = cx.target;
        target.y = cy.target;
        /* eslint-enable react-hooks/immutability */
      }
      targetTerakhirRef.current = { x: target.x, y: target.y };
      if (reduceMotion) {
        putaranHalusRef.current = { x: target.x, y: target.y };
        kecPutarRef.current = { x: 0, y: 0 };
      } else {
        putaranHalusRef.current = {
          x: halusLangkah(
            putaranHalusRef.current.x,
            target.x,
            dtMs,
            KEKAKUAN_PUTAR_PER_DETIK,
          ),
          y: halusLangkah(
            putaranHalusRef.current.y,
            target.y,
            dtMs,
            KEKAKUAN_PUTAR_PER_DETIK,
          ),
        };
      }
      grup.rotation.y = putaranHalusRef.current.y;
      grup.rotation.x = putaranHalusRef.current.x;
      if (kamera) {
        if (ikutiImpuls) {
          // T-420: ikuti-impuls ala mockup (btnFollow) — mulai: snapshot
          // kamera + detak kini; tiap frame: lerp 0,10 ke impuls dunia +
          // offset (0,55; 0,35; 2,1), lookAt impuls; berakhir setelah
          // satu detak RR penuh ATAU 7 detik → pulihkan kamera.
          if (!ikutiRef.current) {
            const detak = detakKini(schedule, tMs);
            ikutiRef.current = {
              kameraAwal: [kamera.position.x, kamera.position.y, kamera.position.z],
              beatStartMs: detak.mulaiMs,
              beatRRMs: detak.rrMs,
              t0Ms: Date.now(),
            };
          }
          const f = ikutiRef.current;
          if (pImpuls) {
            // T-414: jalur kini di dalam grup putar — lookAt memakai titik
            // dunia (rotasi + offset grup), bukan koordinat E.3 mentah.
            const dunia = posisiDunia(
              [pImpuls.x, pImpuls.y, pImpuls.z],
              putaran.current.x,
              putaran.current.y,
            );
            const baru = posisiKameraIkuti(dunia, [
              kamera.position.x,
              kamera.position.y,
              kamera.position.z,
            ]);
            kamera.position.set(baru[0], baru[1], baru[2]);
            kamera.lookAt(dunia[0], dunia[1], dunia[2]);
          }
          if (f && ikutiSelesai(tMs, f.beatStartMs, f.beatRRMs, f.t0Ms, Date.now())) {
            kamera.position.set(f.kameraAwal[0], f.kameraAwal[1], f.kameraAwal[2]);
            ikutiRef.current = null;
            onAkhiriIkuti?.();
          }
        } else {
          // Ikuti dimatikan dari luar (zoom/reset/tombol) → pulihkan kamera.
          if (ikutiRef.current) {
            const f = ikutiRef.current;
            kamera.position.set(f.kameraAwal[0], f.kameraAwal[1], f.kameraAwal[2]);
            ikutiRef.current = null;
          }
          kamera.position.z = putaran.current.z;
        }
      }
    }
    // T-420: ledakkan bagian (mockup btnExplode) — tiap bagian bergeser
    // sepanjang arah (pusat ternormalisasi − pusat jantung) × ledakCur ×
    // 0,55; ledakCur mendekati target dengan lerp 0,12 per frame.
    // Posisi mesh lokal (di dalam grup skala): offset dunia ÷ skala.
    // T-421: hanya GLB (mockup menyembunyikan explode bila Pahatan).
    ledakCurRef.current = langkahLedak(
      ledakCurRef.current,
      ledakkan && sumber === 'glb' ? 1 : 0,
    );
    const ledakCur = ledakCurRef.current;
    if (sumber === 'glb' && data) {
      meshLedakRef.current.forEach((mesh, id) => {
        const pusat = pusatBilik.get(id);
        if (!pusat) return;
        const off = offsetLedak(arahLedak(pusat), ledakCur);
        const s = data.jantung.skala;
        mesh.position.set(off[0] / s, off[1] / s, off[2] / s);
      });
    }
    // Impuls (E.5): bola emas mengikuti posisiImpuls; hilang di luar detak.
    // T-414: bola dalam (condGroup) + bola emas + halo (overlay) memakai
    // posisi yang sama.
    const impuls = impulsRef.current;
    if (impuls) {
      impuls.visible = pImpuls !== null;
      if (pImpuls) impuls.position.set(pImpuls.x, pImpuls.y, pImpuls.z);
    }
    const impulsEmas = impulsEmasRef.current;
    if (impulsEmas) {
      impulsEmas.visible = pImpuls !== null;
      if (pImpuls) impulsEmas.position.set(pImpuls.x, pImpuls.y, pImpuls.z);
    }
    // T-416: bola emas kedua (impBall2 mockup) — jalur sekunder.
    const impulsKedua = impulsKeduaRef.current;
    const pImpulsKedua = posisiImpulsKedua(schedule, tMs);
    if (impulsKedua) {
      impulsKedua.visible = pImpulsKedua !== null;
      if (pImpulsKedua)
        impulsKedua.position.set(pImpulsKedua.x, pImpulsKedua.y, pImpulsKedua.z);
    }
    const halo = haloRef.current;
    if (halo) {
      halo.visible = pImpuls !== null;
      if (pImpuls) halo.position.set(pImpuls.x, pImpuls.y, pImpuls.z);
      // T-416: halo berdenyut ala mockup (1+0,30*sin). Fungsi murni dari
      // tMs — diam saat jam diam (jeda/reduceMotion), jadi bukan animasi
      // tambahan di luar jam.
      if (pImpuls) halo.scale.setScalar(skalaHalo(tMs));
    }
    // T-428: jejak bola — antre posisi lokal tiap frame; hantu ke-i
    // memakai posisi i+1 frame lalu (di grup putar yang sama, jadi
    // ikut berputar; reset tiap ganti jalur ada di jejakPerbarui).
    jejakRef.current = jejakPerbarui(jejakRef.current, pImpuls);
    jejakMeshRef.current.forEach((mesh, i) => {
      if (!mesh) return;
      const lalu = jejakRef.current[i + 1];
      mesh.visible = lalu !== undefined;
      if (lalu) mesh.position.set(lalu.x, lalu.y, lalu.z);
    });
    // T-416: nodus berdenyut skala ala mockup (1,55 di jendela aktif,
    // else 1+0,18*sin). Fungsi murni dari tMs — diam saat jam diam.
    const skalaNode = skalaNodus(schedule, tMs);
    if (nodeSaRef.current) nodeSaRef.current.scale.setScalar(skalaNode.sa);
    if (nodeAvRef.current) nodeAvRef.current.scale.setScalar(skalaNode.av);
    // Penanda mode khusus (T-407): visible mengikuti jendela waktu.
    if (deltaRef.current)
      deltaRef.current.visible = jendelaDelta(schedule, tMs);
    if (ektopikRef.current)
      ektopikRef.current.visible = jendelaEktopik(schedule, tMs);
    if (blokRef.current)
      blokRef.current.visible = jendelaTerblokir(schedule, tMs);
    // Bilik menyala + node menyala (E.5); reduceMotion ⇒ diam di warna istirahat.
    if (!reduceMotion) {
      const aktif = bagianAktif(schedule, tMs);
      const node = nodeAktif(schedule, tMs);
      // T-421: material aktif mengikuti sumber (GLB vs Pahatan).
      const matBilikKini =
        sumber === 'pahatan' ? matPahatanRef.current : matBilikRef.current;
      if (matBilikKini) {
        for (const id of Object.keys(BAGIAN) as BagianJantung[]) {
          const menyala = id.startsWith('atrium')
            ? aktif.atrium
            : aktif.ventrikel;
          // T-421: tanpa data GLB, matBilik kosong — jaga undefined.
          const bahan = matBilikKini[id];
          if (bahan) {
            // T-427: kilau merapat ke target ×0,35/frame (mockup) —
            // sebelumnya nyala/mati biner sehingga detak terasa menjentak.
            const kini = kilauBilikRef.current[id] ?? 0;
            const baru = mendekat(kini, menyala ? 0.25 : 0, FAKTOR_KILAU);
            kilauBilikRef.current[id] = baru;
            bahan.emissiveIntensity = baru;
          }
        }
      }
      // T-414: pembuluh ikut berdenyut (ala mockup: emissive mengikuti detak).
      const matPembuluhKini =
        sumber === 'pahatan'
          ? matPahatanPembuluhRef.current
          : matPembuluhRef.current;
      if (matPembuluhKini) {
        const nyalaPembuluh = aktif.ventrikel ? 0.25 : 0;
        // T-427: kilau pembuluh merapat seperti bilik (mockup ×0,35).
        const kilauPembuluhBaru = mendekat(
          kilauPembuluhRef.current,
          nyalaPembuluh,
          FAKTOR_KILAU,
        );
        kilauPembuluhRef.current = kilauPembuluhBaru;
        matPembuluhKini.art.emissiveIntensity = kilauPembuluhBaru;
        matPembuluhKini.ven.emissiveIntensity = kilauPembuluhBaru;
        matPembuluhKini.cor.emissiveIntensity = kilauPembuluhBaru;
      }
      // Sorotan tur (T-410): nodus terkait tetap menyala.
      const targetSa = node.sa || sorotan === 'SA_FIRE' ? 1.0 : 0.1;
      const targetAv = node.av || sorotan === 'AV_ENTER' ? 1.0 : 0.1;
      const matNodeKini = matNodeRef.current;
      if (matNodeKini) {
        // T-427: kilau simpul merapat seperti bilik (mockup ×0,35).
        const kilauSimpulBaru = mendekat(
          kilauSimpulRef.current,
          Math.max(targetSa, targetAv),
          FAKTOR_KILAU,
        );
        kilauSimpulRef.current = kilauSimpulBaru;
        matNodeKini.emissiveIntensity = kilauSimpulBaru;
      }
    }
    // T-411: fps dijaga modul murni — delta demand saat jeda tidak lagi
    // menembak guard (akar masalah laporan Alvin 22:21 WIB).
    if (
      !sudahPanggilFps.current &&
      penjagaFps.current.perbarui(delta, berjalan) === 'rendah'
    ) {
      sudahPanggilFps.current = true;
      console.log('[simulasi-3d] fps rendah — alih ke 2D');
      onFpsRendah?.();
    }
    // T-431: tulis proyeksi label ke proyeksiRef (pembaca: LapisanLabel
    // lewat rAF). Arah pandang dibaca dari kamera itu sendiri (bukan
    // dari titik lookAt) — setelah ikuti-impuls selesai, orientasi
    // lookAt terakhir tetap di kamera. Versi naik hanya bila ada
    // perubahan > 0,5 px / sembunyi / redup / set label berubah —
    // saat diam, tidak ada setState di mana pun.
    const kameraKini = kameraRef.current;
    const jangkarKini = jangkarLabelRef.current;
    const ukuranKini = ukuranRef.current;
    if (kameraKini && jangkarKini.length > 0 && ukuranKini.lebar > 0) {
      const posisiKamera: Titik3 = [
        kameraKini.position.x,
        kameraKini.position.y,
        kameraKini.position.z,
      ];
      const majuV = new Vector3(0, 0, -1).applyQuaternion(
        kameraKini.quaternion,
      );
      const kameraProyeksi: KameraProyeksi = {
        posisi: posisiKamera,
        maju: [majuV.x, majuV.y, majuV.z],
      };
      const halus = putaranHalusRef.current;
      const pusat = pusatLayar(
        halus.x,
        halus.y,
        kameraProyeksi,
        ukuranKini.lebar,
        ukuranKini.tinggi,
      );
      const label: ProyeksiLabel[] = jangkarKini.map((j) => {
        const p = proyeksikan(
          j.jangkar,
          halus.x,
          halus.y,
          kameraProyeksi,
          ukuranKini.lebar,
          ukuranKini.tinggi,
        );
        const f = j.jalur
          ? { sembunyi: false, redup: false }
          : menghadap(j.jangkar, halus.x, halus.y, posisiKamera);
        return {
          id: j.id,
          ax: p.ax,
          ay: p.ay,
          sembunyi: p.diBelakang || f.sembunyi,
          redup: f.redup,
        };
      });
      const terakhir = proyeksiRef.current;
      let berubah = !terakhir || terakhir.label.length !== label.length;
      if (!berubah && terakhir) {
        berubah =
          Math.abs(terakhir.pusat.x - pusat.x) > 0.5 ||
          Math.abs(terakhir.pusat.y - pusat.y) > 0.5 ||
          label.some((l, i) => {
            const t = terakhir.label[i];
            return (
              !t ||
              t.id !== l.id ||
              Math.abs(t.ax - l.ax) > 0.5 ||
              Math.abs(t.ay - l.ay) > 0.5 ||
              t.sembunyi !== l.sembunyi ||
              t.redup !== l.redup
            );
          });
      }
      if (berubah) {
        proyeksiRef.current = {
          versi: (terakhir?.versi ?? 0) + 1,
          pusat,
          label,
        };
      }
    }
  });

  const impulsAwal = posisiImpuls(schedule, getTime() * 1000);
  // T-416: posisi awal bola kedua (dipakai visible/position awal mesh).
  const impulsKeduaAwal = posisiImpulsKedua(schedule, getTime() * 1000);
  // Nilai awal penanda mode khusus (T-407): dari getTime() saat render;
  // useFrame memperbarui `visible` tiap frame sesudahnya.
  const tMsAwal = getTime() * 1000;
  const deltaAwal = jendelaDelta(schedule, tMsAwal);
  const ektopikAwal = jendelaEktopik(schedule, tMsAwal);
  const blokAwal = jendelaTerblokir(schedule, tMsAwal);
  const waveletAf = mode === 'af' ? posisiWaveletAf(schedule) : [];
  const kentJalur = JALUR.find((j) => j.id === 'accessory_kent');
  const kentMasuk: Titik3 = kentJalur
    ? kentJalur.titik[kentJalur.titik.length - 1]
    : FOKUS_EKTOPIK;
  // T-421: bungkus useMemo sendiri — `?? []` polos membuat identitas
  // array baru tiap render dan memicu warning exhaustive-deps di
  // useMemo pusatDipilih (lint harus 0 warning).
  const meshJantung = useMemo(() => jantung?.mesh ?? [], [jantung]);
  const meshPembuluh = useMemo(() => pembuluh?.mesh ?? [], [pembuluh]);
  // T-411: penanda emas bagian terpilih (ala selMarker mockup) — pusat mesh
  // yang diketuk (nama mesh persis untuk pembuluh, id klasifikasi untuk
  // bilik/katup/septum/papilaris). Tanpa pilihan → null (tidak dirender).
  // T-414: pusat mentah GLB dinormalisasi (pusat - jantung.pusat) * skala —
  // penanda dirender di dalam grup putar (frame ternormalisasi + offset 0.3).
  // T-421: Pahatan memakai pusatPahatan (E.2 + LABEL_PAHATAN).
  const pusatDipilih: Titik3 | null = useMemo(() => {
    if (!bagianDipilih) return null;
    if (sumber === 'pahatan') return pusatPahatan(bagianDipilih);
    if (!data) return null;
    const semua = [...meshJantung, ...meshPembuluh];
    const ketemu = semua.find(
      (m) =>
        m.nama === bagianDipilih ||
        (klasifikasiMesh(m.nama).jenis !== 'lain' &&
          klasifikasiMesh(m.nama).id === bagianDipilih),
    );
    if (!ketemu) return null;
    const c = data.jantung.pusat;
    const s = data.jantung.skala;
    return [
      (ketemu.pusat[0] - c[0]) * s,
      (ketemu.pusat[1] - c[1]) * s,
      (ketemu.pusat[2] - c[2]) * s,
    ];
  }, [bagianDipilih, meshJantung, meshPembuluh, data, sumber]);

  return (
    <>
      {/* T-431: cahaya ala mockup PERSIS (index.html 1336-1339) —
          ambient 0xffe9e2 0.5 + key 1.15 di (2.5, 3, 4). App sebelumnya
          ambient putih 0.7 + key 0.9 di (2, 3, 4) — ambient yang
          terlalu terang mengangkat merah gelap GLB menjadi pink pucat
          (laporan Alvin 26 Nov 13:32 WIB). Fill + rim sudah persis
          sejak T-426 (tidak diubah). */}
      <ambientLight
        testID="cahaya-sekitar"
        intensity={0.5}
        color={warnaSimulasi.cahayaSekitar}
      />
      <directionalLight
        testID="cahaya-utama"
        position={[2.5, 3, 4]}
        intensity={1.15}
      />
      {/* T-426: fill + rim ala mockup (key/fill/rim) — tanpa keduanya,
          sisi jauh dari key light hanya kena ambient dan jantung merah
          gelap nyaris tak terbaca di panggung gelap (laporan Alvin
          26 Nov 11:38 WIB: cuma label + jalur emas yang kelihatan). */}
      <directionalLight
        testID="cahaya-isi"
        position={[-3, 0.5, 2.5]}
        intensity={0.35}
        color={warnaSimulasi.cahayaIsi}
      />
      <directionalLight
        testID="cahaya-tepi"
        position={[-1.5, 2.5, -3.5]}
        intensity={0.6}
        color={warnaSimulasi.cahayaTepi}
      />
      {/* T-431: bidang latar gradasi panggung (mockup `.heart-stage`) —
          12×12 di z −2.5 menutupi pandangan sampai zoom terjauh (z 12);
          di luar grup putar (tidak ikut putar/ledak); MeshBasicMaterial
          tidak kena cahaya. `<color>` latar tetap sebagai cadangan. */}
      <mesh testID="latar-gradasi" position={[0, 0.3, -2.5]}>
        <planeGeometry args={[12, 12]} />
        <meshBasicMaterial map={teksturGradasi} />
      </mesh>
      {/* T-414: grup putar (rotasi + offset y 0.3, TANPA skala) — jalur +
          penanda di dalamnya supaya ikut putar dan sejajar jantung. */}
      <group
        ref={grupRef}
        rotation={[0, PUTAR_Y_AWAL, 0]}
        position={[0, 0.3, 0]}
      >
        {/* Skala normalisasi hanya untuk mesh GLB mentah. */}
        {sumber === 'glb' && jantung ? (
          <group scale={jantung.skala}>
            <group
              position={[-jantung.pusat[0], -jantung.pusat[1], -jantung.pusat[2]]}
            >
            {meshJantung.map((m) => {
              const k = klasifikasiMesh(m.nama);
              if (k.jenis === 'lain') {
                return (
                  <mesh
                    key={m.nama}
                    geometry={m.geometri as never}
                    material={m.material as never}
                  />
                );
              }
              if (k.jenis === 'bilik') {
                return (
                  <mesh
                    key={m.nama}
                    testID={`mesh-${k.id}`}
                    geometry={m.geometri as never}
                    material={matBilik[k.id as BagianJantung] as never}
                    ref={(mesh) => {
                      if (mesh) meshLedakRef.current.set(k.id, mesh);
                    }}
                    onClick={() => onPilihBagian?.(k.id)}
                  />
                );
              }
              if (!potongan) return null;
              // testID katup memakai tanda hubung (konvensi testID UI),
              // sedangkan id bagian tetap katup_mitral (ala mockup).
              const testID =
                k.jenis === 'katup'
                  ? k.id.replace('katup_', 'katup-')
                  : k.jenis === 'septum'
                    ? 'septum'
                    : `otot-papilaris-${m.nama}`;
              return (
                <mesh
                  key={m.nama}
                  testID={testID}
                  geometry={m.geometri as never}
                  material={matDalam as never}
                  ref={(mesh) => {
                    if (mesh) meshLedakRef.current.set(k.id, mesh);
                  }}
                  onClick={() => onPilihBagian?.(k.id)}
                />
              );
            })}
            {tampilkanPembuluh &&
              meshPembuluh.map((m) => {
                const kelompok = kelompokPembuluh(m.nama);
                if (!kelompok) {
                  return (
                    <mesh
                      key={m.nama}
                      geometry={m.geometri as never}
                      material={m.material as never}
                    />
                  );
                }
                return (
                  <mesh
                    key={m.nama}
                    testID={`mesh-pembuluh-${m.nama}`}
                    geometry={m.geometri as never}
                    material={matPembuluh[kelompok] as never}
                    onClick={() => onPilihBagian?.(m.nama)}
                  />
                );
              })}
          </group>
          </group>
        ) : null}
        {/* T-421: Pahatan prosedural (E.2) — bola per ruang + tube per
            pembuluh, langsung di frame E.3 (tanpa normalisasi GLB). */}
        {sumber === 'pahatan' ? (
          <>
            {geometriPahatan.bola.map(({ id, geometri }) => {
              const g = BAGIAN[id];
              return (
                <mesh
                  key={id}
                  testID={`mesh-pahatan-${id}`}
                  geometry={geometri as never}
                  material={matPahatan[id] as never}
                  position={g.posisi as never}
                  scale={g.skala as never}
                  rotation={[0, 0, g.rotZ] as never}
                  onClick={() => onPilihBagian?.(id)}
                />
              );
            })}
            {tampilkanPembuluh &&
              geometriPahatan.tabung.map(({ id, geometri }) => {
                const kelompok =
                  id === 'vessel_vcs' || id === 'vessel_vci' ? 'ven' : 'art';
                return (
                  <mesh
                    key={id}
                    testID={`mesh-pahatan-${id}`}
                    geometry={geometri as never}
                    material={matPahatanPembuluh[kelompok] as never}
                    onClick={() => onPilihBagian?.(id)}
                  />
                );
              })}
          </>
        ) : null}
        {tampilJalurNyata && (
          <group>
            {tubeJalur
              .filter((t) => (t.kent ? tampilKent : true))
              .map((t, i) => (
                <mesh
                  key={`${t.id}-${i}`}
                  testID={`jalur-${t.id}`}
                  geometry={t.geometri as never}
                  material={(t.kent ? matKent : matJalur) as never}
                />
              ))}
            <mesh
              ref={nodeSaRef}
              testID="node-sa"
              position={NODE_SA as never}
              material={matNode as never}
            >
              <sphereGeometry args={[0.07, 16, 12]} />
            </mesh>
            <mesh
              ref={nodeAvRef}
              testID="node-av"
              position={NODE_AV as never}
              material={matNode as never}
            >
              <sphereGeometry args={[0.07, 16, 12]} />
            </mesh>
            <mesh
              ref={impulsRef}
              testID="impuls-3d"
              position={
                impulsAwal
                  ? [impulsAwal.x, impulsAwal.y, impulsAwal.z]
                  : [0, 0, 0]
              }
              visible={impulsAwal !== null}
              material={matImpuls as never}
            >
              <sphereGeometry args={[JARI_BOLA_IMPULS_DALAM, 16, 12]} />
            </mesh>
            {/* Visual mode khusus (T-407, §12.5/E.5). */}
            {mode === 'avrt' && (
              <mesh
                testID="loop-avrt"
                geometry={tubeLoop.avrt as never}
                material={matJalur as never}
              />
            )}
            {mode === 'flutter' && (
              <mesh
                testID="loop-flutter"
                geometry={tubeLoop.flutter as never}
                material={matJalur as never}
              />
            )}
            {waveletAf.map((p, i) => (
              <mesh
                key={`wavelet-${i}`}
                testID="fib-wavelet"
                position={p as never}
                material={matImpuls as never}
              >
                <sphereGeometry args={[0.04, 12, 8]} />
              </mesh>
            ))}
            {mode === 'wpw' && (
              <mesh
                ref={deltaRef}
                testID="ventricle_l-delta"
                position={kentMasuk as never}
                visible={deltaAwal}
                material={matKent as never}
              >
                <sphereGeometry args={[0.09, 16, 12]} />
              </mesh>
            )}
            {(mode === 'pvc' || mode === 'vt') && (
              <mesh
                ref={ektopikRef}
                testID="fokus-ektopik"
                position={FOKUS_EKTOPIK as never}
                visible={ektopikAwal}
                material={matEktopik as never}
              >
                <sphereGeometry args={[0.07, 16, 12]} />
              </mesh>
            )}
            {mode === 'blok' && (
              <mesh
                ref={blokRef}
                testID="impuls-terblokir"
                position={NODE_AV as never}
                visible={blokAwal}
                material={matBlok as never}
              >
                <sphereGeometry args={[0.06, 16, 12]} />
              </mesh>
            )}
          </group>
        )}
        {/* T-414: overlay emas (pathwayGroup mockup) — selalu terlihat saat
          Jalur Listrik ON, di semua mode. Penanda bagian terpilih pindah
          ke sini supaya tampil juga di mode Realistis. */}
        {tampilkanJalur && (
          <group>
            {tubeJalur
              .filter((t) => (t.kent ? tampilKent : true))
              .map((t, i) => (
                <mesh
                  key={`emas-${t.id}-${i}`}
                  testID={`jalur-emas-${t.id}`}
                  geometry={t.geometri as never}
                  material={matEmas as never}
                  renderOrder={998}
                />
              ))}
            <mesh
              testID="simpul-emas-sa"
              position={NODE_SA as never}
              material={matSimpulEmas as never}
              renderOrder={1000}
            >
              <sphereGeometry args={[0.085, 18, 14]} />
            </mesh>
            <mesh
              testID="simpul-emas-av"
              position={NODE_AV as never}
              material={matSimpulEmas as never}
              renderOrder={1000}
            >
              <sphereGeometry args={[0.085, 18, 14]} />
            </mesh>
            <mesh
              ref={impulsEmasRef}
              testID="impuls-emas-3d"
              position={
                impulsAwal
                  ? [impulsAwal.x, impulsAwal.y, impulsAwal.z]
                  : [0, 0, 0]
              }
              visible={impulsAwal !== null}
              material={matImpulsEmas as never}
              renderOrder={1001}
            >
              <sphereGeometry args={[JARI_BOLA_IMPULS, 16, 12]} />
            </mesh>
            {/* T-416: bola emas kedua (impBall2 mockup) — jalur sekunder
            yang berjalan bersamaan dengan bola utama. */}
            <mesh
              ref={impulsKeduaRef}
              testID="impuls-emas-kedua-3d"
              position={
                impulsKeduaAwal
                  ? [impulsKeduaAwal.x, impulsKeduaAwal.y, impulsKeduaAwal.z]
                  : [0, 0, 0]
              }
              visible={impulsKeduaAwal !== null}
              material={matImpulsEmas as never}
              renderOrder={1001}
            >
              <sphereGeometry args={[JARI_BOLA_IMPULS, 16, 12]} />
            </mesh>
            <mesh
              ref={haloRef}
              testID="halo-impuls-3d"
              position={
                impulsAwal
                  ? [impulsAwal.x, impulsAwal.y, impulsAwal.z]
                  : [0, 0, 0]
              }
              visible={impulsAwal !== null}
              material={matHalo as never}
              renderOrder={1000}
            >
              <sphereGeometry args={[JARI_HALO_IMPULS, 16, 12]} />
            </mesh>
            {/* T-428: jejak bola utama — 6 hantu emas memudar di belakang bola. */}
            {JEJAK_IMPULS.map((j, i) => (
              <mesh
                key={`jejak-${i}`}
                ref={(m) => {
                  jejakMeshRef.current[i] = m;
                }}
                testID={`jejak-impuls-${i}`}
                visible={false}
                material={matJejak[i] as never}
                renderOrder={999}
              >
                <sphereGeometry args={[j.jari, 12, 10]} />
              </mesh>
            ))}
            {/* Penanda emas bagian terpilih (T-411, ala selMarker mockup). */}
            {pusatDipilih ? (
              <mesh
                testID="bagian-dipilih"
                position={pusatDipilih as never}
                material={matImpuls as never}
              >
                <sphereGeometry args={[0.09, 16, 12]} />
              </mesh>
            ) : null}
          </group>
        )}
      </group>
    </>
  );
}

// T-431: lapisan label (chip + garis penunjuk) — SATU-SATUNYA yang
// re-render saat label bergerak. Baca proyeksiRef lewat rAF (pola
// mockup: frame() tiap rAF); bila versi proyeksi berubah, jalankan
// tataLabel dari jangkar proyeksi → setState. Canvas tidak tersentuh
// (putaran tetap halus). Sebelum proyeksi pertama, pakai tata letak
// statis (labelPersen) supaya first paint ada label — di Jest (Canvas
// di-mock, useFrame tidak jalan) tata letak statis inilah yang tampil.
// Daftar label / ukuran berubah dideteksi lewat kunci isi di tick yang
// sama (bukan setState di effect — dilarang react-hooks).
export function LapisanLabel({
  masuk,
  proyeksiRef,
  ukuran,
  onPilihBagian,
  bagianDipilih,
}: {
  masuk: DefinisiLabel[];
  proyeksiRef: React.MutableRefObject<ProyeksiPanggung | null>;
  ukuran: { lebar: number; tinggi: number };
  onPilihBagian?: (id: string) => void;
  bagianDipilih?: string | null;
}) {
  const [tata, setTata] = useState<LabelTata[]>(() =>
    tataLabel(masuk, ukuran.lebar, ukuran.tinggi),
  );
  const versiRef = useRef(0);
  const masukRef = useRef(masuk);
  const ukuranRef = useRef(ukuran);
  const kunciRef = useRef('');
  // T-435: log label statis sekali per mount (lihat tick di bawah).
  const sudahLaporStatis = useRef(false);

  useEffect(() => {
    masukRef.current = masuk;
  }, [masuk]);
  useEffect(() => {
    ukuranRef.current = ukuran;
  }, [ukuran]);

  useEffect(() => {
    let raf = 0;
    let hidup = true;
    const tick = () => {
      if (!hidup) return;
      const daftar = masukRef.current;
      const uk = ukuranRef.current;
      // Daftar label / ukuran berubah → tata statis baru (base).
      const kunci = `${daftar.map((m) => m.id).join(',')}|${uk.lebar}x${uk.tinggi}`;
      if (kunci !== kunciRef.current) {
        kunciRef.current = kunci;
        versiRef.current = -1;
        setTata(tataLabel(daftar, uk.lebar, uk.tinggi));
      }
      const p = proyeksiRef.current;
      // T-435: label statis (first paint) sementara frame GL belum jalan —
      // diagnostik blank 1–2 menit (laporan Alvin 2 Des 09:04: label
      // muncul, GLB tidak). Sekali per mount: bila log ini muncul lalu
      // "frame pertama" baru muncul 1–2 menit kemudian, terbukti label
      // saat blank = first paint statis + belum ada frame GL.
      if (!p && !sudahLaporStatis.current && daftar.length > 0) {
        sudahLaporStatis.current = true;
        console.log(
          '[simulasi-3d] label statis — proyeksiRef null (frame GL belum jalan)',
        );
      }
      if (p && p.versi !== versiRef.current) {
        versiRef.current = p.versi;
        const dariProyeksi: LabelTataMasuk[] = daftar.map((m) => {
          const q = p.label.find((l) => l.id === m.id);
          return q
            ? { ...m, ax: q.ax, ay: q.ay, sembunyi: q.sembunyi, redup: q.redup }
            : m;
        });
        setTata(tataLabel(dariProyeksi, uk.lebar, uk.tinggi, p.pusat));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      hidup = false;
      cancelAnimationFrame(raf);
    };
  }, [proyeksiRef]);

  return (
    <>
      {/* T-427: garis penunjuk (mockup leaderSvg) — di bawah chip,
          hanya untuk label yang tergeser > 22 px dari jangkarnya. */}
      <Svg
        testID="garis-penunjuk"
        width={ukuran.lebar}
        height={ukuran.tinggi}
        style={{ position: 'absolute', left: 0, top: 0 }}
        pointerEvents="none"
      >
        {tata
          .filter((c) => c.garis)
          .map((c) => (
            <G key={`garis-${c.id}`} testID={`garis-${c.id}`}>
              <Line
                x1={c.ax}
                y1={c.ay}
                x2={c.lx}
                y2={c.ly}
                stroke={WARNA_LABEL_CHIP.penunjuk}
                strokeWidth={1}
              />
              <Circle
                cx={c.ax}
                cy={c.ay}
                r={3}
                fill={warnaSimulasi.jalurAktif}
                stroke={WARNA_LABEL_CHIP.latar}
                strokeWidth={1}
              />
            </G>
          ))}
      </Svg>
      {/* T-427: satu render chip untuk semua label — posisi px dari
          tataLabel (anti-tabrakan + luar zona zoom). Awalan testID
          dipertahankan per asal label (bagian/pahatan/jalur). */}
      {tata.map((c) => {
        const dipilih = bagianDipilih === c.id;
        const awalan =
          c.jenis === 'bagian'
            ? 'label'
            : c.jenis === 'pahatan'
              ? 'label-pahatan'
              : 'label-jalur';
        return (
          <Pressable
            key={c.id}
            testID={`${awalan}-${c.id}`}
            accessibilityLabel={c.teks}
            accessibilityRole="button"
            // T-430: hitSlop 12 — chip visual cuma ~24dp (T-431), di bawah
            // target minimal 48dp (DoD); area ketuk jadi ~48dp tanpa
            // mengubah tampilan. Tanpa ini, ketukan yang meleset
            // sedikit dari chip kecil tidak ter-register di HP.
            hitSlop={12}
            onPress={() => onPilihBagian?.(c.id)}
            style={{
              position: 'absolute',
              left: c.lx - c.w / 2,
              top: c.ly - c.h / 2,
              opacity: c.opacity,
              // T-414: chip gelap (ala .hlabel mockup); T-411: label
              // bagian terpilih berbingkai emas (border 2).
              backgroundColor: WARNA_LABEL_CHIP.latar,
              borderWidth: dipilih ? 2 : 1,
              borderColor: dipilih
                ? warnaSimulasi.impulse
                : WARNA_LABEL_CHIP.garis,
              borderRadius: 999,
              paddingHorizontal: 10,
              // T-431: paddingVertical 4 (chip 24 px — TINGGI_CHIP)
              // supaya 11 label muat di sapuan vertikal panggung 320 px.
              paddingVertical: 4,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <View
              testID={`${awalan}-dot-${c.id}`}
              style={{
                width: 6,
                height: 6,
                borderRadius: 3,
                backgroundColor: warnaSimulasi.nodeGlow,
              }}
            />
            <Text
              numberOfLines={1}
              style={{
                color: WARNA_LABEL_CHIP.teks,
                fontSize: 10.5,
                fontWeight: '600',
              }}
            >
              {c.teks}
            </Text>
          </Pressable>
        );
      })}
    </>
  );
}

export function HeartView3D({
  schedule,
  getTime,
  mode,
  tampilkanLabel,
  tembusPandang,
  onFpsRendah,
  onPilihBagian,
  tampilkanPembuluh = true,
  potongan = false,
  ikutiImpuls = false,
  tampilkanJalur = true,
  sorotan,
  berjalan = true,
  resetSignal,
  bagianDipilih,
  onAkhiriIkuti,
  ledakkan,
  sumber = 'glb',
  onGlbGagal,
}: HeartView3DProps) {
  const { data, gagal, progres = 0, fase = 'jantung' } = useMuatGlb();
  // T-414: warna tema untuk panggung gelap (TokenWarna.panggung).
  const warna = useTema();
  // T-421: GLB gagal → beritahu pemutar sekali (tombol GLB nonaktif +
  // status cadangan); panggung tetap menampilkan Pahatan (bukan 2D).
  const sudahPanggilGlbGagal = useRef(false);
  useEffect(() => {
    if (gagal && !sudahPanggilGlbGagal.current) {
      sudahPanggilGlbGagal.current = true;
      onGlbGagal?.();
    }
  }, [gagal, onGlbGagal]);
  // T-421: sumber efektif — GLB gagal selalu jatuh ke Pahatan.
  const sumberEfektif: SumberJantung = sumber === 'pahatan' || gagal ? 'pahatan' : 'glb';
  // T-425: chip label Jalur Kent (LABEL_JALUR dinamis) — hanya di mode
  // WPW/SVT; jangkarnya ujung masuk Kent ke ventrikel (titik terakhir
  // accessory_kent; fallback FOKUS_EKTOPIK bila jalur tak ditemukan).
  const tampilKent = mode === 'wpw' || mode === 'avrt';
  const kentJalur = JALUR.find((j) => j.id === 'accessory_kent');
  const kentMasuk: Titik3 = kentJalur
    ? kentJalur.titik[kentJalur.titik.length - 1]
    : FOKUS_EKTOPIK;
  const putaran = useRef<Putaran>({
    y: PUTAR_Y_AWAL,
    x: 0,
    z: KAMERA_RUMAH[2],
  });
  // T-427: sedang diseret (PanResponder) — dibaca useFrame Adegan3D
  // untuk membedakan seretan aktif dari luncuran inersia.
  const menyeretRef = useRef(false);
  // T-427: ukuran panggung terukur (default: layar 360 − padding 16×2,
  // tinggi 320) — dipakai tata letak label + garis penunjuk.
  const [ukuranPanggung, setUkuranPanggung] = useState({
    lebar: 328,
    tinggi: 320,
  });
  // T-431: ref tulis proyeksi (Adegan3D → LapisanLabel) — hook HARUS di
  // sini (sebelum early return memuat); isinya ditulis useFrame.
  const proyeksiRef = useRef<ProyeksiPanggung | null>(null);
  // T-433: waktu mount (acuan log tahap) + frame pertama Canvas keluar.
  // Lazy-init useState (bukan useRef(Date.now()) — lint melarang fungsi
  // impure saat render).
  const [mulaiMuat] = useState(() => Date.now());
  const [siap, setSiap] = useState(false);
  const laporSiap = (): void => {
    console.log(`[simulasi-3d] frame pertama ${Date.now() - mulaiMuat}ms`);
    setSiap(true);
  };
  // T-411: jarak cubit terakhir (null = belum ada cubit aktif).
  const jarakCubitTerakhir = useRef<number | null>(null);
  // T-415: dx/dy move sebelumnya — rotasi memakai DELTA inkremental
  // (mockup: e.clientX - px), bukan g.dx/g.dy kumulatif yang menembak
  // batas dalam satu seretan. Diperbarui juga saat cubit supaya transisi
  // cubit→seret tidak meloncat.
  const seretTerakhir = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });

  // T-406: sinyal reset kamera dari pemutar (luar) — kembali ke posisi awal.
  useEffect(() => {
    if (resetSignal === undefined) return;
    putaran.current = { y: PUTAR_Y_AWAL, x: 0, z: KAMERA_RUMAH[2] };
  }, [resetSignal]);

  // T-415: zoom absolut + jepit (mockup setZoom) — menggantikan aturZoom
  // aditif. Dipakai tombol zoom; cubit memakai zoomRasio langsung.
  const setZoom = (zBaru: number): void => {
    putaran.current.z = jepitZoom(zBaru);
  };

  // PanResponder dibuat sekali via lazy-init useState (bukan useMemo/ref):
  // handler-nya harus terpasang saat render, dan callback gestur hanya
  // membaca putaran.current saat event terjadi (bukan saat render).
  // eslint-disable-next-line react-hooks/refs -- PanResponder.create hanya menyimpan callback gestur; putaran.current dibaca saat gestur, bukan saat render
  const [panResponder] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      // T-427: ambang 12 px (mockup: ketuk = gerak < 12 px) — ambang 5 px
      // lama mencuri ketuk yang jarinya sedikit bergeser, sehingga label
      // terasa tidak bisa dipencet (laporan Alvin 26 Nov 12:34 WIB).
      onMoveShouldSetPanResponder: (_, g) =>
        mulaSeret(g.dx, g.dy, g.numberActiveTouches),
      onPanResponderGrant: () => {
        menyeretRef.current = true;
        seretTerakhir.current = { dx: 0, dy: 0 };
      },
      onPanResponderMove: (evt, g) => {
        if (g.numberActiveTouches === 2) {
          // T-411/T-415: cubit zoom rasio (mockup: z * pinchDist/d) —
          // jarak antar dua sentuhan dari nativeEvent (gestureState tidak
          // menyediakannya).
          const sentuhan = evt.nativeEvent.touches;
          if (sentuhan.length === 2) {
            const jarak = jarakCubit(
              { x: sentuhan[0].locationX, y: sentuhan[0].locationY },
              { x: sentuhan[1].locationX, y: sentuhan[1].locationY },
            );
            putaran.current.z = zoomRasio(
              putaran.current.z,
              jarakCubitTerakhir.current,
              jarak,
            );
            jarakCubitTerakhir.current = jarak;
          }
          // T-415: jangkar seret di posisi cubit berakhir supaya transisi
          // cubit→seret tidak meloncat oleh g.dx kumulatif.
          seretTerakhir.current = { dx: g.dx, dy: g.dy };
          return;
        }
        // T-415: rotasi delta INKREMENTAL (mockup: e.clientX - px) —
        // g.dx/g.dy kumulatif menembak batas dalam satu seretan.
        const ddx = g.dx - seretTerakhir.current.dx;
        const ddy = g.dy - seretTerakhir.current.dy;
        seretTerakhir.current = { dx: g.dx, dy: g.dy };
        const baru = putarBaru(putaran.current, ddx, ddy);
        putaran.current.y = baru.y;
        putaran.current.x = baru.x;
      },
      onPanResponderRelease: () => {
        menyeretRef.current = false;
        jarakCubitTerakhir.current = null;
        seretTerakhir.current = { dx: 0, dy: 0 };
      },
      onPanResponderTerminate: () => {
        menyeretRef.current = false;
        jarakCubitTerakhir.current = null;
        seretTerakhir.current = { dx: 0, dy: 0 };
      },
    }),
  );

  // Label overlay: posisi persentase dari titik ternormalisasi (angka,
  // bukan string — dipakai tataLabel untuk hitung px + garis penunjuk).
  // T-414: dipisah supaya label jalur (PATH_LABELS mockup) bisa memakai
  // pemetaan yang sama tanpa melalui pusat mesh GLB.
  const labelPersen = (x: number, y: number): { x: number; y: number } => ({
    x: Math.max(4, Math.min(96, ((x + 1.8) / 3.6) * 100)),
    y: Math.max(4, Math.min(96, ((2.2 - y) / 4) * 100)),
  });

  // T-431: jangkar 3D ternormalisasi (frame E.3, TANPA +0,3) — dipakai
  // proyeksiLabel; labelAnchor (persentase first paint) memakai ini
  // + labelPersen(x, y + 0,3) seperti sebelumnya.
  const labelAnchorTitik = (pusat: Titik3): Titik3 | null => {
    if (!data) return null;
    const { skala, pusat: c } = data.jantung;
    return [
      (pusat[0] - c[0]) * skala,
      (pusat[1] - c[1]) * skala,
      (pusat[2] - c[2]) * skala,
    ];
  };

  const labelAnchor = (pusat: Titik3): { x: number; y: number } => {
    const t = labelAnchorTitik(pusat);
    if (!t) return { x: 50, y: 50 };
    return labelPersen(t[0], t[1] + 0.3);
  };

  // T-433: overlay loading TAHAN sampai frame pertama Canvas keluar
  // (bukan saat setData — dulu: unmount di setData, lalu layar hitam
  // selama konteks GL + compile shader + upload buffer; laporan Alvin
  // 2 Des 2026: 100% lalu blank 1–2 menit). Overlay jadi anak absolut
  // terakhir di root panggung; Canvas mount lebih awal (konteks GL
  // dibuat selama GLB masih diunduh). Teks tampil beda bila data sudah
  // ada (fase 'selesai') tapi frame belum keluar.
  const memuat = sumberEfektif === 'glb' && (data === null || !siap);
  // T-418: status memuat TERLIHAT — panggung gelap + spinner + teks
  // (mockup: overlay gelap + spinner + teks tebal + sub-teks).
  // T-421: Pahatan tidak menunggu GLB — langsung tampil.
  // T-423: persen BYTE NYATA + status per berkas (pola mockup line 1945:
  // 'Memuat model GLB… X% dari berkas lokal assets/heart.glb').
  const teksMuat =
    data !== null
      ? SIMULASI_MEMUAT_TAMPIL
      : fase === 'pembuluh'
        ? SIMULASI_MEMUAT_PEMBULUH.replace('{persen}', String(progres))
        : fase === 'parse'
          ? SIMULASI_MEMUAT_PARSE
          : SIMULASI_MEMUAT_JANTUNG.replace('{persen}', String(progres));
  const statusMuat =
    data !== null
      ? SIMULASI_MUAT_STATUS_TAMPIL
      : fase === 'pembuluh'
        ? SIMULASI_MUAT_STATUS_PEMBULUH
        : fase === 'parse'
          ? SIMULASI_MUAT_STATUS_PARSE
          : SIMULASI_MUAT_STATUS_JANTUNG;

  // T-421: label GLB hanya bila sumber GLB + data ada; label Pahatan
  // dari LABEL_PAHATAN per mode (mockup LABEL_SETS).
  const labelBagian =
    sumberEfektif === 'glb' && data
      ? data.jantung.mesh
          .map((m) => ({ mesh: m, k: klasifikasiMesh(m.nama) }))
          .filter(
            ({ k }) =>
              k.jenis === 'bilik' ||
              (potongan && (k.jenis === 'katup' || k.jenis === 'septum')),
          )
      : [];
  const modePahatan: 'realistis' | 'konduksi' | 'katup' = potongan
    ? 'katup'
    : tembusPandang
      ? 'konduksi'
      : 'realistis';
  const labelPahatan = sumberEfektif === 'pahatan' ? LABEL_PAHATAN[modePahatan] : [];

  // T-427: satu daftar label (bagian GLB + Pahatan + jalur + chip mode
  // khusus) — tataLabel menyebar + menjepit + memberi garis penunjuk
  // (port algoritma mockup). Id chip kebab; 'fokus-ektopik' dan
  // 'sirkuit-flutter' dipetakan di PEMETA_BAGIAN_APP, 'kent' langsung
  // kunci INFO_BAGIAN. T-431: tiap label membawa jangkar 3D (frame E.3)
  // supaya LapisanLabel bisa memproyeksikannya tiap frame.
  const labelMasuk: DefinisiLabel[] = [];
  if (tampilkanLabel) {
    for (const { mesh, k } of labelBagian) {
      const pos = labelAnchor(mesh.pusat);
      labelMasuk.push({
        id: k.id,
        teks: NAMA_BAGIAN_JANTUNG[k.id] ?? k.id,
        x: pos.x,
        y: pos.y,
        jalur: false,
        jenis: 'bagian',
        jangkar: labelAnchorTitik(mesh.pusat) ?? [0, 0, 0],
      });
    }
    // T-431: label pembuluh Aorta + Arteri pulmonal (mockup realistis,
    // 11 label) — hanya bila pembuluh tampil; jangkar = pusat mesh
    // (frame E.3 yang sama dengan jantung — pembuluh memakai
    // normalisasi jantung). Satu label per pembuluh.
    if (
      sumberEfektif === 'glb' &&
      data &&
      tampilkanPembuluh &&
      modePahatan === 'realistis'
    ) {
      for (const m of data.pembuluh.mesh) {
        const id = /ascending_aorta|aortic_arch/i.test(m.nama)
          ? 'aorta'
          : /pulmonary_trunk|pulmonary_artery/i.test(m.nama)
            ? 'arteri_pulmonal'
            : null;
        if (!id) continue;
        if (labelMasuk.some((l) => l.id === id)) continue;
        const pos = labelAnchor(m.pusat);
        labelMasuk.push({
          id,
          teks: NAMA_BAGIAN_JANTUNG[id] ?? id,
          x: pos.x,
          y: pos.y,
          jalur: false,
          jenis: 'bagian',
          jangkar: labelAnchorTitik(m.pusat) ?? [0, 0, 0],
        });
      }
    }
    for (const l of labelPahatan) {
      const pos = labelPersen(l.posisi[0], l.posisi[1] + 0.3);
      labelMasuk.push({
        id: l.id,
        teks: l.teks,
        x: pos.x,
        y: pos.y,
        jalur: false,
        jenis: 'pahatan',
        jangkar: l.posisi,
      });
    }
    if (tampilkanJalur) {
      const jalurSemua: { id: string; teks: string; posisi: Titik3 }[] = [
        ...LABEL_JALUR,
        ...(tampilKent
          ? [{ id: 'kent', teks: 'Jalur Kent', posisi: kentMasuk }]
          : []),
        ...(mode === 'pvc' || mode === 'vt'
          ? [{ id: 'fokus-ektopik', teks: 'Fokus ektopik', posisi: FOKUS_EKTOPIK }]
          : []),
        ...(mode === 'flutter'
          ? [
              {
                id: 'sirkuit-flutter',
                teks: 'Sirkuit flutter',
                posisi: [-0.6, 0.48, 0.32] as Titik3,
              },
            ]
          : []),
      ];
      for (const l of jalurSemua) {
        const pos = labelPersen(l.posisi[0], l.posisi[1] + 0.3);
        labelMasuk.push({
          id: l.id,
          teks: l.teks,
          x: pos.x,
          y: pos.y,
          jalur: true,
          jenis: 'jalur',
          jangkar: l.posisi,
        });
      }
    }
  }
  // T-431: daftar jangkar untuk penulis proyeksi (Adegan3D). labelTata
  // TIDAK lagi dihitung di sini — LapisanLabel menghitungnya sendiri
  // (statis first paint, lalu proyeksi per frame).
  const jangkarLabel: JangkarLabel[] = labelMasuk.map((l) => ({
    id: l.id,
    teks: l.teks,
    jalur: l.jalur,
    jenis: l.jenis,
    jangkar: l.jangkar,
  }));

  return (
    <View
      testID="heart-view-3d"
      onLayout={(e) => {
        // T-427: ukuran panggung terukur — dipakai tata letak label.
        const { width, height } = e.nativeEvent.layout;
        if (width > 0 && height > 0) {
          setUkuranPanggung((lama) =>
            lama.lebar === width && lama.tinggi === height
              ? lama
              : { lebar: width, tinggi: height },
          );
        }
      }}
      style={{
        flex: 1,
        // T-414: panggung gelap (ala .heart-stage mockup) supaya jantung
        // merah + jalur emas terbaca.
        backgroundColor: warna.panggung,
        borderRadius: 12,
        borderWidth: 1.5,
        borderColor: warna.line,
        overflow: 'hidden',
      }}
    >
      {/* T-421: banner cadangan (mockup glbFail) — hanya saat GLB gagal
          dan sumber masih GLB; setelah pemutar pindah ke Pahatan, status
          persisten tampil di pemutar. */}
      {gagal && sumber === 'glb' ? (
        <View
          testID="banner-proc-cadangan"
          style={{
            backgroundColor: warna.surface,
            borderWidth: 1.5,
            borderColor: warna.line,
            borderRadius: 12,
            padding: 12,
            marginBottom: 8,
          }}
        >
          <Text className="text-center font-sans-medium text-[15px] leading-[22px] text-ink">
            {SIMULASI_GLB_GAGAL}
          </Text>
        </View>
      ) : null}
      <Canvas
        testID="canvas-3d"
        camera={{ position: KAMERA_RUMAH, fov: 40 }}
        // T-431: antialias + exposure ala mockup (WebGLRenderer
        // antialias true; ACESFilmicToneMapping exposure 1.12 —
        // default R3F exposure 1.0). onCreated = cara R3F mengatur
        // exposure (bukan prop konstruktor).
        gl={{ antialias: true }}
        onCreated={({ gl }) => {
          gl.toneMappingExposure = 1.12;
          // T-433: waktu konteks GL siap (baca dari log Metro).
          console.log(
            `[simulasi-3d] canvas onCreated ${Date.now() - mulaiMuat}ms`,
          );
        }}
        // T-415: frameloop SELALU 'always' — kamera (zoom/putar/reset)
        // diterapkan di useFrame, dan mode 'demand' saat jeda membuat
        // kontrol kamera mati (Ruling R1: menyimpang dari huruf PRD E.5
        // demi paritas mockup yang rAF-nya jalan terus). Guard fps tetap
        // hanya mengukur saat berjalan (T-411).
        frameloop="always"
      >
        {/* T-426: latar scene = token panggung — Canvas GL bisa buram
            (alpha) sehingga latar View di belakangnya belum tentu
            terlihat; warna scene ini menjamin panggung terang. */}
        <color
          attach="background"
          args={[warna.panggung]}
          testID="latar-panggung"
        />
        <Adegan3D
          schedule={schedule}
          getTime={getTime}
          mode={mode}
          tampilkanLabel={tampilkanLabel}
          tembusPandang={tembusPandang}
          onFpsRendah={onFpsRendah}
          onFramePertama={laporSiap}
          onPilihBagian={onPilihBagian}
          tampilkanPembuluh={tampilkanPembuluh}
          potongan={potongan}
          ikutiImpuls={ikutiImpuls}
          tampilkanJalur={tampilkanJalur}
          sorotan={sorotan}
          berjalan={berjalan}
          bagianDipilih={bagianDipilih}
          putaran={putaran}
          menyeret={menyeretRef}
          data={data}
          ledakkan={ledakkan}
          onAkhiriIkuti={onAkhiriIkuti}
          sumber={sumberEfektif}
          jangkarLabel={jangkarLabel}
          proyeksiRef={proyeksiRef}
          ukuranPanggung={ukuranPanggung}
        />
      </Canvas>
      <View
        testID="heart-gesture"
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
        {...panResponder.panHandlers}
      >
        {/* T-431: chip + garis penunjuk dirender LapisanLabel — baca
            proyeksi per frame dari proyeksiRef (Canvas tidak re-render). */}
        <LapisanLabel
          masuk={labelMasuk}
          proyeksiRef={proyeksiRef}
          ukuran={ukuranPanggung}
          onPilihBagian={onPilihBagian}
          bagianDipilih={bagianDipilih}
        />
      </View>
      {/* T-434: tombol zoom DI LUAR heart-gesture — dulu anak View
          ber-PanResponder: ketuk tombol dengan gerak jari ≥12px dicuri
          PanResponder (onMoveShouldSetPanResponder) sehingga onPress
          batal. Sebagai sibling (di atas gesture View), sentuhan tombol
          tak pernah sampai ke PanResponder. Posisi absolut sama. */}
      {/* T-420: tombol zoom mockup (`.zoom-btns`) — lingkaran 48×48,
          border 1,5, latar surface, font 27 bold. Reset pindah ke
          kontrol pemutar (terakhir di blok mockup). */}
      <View style={{ position: 'absolute', right: 12, bottom: 12, gap: 8 }}>
        <Pressable
          testID="zoom-masuk"
          accessibilityLabel={SIMULASI_ZOOM_MASUK}
          onPress={() => {
            // T-415: tombol zoom rasio (mockup z*0,72) + akhiri
            // ikuti-impuls (endFollow mockup).
            setZoom(zoomTombol(putaran.current.z, 'masuk'));
            onAkhiriIkuti?.();
          }}
          style={{
            width: 48,
            height: 48,
            borderRadius: 24,
            borderWidth: 1.5,
            borderColor: warna.line,
            backgroundColor: warna.surface,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ fontSize: 27, fontWeight: '700', color: warna.ink }}>+</Text>
        </Pressable>
        <Pressable
          testID="zoom-keluar"
          accessibilityLabel={SIMULASI_ZOOM_KELUAR}
          onPress={() => {
            // T-415: tombol zoom rasio (mockup z*1,38) + akhiri
            // ikuti-impuls (endFollow mockup).
            setZoom(zoomTombol(putaran.current.z, 'keluar'));
            onAkhiriIkuti?.();
          }}
          style={{
            width: 48,
            height: 48,
            borderRadius: 24,
            borderWidth: 1.5,
            borderColor: warna.line,
            backgroundColor: warna.surface,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ fontSize: 27, fontWeight: '700', color: warna.ink }}>−</Text>
        </Pressable>
      </View>
      {/* T-433: overlay loading — di atas Canvas + kontrol sampai frame
          pertama keluar; menahan sentuhan selama panggung belum siap. */}
      {memuat ? (
        <View
          testID="heart-view-3d-memuat"
          accessibilityLabel={SIMULASI_MEMUAT}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: warna.panggung,
            borderRadius: 12,
            borderWidth: 1.5,
            borderColor: warna.line,
          }}
        >
          <ActivityIndicator color={warnaSimulasi.impulse} />
          <Text
            className="mt-3 text-center font-sans-medium text-[15px] leading-[22px]"
            style={{ color: WARNA_LABEL_CHIP.teks }}
          >
            {teksMuat}
          </Text>
          <Text
            className="mt-1 px-6 text-center font-sans text-[13px] leading-[18px]"
            style={{ color: WARNA_LABEL_CHIP.teks }}
          >
            {statusMuat}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
