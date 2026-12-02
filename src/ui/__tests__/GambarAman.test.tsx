// B22: GambarAman — expo-image dimuat malas; bila modulnya hilang,
// tampil placeholder (bukan crash). Pola spyOn muatModul (bukan mock
// modul) supaya komponen Image palsu bisa dibuat di file tes ini.
import { render, screen, waitFor } from '@testing-library/react-native';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { View } from 'react-native';
import { GambarAman } from '../components/GambarAman';
import * as modulNative from '../../lib/modulNative';

beforeEach(() => {
  jest.restoreAllMocks();
});

describe('GambarAman (B22)', () => {
  it('modul ada ⇒ Image tampil', async () => {
    jest.spyOn(modulNative, 'muatModul').mockResolvedValue({
      Image: (props: { testID?: string }) => <View testID={props.testID} />,
    } as never);
    await render(
      <GambarAman
        testID="g-uji"
        source={{ uri: 'https://contoh.id/a.png' }}
        style={{ width: 100, height: 100 }}
      />,
    );
    await waitFor(() => expect(screen.getByTestId('g-uji')).toBeTruthy());
  });

  it('modul hilang ⇒ placeholder gagal, bukan crash', async () => {
    jest.spyOn(modulNative, 'muatModul').mockResolvedValue(null);
    await render(
      <GambarAman
        testID="g-uji"
        source={{ uri: 'https://contoh.id/a.png' }}
        style={{ width: 100, height: 100 }}
      />,
    );
    await waitFor(() =>
      expect(screen.getByTestId('g-uji-gagal')).toBeTruthy(),
    );
  });
});
