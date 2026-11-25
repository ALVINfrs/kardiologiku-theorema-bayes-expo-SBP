// T-108: panel probabilitas live — top 3 posterior, bisa dilipat.
// Jest + RNTL; render async. Lihat catatan T-107: query UI async (findBy*),
// reset store di beforeEach TANPA act(), re-query elemen setelah render ulang.
// CATATAN: getByRole('progressbar') TIDAK cocok dengan accessibilityRole
// ProbBar di RNTL v14 (queryAllByRole mengembalikan 0 walau komponen tampil)
// — jumlah bar dihitung lewat testID 'probbar-isi'.
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { Bukti } from '../../engine/types';
import { DeteksiService } from '../../services/deteksi';
import { useDeteksi } from '../../store/deteksi';
import { PeluangLive } from '../components/PeluangLive';

const BUKTI_G01: Bukti = { bpm: 'lebih_100', ritme: 'tidak_teratur', berdebar: true };

describe('PeluangLive (T-108)', () => {
  beforeEach(() => {
    // Reset store TANPA act() (lihat catatan T-107).
    useDeteksi.setState({
      mode: 'awam',
      langkah: 0,
      bukti: BUKTI_G01,
      hasil: DeteksiService.hitung(BUKTI_G01),
    });
  });

  it('menampilkan top 3 dengan persen (G01)', async () => {
    await render(<PeluangLive />);
    await expect(screen.findByText('Fibrilasi Atrium')).resolves.toBeTruthy();
    await expect(screen.findByText('Atrial Flutter')).resolves.toBeTruthy();
    await expect(screen.findByText('Takikardia Supraventrikular (SVT)')).resolves.toBeTruthy();
    await expect(screen.findByText('81,9%')).resolves.toBeTruthy();
    expect(screen.getAllByTestId('probbar-isi')).toHaveLength(3);
  });

  it('memperbarui top 3 saat bukti berubah', async () => {
    await render(<PeluangLive />);
    await expect(screen.findByText('81,9%')).resolves.toBeTruthy();
    // Panggil setBukti LANGSUNG tanpa act(): act() sinkron di sekitar update
    // store merusak lingkungan act untuk tes-tes berikutnya (render kosong).
    // findByText async di bawah mem-flush render ulangnya.
    useDeteksi.getState().setBukti('bpm', 'kurang_60');
    await expect(screen.findByText('69,7%')).resolves.toBeTruthy();
    await expect(
      screen.findByText('Kontraksi Prematur Ventrikel (PVC)'),
    ).resolves.toBeTruthy();
  });

  it('ketuk header melipat lalu membuka lagi', async () => {
    await render(<PeluangLive />);
    await expect(screen.findByText('Fibrilasi Atrium')).resolves.toBeTruthy();
    fireEvent.press(screen.getByLabelText('peluang-live-header'));
    // Commit render pasca-tekan mendarat async (catatan T-107): tunggu
    // ketidakhadiran lewat waitFor, bukan query sinkron.
    await waitFor(() =>
      expect(screen.queryByText('Fibrilasi Atrium')).toBeNull(),
    );
    fireEvent.press(await screen.findByLabelText('peluang-live-header'));
    await expect(screen.findByText('Fibrilasi Atrium')).resolves.toBeTruthy();
  });

  it('header punya accessibilityLabel peluang-live-header', async () => {
    await render(<PeluangLive />);
    await expect(
      screen.findByLabelText('peluang-live-header'),
    ).resolves.toBeTruthy();
  });
});
