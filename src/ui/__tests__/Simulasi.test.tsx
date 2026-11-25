// T-406: layar Simulasi — daftar 12 irama + pemutar sinkron (§12.6).
// Jest + RNTL. R3F di-mock (Canvas → View); GLB lewat useMuatGlb yang di-spyOn.
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import { KB } from '../../knowledge/seed';
import { buatJadwal } from '../../sim/beatSchedule';
import { posisiImpuls } from '../../sim/konduksi';
import { polaIrama } from '../../sim/polaStrip';
import { iramaDariId } from '../../sim/rhythms';
import { SIMULASI_NOTE } from '../../content/strings';
import { usePengaturanGerak } from '../../store/pengaturan';
import { useSimulasi } from '../../store/simulasi';
import * as MuatGlb from '../sim/muatGlb';
import type { GlbTermuat } from '../sim/muatGlb';
import DaftarSimulasi from '../../../app/(tabs)/simulasi';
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

describe('Simulasi (T-406)', () => {
  beforeEach(() => {
    mockDorong.mockClear();
    mockGanti.mockClear();
    useSimulasi.setState({ iramaId: 'normal', berjalan: false, kecepatan: 1, haptic: true });
    jest.spyOn(MuatGlb, 'useMuatGlb').mockReturnValue({ data: DATA_PALSU, gagal: false });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('daftar menampilkan 12 kartu + strip mini tiap irama', async () => {
    await render(<DaftarSimulasi />);
    for (const h of KB.hipotesis) {
      await expect(screen.findByText(h.nama)).resolves.toBeTruthy();
      expect(screen.getByTestId(`strip-mini-${polaIrama(h.id)}`)).toBeTruthy();
    }
  });

  it('ketuk kartu fibrilasi_atrium → push /simulasi/fibrilasi_atrium', async () => {
    await render(<DaftarSimulasi />);
    fireEvent.press(await screen.findByTestId('kartu-irama-fibrilasi_atrium'));
    expect(mockDorong).toHaveBeenCalledWith('/simulasi/fibrilasi_atrium');
  });

  it('pemutar: EkgStrip + HeartView ada + tombol Putar', async () => {
    await render(<PemutarSimulasi />);
    expect(await screen.findByTestId('ekg-strip-simulasi')).toBeTruthy();
    expect(await screen.findByTestId('heart-view-3d')).toBeTruthy();
    expect(await screen.findByText('Putar')).toBeTruthy();
  });

  it('tekan Putar → berjalan true, teks jadi Jeda', async () => {
    await render(<PemutarSimulasi />);
    fireEvent.press(await screen.findByText('Putar'));
    expect(useSimulasi.getState().berjalan).toBe(true);
    await expect(screen.findByText('Jeda')).resolves.toBeTruthy();
  });

  it('chip 0,5x → kecepatan 0,5', async () => {
    await render(<PemutarSimulasi />);
    fireEvent.press(await screen.findByText('0,5x'));
    expect(useSimulasi.getState().kecepatan).toBe(0.5);
  });

  it('panel menampilkan deskripsi seed FA + SIMULASI_NOTE', async () => {
    await render(<PemutarSimulasi />);
    const fa = KB.hipotesis.find((h) => h.id === 'fibrilasi_atrium');
    await expect(screen.findByText(fa?.deskripsi ?? '')).resolves.toBeTruthy();
    // SIMULASI_NOTE tampil 2x: di bawah strip + di panel "Apa yang terjadi?".
    await waitFor(() => expect(screen.getAllByText(SIMULASI_NOTE)).toHaveLength(2));
  });

  it('toggle label P/QRS/T ada', async () => {
    await render(<PemutarSimulasi />);
    for (const label of ['P', 'QRS', 'T']) {
      await expect(screen.findByText(label)).resolves.toBeTruthy();
    }
  });
});

describe('Haptic + reduceMotion (T-408)', () => {
  beforeEach(() => {
    jest.mocked(Haptics.impactAsync).mockClear();
    // Reset store simulasi juga (bukan hanya pengaturan): tes sebelumnya
    // menekan Putar (berjalan=true) — tanpa reset, tes berikut me-mount
    // dengan berjalan=true dan label tombol jadi 'Jeda'.
    useSimulasi.setState({ iramaId: 'normal', berjalan: false, kecepatan: 1, haptic: true });
    usePengaturanGerak.setState({ manual: null, tampilan3d: true });
    jest.spyOn(MuatGlb, 'useMuatGlb').mockReturnValue({ data: DATA_PALSU, gagal: false });
  });

  afterEach(() => {
    usePengaturanGerak.setState({ manual: null, tampilan3d: true });
  });

  // Timer ASLI (bukan fake): RNTL waitFor + fake timers di berkas yang sama
  // membuat findBy* tes berikut menggantung (isu RNTL #830). Jam pemutar
  // 16 ms — VENT_START pertama FA di 160 ms, berikut di ~705 ms, jadi
  // jendela tunggu 300 ms setelah getar pertama aman dari getar kedua.
  it('reduceMotion: Putar tidak menjalankan jam (berjalan tetap false)', async () => {
    usePengaturanGerak.setState({ manual: true });
    await render(<PemutarSimulasi />);
    await screen.findByText('Putar');
    fireEvent.press(screen.getByText('Putar'));
    expect(useSimulasi.getState().berjalan).toBe(false);
  });

  it('reduceMotion: impuls awal statis di posisi SA', async () => {
    usePengaturanGerak.setState({ manual: true });
    await render(<PemutarSimulasi />);
    const s = buatJadwal(iramaDariId('fibrilasi_atrium'), 30000, 1);
    const p0 = posisiImpuls(s, 0);
    expect(p0).not.toBeNull();
    expect(p0?.jalurId).toBe('internodal');
    const mesh = await screen.findByTestId('impuls-3d');
    expect(mesh.props.position).toEqual(p0 ? [p0.x, p0.y, p0.z] : [0, 0, 0]);
  });

  it('jam melewati VENT_START saat berjalan + haptic aktif → getar 1×', async () => {
    await render(<PemutarSimulasi />);
    await screen.findByText('Putar');
    fireEvent.press(screen.getByText('Putar'));
    await waitFor(() => expect(Haptics.impactAsync).toHaveBeenCalledTimes(1), {
      timeout: 3000,
    });
    expect(Haptics.impactAsync).toHaveBeenCalledWith('light');
    await new Promise((r) => setTimeout(r, 300));
    expect(Haptics.impactAsync).toHaveBeenCalledTimes(1);
  });

  it('haptic dimatikan (chip) → jam melewati VENT_START tanpa getar', async () => {
    await render(<PemutarSimulasi />);
    await screen.findByText('Putar');
    fireEvent.press(screen.getByText('Haptic'));
    expect(useSimulasi.getState().haptic).toBe(false);
    fireEvent.press(screen.getByText('Putar'));
    await new Promise((r) => setTimeout(r, 500));
    expect(Haptics.impactAsync).not.toHaveBeenCalled();
  });


});
