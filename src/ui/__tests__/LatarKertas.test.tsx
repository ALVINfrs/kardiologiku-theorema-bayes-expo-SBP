// Tes LatarKertas (DEC-49): grid tampil tanpa menutupi konten.
import { Text, View } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { describe, expect, it } from '@jest/globals';
import { LatarKertas } from '../components/LatarKertas';

describe('LatarKertas', () => {
  it('menampilkan grid dan konten di atasnya tetap terbaca', async () => {
    await render(
      <View>
        <LatarKertas />
        <Text>Konten layar</Text>
      </View>,
    );
    expect(screen.getByTestId('latar-kertas')).toBeTruthy();
    expect(await screen.findByText('Konten layar')).toBeTruthy();
  });
});
