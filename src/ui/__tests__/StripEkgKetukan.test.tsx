// T-308: strip dari ketukan asli pengguna.
// Jest + RNTL; Skia di-mock (mock manual __mocks__/@shopify/react-native-skia.js, T-306).
import { render, screen } from '@testing-library/react-native';
import { StripEkgKetukan } from '../components/StripEkgKetukan';

describe('StripEkgKetukan (T-308)', () => {
  it('waktu 10 ketukan ⇒ Canvas skia-path tampil', async () => {
    await render(
      <StripEkgKetukan
        waktuMs={[0, 800, 1600, 2400, 3200, 4000, 4800, 5600, 6400, 7200]}
      />,
    );
    await expect(screen.findByTestId('skia-path')).resolves.toBeTruthy();
  });

  it('waktu kosong ⇒ tidak crash, tanpa path', async () => {
    await render(<StripEkgKetukan waktuMs={[]} />);
    expect(screen.queryByTestId('skia-path')).toBeNull();
  });
});
