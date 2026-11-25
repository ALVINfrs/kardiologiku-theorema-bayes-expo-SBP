// HeartView 3D (T-405): struktur, mode, label, tap, fallback — Jest.
// R3F di-mock (Canvas → View; useFrame no-op); GLB dimuat lewat hook
// useMuatGlb yang di-spyOn. Animasi useFrame TIDAK diamati di Jest.
import { render, screen } from '@testing-library/react-native';
import { buatJadwal } from '../../sim/beatSchedule';
import { iramaDariId } from '../../sim/rhythms';
import type { BeatSchedule } from '../../sim/beatSchedule';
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
  });
});
