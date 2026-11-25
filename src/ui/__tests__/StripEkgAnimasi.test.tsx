// T-306: StripEkgAnimasi — jejak berjalan; reduceMotion ⇒ statis.
// Jest + RNTL; Skia di-mock via __mocks__/@shopify/react-native-skia.js (mock meneruskan prop start/end);
// reduceMotion dipaksa via usePengaturanGerak (pola Logo.test.tsx).
import { render, screen } from '@testing-library/react-native';
import { usePengaturanGerak } from '../../store/pengaturan';
import { StripEkgAnimasi } from '../components/StripEkgAnimasi';

describe('StripEkgAnimasi (T-306)', () => {
  beforeEach(() => {
    usePengaturanGerak.setState({ manual: null });
  });

  it('jejak tampil + ujung berupa nilai animasi (bukan statis)', async () => {
    await render(<StripEkgAnimasi />);
    expect(await screen.findByTestId('strip-animasi')).toBeTruthy();
    // Path Skia tidak menerima testID — mock memberi 'skia-path'.
    const path = await screen.findByTestId('skia-path');
    expect(path.props.start).toBe(0);
    // end = shared value Reanimated (objek), bukan angka 1.
    expect(typeof path.props.end).toBe('object');
    expect(path.props.end).not.toBe(1);
  });

  it('reduceMotion ⇒ jejak penuh statis (end = 1)', async () => {
    usePengaturanGerak.getState().setManual(true);
    await render(<StripEkgAnimasi />);
    const path = await screen.findByTestId('skia-path');
    expect(path.props.end).toBe(1);
    usePengaturanGerak.getState().setManual(null);
  });
});
