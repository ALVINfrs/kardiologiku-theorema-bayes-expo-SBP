// T-412: tab Simulasi 3D-first — panggung + pemilih irama (bukan daftar).
// Jest + RNTL. Harness sama seperti Simulasi.test.tsx (mock haptics, mock
// factory R3F, DATA_PALSU, reset store; TANPA restoreAllMocks di afterEach
// — pelajaran T-408 #3).
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { KB } from '../../knowledge/seed';
import { CIRI_IRAMA } from '../../content/ciriIrama';
import { MEKANISME_IRAMA } from '../../content/mekanismeIrama';
import {
  SIMULASI_BAGIAN_IRAMA,
  SIMULASI_BAGIAN_MODE,
  SIMULASI_DETAK_BERIKUT,
  SIMULASI_GLB_GAGAL,
  SIMULASI_HAPTIC,
  SIMULASI_IKUTI_AKTIF,
  SIMULASI_IKUTI_IMPULS,
  SIMULASI_JALUR_MATI,
  SIMULASI_JALUR_NYALA,
  SIMULASI_JEDA,
  SIMULASI_KONDUKSI,
  SIMULASI_LEDAKAN,
  SIMULASI_LEDAKAN_TUTUP,
  SIMULASI_LABEL_MATI,
  SIMULASI_LABEL_NYALA,
  SIMULASI_LEGENDA_LEMAK,
  SIMULASI_MEKA_ANGKA,
  SIMULASI_MEKA_EKG,
  SIMULASI_MEKA_JALUR,
  SIMULASI_MODE_KATUP_JELAS,
  SIMULASI_MODE_KONDUKSI_JELAS,
  SIMULASI_MODE_REALISTIS_JELAS,
  SIMULASI_PEMBULUH_MATI,
  SIMULASI_PEMBULUH_NYALA,
  SIMULASI_PILIH_IRAMA,
  SIMULASI_POTONGAN,
  SIMULASI_PUTAR,
  SIMULASI_REALISTIS,
  SIMULASI_RESET_KAMERA,
  SIMULASI_SUMBER_GLB,
  SIMULASI_SUMBER_PAHATAN,
  SIMULASI_TUR_MULAI,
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
    jest.spyOn(MuatGlb, 'useMuatGlb').mockReturnValue({ data: DATA_PALSU, gagal: false, progres: 0, fase: 'jantung' });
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
    jest.spyOn(MuatGlb, 'useMuatGlb').mockReturnValue({ data: DATA_PALSU, gagal: false, progres: 0, fase: 'jantung' });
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

// T-420: kontrol sama persis mockup (urutan, label, perilaku).
describe('Kontrol mockup (T-420)', () => {
  beforeEach(() => {
    useSimulasi.setState({ iramaId: 'normal', berjalan: false, kecepatan: 1, haptic: true });
    usePengaturanGerak.setState({ manual: null, tampilan3d: true });
    jest.spyOn(MuatGlb, 'useMuatGlb').mockReturnValue({ data: DATA_PALSU, gagal: false, progres: 0, fase: 'jantung' });
  });

  // Urutan tombol di tree (getAllByRole mengikuti urutan render).
  const urutanLabel = (): string[] =>
    screen.getAllByRole('button').map((el) => (el.props.accessibilityLabel ?? '') as string);

  it('urutan kontrol = urutan .sim-controls mockup', async () => {
    await render(<TabSimulasi />);
    const label = urutanLabel();
    const urutan = [
      SIMULASI_PILIH_IRAMA,
      SIMULASI_PUTAR, // berjalan=false di harness ini
      SIMULASI_IKUTI_IMPULS,
      '1×',
      // T-421: tombol sumber setelah kecepatan, sebelum mode (mockup).
      SIMULASI_SUMBER_GLB,
      SIMULASI_SUMBER_PAHATAN,
      SIMULASI_REALISTIS,
      SIMULASI_KONDUKSI,
      SIMULASI_POTONGAN,
      SIMULASI_JALUR_NYALA,
      SIMULASI_PEMBULUH_NYALA,
      SIMULASI_LEDAKAN,
      SIMULASI_LABEL_NYALA,
      SIMULASI_RESET_KAMERA,
    ];
    let cariDari = -1;
    for (const u of urutan) {
      const idx = label.indexOf(u, cariDari + 1);
      expect(idx).toBeGreaterThan(cariDari);
      cariDari = idx;
    }
    // Ekstra PRD (Detak berikut, Tur, Haptic) setelah blok mockup.
    expect(label.indexOf(SIMULASI_DETAK_BERIKUT)).toBeGreaterThan(cariDari);
    expect(label.indexOf(SIMULASI_TUR_MULAI)).toBeGreaterThan(cariDari);
    expect(label.indexOf(SIMULASI_HAPTIC)).toBeGreaterThan(cariDari);
  });

  it('tombol mode besar: tinggi 54 ala mockup', async () => {
    await render(<TabSimulasi />);
    const tombol = screen.getByText(SIMULASI_REALISTIS).parent;
    expect(tombol?.props.style).toMatchObject({ minHeight: 54 });
  });

  it('tombol Ikuti: tekan → teks aktif + berjalan true; tekan lagi → mati', async () => {
    await render(<TabSimulasi />);
    fireEvent.press(screen.getByText(SIMULASI_IKUTI_IMPULS));
    expect(await screen.findByText(SIMULASI_IKUTI_AKTIF)).toBeTruthy();
    expect(await screen.findByText(SIMULASI_JEDA)).toBeTruthy();
    fireEvent.press(screen.getByText(SIMULASI_IKUTI_AKTIF));
    expect(await screen.findByText(SIMULASI_IKUTI_IMPULS)).toBeTruthy();
  });

  it('tombol Reset kamera: mengakhiri ikuti-impuls (endFollow mockup)', async () => {
    await render(<TabSimulasi />);
    fireEvent.press(screen.getByText(SIMULASI_IKUTI_IMPULS));
    expect(await screen.findByText(SIMULASI_IKUTI_AKTIF)).toBeTruthy();
    fireEvent.press(screen.getByText(SIMULASI_RESET_KAMERA));
    expect(await screen.findByText(SIMULASI_IKUTI_IMPULS)).toBeTruthy();
  });

  it('tombol Label: tekan → Mati + label 3D hilang; tekan lagi → Nyala', async () => {
    await render(<TabSimulasi />);
    expect(await screen.findByTestId('label-jalur-nodus-sa')).toBeTruthy();
    fireEvent.press(screen.getByText(SIMULASI_LABEL_NYALA));
    expect(await screen.findByText(SIMULASI_LABEL_MATI)).toBeTruthy();
    await waitFor(() => expect(screen.queryByTestId('label-jalur-nodus-sa')).toBeNull());
    fireEvent.press(screen.getByText(SIMULASI_LABEL_MATI));
    expect(await screen.findByTestId('label-jalur-nodus-sa')).toBeTruthy();
  });

  it('tombol Jalur: tekan → Mati + jalur emas hilang', async () => {
    await render(<TabSimulasi />);
    expect(await screen.findByTestId('jalur-emas-internodal')).toBeTruthy();
    fireEvent.press(screen.getByText(SIMULASI_JALUR_NYALA));
    expect(await screen.findByText(SIMULASI_JALUR_MATI)).toBeTruthy();
    await waitFor(() => expect(screen.queryByTestId('jalur-emas-internodal')).toBeNull());
  });

  it('tombol Pembuluh: tekan → Mati + mesh pembuluh hilang', async () => {
    await render(<TabSimulasi />);
    expect(await screen.findByTestId('mesh-pembuluh-VH_F_ascending_aorta')).toBeTruthy();
    fireEvent.press(screen.getByText(SIMULASI_PEMBULUH_NYALA));
    expect(await screen.findByText(SIMULASI_PEMBULUH_MATI)).toBeTruthy();
    await waitFor(() =>
      expect(screen.queryByTestId('mesh-pembuluh-VH_F_ascending_aorta')).toBeNull(),
    );
  });

  it('tombol Ledakkan: tekan → Rapatkan lagi; tekan lagi → Ledakkan bagian', async () => {
    await render(<TabSimulasi />);
    fireEvent.press(screen.getByText(SIMULASI_LEDAKAN));
    expect(await screen.findByText(SIMULASI_LEDAKAN_TUTUP)).toBeTruthy();
    fireEvent.press(screen.getByText(SIMULASI_LEDAKAN_TUTUP));
    expect(await screen.findByText(SIMULASI_LEDAKAN)).toBeTruthy();
  });

  it('panggung: hanya tombol zoom +/− (reset ada di kontrol)', async () => {
    await render(<TabSimulasi />);
    expect(await screen.findByTestId('zoom-masuk')).toBeTruthy();
    expect(await screen.findByTestId('zoom-keluar')).toBeTruthy();
    // Overlay reset T-415 sudah dihapus — tidak ada lagi testID reset-kamera.
    expect(screen.queryAllByTestId('reset-kamera')).toHaveLength(0);
    // Reset kini satu-satunya di kontrol pemutar (tombol, tanpa testID).
    expect(await screen.findByText(SIMULASI_RESET_KAMERA)).toBeTruthy();
  });

  it('kartu bagian: tombol irama terkait + lihat mode tampil', async () => {
    await render(<TabSimulasi />);
    // Mesh R3F memakai onClick (bukan onPress) — pola terbukti T-411.
    const mesh = await screen.findByTestId('mesh-ventricle_l');
    mesh.props.onClick({});
    const namaVt = KB.hipotesis.find((h) => h.id === 'vt')?.nama ?? '';
    expect(await screen.findByText(`${SIMULASI_BAGIAN_IRAMA}${namaVt}`)).toBeTruthy();
    expect(await screen.findByText(`${SIMULASI_BAGIAN_MODE}${SIMULASI_KONDUKSI}`)).toBeTruthy();
    // Tekan irama terkait → irama jadi VT + mode Konduksi.
    fireEvent.press(screen.getByText(`${SIMULASI_BAGIAN_IRAMA}${namaVt}`));
    await waitFor(() => expect(screen.getAllByText(namaVt)).toHaveLength(2));
    expect(await screen.findByTestId('jalur-internodal')).toBeTruthy();
  });

  it('legenda: Lemak epikardium tampil (10 entri mockup)', async () => {
    await render(<TabSimulasi />);
    expect(await screen.findByText(SIMULASI_LEGENDA_LEMAK)).toBeTruthy();
  });
});

// T-421: sumber Pahatan prosedural (E.2) + toggle + fallback GLB-gagal.
describe('Sumber Pahatan (T-421)', () => {
  beforeEach(() => {
    useSimulasi.setState({ iramaId: 'normal', berjalan: false, kecepatan: 1, haptic: true });
    usePengaturanGerak.setState({ manual: null, tampilan3d: true });
    jest.spyOn(MuatGlb, 'useMuatGlb').mockReturnValue({ data: DATA_PALSU, gagal: false, progres: 0, fase: 'jantung' });
  });

  it('default GLB: mesh GLB tampil, mesh pahatan tidak ada', async () => {
    await render(<TabSimulasi />);
    expect(await screen.findByTestId('mesh-ventricle_l')).toBeTruthy();
    expect(screen.queryByTestId('mesh-pahatan-ventricle_l')).toBeNull();
  });

  it('toggle Pahatan: mesh pahatan tampil, mesh GLB hilang, ledakkan disembunyikan', async () => {
    await render(<TabSimulasi />);
    fireEvent.press(screen.getByText(SIMULASI_SUMBER_PAHATAN));
    expect(await screen.findByTestId('mesh-pahatan-ventricle_l')).toBeTruthy();
    expect(screen.queryByTestId('mesh-ventricle_l')).toBeNull();
    expect(screen.queryByText(SIMULASI_LEDAKAN)).toBeNull();
    // Kembali ke GLB.
    fireEvent.press(screen.getByText(SIMULASI_SUMBER_GLB));
    expect(await screen.findByTestId('mesh-ventricle_l')).toBeTruthy();
    expect(screen.queryByTestId('mesh-pahatan-ventricle_l')).toBeNull();
  });

  it('GLB gagal → pahatan + banner cadangan + tombol GLB nonaktif', async () => {
    jest.spyOn(MuatGlb, 'useMuatGlb').mockReturnValue({ data: null, gagal: true, progres: 0, fase: 'jantung' });
    await render(<TabSimulasi />);
    expect(await screen.findByTestId('mesh-pahatan-ventricle_l')).toBeTruthy();
    expect(await screen.findByTestId('banner-proc-cadangan')).toBeTruthy();
    // Teks yang sama muncul 2×: banner di atas stage + status persisten
    // di bawah stage (PemutarSimulasi).
    expect((await screen.findAllByText(SIMULASI_GLB_GAGAL)).length).toBe(2);
    const tombolGlb = screen.getByText(SIMULASI_SUMBER_GLB).parent;
    expect(tombolGlb?.props.accessibilityState?.disabled).toBe(true);
  });

  it('mode opacity pahatan: Konduksi 0,15, Katup 0,45 (ala mockup proc)', async () => {
    await render(<TabSimulasi />);
    fireEvent.press(screen.getByText(SIMULASI_SUMBER_PAHATAN));
    // Await di sini (bukan setelah Katup): tekan Katup langsung setelah
    // toggle sumber — tanpa flush — membuat press mode berikutnya gagal.
    expect(await screen.findByText(SIMULASI_MODE_REALISTIS_JELAS)).toBeTruthy();
    fireEvent.press(screen.getByText(SIMULASI_POTONGAN));
    expect(await screen.findByText(SIMULASI_MODE_KATUP_JELAS)).toBeTruthy();
    const bilikKatup = await screen.findByTestId('mesh-pahatan-ventricle_l');
    expect(bilikKatup.props.material.opacity).toBe(0.45);
    fireEvent.press(screen.getByText(SIMULASI_KONDUKSI));
    expect(await screen.findByText(SIMULASI_MODE_KONDUKSI_JELAS)).toBeTruthy();
    const bilik = await screen.findByTestId('mesh-pahatan-ventricle_l');
    expect(bilik.props.material.opacity).toBe(0.15);
  });

  it('tap mesh pahatan → kartu detail ventrikel kiri', async () => {
    await render(<TabSimulasi />);
    fireEvent.press(screen.getByText(SIMULASI_SUMBER_PAHATAN));
    const mesh = await screen.findByTestId('mesh-pahatan-ventricle_l');
    mesh.props.onClick({});
    expect(await screen.findByText('Ventrikel kiri')).toBeTruthy();
    const namaVt = KB.hipotesis.find((h) => h.id === 'vt')?.nama ?? '';
    expect(await screen.findByText(`${SIMULASI_BAGIAN_IRAMA}${namaVt}`)).toBeTruthy();
  });

  it('label pahatan per mode (mockup LABEL_SETS)', async () => {
    await render(<TabSimulasi />);
    fireEvent.press(screen.getByText(SIMULASI_SUMBER_PAHATAN));
    expect(await screen.findByTestId('label-pahatan-aorta')).toBeTruthy();
    fireEvent.press(screen.getByText(SIMULASI_KONDUKSI));
    expect(await screen.findByTestId('label-pahatan-nodus_sa')).toBeTruthy();
    fireEvent.press(screen.getByText(SIMULASI_POTONGAN));
    expect(await screen.findByTestId('label-pahatan-katup_aorta')).toBeTruthy();
  });
});