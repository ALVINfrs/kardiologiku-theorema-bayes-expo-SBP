import React from 'react';
import { render, screen, waitFor } from '@testing-library/react-native';
import { LogoHero, LogoLockup, LogoMark, Splash } from '../components/Logo';
import { usePengaturanGerak } from '../../store/pengaturan';
import * as modulNative from '../../lib/modulNative';

jest.mock('expo-image', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- require di dalam factory mock
  const { View } = require('react-native');
  return {
    Image: (props: { testID?: string }) => <View testID={props.testID} />,
  };
});

describe('Logo (DESIGN §17)', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    // B22: GambarAman memuat expo-image lewat muatModul (dynamic import
    // tidak jalan di Jest — ERR_VM_DYNAMIC_IMPORT_CALLBACK_MISSING_FLAG);
    // arahkan ke modul yang di-mock file ini.
    jest
      .spyOn(modulNative, 'muatModul')
      .mockResolvedValue(jest.requireMock('expo-image') as never);
  });
  it('tanda vektor tampil di ukuran 24 dan 72', async () => {
    await render(
      <>
        <LogoMark ukuran={24} />
        <LogoMark ukuran={72} />
      </>,
    );
    const semua = screen.getAllByTestId('logo-mark');
    expect(semua).toHaveLength(2);
    expect(semua[0].props.width).toBe(24);
    expect(semua[0].props.height).toBeCloseTo(21.6, 1);
    expect(semua[1].props.width).toBe(72);
  });

  it('tanda vektor varian gelap dan mono tampil', async () => {
    await render(
      <>
        <LogoMark ukuran={48} varian="gelap" />
        <LogoMark ukuran={48} varian="mono" warna="#000000" />
      </>,
    );
    expect(screen.getAllByTestId('logo-mark')).toHaveLength(2);
  });

  it('logo hero tampil: satu gambar statis (jantung + EKG nyatu)', async () => {
    await render(<LogoHero />);
    // B22: GambarAman memuat expo-image secara malas (async).
    await waitFor(() =>
      expect(screen.getByTestId('logo-hero-gambar')).toBeTruthy(),
    );
    expect(screen.queryByTestId('jejak-ekg-skia')).toBeNull();
  });

  it('lockup menampilkan wordmark Kardiologiku', async () => {
    await render(<LogoLockup />);
    expect(screen.getByText('Kardiologiku')).toBeTruthy();
  });

  it('splash statis (reduceMotion) memanggil onSelesai setelah 600 ms', async () => {
    jest.useFakeTimers();
    usePengaturanGerak.getState().setManual(true);
    try {
      const onSelesai = jest.fn();
      await render(<Splash onSelesai={onSelesai} />);
      // B22: GambarAman memuat expo-image secara malas — dengan fake
      // timer, flush antrean microtask dulu (tanpa memajukan 600 ms).
      await jest.advanceTimersByTimeAsync(0);
      expect(screen.getByTestId('logo-hero-gambar')).toBeTruthy();
      expect(screen.getByText('Kardiologiku')).toBeTruthy();
      // DEC-38: splash menampilkan wordmark saja, tanpa tanda kecil.
      expect(screen.queryByTestId('logo-mark')).toBeNull();
      expect(onSelesai).not.toHaveBeenCalled();
      jest.advanceTimersByTime(600);
      expect(onSelesai).toHaveBeenCalledTimes(1);
    } finally {
      usePengaturanGerak.getState().setManual(null);
      jest.useRealTimers();
    }
  });
});
