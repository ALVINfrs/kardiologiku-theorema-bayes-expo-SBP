// HeartView 3D (T-405): GLB HuBMAP + jalur konduksi + gestur, fallback 2D.
// Kamera/skala paritas mockup (DEC-62): GLB dinormalisasi Box3 ke tinggi
// 2,9, kamera home (0; 0,28; 7,6) fov 40, zoom 3,4–12. Jalur konduksi
// memakai koordinat E.3 apa adanya di grup luar (ala mockup). Satu useFrame;
// tanpa setState per frame. Label overlay statis (persentase, posisi istirahat)
// — belum mengikuti putaran (catatan T-409).
/* eslint-disable react/no-unknown-property -- R3F memakai properti JSX 3D */
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, PanResponder, Pressable, Text, View } from 'react-native';
import { Canvas, useFrame, useThree } from '@react-three/fiber/native';
import {
  CatmullRomCurve3,
  DoubleSide,
  MeshBasicMaterial,
  MeshStandardMaterial,
  TubeGeometry,
  Vector3,
} from 'three';
import type * as THREE from 'three';
import { useMuatGlb } from './muatGlb';
import { HeartView2D } from './HeartView2D';
import {
  BAGIAN,
  FOKUS_EKTOPIK,
  JALUR,
  LOOP_AVRT,
  NODE_AV,
  NODE_SA,
  titikLoopFlutter,
} from '../../sim/heartGeometry';
import type { BagianJantung, Titik3 } from '../../sim/heartGeometry';
import {
  bagianAktif,
  jendelaDelta,
  jendelaEktopik,
  jendelaTerblokir,
  posisiImpuls,
  posisiWaveletAf,
} from '../../sim/konduksi';
import type { BeatKind, BeatSchedule } from '../../sim/beatSchedule';
import type { ModeSimulasi } from '../../sim/rhythms';
import { buatPenjagaFps } from '../../sim/fpsPenjaga';
import { deltaZoomCubit, jarakCubit } from '../../sim/cubit';
import { useTema } from '../useTema';
import { warnaSimulasi } from '../theme';
import { useReduceMotion } from '../useReduceMotion';
import {
  NAMA_BAGIAN_JANTUNG,
  SIMULASI_2D_GAGAL,
  SIMULASI_MEMUAT,
  SIMULASI_RESET_KAMERA,
  SIMULASI_ZOOM_KELUAR,
  SIMULASI_ZOOM_MASUK,
} from '../../content/strings';

// DEC-62: kamera/skala paritas mockup (bukan E.4/E.6 yang ditulis untuk primitif).
const KAMERA_RUMAH: [number, number, number] = [0, 0.28, 7.6];
const KAMERA_MIN_Z = 3.4;
const KAMERA_MAX_Z = 12;
const PUTAR_Y_AWAL = -0.35;
const PUTAR_Y_BATAS = 1.0;
const PUTAR_X_BATAS = 0.6;
const ZOOM_LANGKAH = 1.0;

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
  if (/papillary/i.test(nama)) return { jenis: 'papilaris', id: 'otot_papilaris' };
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
  if (/circumflex|marginal_branch|posterior_descending|posterior_left_ventricular/i.test(nama)) return 'cor';
  if (/right_coronary|right_marginal/i.test(nama)) return 'cor';
  if (/coronary_sinus/i.test(nama)) return 'ven';
  if (/cardiac_vein|marginal_vein|posterior_vein|oblique_vein/i.test(nama)) return 'ven';
  return null;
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
}

interface Putaran {
  y: number;
  x: number;
  z: number;
}

function nodeAktif(
  schedule: BeatSchedule,
  tMs: number,
): { sa: boolean; av: boolean } {
  let saTerakhir: number | undefined;
  let avMasuk: number | undefined;
  let avKeluar: number | undefined;
  for (const e of schedule.events) {
    if (e.tMs > tMs) continue;
    if (e.kind === 'SA_FIRE') saTerakhir = e.tMs;
    if (e.kind === 'AV_ENTER') avMasuk = e.tMs;
    if (e.kind === 'AV_EXIT') avKeluar = e.tMs;
  }
  return {
    sa: saTerakhir !== undefined && tMs - saTerakhir <= 150,
    av: avMasuk !== undefined && avKeluar !== undefined && tMs >= avMasuk && tMs <= avKeluar,
  };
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
  onFpsRendah,
  onPilihBagian,
  berjalan = true,
  bagianDipilih,
  data,
}: HeartView3DProps & {
  putaran: React.MutableRefObject<Putaran>;
  data: NonNullable<ReturnType<typeof useMuatGlb>['data']>;
}) {
  const warna = useTema();
  const reduceMotion = useReduceMotion();
  const { camera } = useThree();
  const grupRef = useRef<THREE.Group>(null);
  const impulsRef = useRef<THREE.Mesh>(null);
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
  // Kamera + material dimutasi di useFrame — react-hooks/immutability melarang
  // mutasi nilai hasil hook di sana, jadi cerminkan ke ref lewat effect
  // (ref memang wadah mutabel; grupRef/impulsRef sudah lolos dengan cara ini).
  const kameraRef = useRef<THREE.Camera | null>(null);
  const matBilikRef = useRef<Record<BagianJantung, MeshStandardMaterial> | null>(null);
  const matNodeRef = useRef<MeshStandardMaterial | null>(null);

  const { jantung, pembuluh } = data;
  const tampilKent = mode === 'wpw' || mode === 'avrt';
  const tampilJalurNyata = tampilkanJalur && tembusPandang;

  // Material milik komponen (dari token tema) — opacity mengikuti mode.
  const matBilik = useMemo(() => {
    const keluar = {} as Record<BagianJantung, MeshStandardMaterial>;
    for (const id of Object.keys(BAGIAN) as BagianJantung[]) {
      keluar[id] = new MeshStandardMaterial({
        color: warnaSimulasi.heartRest,
        roughness: 0.6,
        metalness: 0,
        transparent: true,
        opacity: tembusPandang ? 0.5 : 0.9,
        depthWrite: false,
        side: DoubleSide,
        emissive: warnaSimulasi.heartRest,
        emissiveIntensity: 0,
      });
    }
    return keluar;
  }, [tembusPandang]);

  const matDalam = useMemo(
    () =>
      new MeshStandardMaterial({
        color: warnaSimulasi.heartRest,
        roughness: 0.6,
        metalness: 0,
        transparent: true,
        opacity: tembusPandang ? 0.5 : 0.9,
        depthWrite: false,
        side: DoubleSide,
      }),
    [tembusPandang],
  );

  const matPembuluh = useMemo(
    () => ({
      art: new MeshStandardMaterial({ color: warnaSimulasi.vesselArt, roughness: 0.32, metalness: 0 }),
      ven: new MeshStandardMaterial({ color: warnaSimulasi.vesselVen, roughness: 0.38, metalness: 0 }),
      cor: new MeshStandardMaterial({ color: warnaSimulasi.vesselCor, roughness: 0.42, metalness: 0 }),
    }),
    [],
  );

  const matJalur = useMemo(
    () => new MeshBasicMaterial({ color: warna.conductionIdle }),
    [warna.conductionIdle],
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
  const matBlok = useMemo(() => new MeshBasicMaterial({ color: warna.trace }), [warna.trace]);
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
        const kurva = new CatmullRomCurve3(j.titik.map((p) => new Vector3(p[0], p[1], p[2])));
        keluar.push({ id: j.id, geometri: new TubeGeometry(kurva, 40, j.radius, 8, false), kent: true });
        continue;
      }
      if (j.id === 'purkinje_r' || j.id === 'purkinje_l') {
        const akar = j.titik[0];
        for (let i = 1; i < j.titik.length; i++) {
          const kurva = new CatmullRomCurve3([
            new Vector3(akar[0], akar[1], akar[2]),
            new Vector3(j.titik[i][0], j.titik[i][1], j.titik[i][2]),
          ]);
          keluar.push({ id: j.id, geometri: new TubeGeometry(kurva, 12, j.radius, 6, false), kent: false });
        }
        continue;
      }
      const kurva = new CatmullRomCurve3(j.titik.map((p) => new Vector3(p[0], p[1], p[2])));
      keluar.push({ id: j.id, geometri: new TubeGeometry(kurva, 40, j.radius, 8, false), kent: false });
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
      new CatmullRomCurve3(LOOP_AVRT.map((p) => new Vector3(p[0], p[1], p[2])), true),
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
    const flutter = new TubeGeometry(new CatmullRomCurve3(titikFlutter, true), 64, 0.03, 6, true);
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
  }, [camera, matBilik, matNode]);

  useFrame((_, delta) => {
    const tMs = getTime() * 1000;
    const grup = grupRef.current;
    const kamera = kameraRef.current;
    if (grup) {
      grup.rotation.y = putaran.current.y;
      grup.rotation.x = putaran.current.x;
      if (kamera) {
        kamera.position.z = putaran.current.z;
        if (ikutiImpuls) {
          const p = posisiImpuls(schedule, tMs);
          if (p) kamera.lookAt(p.x, p.y, p.z);
          else kamera.lookAt(0, 0.3, 0);
        }
      }
    }
    // Impuls (E.5): bola emas mengikuti posisiImpuls; hilang di luar detak.
    const impuls = impulsRef.current;
    if (impuls) {
      const p = posisiImpuls(schedule, tMs);
      impuls.visible = p !== null;
      if (p) impuls.position.set(p.x, p.y, p.z);
    }
    // Penanda mode khusus (T-407): visible mengikuti jendela waktu.
    if (deltaRef.current) deltaRef.current.visible = jendelaDelta(schedule, tMs);
    if (ektopikRef.current) ektopikRef.current.visible = jendelaEktopik(schedule, tMs);
    if (blokRef.current) blokRef.current.visible = jendelaTerblokir(schedule, tMs);
    // Bilik menyala + node menyala (E.5); reduceMotion ⇒ diam di warna istirahat.
    if (!reduceMotion) {
      const aktif = bagianAktif(schedule, tMs);
      const node = nodeAktif(schedule, tMs);
      const matBilikKini = matBilikRef.current;
      if (matBilikKini) {
        for (const id of Object.keys(BAGIAN) as BagianJantung[]) {
          const menyala = id.startsWith('atrium') ? aktif.atrium : aktif.ventrikel;
          matBilikKini[id].emissiveIntensity = menyala ? 0.25 : 0;
        }
      }
      // Sorotan tur (T-410): nodus terkait tetap menyala.
      const targetSa = node.sa || sorotan === 'SA_FIRE' ? 1.0 : 0.1;
      const targetAv = node.av || sorotan === 'AV_ENTER' ? 1.0 : 0.1;
      const matNodeKini = matNodeRef.current;
      if (matNodeKini) matNodeKini.emissiveIntensity = Math.max(targetSa, targetAv);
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
  });

  const impulsAwal = posisiImpuls(schedule, getTime() * 1000);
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
  const meshJantung = jantung.mesh;
  const meshPembuluh = pembuluh.mesh;
  // T-411: penanda emas bagian terpilih (ala selMarker mockup) — pusat mesh
  // yang diketuk (nama mesh persis untuk pembuluh, id klasifikasi untuk
  // bilik/katup/septum/papilaris). Tanpa pilihan → null (tidak dirender).
  const pusatDipilih: Titik3 | null = useMemo(() => {
    if (!bagianDipilih) return null;
    const semua = [...meshJantung, ...meshPembuluh];
    const ketemu = semua.find(
      (m) =>
        m.nama === bagianDipilih ||
        (klasifikasiMesh(m.nama).jenis !== 'lain' &&
          klasifikasiMesh(m.nama).id === bagianDipilih),
    );
    return ketemu ? ketemu.pusat : null;
  }, [bagianDipilih, meshJantung, meshPembuluh]);

  return (
    <>
      <ambientLight intensity={0.7} />
      <directionalLight position={[2, 3, 4]} intensity={0.9} />
      <group
        ref={grupRef}
        rotation={[0, PUTAR_Y_AWAL, 0]}
        position={[0, 0.3, 0]}
        scale={jantung.skala}
      >
        <group position={[-jantung.pusat[0], -jantung.pusat[1], -jantung.pusat[2]]}>
          {meshJantung.map((m) => {
            const k = klasifikasiMesh(m.nama);
            if (k.jenis === 'lain') {
              return <mesh key={m.nama} geometry={m.geometri as never} material={m.material as never} />;
            }
            if (k.jenis === 'bilik') {
              return (
                <mesh
                  key={m.nama}
                  testID={`mesh-${k.id}`}
                  geometry={m.geometri as never}
                  material={matBilik[k.id as BagianJantung] as never}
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
                onClick={() => onPilihBagian?.(k.id)}
              />
            );
          })}
          {tampilkanPembuluh &&
            meshPembuluh.map((m) => {
              const kelompok = kelompokPembuluh(m.nama);
              if (!kelompok) {
                return <mesh key={m.nama} geometry={m.geometri as never} material={m.material as never} />;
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
          <mesh ref={nodeSaRef} testID="node-sa" position={NODE_SA as never} material={matNode as never}>
            <sphereGeometry args={[0.07, 16, 12]} />
          </mesh>
          <mesh ref={nodeAvRef} testID="node-av" position={NODE_AV as never} material={matNode as never}>
            <sphereGeometry args={[0.07, 16, 12]} />
          </mesh>
          <mesh
            ref={impulsRef}
            testID="impuls-3d"
            position={
              impulsAwal ? [impulsAwal.x, impulsAwal.y, impulsAwal.z] : [0, 0, 0]
            }
            visible={impulsAwal !== null}
            material={matImpuls as never}
          >
            <sphereGeometry args={[0.05, 16, 12]} />
          </mesh>
          {/* Visual mode khusus (T-407, §12.5/E.5). */}
          {mode === 'avrt' && (
            <mesh testID="loop-avrt" geometry={tubeLoop.avrt as never} material={matJalur as never} />
          )}
          {mode === 'flutter' && (
            <mesh testID="loop-flutter" geometry={tubeLoop.flutter as never} material={matJalur as never} />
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
}: HeartView3DProps) {
  const { data, gagal } = useMuatGlb();
  const putaran = useRef<Putaran>({ y: PUTAR_Y_AWAL, x: 0, z: KAMERA_RUMAH[2] });
  // T-411: jarak cubit terakhir (null = belum ada cubit aktif).
  const jarakCubitTerakhir = useRef<number | null>(null);

  // T-406: sinyal reset kamera dari pemutar (luar) — kembali ke posisi awal.
  useEffect(() => {
    if (resetSignal === undefined) return;
    putaran.current = { y: PUTAR_Y_AWAL, x: 0, z: KAMERA_RUMAH[2] };
  }, [resetSignal]);

  const aturZoom = (delta: number): void => {
    putaran.current.z = Math.max(
      KAMERA_MIN_Z,
      Math.min(KAMERA_MAX_Z, putaran.current.z + delta),
    );
  };

  // PanResponder dibuat sekali via lazy-init useState (bukan useMemo/ref):
  // handler-nya harus terpasang saat render, dan callback gestur hanya
  // membaca putaran.current saat event terjadi (bukan saat render).
  // eslint-disable-next-line react-hooks/refs -- PanResponder.create hanya menyimpan callback gestur; putaran.current dibaca saat gestur, bukan saat render
  const [panResponder] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, g) => {
        const cubit = g.numberActiveTouches === 2;
        const seret = Math.abs(g.dx) > 5 || Math.abs(g.dy) > 5;
        return cubit || seret;
      },
      onPanResponderMove: (evt, g) => {
        if (g.numberActiveTouches === 2) {
          // T-411: cubit zoom (E.6) — jarak antar dua sentuhan dari
          // nativeEvent (gestureState tidak menyediakannya).
          const sentuhan = evt.nativeEvent.touches;
          if (sentuhan.length === 2) {
            const jarak = jarakCubit(
              { x: sentuhan[0].locationX, y: sentuhan[0].locationY },
              { x: sentuhan[1].locationX, y: sentuhan[1].locationY },
            );
            aturZoom(deltaZoomCubit(jarakCubitTerakhir.current, jarak));
            jarakCubitTerakhir.current = jarak;
          }
          return;
        }
        putaran.current.y = Math.max(
          -PUTAR_Y_BATAS,
          Math.min(PUTAR_Y_BATAS, putaran.current.y + g.dx * 0.01),
        );
        putaran.current.x = Math.max(
          -PUTAR_X_BATAS,
          Math.min(PUTAR_X_BATAS, putaran.current.x + g.dy * 0.01),
        );
      },
      onPanResponderRelease: () => {
        jarakCubitTerakhir.current = null;
      },
    }),
  );

  const resetKamera = (): void => {
    putaran.current = { y: PUTAR_Y_AWAL, x: 0, z: KAMERA_RUMAH[2] };
  };

  // Label overlay: posisi persentase dari pusat mesh ternormalisasi.
  const labelAnchor = (pusat: Titik3): { left: string; top: string } => {
    if (!data) return { left: '50%', top: '50%' };
    const { skala, pusat: c } = data.jantung;
    const x = (pusat[0] - c[0]) * skala;
    const y = (pusat[1] - c[1]) * skala + 0.3;
    return {
      left: `${Math.max(4, Math.min(96, ((x + 1.8) / 3.6) * 100))}%`,
      top: `${Math.max(4, Math.min(96, ((2.2 - y) / 4) * 100))}%`,
    };
  };

  if (gagal) {
    // T-411: fallback 2D menampilkan keterangan (tidak lagi silent).
    return (
      <View testID="heart-view-3d" style={{ flex: 1 }}>
        <Text style={{ textAlign: 'center' }}>{SIMULASI_2D_GAGAL}</Text>
        <HeartView2D
          schedule={schedule}
          getTime={getTime}
          mode={mode}
          tampilkanLabel={tampilkanLabel}
          tembusPandang={tembusPandang}
          bagianDipilih={bagianDipilih}
        />
      </View>
    );
  }

  if (data === null) {
    return (
      <View
        testID="heart-view-3d-memuat"
        accessibilityLabel={SIMULASI_MEMUAT}
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
      >
        <ActivityIndicator />
      </View>
    );
  }

  const labelBagian = data.jantung.mesh
    .map((m) => ({ mesh: m, k: klasifikasiMesh(m.nama) }))
    .filter(({ k }) => k.jenis === 'bilik' || (potongan && (k.jenis === 'katup' || k.jenis === 'septum')));

  return (
    <View testID="heart-view-3d" style={{ flex: 1 }}>
      <Canvas
        testID="canvas-3d"
        camera={{ position: KAMERA_RUMAH, fov: 40 }}
        frameloop={berjalan ? 'always' : 'demand'}
      >
        <Adegan3D
          schedule={schedule}
          getTime={getTime}
          mode={mode}
          tampilkanLabel={tampilkanLabel}
          tembusPandang={tembusPandang}
          onFpsRendah={onFpsRendah}
          onPilihBagian={onPilihBagian}
          tampilkanPembuluh={tampilkanPembuluh}
          potongan={potongan}
          ikutiImpuls={ikutiImpuls}
          tampilkanJalur={tampilkanJalur}
          sorotan={sorotan}
          berjalan={berjalan}
          bagianDipilih={bagianDipilih}
          putaran={putaran}
          data={data}
        />
      </Canvas>
      <View
        testID="heart-gesture"
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
        {...panResponder.panHandlers}
      >
        {tampilkanLabel &&
          labelBagian.map(({ mesh, k }) => {
            const pos = labelAnchor(mesh.pusat);
            const dipilih = bagianDipilih === k.id;
            return (
              <Pressable
                key={k.id}
                testID={`label-${k.id}`}
                accessibilityLabel={NAMA_BAGIAN_JANTUNG[k.id] ?? k.id}
                onPress={() => onPilihBagian?.(k.id)}
                style={{
                  position: 'absolute',
                  left: pos.left as never,
                  top: pos.top as never,
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  // T-411: label bagian terpilih berbingkai emas.
                  borderWidth: dipilih ? 2 : 0,
                  borderColor: dipilih ? warnaSimulasi.impulse : undefined,
                }}
              >
                <Text>{NAMA_BAGIAN_JANTUNG[k.id] ?? k.id}</Text>
              </Pressable>
            );
          })}
        <View style={{ position: 'absolute', right: 12, bottom: 12, gap: 8 }}>
          <Pressable
            testID="zoom-masuk"
            accessibilityLabel={SIMULASI_ZOOM_MASUK}
            onPress={() => aturZoom(-ZOOM_LANGKAH)}
            style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}
          >
            <Text>+</Text>
          </Pressable>
          <Pressable
            testID="zoom-keluar"
            accessibilityLabel={SIMULASI_ZOOM_KELUAR}
            onPress={() => aturZoom(ZOOM_LANGKAH)}
            style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}
          >
            <Text>−</Text>
          </Pressable>
          <Pressable
            testID="reset-kamera"
            accessibilityLabel={SIMULASI_RESET_KAMERA}
            onPress={resetKamera}
            style={{ paddingHorizontal: 12, paddingVertical: 8 }}
          >
            <Text>{SIMULASI_RESET_KAMERA}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}
