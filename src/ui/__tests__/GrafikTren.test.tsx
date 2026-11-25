// T-304: Tren riwayat — grafik posterior top-1 dari waktu ke waktu +
// hitungan per hipotesis + ringkasan teks untuk pembaca layar.
// Jest + RNTL; react-native-svg tidak perlu mock (LatarKertas precedent).
import { render, screen } from '@testing-library/react-native';
import { DeteksiService } from '../../services/deteksi';
import type { Bukti } from '../../engine/types';
import type { RiwayatTersimpan } from '../../data/repositories/riwayat';
import { KB } from '../../knowledge/seed';
import { GrafikTren } from '../components/GrafikTren';
import { TREN_JUDUL, TREN_KOSONG } from '../../content/strings';

const G01 = { bpm: 'lebih_100', ritme: 'tidak_teratur', berdebar: true } as const;
const G11 = {
  bpm: 'kurang_60',
  pr: 'panjang',
  p_tanpa_qrs: true,
  pingsan: true,
} as const;

function barisRiwayat(id: string, bukti: Bukti, dibuatPada: string): RiwayatTersimpan {
  const hasil = DeteksiService.hitung(bukti);
  const teratas = hasil.hasil.daftar[0];
  return {
    id,
    userId: 'u1',
    mode: 'awam',
    bukti: { ...bukti },
    hasil: hasil.hasil,
    topHipotesisId: teratas.id,
    topPosterior: teratas.posterior,
    flags: hasil.flags,
    kbVersi: '0.1.0',
    statusData: KB.status,
    dibuatPada,
  };
}

describe('GrafikTren (T-304)', () => {
  it('baris kosong ⇒ state kosong, bukan crash', async () => {
    await render(<GrafikTren baris={[]} />);
    expect(await screen.findByText(TREN_KOSONG)).toBeTruthy();
    expect(screen.queryByTestId('tren-garis')).toBeNull();
  });

  it('3 baris ⇒ polyline tampil + hitungan per hipotesis', async () => {
    const baris = [
      barisRiwayat('r1', G01, '2026-11-23T10:00:00.000Z'),
      barisRiwayat('r2', G01, '2026-11-24T10:00:00.000Z'),
      barisRiwayat('r3', G11, '2026-11-25T10:00:00.000Z'),
    ];
    await render(<GrafikTren baris={baris} />);
    expect(await screen.findByText(TREN_JUDUL)).toBeTruthy();
    expect(screen.getByTestId('tren-garis')).toBeTruthy();
    expect(await screen.findByText('Fibrilasi Atrium: 2×')).toBeTruthy();
    expect(await screen.findByText('Blok Atrioventrikular (Blok AV): 1×')).toBeTruthy();
  });

  it('ringkasan teks tersedia untuk pembaca layar', async () => {
    const baris = [
      barisRiwayat('r1', G01, '2026-11-23T10:00:00.000Z'),
      barisRiwayat('r2', G01, '2026-11-24T10:00:00.000Z'),
      barisRiwayat('r3', G11, '2026-11-25T10:00:00.000Z'),
    ];
    await render(<GrafikTren baris={baris} />);
    const ringkasan = await screen.findByText(/3 deteksi/);
    expect(ringkasan.props.accessibilityRole).toBe('text');
    expect(ringkasan.props.accessibilityLabel).toMatch(/Fibrilasi Atrium/);
  });
});
