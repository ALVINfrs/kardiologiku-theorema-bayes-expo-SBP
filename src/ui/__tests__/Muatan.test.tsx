// Muatan (B4): spinner + label + persen muat yang jujur (bukan progres
// baca). Tanpa persen ⇒ spinner + label saja, jangan persen palsu. Jest.
import { render, screen } from '@testing-library/react-native';
import { describe, expect, it } from '@jest/globals';
import { Muatan } from '../components/Muatan';

describe('Muatan (B4)', () => {
  it('label + persen ⇒ spinner + "label persen%"', async () => {
    await render(<Muatan label="Memuat artikel…" persen={50} />);
    expect(screen.getByTestId('muatan')).toBeTruthy();
    expect(screen.getByText('Memuat artikel… 50%')).toBeTruthy();
  });

  it('tanpa persen ⇒ spinner + label saja (tanpa %)', async () => {
    await render(<Muatan label="Memuat artikel…" />);
    expect(screen.getByTestId('muatan')).toBeTruthy();
    expect(screen.getByText('Memuat artikel…')).toBeTruthy();
    expect(screen.queryByText(/%/)).toBeNull();
  });
});
