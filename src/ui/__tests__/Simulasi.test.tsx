// T-406: layar Simulasi — daftar 12 irama + pemutar sinkron (§12.6).
// Jest + RNTL. R3F di-mock (Canvas → View); GLB lewat useMuatGlb yang di-spyOn.
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Dimensions, ScrollView } from 'react-native';
import * as Haptics from 'expo-haptics';
import { KB } from '../../knowledge/seed';
import { buatJadwal } from '../../sim/beatSchedule';
import { posisiImpuls } from '../../sim/konduksi';
import { iramaDariId } from '../../sim/rhythms';
import { INFO_BAGIAN } from '../../content/infoBagian';
import { CIRI_IRAMA } from '../../content/ciriIrama';
import { kaitanIrama } from '../../content/kaitanIrama';
import { MEKANISME_IRAMA } from '../../content/mekanismeIrama';
import {
  SIMULASI_BAGIAN_APA_ITU,
  SIMULASI_BAGIAN_FUNGSI,
  SIMULASI_BAGIAN_KAITAN,
  SIMULASI_BAGIAN_TUTUP,
  SIMULASI_JEDA,
  SIMULASI_KETUK_INFO,
  SIMULASI_NOTE,
  SIMULASI_PUTAR,
  SIMULASI_SUMBER_PAHATAN,
} from '../../content/strings';
import { usePengaturanGerak } from '../../store/pengaturan';
import { useSimulasi } from '../../store/simulasi';
import { warnaSimulasi } from '../theme';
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
// T-412: param irama bisa diubah per tes (pin wrapper id-tak-dikenal).
const mockIrama = { value: 'fibrilasi_atrium' };
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockDorong, replace: mockGanti }),
  useLocalSearchParams: () => ({ irama: mockIrama.value }),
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
    mockIrama.value = 'fibrilasi_atrium';
    useSimulasi.setState({ iramaId: 'normal', berjalan: false, kecepatan: 1, haptic: true });
    jest.spyOn(MuatGlb, 'useMuatGlb').mockReturnValue({ data: DATA_PALSU, gagal: false, progres: 0, fase: 'jantung' });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('pemutar: EkgStrip + HeartView ada + tombol Putar', async () => {
    await render(<PemutarSimulasi />);
    expect(await screen.findByTestId('ekg-strip-simulasi')).toBeTruthy();
    expect(await screen.findByTestId('heart-view-3d')).toBeTruthy();
    expect(await screen.findByText(SIMULASI_PUTAR)).toBeTruthy();
  });

  it('tekan Putar → berjalan true, teks jadi Jeda', async () => {
    await render(<PemutarSimulasi />);
    fireEvent.press(await screen.findByText(SIMULASI_PUTAR));
    expect(useSimulasi.getState().berjalan).toBe(true);
    await expect(screen.findByText(SIMULASI_JEDA)).resolves.toBeTruthy();
  });

  it('chip 0,5× → kecepatan 0,5', async () => {
    await render(<PemutarSimulasi />);
    fireEvent.press(await screen.findByText('0,5×'));
    expect(useSimulasi.getState().kecepatan).toBe(0.5);
  });

  it('panel menampilkan deskripsi seed FA + ciri mekanisme + SIMULASI_NOTE', async () => {
    await render(<PemutarSimulasi />);
    const fa = KB.hipotesis.find((h) => h.id === 'fibrilasi_atrium');
    await expect(screen.findByText(fa?.deskripsi ?? '')).resolves.toBeTruthy();
    await expect(screen.findByText(CIRI_IRAMA.fibrilasi_atrium)).resolves.toBeTruthy();
    // T-419: 3 seksi mekanisme FA tampil.
    await expect(screen.findByText(MEKANISME_IRAMA.fibrilasi_atrium.jalur)).resolves.toBeTruthy();
    await expect(screen.findByText(MEKANISME_IRAMA.fibrilasi_atrium.ekg)).resolves.toBeTruthy();
    await expect(screen.findByText(MEKANISME_IRAMA.fibrilasi_atrium.angka)).resolves.toBeTruthy();
    // SIMULASI_NOTE tampil 2x: di bawah strip + di panel "Apa yang terjadi?".
    await waitFor(() => expect(screen.getAllByText(SIMULASI_NOTE)).toHaveLength(2));
  });

  it('toggle label P/QRS/T ada', async () => {
    await render(<PemutarSimulasi />);
    await expect(screen.findByText('P')).resolves.toBeTruthy();
    // T-411: 'QRS' muncul 2× — chip label + label readout (SIMULASI_QRS).
    expect(await screen.findAllByText('QRS')).toHaveLength(2);
    await expect(screen.findByText('T')).resolves.toBeTruthy();
  });

  // T-414: judul tidak menabrak status bar (screenshot Alvin 08:25 WIB).
  it('ScrollView pemutar punya padding atas (status bar)', async () => {
    await render(<PemutarSimulasi />);
    const gulir = await screen.findByTestId('pemutar-simulasi');
    const gaya = gulir.props.contentContainerStyle as {
      paddingTop?: number;
    };
    expect(typeof gaya.paddingTop).toBe('number');
    expect(gaya.paddingTop ?? 0).toBeGreaterThanOrEqual(16);
  });

  // T-412 (pin wrapper): id tak dikenal → replace ke tab Simulasi.
  it('id tak dikenal → replace ke /(tabs)/simulasi', async () => {
    mockIrama.value = 'tidak-ada';
    await render(<PemutarSimulasi />);
    await waitFor(() => expect(mockGanti).toHaveBeenCalledWith('/(tabs)/simulasi'));
  });
});

describe('Paritas mockup (T-411)', () => {
  beforeEach(() => {
    mockIrama.value = 'fibrilasi_atrium';
    useSimulasi.setState({ iramaId: 'normal', berjalan: false, kecepatan: 1, haptic: true });
    usePengaturanGerak.setState({ manual: null, tampilan3d: true });
    jest.spyOn(MuatGlb, 'useMuatGlb').mockReturnValue({ data: DATA_PALSU, gagal: false, progres: 0, fase: 'jantung' });
  });

  afterEach(() => {
    // Tanpa restoreAllMocks (pelajaran T-408 fenomena 3): reset store di
    // bawah me-render ulang tree yang masih ter-mount; spy useMuatGlb harus
    // tetap terpasang agar jumlah hook konsisten (mock 0 vs asli 3).
    // beforeEach me-spy ulang tiap tes (idempotent).
    usePengaturanGerak.setState({ manual: null, tampilan3d: true });
  });

  it('readouts FA: Denyut 110 bpm, PR —, QRS 90 ms, QTc 400 ms, Fase Atrium bergetar', async () => {
    await render(<PemutarSimulasi />);
    expect((await screen.findByTestId('bacaan-denyut')).props.children).toBe('110 bpm');
    expect((await screen.findByTestId('bacaan-pr')).props.children).toBe('—');
    expect((await screen.findByTestId('bacaan-qrs')).props.children).toBe('90 ms');
    expect((await screen.findByTestId('bacaan-qtc')).props.children).toBe('400 ms');
    // T-422: teks fase deskriptif — FA di t=0 (di luar gV) = atrium bergetar.
    expect((await screen.findByTestId('bacaan-fase')).props.children).toBe(
      'Atrium bergetar (banyak wavelet)',
    );
  });

  it('tap badge + legenda warna ada', async () => {
    await render(<PemutarSimulasi />);
    expect(await screen.findByText(SIMULASI_KETUK_INFO)).toBeTruthy();
    for (const label of [
      'Otot jantung',
      'Arteri koroner',
      'Aorta & arteri pulmonal',
      'Vena kava & vena pulmonal',
      'Katup & otot papilaris',
      'Bagian terpilih',
      'Impuls / nodus aktif',
      'Jalur Kent',
      'Fokus ektopik',
    ]) {
      expect(await screen.findByText(label)).toBeTruthy();
    }
  });

  it('tap mesh ventricle_l → kartu detail ventrikel kiri; Tutup detail → kartu hilang', async () => {
    await render(<PemutarSimulasi />);
    const mesh = await screen.findByTestId('mesh-ventricle_l');
    // Panggil onClick telanjang (tanpa act()): sync act() di sini tidak
    // mem-flush pembaruan state (lihat probe T-411); findByText di bawah
    // menunggu render ulang.
    mesh.props.onClick({});
    const info = INFO_BAGIAN.ventrikel_kiri;
    expect(await screen.findByText(info.nama)).toBeTruthy();
    expect(await screen.findByText(info.desk)).toBeTruthy();
    // T-425: kartu 3 seksi — ringkas + Apa itu? + Fungsinya (dulu 'Peran:').
    expect(await screen.findByText(info.ringkas)).toBeTruthy();
    expect(await screen.findByText(SIMULASI_BAGIAN_APA_ITU)).toBeTruthy();
    expect(await screen.findByText(SIMULASI_BAGIAN_FUNGSI)).toBeTruthy();
    expect(await screen.findByText(info.peran)).toBeTruthy();
    fireEvent.press(await screen.findByText(SIMULASI_BAGIAN_TUTUP));
    // Kartu hilang setelah render ulang — tunggu (queryByText sinkron
    // langsung setelah press masih melihat tree lama).
    await waitFor(() => expect(screen.queryByText(info.desk)).toBeNull());
  });
});

// T-416: autoplay ala mockup (mount tetap berjalan; ganti irama tidak stop).
// Describe SEBELUM T-408: tes haptic terakhir memakai tidur real-time
// dengan jam jalan — render pertama sesudahnya kosong (racun T-408).
// Urutan file: T-406 → T-411 → T-416 → T-408 (T-408 tetap terakhir).
describe('Autoplay (T-416)', () => {
  beforeEach(() => {
    mockDorong.mockClear();
    mockGanti.mockClear();
    mockIrama.value = 'normal';
    useSimulasi.setState({ iramaId: 'normal', berjalan: true, kecepatan: 1, haptic: true });
    jest.spyOn(MuatGlb, 'useMuatGlb').mockReturnValue({ data: DATA_PALSU, gagal: false, progres: 0, fase: 'jantung' });
  });

  it('mount dengan berjalan=true tetap berjalan (efek tidak stop)', async () => {
    await render(<PemutarSimulasi />);
    expect(await screen.findByText(SIMULASI_JEDA)).toBeTruthy();
    expect(useSimulasi.getState().berjalan).toBe(true);
  });

  it('ganti irama → berjalan tetap true + judul ganti (Ruling R2)', async () => {
    const { rerender } = await render(<PemutarSimulasi />);
    // Judul muncul 2×: header + label tombol pemilih irama (T-412).
    expect(await screen.findAllByText('Irama Sinus Normal')).toHaveLength(2);
    mockIrama.value = 'fibrilasi_atrium';
    rerender(<PemutarSimulasi />);
    expect(await screen.findAllByText('Fibrilasi Atrium')).toHaveLength(2);
    expect(screen.queryByText('Irama Sinus Normal')).toBeNull();
    expect(useSimulasi.getState().berjalan).toBe(true);
    expect(await screen.findByText(SIMULASI_JEDA)).toBeTruthy();
  });
});

describe('EKG interaktif + mekanisme (T-424)', () => {
  beforeEach(() => {
    mockIrama.value = 'normal';
    useSimulasi.setState({ iramaId: 'normal', berjalan: false, kecepatan: 1, haptic: true });
    jest.spyOn(MuatGlb, 'useMuatGlb').mockReturnValue({ data: DATA_PALSU, gagal: false, progres: 0, fase: 'jantung' });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('ketuk strip di QRS → kartu info gelombang tampil (Kompleks QRS)', async () => {
    // QRS pertama normal di 160 ms → x = 160/1000 × 87,5 dp/detik = 14.
    const jadwal = buatJadwal(iramaDariId('normal'), 30000, 1);
    const vent = jadwal.events.find((e) => e.kind === 'VENT_START')?.tMs ?? 160;
    const x = (vent / 1000) * 87.5;
    await render(<PemutarSimulasi />);
    fireEvent.press(await screen.findByTestId('ekg-strip-simulasi-ketuk'), {
      nativeEvent: { locationX: x },
    });
    expect(await screen.findByTestId('info-ketuk')).toBeTruthy();
    expect(await screen.findByText('Kompleks QRS')).toBeTruthy();
    expect(await screen.findByText('Ventrikel berkontraksi — darah dipompa ke seluruh tubuh.')).toBeTruthy();
  });

  it('ketuk seksi Jalur impuls → kartu nodus SA terbuka + jeda (tombol Putar)', async () => {
    await render(<PemutarSimulasi />);
    fireEvent.press(await screen.findByText(SIMULASI_PUTAR));
    expect(await screen.findByText(SIMULASI_JEDA)).toBeTruthy();
    fireEvent.press(await screen.findByTestId('meka-jalur'));
    expect(await screen.findByText(SIMULASI_PUTAR)).toBeTruthy();
    expect(await screen.findByText(INFO_BAGIAN.nodus_sa.desk)).toBeTruthy();
    expect(await screen.findByText(SIMULASI_BAGIAN_TUTUP)).toBeTruthy();
    // Sorotan: label jalur Nodus SA berbingkai emas (border 2).
    await waitFor(() =>
      expect(screen.getByTestId('label-jalur-nodus-sa').props.style.borderWidth).toBe(2),
    );
  });

  it('ketuk seksi Kenapa EKG-nya begitu → chip P/QRS/T aktif', async () => {
    await render(<PemutarSimulasi />);
    fireEvent.press(await screen.findByTestId('meka-ekg'));
    // Re-render pemutar tidak ter-flush sinkron oleh fireEvent.press di
    // sini (pelajaran T-421: tunggu flush sebelum membaca tree).
    await waitFor(() => {
      expect(screen.getByLabelText('P').props.accessibilityState.selected).toBe(true);
      expect(screen.getByLabelText('QRS').props.accessibilityState.selected).toBe(true);
      expect(screen.getByLabelText('T').props.accessibilityState.selected).toBe(true);
    });
  });

  it('ketuk seksi Kenapa angkanya begitu → sorot QRS emas + kartu info QRS', async () => {
    await render(<PemutarSimulasi />);
    fireEvent.press(await screen.findByTestId('meka-angka'));
    await waitFor(() => {
      expect(screen.getByLabelText('QRS').props.accessibilityState.selected).toBe(true);
      const garis = screen.getAllByTestId('skia-line');
      expect(
        garis.some((g) => g.props.color === warnaSimulasi.impulse && g.props.strokeWidth === 2),
      ).toBe(true);
    });
    expect(await screen.findByTestId('info-ketuk')).toBeTruthy();
    expect(await screen.findByText('Kompleks QRS')).toBeTruthy();
  });
});

describe('Penjelasan bagian super edukatif (T-425)', () => {
  beforeEach(() => {
    mockIrama.value = 'normal';
    useSimulasi.setState({ iramaId: 'normal', berjalan: false, kecepatan: 1, haptic: true });
    jest.spyOn(MuatGlb, 'useMuatGlb').mockReturnValue({ data: DATA_PALSU, gagal: false, progres: 0, fase: 'jantung' });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('ketuk mesh ventrikel kiri → kartu 3 seksi + ringkas + kaitan irama kini', async () => {
    await render(<PemutarSimulasi />);
    const mesh = await screen.findByTestId('mesh-ventricle_l');
    mesh.props.onClick({});
    const info = INFO_BAGIAN.ventrikel_kiri;
    expect(await screen.findByText(info.nama)).toBeTruthy();
    expect(await screen.findByText(info.ringkas)).toBeTruthy();
    expect(await screen.findByText(SIMULASI_BAGIAN_APA_ITU)).toBeTruthy();
    expect(await screen.findByText(info.desk)).toBeTruthy();
    expect(await screen.findByText(SIMULASI_BAGIAN_FUNGSI)).toBeTruthy();
    expect(await screen.findByText(info.peran)).toBeTruthy();
    expect(
      await screen.findByText(`${SIMULASI_BAGIAN_KAITAN}Irama Sinus Normal`),
    ).toBeTruthy();
    expect(
      await screen.findByText(kaitanIrama('ventrikel_kiri', 'normal', 'Irama Sinus Normal')),
    ).toBeTruthy();
  });

  it('ketuk label jalur Nodus AV → kartu nodus AV + kaitan normal (PR 160 ms)', async () => {
    await render(<PemutarSimulasi />);
    fireEvent.press(await screen.findByTestId('label-jalur-nodus-av'));
    expect(await screen.findByText(INFO_BAGIAN.nodus_av.nama)).toBeTruthy();
    expect(await screen.findByText(SIMULASI_BAGIAN_APA_ITU)).toBeTruthy();
    expect(
      await screen.findByText(kaitanIrama('nodus_av', 'normal', 'Irama Sinus Normal')),
    ).toBeTruthy();
  });

  it('ganti irama saat kartu terbuka → teks kaitan ikut berubah', async () => {
    const { rerender } = await render(<PemutarSimulasi />);
    fireEvent.press(await screen.findByTestId('label-jalur-nodus-av'));
    const kaitanNormal = kaitanIrama('nodus_av', 'normal', 'Irama Sinus Normal');
    const kaitanBlok = kaitanIrama(
      'nodus_av',
      'blok_av',
      'Blok Atrioventrikular (Blok AV)',
    );
    expect(await screen.findByText(kaitanNormal)).toBeTruthy();
    mockIrama.value = 'blok_av';
    useSimulasi.setState({ iramaId: 'blok_av' });
    rerender(<PemutarSimulasi />);
    expect(
      await screen.findByText(
        `${SIMULASI_BAGIAN_KAITAN}Blok Atrioventrikular (Blok AV)`,
      ),
    ).toBeTruthy();
    expect(await screen.findByText(kaitanBlok)).toBeTruthy();
    expect(screen.queryByText(kaitanNormal)).toBeNull();
  });

  it('mode Pahatan: ketuk label Aorta → kartu Aorta terbuka (resolver T-425)', async () => {
    await render(<PemutarSimulasi />);
    fireEvent.press(screen.getByText(SIMULASI_SUMBER_PAHATAN));
    // Tunggu flush sesudah ganti sumber (pelajaran T-421) sebelum tekan label.
    expect(await screen.findByTestId('label-pahatan-aorta')).toBeTruthy();
    fireEvent.press(screen.getByTestId('label-pahatan-aorta'));
    expect(await screen.findByText(INFO_BAGIAN.aorta.nama)).toBeTruthy();
    expect(await screen.findByText(INFO_BAGIAN.aorta.ringkas)).toBeTruthy();
  });
});

describe('Ketuk label terlihat hasilnya + strip mentok tepi (T-427)', () => {
  beforeEach(() => {
    mockIrama.value = 'normal';
    useSimulasi.setState({ iramaId: 'normal', berjalan: false, kecepatan: 1, haptic: true });
    jest.spyOn(MuatGlb, 'useMuatGlb').mockReturnValue({ data: DATA_PALSU, gagal: false, progres: 0, fase: 'jantung' });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('ketuk label → kartu detail berkedip emas (terlihat, bukan diam-diam)', async () => {
    await render(<PemutarSimulasi />);
    fireEvent.press(await screen.findByTestId('label-jalur-nodus-av'));
    await waitFor(() =>
      expect(screen.getByTestId('detail-bagian').props.style).toMatchObject({
        borderWidth: 2,
        borderColor: warnaSimulasi.jalurAktif,
      }),
    );
    expect(await screen.findByText(INFO_BAGIAN.nodus_av.nama)).toBeTruthy();
  });

  it('strip EKG selebar layar + pembungkus margin negatif', async () => {
    await render(<PemutarSimulasi />);
    const kertas = await screen.findByTestId('ekg-strip-simulasi-kertas');
    expect(kertas.props.style.width).toBe(Dimensions.get('window').width);
    expect(screen.getByTestId('strip-penuh').props.style.marginHorizontal).toBe(-16);
  });
});

describe('Kartu detail tak menutupi panggung (T-434)', () => {
  beforeEach(() => {
    mockIrama.value = 'normal';
    useSimulasi.setState({ iramaId: 'normal', berjalan: false, kecepatan: 1, haptic: true });
    jest.spyOn(MuatGlb, 'useMuatGlb').mockReturnValue({ data: DATA_PALSU, gagal: false, progres: 0, fase: 'jantung' });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('ketuk label → gulir ke kartuY-8-128 (panggung 128px tetap terlihat)', async () => {
    const gulir = jest
      .spyOn(ScrollView.prototype, 'scrollTo')
      .mockImplementation(() => {});
    await render(<PemutarSimulasi />);
    fireEvent.press(await screen.findByTestId('label-jalur-nodus-av'));
    await screen.findByTestId('detail-bagian');
    // Layout kartu di y=454 (di bawah panggung 320) — onLayout
    // memicu gulir ke targetGulirKartu(454) = 318.
    fireEvent(screen.getByTestId('detail-bagian'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 454, width: 328, height: 300 } },
    });
    expect(gulir).toHaveBeenCalledWith(expect.objectContaining({ y: 318 }));
  });
});

describe('Haptic + reduceMotion (T-408)', () => {
  beforeEach(() => {
    mockIrama.value = 'fibrilasi_atrium';
    jest.mocked(Haptics.impactAsync).mockClear();
    // Reset store simulasi juga (bukan hanya pengaturan): tes sebelumnya
    // menekan Putar (berjalan=true) — tanpa reset, tes berikut me-mount
    // dengan berjalan=true dan label tombol jadi 'Jeda'.
    useSimulasi.setState({ iramaId: 'normal', berjalan: false, kecepatan: 1, haptic: true });
    usePengaturanGerak.setState({ manual: null, tampilan3d: true });
    jest.spyOn(MuatGlb, 'useMuatGlb').mockReturnValue({ data: DATA_PALSU, gagal: false, progres: 0, fase: 'jantung' });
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
    await screen.findByText(SIMULASI_PUTAR);
    fireEvent.press(screen.getByText(SIMULASI_PUTAR));
    expect(useSimulasi.getState().berjalan).toBe(false);
  });

  it('reduceMotion: impuls awal statis di posisi SA', async () => {
    // T-422: pakai irama normal — FA di t=0 tak punya bola (di luar gV),
    // jadi posisi SA hanya teramati pada irama sinus.
    mockIrama.value = 'normal';
    usePengaturanGerak.setState({ manual: true });
    await render(<PemutarSimulasi />);
    // T-422: jadwal normal (FA di t=0 tak punya bola — di luar gV).
    const s = buatJadwal(iramaDariId('normal'), 30000, 1);
    const p0 = posisiImpuls(s, 0);
    expect(p0).not.toBeNull();
    expect(p0?.jalurId).toBe('internodal');
    // T-417: default Realistis menyembunyikan bola dalam (`impuls-3d`,
    // condGroup hanya di Konduksi) — bola emas adalah impuls yang
    // terlihat di semua mode, posisinya sama (impulsAwal).
    const mesh = await screen.findByTestId('impuls-emas-3d');
    expect(mesh.props.position).toEqual(p0 ? [p0.x, p0.y, p0.z] : [0, 0, 0]);
  });

  it('jam melewati VENT_START saat berjalan + haptic aktif → getar 1×', async () => {
    await render(<PemutarSimulasi />);
    await screen.findByText(SIMULASI_PUTAR);
    fireEvent.press(screen.getByText(SIMULASI_PUTAR));
    await waitFor(() => expect(Haptics.impactAsync).toHaveBeenCalledTimes(1), {
      timeout: 3000,
    });
    expect(Haptics.impactAsync).toHaveBeenCalledWith('light');
    await new Promise((r) => setTimeout(r, 300));
    expect(Haptics.impactAsync).toHaveBeenCalledTimes(1);
  });

  it('haptic dimatikan (chip) → jam melewati VENT_START tanpa getar', async () => {
    await render(<PemutarSimulasi />);
    await screen.findByText(SIMULASI_PUTAR);
    fireEvent.press(screen.getByText('Haptic'));
    expect(useSimulasi.getState().haptic).toBe(false);
    fireEvent.press(screen.getByText(SIMULASI_PUTAR));
    await new Promise((r) => setTimeout(r, 500));
    expect(Haptics.impactAsync).not.toHaveBeenCalled();
  });
});

