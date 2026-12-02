// T-402: EkgStrip — strip Skia dari sintesisEkg, jendela berhalaman.
// T-413: kisi kertas EKG penuh (2 Path) — garis Line hanya playhead +
// penanda + kaliper. Jest + RNTL; Skia di-mock via
// __mocks__/@shopify/react-native-skia.js (mock meneruskan prop path);
// reduceMotion dipaksa via usePengaturanGerak.
import { fireEvent, render, screen } from '@testing-library/react-native';
import { buatJadwal } from '../../sim/beatSchedule';
import { iramaDariId } from '../../sim/rhythms';
import { SIMULASI_SKALA } from '../../content/strings';
import { usePengaturanGerak } from '../../store/pengaturan';
import { warnaSimulasi } from '../theme';
import { EkgStrip } from '../sim/EkgStrip';

const jadwalNormal = buatJadwal(iramaDariId('normal'), 10000, 1);

describe('EkgStrip (T-402)', () => {
  beforeEach(() => {
    usePengaturanGerak.setState({ manual: null });
  });

  it('render dengan jadwal normal → skia-path ada + 2 path kisi + 1 garis playhead', async () => {
    await render(<EkgStrip schedule={jadwalNormal} getTime={() => 0.5} />);
    expect(await screen.findByTestId('skia-path')).toBeTruthy();
    expect(await screen.findByTestId('kisi-kecil')).toBeTruthy();
    expect(await screen.findByTestId('kisi-tebal')).toBeTruthy();
    const garis = await screen.findAllByTestId('skia-line');
    expect(garis.length).toBe(1);
  });

  it('kisi: geometri 320×140 — kecil 92+41 garis, tebal 19+9', async () => {
    await render(<EkgStrip schedule={jadwalNormal} getTime={() => 0.5} />);
    const kecil: string = (await screen.findByTestId('kisi-kecil')).props.path;
    const tebal: string = (await screen.findByTestId('kisi-tebal')).props.path;
    expect((kecil.match(/M /g) ?? []).length).toBe(92 + 41);
    expect((tebal.match(/M /g) ?? []).length).toBe(19 + 9);
    expect(kecil.startsWith('M 0,0 L 0,140')).toBe(true);
    expect(tebal).toContain('M 315,0 L 315,140');
  });

  it('lembar kertas + kalibrasi 1 mV + label skala', async () => {
    await render(<EkgStrip schedule={jadwalNormal} getTime={() => 0.5} />);
    const kertas = await screen.findByTestId('ekg-strip-kertas');
    expect(typeof kertas.props.style.backgroundColor).toBe('string');
    expect(await screen.findByTestId('kalibrasi-1mv')).toBeTruthy();
    expect(await screen.findByText('1 mV')).toBeTruthy();
    expect(await screen.findByText(SIMULASI_SKALA)).toBeTruthy();
  });

  it('getTime berubah (pindah halaman) → path berubah', async () => {
    await render(<EkgStrip schedule={jadwalNormal} getTime={() => 0.5} />);
    const pathA: string = (await screen.findByTestId('skia-path')).props.path;
    expect(pathA.startsWith('M ')).toBe(true);
    await render(<EkgStrip schedule={jadwalNormal} getTime={() => 5} />);
    const pathB: string = (await screen.findByTestId('skia-path')).props.path;
    expect(pathB).not.toBe(pathA);
  });

  it('reduceMotion ⇒ path statis (sama dengan getTime awal)', async () => {
    usePengaturanGerak.getState().setManual(true);
    await render(<EkgStrip schedule={jadwalNormal} getTime={() => 0.5} />);
    const pathA: string = (await screen.findByTestId('skia-path')).props.path;
    await render(<EkgStrip schedule={jadwalNormal} getTime={() => 5} />);
    const pathB: string = (await screen.findByTestId('skia-path')).props.path;
    expect(pathB).toBe(pathA);
    usePengaturanGerak.getState().setManual(null);
  });

  it('label qrs → garis penanda QRS tampil (2 garis)', async () => {
    await render(
      <EkgStrip
        schedule={jadwalNormal}
        getTime={() => 0.1}
        label={{ p: false, qrs: true, t: false, pr: false, qt: false }}
      />,
    );
    const garis = await screen.findAllByTestId('skia-line');
    expect(garis.length).toBe(2);
  });

  it('label p+qrs+t pada getTime 1,0 → 3 penanda (4 garis)', async () => {
    await render(
      <EkgStrip
        schedule={jadwalNormal}
        getTime={() => 1.0}
        label={{ p: true, qrs: true, t: true, pr: false, qt: false }}
      />,
    );
    const garis = await screen.findAllByTestId('skia-line');
    expect(garis.length).toBe(4);
  });

  it('label pr → garis P+QRS (3 garis pada getTime 1,0)', async () => {
    await render(
      <EkgStrip
        schedule={jadwalNormal}
        getTime={() => 1.0}
        label={{ p: false, qrs: false, t: false, pr: true, qt: false }}
      />,
    );
    const garis = await screen.findAllByTestId('skia-line');
    expect(garis.length).toBe(3);
  });

  it('kaliper → 2 garis ukur (3 garis)', async () => {
    await render(<EkgStrip schedule={jadwalNormal} getTime={() => 0.1} caliper />);
    const garis = await screen.findAllByTestId('skia-line');
    expect(garis.length).toBe(3);
  });
});

describe('EkgStrip interaktif (T-424)', () => {
  it('ketuk strip → onKetuk dipanggil dengan tMs dari x (lebar 320, awal 0)', async () => {
    const ketuk = jest.fn();
    await render(
      <EkgStrip schedule={jadwalNormal} getTime={() => 0.5} onKetuk={ketuk} />,
    );
    // x=160 (tengah strip) → (0 + 0,5 × 320/87,5) dtk = 1829 ms.
    fireEvent.press(await screen.findByTestId('ekg-strip-ketuk'), {
      nativeEvent: { locationX: 160 },
    });
    expect(ketuk).toHaveBeenCalledWith(1829);
  });

  it('tanpa onKetuk → tidak ada Pressable ketuk (perilaku lama utuh)', async () => {
    await render(<EkgStrip schedule={jadwalNormal} getTime={() => 0.5} />);
    expect(screen.queryByTestId('ekg-strip-ketuk')).toBeNull();
  });

  it('sorot QRS → garis QRS emas tebal 2 (bukan trace biasa)', async () => {
    await render(
      <EkgStrip
        schedule={jadwalNormal}
        getTime={() => 0.1}
        label={{ p: false, qrs: true, t: false, pr: false, qt: false }}
        sorot="QRS"
      />,
    );
    const garis = await screen.findAllByTestId('skia-line');
    expect(garis.length).toBe(2);
    expect(
      garis.some((g) => g.props.color === warnaSimulasi.impulse && g.props.strokeWidth === 2),
    ).toBe(true);
  });
});

describe('B24: strip berulang (loop), tidak lagi flat', () => {
  /** Rentang y pada path trace: strip datar ⇒ semua titik di tengah (0);
   * gelombang R saja ≈ 35 dp. */
  function rentangY(path: string): number {
    const ys = [...path.matchAll(/,(-?[\d.]+)/g)].map((m) => Number(m[1]));
    return Math.max(...ys) - Math.min(...ys);
  }

  async function jalurTrace(getTime: () => number): Promise<string> {
    await render(<EkgStrip schedule={jadwalNormal} getTime={getTime} />);
    return (
      (await screen.findAllByTestId('skia-path'))[0].props.path as string
    );
  }

  it('t = 25 dtk (2,5× durasi jadwal 10 dtk) ⇒ strip tetap bergelombang', async () => {
    const path = await jalurTrace(() => 25);
    expect(rentangY(path)).toBeGreaterThan(10);
  });

  it('t = 30 dtk (3× durasi) ⇒ strip tetap bergelombang', async () => {
    const path = await jalurTrace(() => 30);
    expect(rentangY(path)).toBeGreaterThan(10);
  });

  it('loop: path di t = 25 sama dengan path di t = 5 (25 % 10 = 5)', async () => {
    const path25 = await jalurTrace(() => 25);
    const path5 = await jalurTrace(() => 5);
    expect(path25).toBe(path5);
  });
});
