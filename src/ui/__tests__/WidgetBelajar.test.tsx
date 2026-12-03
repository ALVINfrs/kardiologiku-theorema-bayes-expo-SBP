// T-509: 5 widget belajar (§14.2). Jest + RNTL; render async.
// EkgStrip/HeartView2D dirender dengan mock Skia yang sudah ada
// (pola EkgStrip.test.tsx / HeartView2D.test.tsx).
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { describe, expect, it, jest } from '@jest/globals';
import { EkgSlider } from '../belajar/widget/EkgSlider';
import { KonduksiWidget } from '../belajar/widget/KonduksiWidget';
import { BayesSlider } from '../belajar/widget/BayesSlider';
import { NadiHitung } from '../belajar/widget/NadiHitung';
import { BandingkanEkg } from '../belajar/widget/BandingkanEkg';
import {
  EDUKASI_KONDUKSI_NORMAL,
  EDUKASI_KONDUKSI_WPW,
  TAP_NADI_BELUM_CUKUP,
} from '../../content/strings';

jest.mock('expo-secure-store', () => ({
  __esModule: true,
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

describe('widget belajar (T-509)', () => {
  // bandingkan-ekg PERTAMA: dua EkgStrip sekaligus — interval strip
  // dari tes sebelumnya meracuni render-nya (pola yang sama seperti
  // urutan describe di Simulasi.test.tsx: T-408 terakhir).
  it('bandingkan-ekg: dua strip + pembanding bisa digeser', async () => {
    await render(<BandingkanEkg />);
    expect(screen.getByTestId('bandingkan-a')).toBeTruthy();
    expect(screen.getByTestId('bandingkan-b')).toBeTruthy();
    expect(screen.getByText('50%')).toBeTruthy();
    fireEvent.press(screen.getByTestId('bandingkan-pembanding-tambah'));
    await waitFor(() => expect(screen.getByText('60%')).toBeTruthy());
  });

  it('ekg-slider: pilih irama + geser BPM ⇒ strip hidup', async () => {
    await render(<EkgSlider />);
    expect(screen.getByTestId('ekg-slider-strip')).toBeTruthy();
    expect(screen.getByText('75 bpm')).toBeTruthy();
    fireEvent.press(screen.getByTestId('ekg-bpm-tambah'));
    await waitFor(() => expect(screen.getByText('80 bpm')).toBeTruthy());
    fireEvent.press(screen.getByLabelText('ekg-irama-fibrilasi_atrium'));
    await waitFor(() => expect(screen.getByText('110 bpm')).toBeTruthy());
    expect(screen.getByTestId('ekg-slider-strip')).toBeTruthy();
    // B2 (redbox 17:48): trek penggeser harus 'adjustable', bukan 'slider'.
    expect(screen.getByTestId('ekg-bpm').props.accessibilityRole).toBe(
      'adjustable',
    );
  });

  it('konduksi: toggle Normal/WPW', async () => {
    await render(<KonduksiWidget />);
    expect(screen.getByText(EDUKASI_KONDUKSI_NORMAL)).toBeTruthy();
    fireEvent.press(screen.getByLabelText('konduksi-wpw'));
    await waitFor(() => expect(screen.getByText(EDUKASI_KONDUKSI_WPW)).toBeTruthy());
  });

  it('R3-27: jantung 2D dibungkus View ber-tinggi-pasti (aspectRatio viewBox)', async () => {
    // Di sini (bukan describe terpisah di akhir file): tes nadi-hitung
    // di bawah menekan 8× — render sesudahnya keracunan (pohon null).
    await render(<KonduksiWidget />);
    const bungkus = screen.getByTestId('konduksi-jantung');
    // viewBox HeartView2D: "-140 -180 280 320" ⇒ rasio 280/320.
    // Tanpa ini Svg height="100%" di induk auto-height dalam
    // ScrollView mengembang jadi kanvas raksasa (HP: footer hilang).
    const gaya = bungkus.props.style as
      | { aspectRatio?: number }
      | { aspectRatio?: number }[];
    const daftar = Array.isArray(gaya) ? gaya : [gaya];
    expect(daftar.some((g) => g.aspectRatio === 280 / 320)).toBe(true);
  });

  it('bayes-slider: prior 0,30 + likelihood 0,8/0,2 ⇒ posterior 0,63', async () => {
    await render(
      <BayesSlider hipotesisA="Fibrilasi atrium" hipotesisB="Atrial flutter" prior={0.3} lhA={0.8} lhB={0.2} />,
    );
    expect(screen.getByText('0,63')).toBeTruthy();
    expect(screen.getByText('Fibrilasi atrium')).toBeTruthy();
    expect(screen.getByText('Atrial flutter')).toBeTruthy();
  });

  it('nadi-hitung: 8 ketukan ⇒ BPM tampil', async () => {
    let t = 0;
    const sekarang = () => {
      t += 800;
      return t;
    };
    await render(<NadiHitung sekarang={sekarang} />);
    expect(screen.getByText(TAP_NADI_BELUM_CUKUP)).toBeTruthy();
    for (let i = 0; i < 8; i++) {
      fireEvent.press(screen.getByTestId('nadi-ketuk'));
    }
    await waitFor(() => expect(screen.getByText('75 bpm')).toBeTruthy());
  });
});
