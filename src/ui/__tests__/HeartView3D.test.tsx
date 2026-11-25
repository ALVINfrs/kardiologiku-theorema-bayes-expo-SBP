// HeartView 3D (T-405): struktur, mode, label, tap, fallback — Jest.
// R3F di-mock (Canvas → View; useFrame no-op); GLB dimuat lewat hook
// useMuatGlb yang di-spyOn. Animasi useFrame TIDAK diamati di Jest.
import { render, screen } from '@testing-library/react-native';
import { buatJadwal } from '../../sim/beatSchedule';
import { iramaDariId } from '../../sim/rhythms';
import type { BeatSchedule } from '../../sim/beatSchedule';
import { SIMULASI_2D_GAGAL } from '../../content/strings';
import * as MuatGlb from '../sim/muatGlb';
import type { GlbTermuat } from '../sim/muatGlb';
import { HeartView3D } from '../sim/HeartView3D';

jest.mock('@react-three/fiber/native', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- require di dalam factory mock
  const React = require('react');
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- require di dalam factory mock
  const { View } = require('react-native');
  return {
    Canvas: ({ children, testID }: { children?: unknown; testID?: string }) => (
      <View testID={testID ?? 'r3f-canvas'}>{children as never}</View>
    ),
    useFrame: () => {},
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

function mockMuat(data: GlbTermuat | null, gagal = false): void {
  jest.spyOn(MuatGlb, 'useMuatGlb').mockReturnValue({ data, gagal });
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

  it('tembusPandang=false → bilik opacity 0,9 + jalur disembunyikan; true → 0,5 + jalur terlihat', async () => {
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
    expect(bilik.props.material.opacity).toBe(0.9);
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
    expect(bilik2.props.material.opacity).toBe(0.5);
    expect(await screen.findByTestId('jalur-internodal')).toBeTruthy();
  });

  it('GLB gagal muat → fallback 2D, bukan layar kosong', async () => {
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
    expect(await screen.findByTestId('jantung-2d')).toBeTruthy();
    expect(screen.queryByTestId('canvas-3d')).toBeNull();
    expect(await screen.findByText(SIMULASI_2D_GAGAL)).toBeTruthy();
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
