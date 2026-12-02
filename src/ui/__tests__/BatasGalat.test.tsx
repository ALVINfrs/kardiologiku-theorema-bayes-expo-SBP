// B8: error boundary per-widget — satu anak gagal ⇒ fallback lokal,
// saudara + layar tetap tampil (tuntutan Alvin 17:48: "jangan sampai satu
// widget/konten yang error meledakkan satu layar").
import { render, screen } from '@testing-library/react-native';
import { describe, expect, it, jest } from '@jest/globals';
import { Text, View } from 'react-native';
import { BatasGalat } from '../components/BatasGalat';
import {
  WIDGET_GAGAL_ISI,
  WIDGET_GAGAL_JUDUL,
} from '../../content/strings';

function AnakRusak(): null {
  throw new Error('uji galat');
}

describe('BatasGalat (B8)', () => {
  it('anak yang throw ⇒ fallback tampil, saudara tetap tampil', async () => {
    const spyGalat = jest.spyOn(console, 'error').mockImplementation(() => {});
    await render(
      <View>
        <BatasGalat>
          <AnakRusak />
        </BatasGalat>
        <Text>saudara tetap tampil</Text>
      </View>,
    );
    expect(screen.getByTestId('batas-galat')).toBeTruthy();
    expect(screen.getByText(WIDGET_GAGAL_JUDUL)).toBeTruthy();
    expect(screen.getByText(WIDGET_GAGAL_ISI)).toBeTruthy();
    expect(screen.getByText('saudara tetap tampil')).toBeTruthy();
    spyGalat.mockRestore();
  });

  it('anak sehat ⇒ tampil normal tanpa fallback', async () => {
    await render(
      <BatasGalat>
        <Text>anak sehat</Text>
      </BatasGalat>,
    );
    expect(screen.getByText('anak sehat')).toBeTruthy();
    expect(screen.queryByTestId('batas-galat')).toBeNull();
  });
});
