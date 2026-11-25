// Tes BarisChipAuth (DEC-49): tiga chip detail tampil.
import { render, screen } from '@testing-library/react-native';
import { describe, expect, it } from '@jest/globals';
import { BarisChipAuth } from '../components/BarisChipAuth';
import {
  AUTH_CHIP_BAYES,
  AUTH_CHIP_IRAMA,
  AUTH_CHIP_OFFLINE,
} from '../../content/strings';

describe('BarisChipAuth', () => {
  it('menampilkan ketiga chip', async () => {
    await render(<BarisChipAuth />);
    expect(screen.getByTestId('baris-chip-auth')).toBeTruthy();
    expect(await screen.findByText(AUTH_CHIP_IRAMA)).toBeTruthy();
    expect(await screen.findByText(AUTH_CHIP_BAYES)).toBeTruthy();
    expect(await screen.findByText(AUTH_CHIP_OFFLINE)).toBeTruthy();
  });
});
