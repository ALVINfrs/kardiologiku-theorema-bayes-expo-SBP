// HeartView (T-405): pemilih 3D/2D — USE_3D, fps rendah → 2D.
// HeartView3D di-spyOn agar tes bisa memicu onFpsRendah tanpa useFrame.
import { Pressable, View } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { buatJadwal } from '../../sim/beatSchedule';
import { iramaDariId } from '../../sim/rhythms';
import { SIMULASI_2D_OTOMATIS } from '../../content/strings';
import * as HeartView3DModule from '../sim/HeartView3D';
import { HeartView } from '../sim/HeartView';
import { usePengaturanGerak } from '../../store/pengaturan';

jest.mock('@react-three/fiber/native', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- require di dalam factory mock
  const React = require('react');
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- require di dalam factory mock
  const { View: RNView } = require('react-native');
  return {
    Canvas: ({ children, testID }: { children?: unknown; testID?: string }) => (
      <RNView testID={testID ?? 'r3f-canvas'}>{children as never}</RNView>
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

function jadwalNormal() {
  return buatJadwal(iramaDariId('normal'), 10000, 1);
}

describe('HeartView (T-405)', () => {
  beforeEach(() => {
    usePengaturanGerak.setState({ tampilan3d: true });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    usePengaturanGerak.setState({ tampilan3d: true });
  });

  it('USE_3D true + fps oke → render HeartView3D', async () => {
    jest.spyOn(HeartView3DModule, 'HeartView3D').mockImplementation(() => (
      <View testID="heart-view-3d" />
    ));
    await render(
      <HeartView
        schedule={jadwalNormal()}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel
        tembusPandang
      />,
    );
    expect(await screen.findByTestId('heart-view-3d')).toBeTruthy();
  });

  it('pakai3d=false → render HeartView2D', async () => {
    await render(
      <HeartView
        schedule={jadwalNormal()}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel
        tembusPandang
        pakai3d={false}
      />,
    );
    expect(await screen.findByTestId('heart-view-2d')).toBeTruthy();
  });

  it('onFpsRendah dipanggil → beralih ke 2D', async () => {
    jest.spyOn(HeartView3DModule, 'HeartView3D').mockImplementation((props: {
      onFpsRendah?: () => void;
    }) => (
      <View testID="heart-view-3d">
        <Pressable testID="picu-fps-rendah" onPress={() => props.onFpsRendah?.()} />
      </View>
    ));
    await render(
      <HeartView
        schedule={jadwalNormal()}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel
        tembusPandang
      />,
    );
    expect(await screen.findByTestId('heart-view-3d')).toBeTruthy();
    fireEvent.press(screen.getByTestId('picu-fps-rendah'));
    expect(await screen.findByTestId('heart-view-2d')).toBeTruthy();
    expect(screen.queryByTestId('heart-view-3d')).toBeNull();
  });

  it('simulasi_3d false → render HeartView2D walau USE_3D true (T-408)', async () => {
    jest.spyOn(HeartView3DModule, 'HeartView3D').mockImplementation(() => (
      <View testID="heart-view-3d" />
    ));
    usePengaturanGerak.setState({ tampilan3d: false });
    await render(
      <HeartView
        schedule={jadwalNormal()}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel
        tembusPandang
      />,
    );
    expect(await screen.findByTestId('heart-view-2d')).toBeTruthy();
    expect(screen.queryByTestId('heart-view-3d')).toBeNull();
  });

  it('fallback fps → keterangan 2D tampil; toggle 3D dimatikan-dihidupkan → 3D kembali (T-411)', async () => {
    jest.spyOn(HeartView3DModule, 'HeartView3D').mockImplementation((props: {
      onFpsRendah?: () => void;
    }) => (
      <View testID="heart-view-3d">
        <Pressable testID="picu-fps-rendah" onPress={() => props.onFpsRendah?.()} />
      </View>
    ));
    await render(
      <HeartView
        schedule={jadwalNormal()}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel
        tembusPandang
      />,
    );
    fireEvent.press(screen.getByTestId('picu-fps-rendah'));
    expect(await screen.findByTestId('heart-view-2d')).toBeTruthy();
    expect(await screen.findByText(SIMULASI_2D_OTOMATIS)).toBeTruthy();
    // Pulih hanya lewat transisi false→true: tiap setState harus ter-flush
    // (render + effect) sebelum setState berikutnya — sync act() tidak
    // mem-flush effect yang digerakkan store di sini (pelajaran T-408:
    // reset store = setState telanjang + jeda), jadi pakai jeda nyata.
    usePengaturanGerak.setState({ tampilan3d: false });
    await new Promise((r) => setTimeout(r, 100));
    usePengaturanGerak.setState({ tampilan3d: true });
    expect(await screen.findByTestId('heart-view-3d')).toBeTruthy();
  });
});

describe('GL tak tersedia → 2D + banner (T-423)', () => {
  beforeEach(() => {
    usePengaturanGerak.setState({ tampilan3d: true });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    usePengaturanGerak.setState({ tampilan3d: true });
  });

  it('Canvas 3D throw (log HP Alvin: "GL is currently not available") → 2D + banner SIMULASI_2D_GL', async () => {
    // React mencatat galat yang ditangkap boundary ke console.error —
    // dibungkam khusus untuk tes ini.
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.spyOn(HeartView3DModule, 'HeartView3D').mockImplementation(() => {
      throw new Error('GL is currently not available');
    });
    await render(
      <HeartView
        schedule={jadwalNormal()}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel
        tembusPandang
      />,
    );
    expect(await screen.findByTestId('heart-view-2d')).toBeTruthy();
    expect(await screen.findByTestId('banner-2d-gl')).toBeTruthy();
    expect(
      await screen.findByText('WebGL tidak tersedia di perangkat ini — menampilkan 2D.'),
    ).toBeTruthy();
  });
});

describe('Debug Remote JS aktif → 2D + banner ramah (T-432)', () => {
  beforeEach(() => {
    usePengaturanGerak.setState({ tampilan3d: true });
    // Simulasikan JS di Chrome (bukan Hermes): hapus penanda Hermes.
    delete (globalThis as unknown as { HermesInternal?: unknown }).HermesInternal;
  });

  afterEach(() => {
    jest.restoreAllMocks();
    usePengaturanGerak.setState({ tampilan3d: true });
    // Kembalikan model perangkat Hermes normal untuk tes lain.
    (globalThis as unknown as { HermesInternal?: unknown }).HermesInternal = {};
  });

  it('tanpa HermesInternal → 2D + banner, HeartView3D tidak di-mount', async () => {
    jest.spyOn(HeartView3DModule, 'HeartView3D').mockImplementation(() => (
      <View testID="heart-view-3d" />
    ));
    await render(
      <HeartView
        schedule={jadwalNormal()}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel
        tembusPandang
      />,
    );
    expect(await screen.findByTestId('heart-view-2d')).toBeTruthy();
    expect(await screen.findByTestId('banner-debug-jarak-jauh')).toBeTruthy();
    expect(
      await screen.findByText('Debug Remote JS sedang aktif — jantung 3D tidak bisa tampil.'),
    ).toBeTruthy();
    expect(screen.queryByTestId('heart-view-3d')).toBeNull();
  });

  it('dengan HermesInternal → 3D tetap di-mount (bukan remote debugging)', async () => {
    (globalThis as unknown as { HermesInternal?: unknown }).HermesInternal = {};
    jest.spyOn(HeartView3DModule, 'HeartView3D').mockImplementation(() => (
      <View testID="heart-view-3d" />
    ));
    await render(
      <HeartView
        schedule={jadwalNormal()}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel
        tembusPandang
      />,
    );
    expect(await screen.findByTestId('heart-view-3d')).toBeTruthy();
    expect(screen.queryByTestId('banner-debug-jarak-jauh')).toBeNull();
  });
});
