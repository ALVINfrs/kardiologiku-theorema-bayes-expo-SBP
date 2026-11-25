// T-111: layar Tentang — versi KB, status data, acuan, disclaimer, atribusi.
// Tes RNTL atas route app/tentang.tsx (bukan komponen terpisah).
import { render, screen } from '@testing-library/react-native';
import { BANNER_DATA_ESTIMASI, DISCLAIMER_LONG } from '../../content/strings';
import Tentang from '../../../app/tentang';

describe('Tentang (T-111)', () => {
  it('menampilkan versi KB, banner estimasi, disclaimer, dan daftar acuan', async () => {
    await render(<Tentang />);
    await expect(screen.findByText('0.1.0')).resolves.toBeTruthy();
    await expect(
      screen.findByText(BANNER_DATA_ESTIMASI),
    ).resolves.toBeTruthy();
    await expect(screen.findByText(DISCLAIMER_LONG)).resolves.toBeTruthy();
    await expect(screen.findByText('esc_af_2020')).resolves.toBeTruthy();
  });
});
