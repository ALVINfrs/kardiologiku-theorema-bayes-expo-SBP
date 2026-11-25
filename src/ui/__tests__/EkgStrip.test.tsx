// T-402: EkgStrip — strip Skia dari sintesisEkg, jendela berhalaman.
// Jest + RNTL; Skia di-mock via __mocks__/@shopify/react-native-skia.js
// (mock meneruskan prop path); reduceMotion dipaksa via usePengaturanGerak.
import { render, screen } from '@testing-library/react-native';
import { buatJadwal } from '../../sim/beatSchedule';
import { iramaDariId } from '../../sim/rhythms';
import { usePengaturanGerak } from '../../store/pengaturan';
import { EkgStrip } from '../sim/EkgStrip';

const jadwalNormal = buatJadwal(iramaDariId('normal'), 10000, 1);

describe('EkgStrip (T-402)', () => {
  beforeEach(() => {
    usePengaturanGerak.setState({ manual: null });
  });

  it('render dengan jadwal normal → skia-path ada + 4 garis (3 kisi + 1 playhead)', async () => {
    await render(<EkgStrip schedule={jadwalNormal} getTime={() => 0.5} />);
    expect(await screen.findByTestId('skia-path')).toBeTruthy();
    const garis = await screen.findAllByTestId('skia-line');
    expect(garis.length).toBe(4);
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

  it('label qrs → garis penanda QRS tampil (5 garis)', async () => {
    await render(
      <EkgStrip
        schedule={jadwalNormal}
        getTime={() => 0.1}
        label={{ p: false, qrs: true, t: false, pr: false, qt: false }}
      />,
    );
    const garis = await screen.findAllByTestId('skia-line');
    expect(garis.length).toBe(5);
  });

  it('label p+qrs+t pada getTime 1,0 → 3 penanda (7 garis)', async () => {
    await render(
      <EkgStrip
        schedule={jadwalNormal}
        getTime={() => 1.0}
        label={{ p: true, qrs: true, t: true, pr: false, qt: false }}
      />,
    );
    const garis = await screen.findAllByTestId('skia-line');
    expect(garis.length).toBe(7);
  });

  it('label pr → garis P+QRS (6 garis pada getTime 1,0)', async () => {
    await render(
      <EkgStrip
        schedule={jadwalNormal}
        getTime={() => 1.0}
        label={{ p: false, qrs: false, t: false, pr: true, qt: false }}
      />,
    );
    const garis = await screen.findAllByTestId('skia-line');
    expect(garis.length).toBe(6);
  });

  it('kaliper → 2 garis ukur (6 garis)', async () => {
    await render(<EkgStrip schedule={jadwalNormal} getTime={() => 0.1} caliper />);
    const garis = await screen.findAllByTestId('skia-line');
    expect(garis.length).toBe(6);
  });
});
