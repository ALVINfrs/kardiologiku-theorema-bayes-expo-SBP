// B4: tiap widget menampilkan fallback teks saat input wajib hilang/tidak
// valid — bukan blank atau crash. Jest. (Berkas ini memalsukan modul
// rhythms agar IRAMA kosong: guard irama widget memakai IRAMA.find,
// bukan iramaDariId yang melempar.)
import { render, screen } from '@testing-library/react-native';
import { describe, expect, it, jest } from '@jest/globals';
import { TAP_NADI_BELUM_CUKUP, WIDGET_TIDAK_VALID } from '../../content/strings';
import { BayesSlider } from '../belajar/widget/BayesSlider';
import { NadiHitung } from '../belajar/widget/NadiHitung';
import { EkgSlider } from '../belajar/widget/EkgSlider';
import { KonduksiWidget } from '../belajar/widget/KonduksiWidget';
import { BandingkanEkg } from '../belajar/widget/BandingkanEkg';

jest.mock('../../sim/rhythms', () => ({
  IRAMA: [],
  iramaDariId: () => {
    throw new Error('Irama tidak dikenal');
  },
}));

describe('Widget fallback (B4)', () => {
  it('BayesSlider: prior NaN ⇒ fallback', async () => {
    await render(<BayesSlider prior={Number.NaN} />);
    expect(screen.getByText(WIDGET_TIDAK_VALID)).toBeTruthy();
  });

  it('BayesSlider: prior 0 + likelihood 0 ⇒ posterior tak terdefinisi ⇒ fallback', async () => {
    await render(<BayesSlider prior={0} lhA={0} lhB={0} />);
    expect(screen.getByText(WIDGET_TIDAK_VALID)).toBeTruthy();
  });

  it('NadiHitung: 0 ketukan ⇒ teks belum cukup (fallback bawaan)', async () => {
    await render(<NadiHitung sekarang={() => 0} />);
    expect(screen.getByText(TAP_NADI_BELUM_CUKUP)).toBeTruthy();
  });

  it('EkgSlider: irama tak dikenal ⇒ fallback', async () => {
    await render(<EkgSlider />);
    expect(screen.getByText(WIDGET_TIDAK_VALID)).toBeTruthy();
  });

  it('KonduksiWidget: irama tak dikenal ⇒ fallback', async () => {
    await render(<KonduksiWidget />);
    expect(screen.getByText(WIDGET_TIDAK_VALID)).toBeTruthy();
  });

  it('BandingkanEkg: irama tak dikenal ⇒ fallback', async () => {
    await render(<BandingkanEkg />);
    expect(screen.getByText(WIDGET_TIDAK_VALID)).toBeTruthy();
  });
});
