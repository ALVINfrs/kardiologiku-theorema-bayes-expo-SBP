// HeartView 3D (T-405): struktur, mode, label, tap, fallback — Jest.
// R3F di-mock (Canvas → View; useFrame menangkap callback — di Jest
// tidak jalan sendiri, tes T-433 memanggilnya untuk simulasi frame
// pertama); GLB dimuat lewat hook useMuatGlb yang di-spyOn. Animasi
// useFrame TIDAK diamati di Jest selain sinyal frame pertama T-433.
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { MeshStandardMaterial } from 'three';
import { buatJadwal } from '../../sim/beatSchedule';
import { iramaDariId } from '../../sim/rhythms';
import type { BeatSchedule } from '../../sim/beatSchedule';
import {
  SIMULASI_GLB_GAGAL,
  SIMULASI_MEMUAT,
} from '../../content/strings';
import { WARNA_LABEL_CHIP, tema, warnaSimulasi } from '../theme';
import * as MuatGlb from '../sim/muatGlb';
import type { FaseMuat, GlbTermuat } from '../sim/muatGlb';
import {
  JARI_BOLA_IMPULS,
  JARI_BOLA_IMPULS_DALAM,
  JARI_HALO_IMPULS,
  JEJAK_IMPULS,
} from '../../sim/konduksi';
import { HeartView3D, LapisanLabel } from '../sim/HeartView3D';

// T-433: penampung callback useFrame Adegan3D (diisi mock di bawah) —
// tes mensimulasikan frame pertama dengan memanggilnya langsung.
const mockFrameCb: { current: ((s: unknown, d: number) => void) | null } = {
  current: null,
};

jest.mock('@react-three/fiber/native', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- require di dalam factory mock
  const React = require('react');
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- require di dalam factory mock
  const { View } = require('react-native');
  return {
    Canvas: ({
      children,
      testID,
      frameloop,
      gl,
      onCreated,
    }: {
      children?: unknown;
      testID?: string;
      frameloop?: string;
      gl?: unknown;
      onCreated?: unknown;
    }) => (
      <View
        testID={testID ?? 'r3f-canvas'}
        frameloop={frameloop}
        gl={gl as never}
        onCreated={onCreated as never}
      >
        {children as never}
      </View>
    ),
    useFrame: (cb: (s: unknown, d: number) => void) => {
      mockFrameCb.current = cb;
    },
    useThree: () => ({
      camera: { position: { x: 0, y: 0.28, z: 7.6 }, lookAt: () => {} },
      size: { width: 320, height: 320 },
      viewport: { width: 1, height: 1 },
      gl: { setPixelRatio: () => {} },
    }),
  };
});

const MESH_JANTUNG: GlbTermuat['jantung']['mesh'] = [
  { nama: 'VH_F_left_ventricle', geometri: {} as never, material: {} as never, pusat: [0.3, -0.47, -0.05] },
  { nama: 'VH_F_right_ventricle', geometri: {} as never, material: {} as never, pusat: [-0.3, -0.4, 0.22] },
  { nama: 'VH_F_left_cardiac_atrium', geometri: {} as never, material: {} as never, pusat: [0.36, 0.58, -0.22] },
  { nama: 'VH_F_right_cardiac_atrium', geometri: {} as never, material: {} as never, pusat: [-0.6, 0.48, 0.05] },
  { nama: 'VH_F_interventricular_septum', geometri: {} as never, material: {} as never, pusat: [0, 0, 0] },
  { nama: 'VH_F_mitral_valve', geometri: {} as never, material: {} as never, pusat: [0.2, 0.1, 0] },
  { nama: 'VH_F_aortic_valve', geometri: {} as never, material: {} as never, pusat: [0.1, 0.3, 0] },
  { nama: 'VH_F_papillary_muscle_of_heart_ant', geometri: {} as never, material: {} as never, pusat: [0.4, -0.6, 0] },
];

const MESH_PEMBULUH: GlbTermuat['pembuluh']['mesh'] = [
  { nama: 'VH_F_ascending_aorta', geometri: {} as never, material: {} as never, pusat: [0.1, 0.8, 0] },
  { nama: 'VH_F_superior_vena_cava', geometri: {} as never, material: {} as never, pusat: [-0.64, 1.3, 0.06] },
  { nama: 'VH_F_left_anterior_descending_artery', geometri: {} as never, material: {} as never, pusat: [0.5, 0.2, 0.1] },
  { nama: 'VH_F_great_cardiac_vein', geometri: {} as never, material: {} as never, pusat: [-0.2, 0.3, 0.1] },
];

const DATA_PALSU: GlbTermuat = {
  jantung: { mesh: MESH_JANTUNG, skala: 1, pusat: [0, 0, 0] },
  pembuluh: { mesh: MESH_PEMBULUH },
};

function jadwal(id: string): BeatSchedule {
  return buatJadwal(iramaDariId(id), 10000, 1);
}

function mockMuat(
  data: GlbTermuat | null,
  gagal = false,
  progres = 0,
  fase: FaseMuat = 'jantung',
): void {
  jest.spyOn(MuatGlb, 'useMuatGlb').mockReturnValue({ data, gagal, progres, fase });
}

describe('HeartView3D (T-405)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('jadwal normal → Canvas ada + mesh GLB tampil', async () => {
    mockMuat(DATA_PALSU);
    await render(
      <HeartView3D
        schedule={jadwal('normal')}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel={false}
        tembusPandang
      />,
    );
    expect(await screen.findByTestId('canvas-3d')).toBeTruthy();
    expect(await screen.findByTestId('mesh-ventricle_l')).toBeTruthy();
    expect(await screen.findByTestId('mesh-ventricle_r')).toBeTruthy();
    expect(await screen.findByTestId('mesh-atrium_l')).toBeTruthy();
    expect(await screen.findByTestId('mesh-atrium_r')).toBeTruthy();
  });

  it('mode wpw → jalur Kent terlihat; mode normal → Kent tidak ada', async () => {
    mockMuat(DATA_PALSU);
    await render(
      <HeartView3D
        schedule={jadwal('wpw')}
        getTime={() => 0.1}
        mode="wpw"
        tampilkanLabel={false}
        tembusPandang
      />,
    );
    expect(await screen.findByTestId('jalur-accessory_kent')).toBeTruthy();

    mockMuat(DATA_PALSU);
    await render(
      <HeartView3D
        schedule={jadwal('normal')}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel={false}
        tembusPandang
      />,
    );
    expect(screen.queryByTestId('jalur-accessory_kent')).toBeNull();
  });

  it('tampilkanLabel=false → tidak ada label; true → label ada', async () => {
    mockMuat(DATA_PALSU);
    await render(
      <HeartView3D
        schedule={jadwal('normal')}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel={false}
        tembusPandang
      />,
    );
    expect(screen.queryByTestId('label-ventricle_l')).toBeNull();

    mockMuat(DATA_PALSU);
    await render(
      <HeartView3D
        schedule={jadwal('normal')}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel
        tembusPandang
      />,
    );
    expect(await screen.findByTestId('label-ventricle_l')).toBeTruthy();
  });

  it('ketuk mesh ventricle_l → callback info terpanggil dengan id bagian itu', async () => {
    mockMuat(DATA_PALSU);
    const pilih = jest.fn();
    await render(
      <HeartView3D
        schedule={jadwal('normal')}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel={false}
        tembusPandang
        onPilihBagian={pilih}
      />,
    );
    const mesh = await screen.findByTestId('mesh-ventricle_l');
    mesh.props.onClick({});
    expect(pilih).toHaveBeenCalledWith('ventricle_l');
  });

  it('tampilkanPembuluh=false → mesh pembuluh tidak ada', async () => {
    mockMuat(DATA_PALSU);
    await render(
      <HeartView3D
        schedule={jadwal('normal')}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel={false}
        tembusPandang
        tampilkanPembuluh={false}
      />,
    );
    expect(screen.queryByTestId('mesh-pembuluh-VH_F_ascending_aorta')).toBeNull();
    expect(await screen.findByTestId('mesh-ventricle_l')).toBeTruthy();
  });

  it('potongan=true → mesh katup + septum terlihat', async () => {
    mockMuat(DATA_PALSU);
    await render(
      <HeartView3D
        schedule={jadwal('normal')}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel={false}
        tembusPandang
        potongan
      />,
    );
    expect(await screen.findByTestId('katup-mitral')).toBeTruthy();
    expect(await screen.findByTestId('katup-aorta')).toBeTruthy();
    expect(await screen.findByTestId('septum')).toBeTruthy();
  });

  it('tembusPandang=false → bilik opacity 1 + jalur disembunyikan; true → 0,22 + jalur terlihat (T-414: opacity ala mockup)', async () => {
    mockMuat(DATA_PALSU);
    await render(
      <HeartView3D
        schedule={jadwal('normal')}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel={false}
        tembusPandang={false}
      />,
    );
    const bilik = await screen.findByTestId('mesh-ventricle_l');
    expect(bilik.props.material.opacity).toBe(1);
    expect(screen.queryByTestId('jalur-internodal')).toBeNull();

    mockMuat(DATA_PALSU);
    await render(
      <HeartView3D
        schedule={jadwal('normal')}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel={false}
        tembusPandang
      />,
    );
    const bilik2 = await screen.findByTestId('mesh-ventricle_l');
    expect(bilik2.props.material.opacity).toBe(0.22);
    expect(await screen.findByTestId('jalur-internodal')).toBeTruthy();
  });

  it('GLB gagal muat → fallback Pahatan, bukan layar kosong (T-421)', async () => {
    mockMuat(null, true);
    await render(
      <HeartView3D
        schedule={jadwal('normal')}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel={false}
        tembusPandang
      />,
    );
    expect(await screen.findByTestId('mesh-pahatan-ventricle_l')).toBeTruthy();
    expect(await screen.findByTestId('canvas-3d')).toBeTruthy();
    expect(await screen.findByText(SIMULASI_GLB_GAGAL)).toBeTruthy();
    expect(screen.queryByTestId('jantung-2d')).toBeNull();
  });

  it('bagianDipilih → penanda emas bagian-dipilih ada di pusat bilik itu (T-411)', async () => {
    mockMuat(DATA_PALSU);
    await render(
      <HeartView3D
        schedule={jadwal('normal')}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel={false}
        tembusPandang
        bagianDipilih="ventricle_l"
      />,
    );
    const penanda = await screen.findByTestId('bagian-dipilih');
    // Pusat VH_F_left_ventricle di DATA_PALSU.
    expect(penanda.props.position).toEqual([0.3, -0.47, -0.05]);
  });

  it('tanpa bagianDipilih → tidak ada halo (T-411)', async () => {
    mockMuat(DATA_PALSU);
    await render(
      <HeartView3D
        schedule={jadwal('normal')}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel={false}
        tembusPandang
      />,
    );
    expect(screen.queryByTestId('bagian-dipilih')).toBeNull();
  });

  it('overlay gestur terpasang dengan handler pinch (T-411)', async () => {
    mockMuat(DATA_PALSU);
    await render(
      <HeartView3D
        schedule={jadwal('normal')}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel={false}
        tembusPandang
      />,
    );
    const gestur = await screen.findByTestId('heart-gesture');
    expect(typeof gestur.props.onResponderMove).toBe('function');
    // Nama prop panHandlers adalah onMoveShouldSetResponder — config
    // PanResponder.create memakai onMoveShouldSetPanResponder.
    expect(typeof gestur.props.onMoveShouldSetResponder).toBe('function');
  });
});

describe('Mode khusus (T-407)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  async function renderMode(
    id: string,
    mode: 'normal' | 'wpw' | 'avrt' | 'af' | 'flutter' | 'pvc' | 'vt' | 'blok',
    getTime: () => number,
    durasiMs = 10000,
  ) {
    mockMuat(DATA_PALSU);
    await render(
      <HeartView3D
        schedule={buatJadwal(iramaDariId(id), durasiMs, 1)}
        getTime={getTime}
        mode={mode}
        tampilkanLabel={false}
        tembusPandang
      />,
    );
  }

  it('wpw: jalur Kent ada + delta ventrikel kiri visible di jendela delta, tidak di luar', async () => {
    const s = jadwal('wpw');
    const akses = s.events.find((e) => e.kind === 'ACCESSORY_START');
    const vent = s.events.find((e) => e.kind === 'VENT_START' && e.tMs >= (akses?.tMs ?? 0));
    expect(akses).toBeDefined();
    expect(vent).toBeDefined();
    await renderMode('wpw', 'wpw', () => ((akses?.tMs ?? 0) + 10) / 1000);
    expect(await screen.findByTestId('jalur-accessory_kent')).toBeTruthy();
    expect(screen.getByTestId('ventricle_l-delta').props.visible).toBe(true);

    await renderMode('wpw', 'wpw', () => ((vent?.tMs ?? 0) + 300) / 1000);
    expect(screen.getByTestId('ventricle_l-delta').props.visible).toBe(false);
  });

  it('avrt: loop AVRT terlihat', async () => {
    await renderMode('svt', 'avrt', () => 0.1);
    expect(await screen.findByTestId('loop-avrt')).toBeTruthy();
  });

  it('af: 3 partikel wavelet di atrium', async () => {
    await renderMode('fibrilasi_atrium', 'af', () => 0.1);
    expect((await screen.findAllByTestId('fib-wavelet')).length).toBe(3);
  });

  it('flutter: loop flutter terlihat', async () => {
    await renderMode('atrial_flutter', 'flutter', () => 0.1);
    expect(await screen.findByTestId('loop-flutter')).toBeTruthy();
  });

  it('pvc: penanda ektopik visible di jendela ektopik, tidak di luar', async () => {
    const s = buatJadwal(iramaDariId('pvc'), 30000, 1);
    const ekto = s.events.find((e) => e.kind === 'ECTOPIC_FIRE');
    const ventEnd = s.events.find((e) => e.kind === 'VENT_END' && e.tMs > (ekto?.tMs ?? 0));
    expect(ekto).toBeDefined();
    expect(ventEnd).toBeDefined();
    await renderMode('pvc', 'pvc', () => ((ekto?.tMs ?? 0) + 5) / 1000, 30000);
    expect(screen.getByTestId('fokus-ektopik').props.visible).toBe(true);

    await renderMode('pvc', 'pvc', () => ((ventEnd?.tMs ?? 0) + 50) / 1000, 30000);
    expect(screen.getByTestId('fokus-ektopik').props.visible).toBe(false);
  });

  it('blok: impuls berhenti di nodus AV — visible di jendela terblokir, tidak di luar', async () => {
    const s = jadwal('blok_av');
    const blok = s.events.find((e) => e.kind === 'BLOCKED');
    const atriaBerikut = s.events.find(
      (e) => e.kind === 'ATRIA_START' && e.tMs > (blok?.tMs ?? 0),
    );
    expect(blok).toBeDefined();
    expect(atriaBerikut).toBeDefined();
    await renderMode('blok_av', 'blok', () => ((blok?.tMs ?? 0) + 10) / 1000);
    expect(screen.getByTestId('impuls-terblokir').props.visible).toBe(true);

    await renderMode('blok_av', 'blok', () => ((atriaBerikut?.tMs ?? 0) + 10) / 1000);
    expect(screen.getByTestId('impuls-terblokir').props.visible).toBe(false);
  });
});

describe('Panggung 3D sama persis mockup (T-414)', () => {
  async function render414(props: {
    tembusPandang?: boolean;
    potongan?: boolean;
    tampilkanJalur?: boolean;
    tampilkanLabel?: boolean;
    data?: GlbTermuat;
  }): Promise<void> {
    mockMuat(props.data ?? DATA_PALSU);
    await render(
      <HeartView3D
        schedule={jadwal('normal')}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel={props.tampilkanLabel ?? false}
        tembusPandang={props.tembusPandang ?? false}
        potongan={props.potongan ?? false}
        tampilkanJalur={props.tampilkanJalur ?? true}
      />,
    );
  }

  it('panggung gelap: latar token panggung + radius 12 + border', async () => {
    await render414({});
    const gaya = screen.getByTestId('heart-view-3d').props.style as {
      backgroundColor: string;
      borderRadius: number;
      borderWidth: number;
    };
    expect(gaya.backgroundColor).toBe(tema.light.panggung);
    expect(gaya.borderRadius).toBe(12);
    expect(gaya.borderWidth).toBe(1.5);
  });

  it('material bilik: MeshPhysicalMaterial warna GLB + clearcoat + opacity 1 (realistis)', async () => {
    const dataWarna: GlbTermuat = {
      jantung: {
        mesh: [
          {
            nama: 'VH_F_left_ventricle',
            geometri: {} as never,
            material: new MeshStandardMaterial({ color: '#962D2A' }),
            pusat: [0.3, -0.47, -0.05],
          },
        ],
        skala: 1,
        pusat: [0, 0, 0],
      },
      pembuluh: { mesh: [] },
    };
    await render414({ data: dataWarna });
    const mat = (await screen.findByTestId('mesh-ventricle_l')).props
      .material as MeshStandardMaterial & {
      isMeshPhysicalMaterial: boolean;
      clearcoat: number;
    };
    expect(mat.isMeshPhysicalMaterial).toBe(true);
    expect(mat.color.getHexString()).toBe('962d2a');
    expect(mat.clearcoat).toBe(0.5);
    expect(mat.opacity).toBe(1);
    expect(mat.transparent).toBe(true);
    expect(mat.depthWrite).toBe(true);
  });

  it('material bilik: fallback heartRest bila material GLB tanpa warna; opacity 0.22 saat konduksi', async () => {
    await render414({ tembusPandang: true });
    const mat = (await screen.findByTestId('mesh-ventricle_l')).props
      .material as MeshStandardMaterial;
    expect(mat.color.getHexString()).toBe('c96a6a');
    expect(mat.opacity).toBe(0.22);
    expect(mat.depthWrite).toBe(false);
  });

  it('material bilik: opacity 0.13 saat potongan (katup terlihat)', async () => {
    await render414({ potongan: true });
    const mat = (await screen.findByTestId('mesh-ventricle_l')).props
      .material as MeshStandardMaterial;
    expect(mat.opacity).toBe(0.13);
  });

  it('material pembuluh: art MeshPhysicalMaterial #B03A2E, koroner Standard #7E2A20', async () => {
    await render414({});
    const art = (await screen.findByTestId('mesh-pembuluh-VH_F_ascending_aorta'))
      .props.material as MeshStandardMaterial & {
      isMeshPhysicalMaterial: boolean;
      clearcoat: number;
    };
    expect(art.isMeshPhysicalMaterial).toBe(true);
    expect(art.color.getHexString()).toBe('b03a2e');
    expect(art.clearcoat).toBe(0.55);
    const kor = (await screen.findByTestId(
      'mesh-pembuluh-VH_F_left_anterior_descending_artery',
    )).props.material as MeshStandardMaterial & {
      isMeshStandardMaterial: boolean;
    };
    expect(kor.isMeshStandardMaterial).toBe(true);
    expect(kor.color.getHexString()).toBe('7e2a20');
  });

  it('jalur emas tampil di mode realistis saat tampilkanJalur, hilang saat mati', async () => {
    await render414({});
    expect(await screen.findByTestId('jalur-emas-internodal')).toBeTruthy();
    expect(await screen.findByTestId('simpul-emas-sa')).toBeTruthy();
    expect(await screen.findByTestId('simpul-emas-av')).toBeTruthy();
    expect(await screen.findByTestId('impuls-emas-3d')).toBeTruthy();
    expect(await screen.findByTestId('halo-impuls-3d')).toBeTruthy();

    await render414({ tampilkanJalur: false });
    expect(screen.queryByTestId('jalur-emas-internodal')).toBeNull();
    expect(screen.queryByTestId('simpul-emas-sa')).toBeNull();
    expect(screen.queryByTestId('impuls-emas-3d')).toBeNull();
    expect(screen.queryByTestId('halo-impuls-3d')).toBeNull();
  });

  it('jalur dalam pucat tetap ada di mode konduksi', async () => {
    await render414({ tembusPandang: true });
    expect(await screen.findByTestId('jalur-internodal')).toBeTruthy();
  });

  it('label chip: latar gelap + teks pucat + dot emas', async () => {
    await render414({ tampilkanLabel: true });
    const label = await screen.findByTestId('label-ventricle_l');
    const gaya = label.props.style as {
      backgroundColor: string;
      borderRadius: number;
    };
    expect(gaya.backgroundColor).toBe(WARNA_LABEL_CHIP.latar);
    expect(gaya.borderRadius).toBe(999);
    const teks = screen.getByText('Ventrikel kiri');
    expect((teks.props.style as { color: string }).color).toBe(
      WARNA_LABEL_CHIP.teks,
    );
    // Dot emas dicari lewat testID sendiri: children Pressable di RNTL
    // tersarang ([[dot, teks], PressabilityDebugView]) sehingga children[0]
    // bukan elemen dot.
    const dot = await screen.findByTestId('label-dot-ventricle_l');
    expect((dot.props.style as { backgroundColor: string }).backgroundColor).toBe(
      warnaSimulasi.nodeGlow,
    );
  });

  it('label jalur: 5 label PATH_LABELS tampil saat tampilkanJalur, hilang saat mati', async () => {
    await render414({ tampilkanLabel: true });
    for (const id of [
      'label-jalur-nodus-sa',
      'label-jalur-nodus-av',
      'label-jalur-berkas-his',
      'label-jalur-cabang-berkas',
      'label-jalur-serabut-purkinje',
    ]) {
      expect(await screen.findByTestId(id)).toBeTruthy();
    }

    await render414({ tampilkanLabel: true, tampilkanJalur: false });
    expect(screen.queryByTestId('label-jalur-nodus-sa')).toBeNull();
    expect(screen.queryByTestId('label-jalur-serabut-purkinje')).toBeNull();
  });
});

// T-415: kamera hidup + zoom rasio + ikuti-impuls berhenti saat zoom/reset.
describe('Kamera (T-415)', () => {
  async function render415(props?: {
    berjalan?: boolean;
    onAkhiriIkuti?: () => void;
  }): Promise<void> {
    mockMuat(DATA_PALSU);
    await render(
      <HeartView3D
        schedule={jadwal('normal')}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel={false}
        tembusPandang
        berjalan={props?.berjalan}
        onAkhiriIkuti={props?.onAkhiriIkuti}
      />,
    );
  }

  it("frameloop selalu 'always' — kamera hidup walau jeda (bukan demand)", async () => {
    await render415({ berjalan: false });
    const kanvas = await screen.findByTestId('canvas-3d');
    expect(kanvas.props.frameloop).toBe('always');
  });

  it("frameloop 'always' juga saat berjalan", async () => {
    await render415({ berjalan: true });
    const kanvas = await screen.findByTestId('canvas-3d');
    expect(kanvas.props.frameloop).toBe('always');
  });

  it('tekan zoom-masuk / zoom-keluar → onAkhiriIkuti dipanggil (endFollow mockup)', async () => {
    const panggilan: number[] = [];
    await render415({ onAkhiriIkuti: () => panggilan.push(1) });
    fireEvent.press(await screen.findByTestId('zoom-masuk'));
    fireEvent.press(await screen.findByTestId('zoom-keluar'));
    expect(panggilan.length).toBe(2);
  });

  it('tombol zoom bisa dipencet tanpa onAkhiriIkuti (prop opsional)', async () => {
    await render415({});
    fireEvent.press(await screen.findByTestId('zoom-masuk'));
    expect(await screen.findByTestId('canvas-3d')).toBeTruthy();
  });

  it('T-420: overlay panggung hanya zoom +/− (reset pindah ke kontrol pemutar)', async () => {
    await render415({});
    expect(screen.queryByTestId('reset-kamera')).toBeNull();
  });
});

// T-416: bola impuls emas kedua (impBall2 mockup) — tampil di fase sebar
// atrium + belah cabang + Purkinje, hilang di fase tahan AV.
describe('Bola impuls kedua (T-416)', () => {
  async function render416(waktuDetik: number): Promise<void> {
    mockMuat(DATA_PALSU);
    await render(
      <HeartView3D
        schedule={jadwal('normal')}
        getTime={() => waktuDetik}
        mode="normal"
        tampilkanLabel={false}
        tembusPandang
      />,
    );
  }

  it('t=30 ms (sebar atrium): bola kedua tampil (visible true)', async () => {
    await render416(0.03);
    const kedua = await screen.findByTestId('impuls-emas-kedua-3d');
    expect(kedua.props.visible).toBe(true);
    expect(await screen.findByTestId('impuls-emas-3d')).toBeTruthy();
  });

  it('t=100 ms (tahan AV): bola kedua hilang (visible false), bola utama tetap ada', async () => {
    await render416(0.1);
    const kedua = await screen.findByTestId('impuls-emas-kedua-3d');
    expect(kedua.props.visible).toBe(false);
    expect(await screen.findByTestId('impuls-emas-3d')).toBeTruthy();
  });

  it('t=155 ms (belah cabang): bola kedua tampil lagi', async () => {
    await render416(0.155);
    const kedua = await screen.findByTestId('impuls-emas-kedua-3d');
    expect(kedua.props.visible).toBe(true);
  });
});

// T-422: paritas impuls mockup — swap bola cabang (utama BbR, kedua BbL)
// + bola hilang setelah VENT_END (T-428: dulu VENT_START+50; fase
// Purkinje dihapus, tahan di ujung cabang selama QRS).
describe('Impuls mockup parity (T-422)', () => {
  async function render422(waktuDetik: number): Promise<void> {
    mockMuat(DATA_PALSU);
    await render(
      <HeartView3D
        schedule={jadwal('normal')}
        getTime={() => waktuDetik}
        mode="normal"
        tampilkanLabel={false}
        tembusPandang
      />,
    );
  }

  it('t=155 ms: bola utama di bb_r (kiri visual), bola kedua di bb_l (kanan visual)', async () => {
    await render422(0.155);
    const utama = await screen.findByTestId('impuls-emas-3d');
    const kedua = await screen.findByTestId('impuls-emas-kedua-3d');
    expect(utama.props.visible).toBe(true);
    expect(kedua.props.visible).toBe(true);
    // bb_r ke x negatif, bb_l ke x positif (JALUR heartGeometry).
    expect(utama.props.position[0]).toBeLessThan(0);
    expect(kedua.props.position[0]).toBeGreaterThan(0);
    // Posisi persis = ujung segmen yang dilewati (u=0,5 → titik tengah).
    expect(utama.props.position).toEqual([-0.16, -0.45, 0.12]);
    expect(kedua.props.position).toEqual([0.08, -0.5, 0.02]);
  });

  it('t=200 ms (hold sampai VENT_END): kedua bola tampil di ujung cabang', async () => {
    await render422(0.2);
    const utama = await screen.findByTestId('impuls-emas-3d');
    const kedua = await screen.findByTestId('impuls-emas-kedua-3d');
    expect(utama.props.visible).toBe(true);
    expect(kedua.props.visible).toBe(true);
    expect(utama.props.position).toEqual([-0.3, -0.85, 0.2]);
    expect(kedua.props.position).toEqual([0.4, -1, -0.02]);
  });

  it('t=260 ms (setelah VENT_END): kedua bola + halo hilang', async () => {
    await render422(0.26);
    const utama = await screen.findByTestId('impuls-emas-3d');
    const kedua = await screen.findByTestId('impuls-emas-kedua-3d');
    const halo = await screen.findByTestId('halo-impuls-3d');
    expect(utama.props.visible).toBe(false);
    expect(kedua.props.visible).toBe(false);
    expect(halo.props.visible).toBe(false);
  });
});

// T-418: status memuat terlihat + banner gagal jelas (bukan spinner
// tanpa teks / satu baris kecil).
describe('Loading + fallback jelas (T-418)', () => {
  async function render418(gagal: boolean): Promise<void> {
    mockMuat(null, gagal);
    await render(
      <HeartView3D
        schedule={jadwal('normal')}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel={false}
        tembusPandang
      />,
    );
  }

  it('memuat: teks persen + status per berkas tampil di panggung gelap (T-423: pola mockup "… X% dari berkas lokal …")', async () => {
    await render418(false);
    expect(
      await screen.findByText('Memuat jantung 3D… 0% dari berkas lokal assets/heart.glb'),
    ).toBeTruthy();
    expect(await screen.findByText('Jantung … · Pembuluh …')).toBeTruthy();
    const wadah = await screen.findByTestId('heart-view-3d-memuat');
    expect(wadah.props.style.backgroundColor).toBe(tema.light.panggung);
    expect(wadah.props.accessibilityLabel).toBe(SIMULASI_MEMUAT);
  });

  it('memuat pembuluh: persen 50–100 + jantung sudah ✓ (T-423)', async () => {
    mockMuat(null, false, 73, 'pembuluh');
    await render(
      <HeartView3D
        schedule={jadwal('normal')}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel={false}
        tembusPandang
      />,
    );
    expect(
      await screen.findByText(
        'Memuat pembuluh 3D… 73% dari berkas lokal assets/blood-vasculature.glb',
      ),
    ).toBeTruthy();
    expect(await screen.findByText('Jantung ✓ · Pembuluh …')).toBeTruthy();
  });

  it('parse: teks memproses + kedua berkas ✓ (T-423)', async () => {
    mockMuat(null, false, 100, 'parse');
    await render(
      <HeartView3D
        schedule={jadwal('normal')}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel={false}
        tembusPandang
      />,
    );
    expect(await screen.findByText('Memproses model 3D…')).toBeTruthy();
    expect(await screen.findByText('Jantung ✓ · Pembuluh ✓')).toBeTruthy();
  });

  it('gagal: banner cadangan + pahatan tampil (T-421: GLB-gagal → Pahatan, bukan 2D)', async () => {
    await render418(true);
    expect(await screen.findByTestId('banner-proc-cadangan')).toBeTruthy();
    expect(await screen.findByText(SIMULASI_GLB_GAGAL)).toBeTruthy();
    expect(await screen.findByTestId('mesh-pahatan-ventricle_l')).toBeTruthy();
    expect(screen.queryByTestId('jantung-2d')).toBeNull();
  });
});

describe('Label jalur tappable + chip mode khusus (T-425)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('ketuk label jalur Nodus AV → onPilihBagian dipanggil dengan id kebab', async () => {
    mockMuat(DATA_PALSU);
    const pilih = jest.fn();
    await render(
      <HeartView3D
        schedule={jadwal('normal')}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel
        tampilkanJalur
        tembusPandang
        onPilihBagian={pilih}
      />,
    );
    fireEvent.press(await screen.findByTestId('label-jalur-nodus-av'));
    expect(pilih).toHaveBeenCalledWith('nodus-av');
    fireEvent.press(await screen.findByTestId('label-jalur-berkas-his'));
    expect(pilih).toHaveBeenCalledWith('berkas-his');
  });

  it('chip Kent hanya di wpw; fokus hanya di pvc; sirkuit hanya di flutter', async () => {
    mockMuat(DATA_PALSU);
    const { rerender } = await render(
      <HeartView3D
        schedule={jadwal('normal')}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel
        tampilkanJalur
        tembusPandang
        onPilihBagian={() => {}}
      />,
    );
    expect(screen.queryByTestId('label-jalur-kent')).toBeNull();
    expect(screen.queryByTestId('label-jalur-fokus-ektopik')).toBeNull();
    expect(screen.queryByTestId('label-jalur-sirkuit-flutter')).toBeNull();
    rerender(
      <HeartView3D
        schedule={jadwal('wpw')}
        getTime={() => 0.1}
        mode="wpw"
        tampilkanLabel
        tampilkanJalur
        tembusPandang
        onPilihBagian={() => {}}
      />,
    );
    expect(await screen.findByTestId('label-jalur-kent')).toBeTruthy();
    expect(screen.queryByTestId('label-jalur-fokus-ektopik')).toBeNull();
    rerender(
      <HeartView3D
        schedule={jadwal('pvc')}
        getTime={() => 0.1}
        mode="pvc"
        tampilkanLabel
        tampilkanJalur
        tembusPandang
        onPilihBagian={() => {}}
      />,
    );
    expect(await screen.findByTestId('label-jalur-fokus-ektopik')).toBeTruthy();
    expect(screen.queryByTestId('label-jalur-kent')).toBeNull();
    rerender(
      <HeartView3D
        schedule={jadwal('atrial_flutter')}
        getTime={() => 0.1}
        mode="flutter"
        tampilkanLabel
        tampilkanJalur
        tembusPandang
        onPilihBagian={() => {}}
      />,
    );
    expect(await screen.findByTestId('label-jalur-sirkuit-flutter')).toBeTruthy();
    expect(screen.queryByTestId('label-jalur-fokus-ektopik')).toBeNull();
  });

  it('ketuk chip Kent → onPilihBagian dipanggil dengan id kent', async () => {
    mockMuat(DATA_PALSU);
    const pilih = jest.fn();
    await render(
      <HeartView3D
        schedule={jadwal('wpw')}
        getTime={() => 0.1}
        mode="wpw"
        tampilkanLabel
        tampilkanJalur
        tembusPandang
        onPilihBagian={pilih}
      />,
    );
    fireEvent.press(await screen.findByTestId('label-jalur-kent'));
    expect(pilih).toHaveBeenCalledWith('kent');
  });
});

describe('Semua label bisa diketuk + hitSlop 48dp (T-430)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('setiap chip label yang tampil: hitSlop 12 + ketuk → kartu info (onPilihBagian id kebab)', async () => {
    mockMuat(DATA_PALSU);
    const pilih = jest.fn();
    await render(
      <HeartView3D
        schedule={jadwal('normal')}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel
        tampilkanJalur
        tembusPandang
        onPilihBagian={pilih}
      />,
    );
    // Lima label jalur yang dikeluhkan Alvin (12:34 WIB) harus ada.
    for (const id of [
      'label-jalur-nodus-sa',
      'label-jalur-nodus-av',
      'label-jalur-berkas-his',
      'label-jalur-cabang-berkas',
      'label-jalur-serabut-purkinje',
    ]) {
      expect(await screen.findByTestId(id)).toBeTruthy();
    }
    // Tekan SEMUA chip yang tampil (bagian + pahatan + jalur) satu-satu.
    // (Titik emas di dalam chip — `${awalan}-dot-${id}` — bukan chip.)
    // Pola tekan HARUS findByTestId per chip (await di antaranya, ala
    // T-425): menekan node hasil queryAllByTestId dalam loop sinkron
    // meracuni render tes berikutnya di file ini (tree kosong — kelas
    // yang sama dengan T-408 yang harus di akhir).
    const idChip = screen
      .queryAllByTestId(/^label(-pahatan|-jalur)?-/)
      .map((c) => c.props.testID as string)
      .filter((id) => !id.includes('-dot-'));
    expect(idChip.length).toBeGreaterThanOrEqual(5);
    for (const id of idChip) {
      const c = await screen.findByTestId(id);
      // hitSlop 12 → area ketuk ~52dp (chip visual ~28dp + 24).
      // RNTL mengembalikan host View (tanpa hitSlop — Pressable
      // menyimpannya di composite); naik ke leluhur sampai ketemu.
      let leluhur: {
        props?: Record<string, unknown>;
        parent?: unknown;
      } | null = c as unknown as {
        props?: Record<string, unknown>;
        parent?: unknown;
      };
      let hitSlop: unknown;
      while (leluhur) {
        if (leluhur.props && 'hitSlop' in leluhur.props) {
          hitSlop = leluhur.props.hitSlop;
          break;
        }
        leluhur = (leluhur.parent ?? null) as {
          props?: Record<string, unknown>;
          parent?: unknown;
        } | null;
      }
      expect(hitSlop).toBe(12);
      fireEvent.press(c);
      expect(pilih).toHaveBeenCalledWith(
        id.replace(/^label(-pahatan|-jalur)?-/, ''),
      );
    }
});
});

describe('Jantung kelihatan di panggung gelap (T-426)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('fill + rim light ala mockup ada (arah + intensitas + warna token)', async () => {
    mockMuat(DATA_PALSU);
    await render(
      <HeartView3D
        schedule={jadwal('normal')}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel={false}
        tembusPandang
        onPilihBagian={() => {}}
      />,
    );
    const isi = await screen.findByTestId('cahaya-isi');
    expect(isi.props.position).toEqual([-3, 0.5, 2.5]);
    expect(isi.props.intensity).toBe(0.35);
    expect(isi.props.color).toBe('#FFD9C4');
    const tepi = await screen.findByTestId('cahaya-tepi');
    expect(tepi.props.position).toEqual([-1.5, 2.5, -3.5]);
    expect(tepi.props.intensity).toBe(0.6);
    expect(tepi.props.color).toBe('#FF9D8A');
  });

  it('latar scene = token panggung (bukan hitam — Canvas bisa buram)', async () => {
    mockMuat(DATA_PALSU);
    await render(
      <HeartView3D
        schedule={jadwal('normal')}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel={false}
        tembusPandang
        onPilihBagian={() => {}}
      />,
    );
    const latar = await screen.findByTestId('latar-panggung');
    expect(latar.props.args).toEqual(['#4A2A30']);
  });
});

describe('Warna panggung ala mockup (T-431)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  async function renderWarna() {
    mockMuat(DATA_PALSU);
    await render(
      <HeartView3D
        schedule={jadwal('normal')}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel={false}
        tembusPandang
        onPilihBagian={() => {}}
      />,
    );
  }

  it('ambient + key persis mockup (bukan 0.7 putih / 0.9 — itu yang memucatkan merah)', async () => {
    await renderWarna();
    const sekitar = await screen.findByTestId('cahaya-sekitar');
    expect(sekitar.props.intensity).toBe(0.5);
    expect(sekitar.props.color).toBe('#FFE9E2');
    const utama = await screen.findByTestId('cahaya-utama');
    expect(utama.props.position).toEqual([2.5, 3, 4]);
    expect(utama.props.intensity).toBe(1.15);
  });

  it('Canvas antialias + onCreated mengatur exposure 1.12', async () => {
    await renderWarna();
    const kanvas = await screen.findByTestId('canvas-3d');
    expect(kanvas.props.gl).toEqual({ antialias: true });
    const palsu = { toneMappingExposure: 1 };
    (kanvas.props.onCreated as (s: unknown) => void)({ gl: palsu });
    expect(palsu.toneMappingExposure).toBe(1.12);
  });

  it('bidang latar gradasi ada di belakang jantung (z -2.5)', async () => {
    await renderWarna();
    const latar = await screen.findByTestId('latar-gradasi');
    expect(latar.props.position).toEqual([0, 0.3, -2.5]);
  });
});

describe('Label anti-tabrakan + garis penunjuk (T-427)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  async function renderLabel() {
    mockMuat(DATA_PALSU);
    await render(
      <HeartView3D
        schedule={jadwal('normal')}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel
        tampilkanJalur
        tembusPandang
        onPilihBagian={() => {}}
      />,
    );
  }

  it('chip label di posisi px (bukan persen) — hasil tataLabel', async () => {
    await renderLabel();
    const chip = await screen.findByTestId('label-jalur-nodus-av');
    expect(typeof chip.props.style.left).toBe('number');
    expect(typeof chip.props.style.top).toBe('number');
  });

  it('garis penunjuk tampil untuk label yang tergeser', async () => {
    await renderLabel();
    // T-431: sapuan vertikal mockup menyebar klaster pusat (11 label di
    // panggung 320 px) — Berkas His ikut terdorong > 22 px dari
    // jangkarnya (dulu hampir tidak bergeser di resolusi 2D), jadi
    // garis penunjuknya tampil seperti label jalur lainnya.
    for (const id of [
      'nodus-sa',
      'nodus-av',
      'berkas-his',
      'cabang-berkas',
      'serabut-purkinje',
    ]) {
      expect(await screen.findByTestId(`garis-${id}`)).toBeTruthy();
    }
  });
});


describe('Bola impuls besar + jejak (T-428)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  async function renderBola() {
    mockMuat(DATA_PALSU);
    await render(
      <HeartView3D
        schedule={jadwal('normal')}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel
        tampilkanJalur
        tembusPandang
        onPilihBagian={() => {}}
      />,
    );
  }

  function jariBola(testID: string): number {
    const mesh = screen.getByTestId(testID);
    const geo = mesh.props.children;
    return (Array.isArray(geo) ? geo[0] : geo).props.args[0];
  }

  it('bola + halo 2× mockup (0,062 → 0,124; halo 0,115 → 0,23)', async () => {
    await renderBola();
    expect(jariBola('impuls-emas-3d')).toBe(JARI_BOLA_IMPULS);
    expect(jariBola('impuls-emas-3d')).toBe(0.124);
    expect(jariBola('impuls-emas-kedua-3d')).toBe(JARI_BOLA_IMPULS);
    expect(jariBola('halo-impuls-3d')).toBe(JARI_HALO_IMPULS);
    expect(jariBola('halo-impuls-3d')).toBe(0.23);
    expect(jariBola('impuls-3d')).toBe(JARI_BOLA_IMPULS_DALAM);
    expect(jariBola('impuls-3d')).toBe(0.1);
  });

  it('6 hantu jejak ada, jari sesuai JEJAK_IMPULS, awalnya tak terlihat', async () => {
    await renderBola();
    for (let i = 0; i < JEJAK_IMPULS.length; i++) {
      const hantu = await screen.findByTestId(`jejak-impuls-${i}`);
      expect(jariBola(`jejak-impuls-${i}`)).toBe(JEJAK_IMPULS[i].jari);
      // useFrame no-op di Jest — hantu diam di visible=false awal.
      expect(hantu.props.visible).toBe(false);
    }
    expect(screen.queryAllByTestId(/^jejak-impuls-/)).toHaveLength(6);
  });
});

describe('Label melayang mengikuti putaran + warna mockup (T-431)', () => {
  it('label pembuluh Aorta + Arteri pulmonal tampil di mode realistis', async () => {
    // Fixture DATA_PALSU tidak punya mesh pulmonary trunk — tambah satu
    // di sini (isolasi: MESH_PEMBULUH tidak diubah).
    const dataPembuluh: GlbTermuat = {
      ...DATA_PALSU,
      pembuluh: {
        mesh: [
          ...MESH_PEMBULUH,
          {
            nama: 'VH_F_pulmonary_trunk',
            geometri: {} as never,
            material: {} as never,
            pusat: [-0.5, 0.9, 0.1],
          },
        ],
      },
    };
    mockMuat(dataPembuluh);
    const pilih = jest.fn();
    await render(
      <HeartView3D
        schedule={jadwal('normal')}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel
        tampilkanPembuluh
        tembusPandang={false}
        onPilihBagian={pilih}
      />,
    );
    const aorta = await screen.findByTestId('label-aorta');
    expect(aorta.props.accessibilityLabel).toBe('Aorta');
    // Id pembuluh memakai kunci INFO_BAGIAN (arteri_pulmonal — garis
    // bawah, seperti ventricle_l/atrium_l), bukan kebab.
    expect(
      await screen.findByTestId('label-arteri_pulmonal'),
    ).toBeTruthy();
    fireEvent.press(aorta);
    expect(pilih).toHaveBeenCalledWith('aorta');
  });

  it('LapisanLabel mengikuti proyeksi (versi naik → chip pindah, sembunyi hilang)', async () => {
    const ref: {
      current: {
        versi: number;
        pusat: { x: number; y: number };
        label: {
          id: string;
          ax: number;
          ay: number;
          sembunyi: boolean;
          redup: boolean;
        }[];
      } | null;
    } = { current: null };
    await render(
      <LapisanLabel
        masuk={[
          {
            id: 'ventrikel-kiri',
            teks: 'Ventrikel kiri',
            x: 30,
            y: 60,
            jalur: false,
            jenis: 'bagian',
            jangkar: [0.3, -0.47, -0.05],
          },
          {
            id: 'atrium-kiri',
            teks: 'Atrium kiri',
            x: 65,
            y: 30,
            jalur: false,
            jenis: 'bagian',
            jangkar: [0.36, 0.58, -0.22],
          },
        ]}
        proyeksiRef={ref}
        ukuran={{ lebar: 328, tinggi: 320 }}
        onPilihBagian={() => {}}
      />,
    );
    const chip = await screen.findByTestId('label-ventrikel-kiri');
    const kiriStatis = chip.props.style.left;
    // Proyeksi baru: ventrikel bergeser (simulasi putaran), atrium
    // membelakangi kamera (sembunyi — aturan facing mockup).
    ref.current = {
      versi: 1,
      pusat: { x: 164, y: 160 },
      label: [
        { id: 'ventrikel-kiri', ax: 250, ay: 200, sembunyi: false, redup: false },
        { id: 'atrium-kiri', ax: 80, ay: 100, sembunyi: true, redup: false },
      ],
    };
    await waitFor(() => {
      const kini = screen.getByTestId('label-ventrikel-kiri');
      expect(kini.props.style.left).not.toBe(kiriStatis);
    });
    expect(screen.queryByTestId('label-atrium-kiri')).toBeNull();
  });
});

// T-433: overlay loading tahan sampai frame pertama (bukan setData).
describe('Overlay loading tahan sampai frame pertama (T-433)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    mockFrameCb.current = null;
  });

  it('data ada tapi frame belum keluar → overlay "Menampilkan jantung 3D…" (bukan layar hitam)', async () => {
    mockMuat(DATA_PALSU, false, 100, 'selesai');
    await render(
      <HeartView3D
        schedule={jadwal('normal')}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel={false}
        tembusPandang
      />,
    );
    expect(await screen.findByTestId('heart-view-3d-memuat')).toBeTruthy();
    expect(await screen.findByText('Menampilkan jantung 3D…')).toBeTruthy();
    expect(
      await screen.findByText('Jantung ✓ · Pembuluh ✓ · Menyiapkan tampilan…'),
    ).toBeTruthy();
    // Canvas sudah mount di bawah overlay (konteks GL dibuat lebih awal).
    expect(await screen.findByTestId('canvas-3d')).toBeTruthy();
  });

  it('frame pertama useFrame → overlay hilang', async () => {
    mockMuat(DATA_PALSU, false, 100, 'selesai');
    await render(
      <HeartView3D
        schedule={jadwal('normal')}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel={false}
        tembusPandang
      />,
    );
    expect(await screen.findByTestId('heart-view-3d-memuat')).toBeTruthy();
    expect(mockFrameCb.current).not.toBeNull();
    // Badan useFrame memakai ref mesh THREE (di Jest berupa host
    // instance) — pemanggilan langsung melempar di blok rotasi SETELAH
    // sinyal frame pertama dipanggil (sinyal ada di awal callback).
    // Yang diuji di sini hanya sinyalnya, bukan badan frame.
    try {
      mockFrameCb.current?.({}, 0.016);
    } catch {
      // Abaikan: artefak mock Jest, bukan perilaku app.
    }
    await waitFor(() =>
      expect(screen.queryByTestId('heart-view-3d-memuat')).toBeNull(),
    );
    expect(await screen.findByTestId('canvas-3d')).toBeTruthy();
  });

  it('frame kedua → log "frame pertama terpresentasi" (bukti loop maju)', async () => {
    const log = jest.spyOn(console, 'log').mockImplementation(() => {});
    mockMuat(DATA_PALSU, false, 100, 'selesai');
    await render(
      <HeartView3D
        schedule={jadwal('normal')}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel={false}
        tembusPandang
      />,
    );
    expect(mockFrameCb.current).not.toBeNull();
    // Panggil 2× (badan useFrame melempar di Jest — artefak mock,
    // ditangkap; sinyal sudah dipanggil di awal tiap callback).
    try {
      mockFrameCb.current?.({}, 0.016);
    } catch {
      // Abaikan: artefak mock Jest, bukan perilaku app.
    }
    try {
      mockFrameCb.current?.({}, 0.016);
    } catch {
      // Abaikan: artefak mock Jest, bukan perilaku app.
    }
    expect(log).toHaveBeenCalledWith(
      expect.stringContaining('frame pertama terpresentasi'),
    );
  });
});

// T-434: tombol zoom di luar heart-gesture (tak bisa dicuri PanResponder).
describe('Tombol zoom di luar heart-gesture (T-434)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('zoom-masuk/zoom-keluar bukan turunan heart-gesture', async () => {
    mockMuat(DATA_PALSU);
    await render(
      <HeartView3D
        schedule={jadwal('normal')}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel={false}
        tembusPandang
      />,
    );
    for (const id of ['zoom-masuk', 'zoom-keluar']) {
      const tombol = await screen.findByTestId(id);
      // Naik ke leluhur (pola hitSlop T-430): bila ada yang
      // ber-testID 'heart-gesture', tombol masih anak PanResponder.
      let leluhur: {
        props?: Record<string, unknown>;
        parent?: unknown;
      } | null = tombol as unknown as {
        props?: Record<string, unknown>;
        parent?: unknown;
      };
      let diDalamGesture = false;
      while (leluhur) {
        if (leluhur.props?.testID === 'heart-gesture') {
          diDalamGesture = true;
          break;
        }
        leluhur = (leluhur.parent ?? null) as {
          props?: Record<string, unknown>;
          parent?: unknown;
        } | null;
      }
      expect(diDalamGesture).toBe(false);
    }
  });
});

// T-435: label statis sementara frame GL belum jalan (diagnostik blank).
describe('Label statis sementara frame GL belum jalan (T-435)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('proyeksiRef null + label ada → log statis sekali', async () => {
    const log = jest.spyOn(console, 'log').mockImplementation(() => {});
    const ref: {
      current: {
        versi: number;
        pusat: { x: number; y: number };
        label: {
          id: string;
          ax: number;
          ay: number;
          sembunyi: boolean;
          redup: boolean;
        }[];
      } | null;
    } = { current: null };
    await render(
      <LapisanLabel
        masuk={[
          {
            id: 'ventrikel-kiri',
            teks: 'Ventrikel kiri',
            x: 30,
            y: 60,
            jalur: false,
            jenis: 'bagian',
            jangkar: [0.3, -0.47, -0.05],
          },
        ]}
        proyeksiRef={ref}
        ukuran={{ lebar: 328, tinggi: 320 }}
        onPilihBagian={() => {}}
      />,
    );
    await waitFor(() =>
      expect(log).toHaveBeenCalledWith(
        '[simulasi-3d] label statis — proyeksiRef null (frame GL belum jalan)',
      ),
    );
    // Sekali saja — tick berikutnya tidak mengulang log.
    const jumlah = log.mock.calls.filter(
      (c) =>
        c[0] ===
        '[simulasi-3d] label statis — proyeksiRef null (frame GL belum jalan)',
    ).length;
    expect(jumlah).toBe(1);
  });
});

