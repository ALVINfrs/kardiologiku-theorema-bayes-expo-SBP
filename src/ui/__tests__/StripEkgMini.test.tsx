// T-306: StripEkgMini — pola digambar (path Skia) + kisi tampil.
// Jest + RNTL; Skia di-mock via __mocks__/@shopify/react-native-skia.js (mock meneruskan prop path).
import { render, screen } from '@testing-library/react-native';
import { StripEkgMini } from '../components/StripEkgMini';

describe('StripEkgMini (T-306)', () => {
  it('pola teratur digambar (path M…L…) + kisi 3 garis', async () => {
    await render(<StripEkgMini pola="teratur" />);
    expect(await screen.findByTestId('strip-mini-teratur')).toBeTruthy();
    // Path/Line Skia tidak menerima testID — mock memberi 'skia-path'/'skia-line'.
    const path = await screen.findByTestId('skia-path');
    expect(typeof path.props.path).toBe('string');
    expect(path.props.path.startsWith('M ')).toBe(true);
    expect(screen.getAllByTestId('skia-line')).toHaveLength(3);
  });

  it('pola berbeda ⇒ path berbeda', async () => {
    await render(<StripEkgMini pola="teratur" />);
    const pTeratur = (await screen.findByTestId('skia-path')).props.path as string;
    await render(<StripEkgMini pola="gergaji" />);
    const pGergaji = (await screen.findByTestId('skia-path')).props.path as string;
    expect(pGergaji).not.toBe(pTeratur);
  });
});
