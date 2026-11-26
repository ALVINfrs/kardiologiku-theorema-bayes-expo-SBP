// T-412: tab Simulasi 3D-first — panggung + pemilih irama (bukan daftar).
// Jest + RNTL. Harness sama seperti Simulasi.test.tsx (mock haptics, mock
// factory R3F, DATA_PALSU, reset store; TANPA restoreAllMocks di afterEach
// — pelajaran T-408 #3).
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { KB } from '../../knowledge/seed';
import { CIRI_IRAMA } from '../../content/ciriIrama';
import { MEKANISME_IRAMA } from '../../content/mekanismeIrama';
import {
  SIMULASI_KONDUKSI,
  SIMULASI_MEKA_ANGKA,
  SIMULASI_MEKA_EKG,
  SIMULASI_MEKA_JALUR,
  SIMULASI_MODE_KATUP_JELAS,
  SIMULASI_MODE_KONDUKSI_JELAS,
  SIMULASI_MODE_REALISTIS_JELAS,
  SIMULASI_PILIH_IRAMA,
  SIMULASI_POTONGAN,
} from '../../content/strings';
import { usePengaturanGerak } from '../../store/pengaturan';
import { useSimulasi } from '../../store/simulasi';
import * as MuatGlb from '../sim/muatGlb';
import type { GlbTermuat } from '../sim/muatGlb';
import TabSimulasi from '../../../app/(tabs)/simulasi';

jest.mock('expo-haptics', () => ({
  __esModule: true,
  selectionAsync: jest.fn(async () => undefined),
  impactAsync: jest.fn(async () => undefined),
  notificationAsync: jest.fn(async () => undefined),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
  NotificationFeedbackType: { Error: 'error', Success: 'success', Warning: 'warning' },
}));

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

// Data GLB palsu (bentuk sama seperti tes T-405).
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

describe('Tab Simulasi 3D-first (T-412)', () => {
  beforeEach(() => {
    useSimulasi.setState({ iramaId: 'normal', berjalan: false, kecepatan: 1, haptic: true });
    usePengaturanGerak.setState({ manual: null, tampilan3d: true });
    jest.spyOn(MuatGlb, 'useMuatGlb').mockReturnValue({ data: DATA_PALSU, gagal: false });
  });

  afterEach(() => {
    usePengaturanGerak.setState({ manual: null, tampilan3d: true });
  });

  it('tab membuka panggung: judul Irama Sinus Normal + HeartView 3D + strip + pemilih', async () => {
    await render(<TabSimulasi />);
    expect(await screen.findByTestId('heart-view-3d')).toBeTruthy();
    expect(await screen.findByTestId('ekg-strip-simulasi')).toBeTruthy();
    // Judul + tombol pemilih sama-sama menampilkan nama irama aktif.
    const namaNormal = KB.hipotesis.find((h) => h.id === 'normal')?.nama ?? '';
    expect(await screen.findAllByText(namaNormal)).toHaveLength(2);
    expect(screen.getByLabelText(SIMULASI_PILIH_IRAMA)).toBeTruthy();
  });

  it('panel Apa yang terjadi: deskripsi seed + ciri mekanisme', async () => {
    await render(<TabSimulasi />);
    const normal = KB.hipotesis.find((h) => h.id === 'normal');
    expect(await screen.findByText(normal?.deskripsi ?? '')).toBeTruthy();
    expect(await screen.findByText(CIRI_IRAMA.normal)).toBeTruthy();
  });

  it('panel mekanisme: 3 seksi tampil untuk normal (T-419)', async () => {
    await render(<TabSimulasi />);
    expect(await screen.findByText(SIMULASI_MEKA_JALUR)).toBeTruthy();
    expect(await screen.findByText(MEKANISME_IRAMA.normal.jalur)).toBeTruthy();
    expect(await screen.findByText(SIMULASI_MEKA_EKG)).toBeTruthy();
    expect(await screen.findByText(MEKANISME_IRAMA.normal.ekg)).toBeTruthy();
    expect(await screen.findByText(SIMULASI_MEKA_ANGKA)).toBeTruthy();
    expect(await screen.findByText(MEKANISME_IRAMA.normal.angka)).toBeTruthy();
  });

  it('ketuk pemilih → 12 opsi muncul', async () => {
    await render(<TabSimulasi />);
    fireEvent.press(screen.getByLabelText(SIMULASI_PILIH_IRAMA));
    for (const h of KB.hipotesis) {
      expect(await screen.findByTestId(`pemilih-irama-opsi-${h.id}`)).toBeTruthy();
    }
  });

  it('pilih FA → panggung berganti + pemilih tertutup', async () => {
    await render(<TabSimulasi />);
    fireEvent.press(screen.getByLabelText(SIMULASI_PILIH_IRAMA));
    fireEvent.press(await screen.findByTestId('pemilih-irama-opsi-fibrilasi_atrium'));
    // Readout Denyut ikut berganti (FA 110 bpm; normal 75 bpm) — tunggu
    // render ulang (pelajaran T-411 #5: baca tree lewat waitFor).
    await waitFor(() =>
      expect(screen.getByTestId('bacaan-denyut').props.children).toBe('110 bpm'),
    );
    await waitFor(() =>
      expect(screen.queryByTestId('pemilih-irama-opsi-fibrilasi_atrium')).toBeNull(),
    );
  });

  it('ketuk pemilih 2× → buka lalu tutup', async () => {
    await render(<TabSimulasi />);
    fireEvent.press(screen.getByLabelText(SIMULASI_PILIH_IRAMA));
    expect(await screen.findByTestId('pemilih-irama-opsi-normal')).toBeTruthy();
    fireEvent.press(screen.getByLabelText(SIMULASI_PILIH_IRAMA));
    await waitFor(() =>
      expect(screen.queryByTestId('pemilih-irama-opsi-normal')).toBeNull(),
    );
  });
});

// T-417: mode tampilan eksklusif ala mockup (default Realistis) +
// keterangan fungsi mode aktif.
describe('Mode tampilan (T-417)', () => {
  beforeEach(() => {
    useSimulasi.setState({ iramaId: 'normal', berjalan: false, kecepatan: 1, haptic: true });
    usePengaturanGerak.setState({ manual: null, tampilan3d: true });
    jest.spyOn(MuatGlb, 'useMuatGlb').mockReturnValue({ data: DATA_PALSU, gagal: false });
  });

  it('default Realistis: caption realistis tampil, jalur dalam tidak ada, opacity bilik 1', async () => {
    await render(<TabSimulasi />);
    expect(await screen.findByText(SIMULASI_MODE_REALISTIS_JELAS)).toBeTruthy();
    expect(screen.queryByTestId('jalur-internodal')).toBeNull();
    const bilik = await screen.findByTestId('mesh-ventricle_l');
    expect(bilik.props.material.opacity).toBe(1);
  });

  it('tap Konduksi → jalur dalam tampil + opacity bilik 0,22 + caption konduksi', async () => {
    await render(<TabSimulasi />);
    fireEvent.press(screen.getByText(SIMULASI_KONDUKSI));
    expect(await screen.findByTestId('jalur-internodal')).toBeTruthy();
    expect(await screen.findByText(SIMULASI_MODE_KONDUKSI_JELAS)).toBeTruthy();
    const bilik = await screen.findByTestId('mesh-ventricle_l');
    expect(bilik.props.material.opacity).toBe(0.22);
  });

  it('tap Katup & dinding → katup-mitral tampil + opacity bilik 0,13 + caption katup', async () => {
    await render(<TabSimulasi />);
    fireEvent.press(screen.getByText(SIMULASI_POTONGAN));
    expect(await screen.findByTestId('katup-mitral')).toBeTruthy();
    expect(await screen.findByText(SIMULASI_MODE_KATUP_JELAS)).toBeTruthy();
    const bilik = await screen.findByTestId('mesh-ventricle_l');
    expect(bilik.props.material.opacity).toBe(0.13);
  });
});
