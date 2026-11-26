// T-410: tur terpandu — overlay kartu langkah di atas pemutar.
// Jest + RNTL. Render PemutarSimulasi (irama FA via mock expo-router).
// Harness pola Simulasi.test.tsx: R3F di-mock, useMuatGlb di-spyOn di
// beforeEach; afterEach TANPA restoreAllMocks (fenomena 3 T-408/T-411:
// reset store me-render ulang pohon terpasang sementara spy dipulihkan).
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import { TUR } from '../../content/turSimulasi';
import {
  SIMULASI_JEDA,
  SIMULASI_PUTAR,
  SIMULASI_TUR_KELUAR,
  SIMULASI_TUR_KEMBALI,
  SIMULASI_TUR_LANJUT,
  SIMULASI_TUR_MULAI,
  SIMULASI_TUR_SELESAI,
} from '../../content/strings';
import { usePengaturanGerak } from '../../store/pengaturan';
import { useSimulasi } from '../../store/simulasi';
import * as MuatGlb from '../sim/muatGlb';
import type { GlbTermuat } from '../sim/muatGlb';
import PemutarSimulasi from '../../../app/simulasi/[irama]';

jest.mock('expo-haptics', () => ({
  __esModule: true,
  selectionAsync: jest.fn(async () => undefined),
  impactAsync: jest.fn(async () => undefined),
  notificationAsync: jest.fn(async () => undefined),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
  NotificationFeedbackType: { Error: 'error', Success: 'success', Warning: 'warning' },
}));

const mockDorong = jest.fn();
const mockGanti = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockDorong, replace: mockGanti }),
  useLocalSearchParams: () => ({ irama: 'fibrilasi_atrium' }),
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

const TUR_FA = TUR.fibrilasi_atrium;

describe('Tur terpandu (T-410)', () => {
  beforeEach(() => {
    mockDorong.mockClear();
    mockGanti.mockClear();
    jest.mocked(Haptics.impactAsync).mockClear();
    useSimulasi.setState({ iramaId: 'normal', berjalan: false, kecepatan: 1, haptic: true });
    usePengaturanGerak.setState({ manual: null, tampilan3d: true });
    jest.spyOn(MuatGlb, 'useMuatGlb').mockReturnValue({ data: DATA_PALSU, gagal: false, progres: 0, fase: 'jantung' });
  });

  afterEach(() => {
    // Tanpa restoreAllMocks — lihat kepala file.
    usePengaturanGerak.setState({ manual: null, tampilan3d: true });
  });

  it('Mulai tur → langkah 1 tampil + jadwal dijeda', async () => {
    await render(<PemutarSimulasi />);
    fireEvent.press(await screen.findByText(SIMULASI_PUTAR));
    expect(await screen.findByText(SIMULASI_JEDA)).toBeTruthy();
    fireEvent.press(await screen.findByText(SIMULASI_TUR_MULAI));
    expect(await screen.findByText(TUR_FA[0].judul)).toBeTruthy();
    // Dijeda: tombol putar kembali berlabel 'Putar'.
    expect(await screen.findByText(SIMULASI_PUTAR)).toBeTruthy();
  });

  it('Lanjut → langkah 2; Kembali → langkah 1', async () => {
    await render(<PemutarSimulasi />);
    fireEvent.press(await screen.findByText(SIMULASI_TUR_MULAI));
    expect(await screen.findByText(TUR_FA[0].judul)).toBeTruthy();
    fireEvent.press(await screen.findByText(SIMULASI_TUR_LANJUT));
    expect(await screen.findByText(TUR_FA[1].judul)).toBeTruthy();
    fireEvent.press(await screen.findByText(SIMULASI_TUR_KEMBALI));
    expect(await screen.findByText(TUR_FA[0].judul)).toBeTruthy();
  });

  it('Langkah terakhir → Selesai → overlay hilang + jadwal lanjut berjalan', async () => {
    await render(<PemutarSimulasi />);
    fireEvent.press(await screen.findByText(SIMULASI_PUTAR));
    fireEvent.press(await screen.findByText(SIMULASI_TUR_MULAI));
    for (let i = 1; i < TUR_FA.length; i += 1) {
      fireEvent.press(await screen.findByText(SIMULASI_TUR_LANJUT));
    }
    expect(await screen.findByText(TUR_FA[TUR_FA.length - 1].judul)).toBeTruthy();
    expect(await screen.findByText(SIMULASI_TUR_SELESAI)).toBeTruthy();
    fireEvent.press(await screen.findByText(SIMULASI_TUR_SELESAI));
    await waitFor(() => expect(screen.queryByText(TUR_FA[0].judul)).toBeNull());
    // Lanjut berjalan: tombol putar berlabel 'Jeda'.
    expect(await screen.findByText(SIMULASI_JEDA)).toBeTruthy();
  });

  it('Keluar di tengah tur → overlay hilang + jadwal lanjut berjalan', async () => {
    await render(<PemutarSimulasi />);
    fireEvent.press(await screen.findByText(SIMULASI_PUTAR));
    fireEvent.press(await screen.findByText(SIMULASI_TUR_MULAI));
    expect(await screen.findByText(TUR_FA[0].judul)).toBeTruthy();
    fireEvent.press(await screen.findByText(SIMULASI_TUR_KELUAR));
    await waitFor(() => expect(screen.queryByText(TUR_FA[0].judul)).toBeNull());
    expect(await screen.findByText(SIMULASI_JEDA)).toBeTruthy();
  });
});
