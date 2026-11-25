// T-110: layar "Kenapa hasilnya begini?" — 5 bagian penjelasan Bayes.
// Jest + RNTL; render async. Lihat catatan T-107/T-108: query UI async
// (findBy*), set store langsung TANPA act(), re-query setelah render ulang.
import { render, screen, waitFor } from '@testing-library/react-native';
import {
  KENAPA_JUDUL_BUKTI,
  KENAPA_JUDUL_KALI,
  KENAPA_JUDUL_PENDORONG,
  KENAPA_JUDUL_PRIOR,
  KENAPA_JUDUL_RUMUS,
  KENAPA_RUMUS,
} from '../../content/strings';
import { pendorong } from '../../engine/bayes';
import type { Bukti } from '../../engine/types';
import { KB } from '../../knowledge/seed';
import { formatPersen, formatSkor } from '../../lib/format';
import { DeteksiService } from '../../services/deteksi';
import { useDeteksi } from '../../store/deteksi';
import { LayarKenapa } from '../components/LayarKenapa';

const BUKTI_G01: Bukti = { bpm: 'lebih_100', ritme: 'tidak_teratur', berdebar: true };
const BUKTI_G10: Bukti = {
  st_coved: true,
  pemicu_demam_tidur: true,
  riwayat_keluarga: true,
  pingsan: true,
};

/** Isi store langsung TANPA act() (catatan T-107/T-108). */
const aturBukti = (bukti: Bukti) => {
  useDeteksi.setState({
    mode: 'awam',
    langkah: 0,
    bukti,
    hasil: DeteksiService.hitung(bukti),
  });
};

describe('LayarKenapa (T-110)', () => {
  beforeEach(() => {
    aturBukti(BUKTI_G01);
  });

  it('5 bagian tampil: rumus, prior, bukti, kali, pendorong', async () => {
    await render(<LayarKenapa />);
    // (1) Rumus.
    await expect(screen.findByText(KENAPA_RUMUS)).resolves.toBeTruthy();
    await expect(screen.findByText(KENAPA_JUDUL_RUMUS)).resolves.toBeTruthy();
    // (2) Prior: 12 baris + prior normal. Rencana menulis '30,0%', tapi
    // formatPersen memakai toLocaleString (tanpa nol koma di belakang):
    // 0,30 × 100 tampil sebagai '30%'.
    await expect(screen.findByText(KENAPA_JUDUL_PRIOR)).resolves.toBeTruthy();
    await waitFor(() =>
      expect(screen.getAllByTestId(/^prior-/)).toHaveLength(12),
    );
    await expect(screen.findByText('30%')).resolves.toBeTruthy();
    // (3) Bukti → kecocokan: tiap langkah nilaiLabel + kemungkinan top-1.
    // nilaiLabel muncul 2x (bagian 3 + bagian 5 pendorong).
    await expect(screen.findByText(KENAPA_JUDUL_BUKTI)).resolves.toBeTruthy();
    await waitFor(() =>
      expect(screen.getAllByText('Lebih dari 100')).toHaveLength(2),
    );
    await expect(screen.findByText('0,6000')).resolves.toBeTruthy();
    await waitFor(() =>
      expect(screen.getAllByText('Tidak beraturan')).toHaveLength(2),
    );
    await expect(screen.findByText('0,8500')).resolves.toBeTruthy();
    await waitFor(() => expect(screen.getAllByText('Ya')).toHaveLength(2));
    await expect(screen.findByText('0,8000')).resolves.toBeTruthy();
    // (4) Kali + normalisasi: skor top-1, penyebut, posterior top-1.
    await expect(screen.findByText(KENAPA_JUDUL_KALI)).resolves.toBeTruthy();
    await expect(screen.findByText('0,0571')).resolves.toBeTruthy();
    await expect(screen.findByText('0,0697')).resolves.toBeTruthy();
    await expect(screen.findByText('81,9%')).resolves.toBeTruthy();
    // (5) Pendorong: tanda + dan −, urutan sesuai pendorong().
    await expect(
      screen.findByText(KENAPA_JUDUL_PENDORONG),
    ).resolves.toBeTruthy();
    await waitFor(() => expect(screen.getAllByText('+')).toHaveLength(2));
    await waitFor(() => expect(screen.getAllByText('−')).toHaveLength(1));
    const { hasil } = useDeteksi.getState();
    const urutan = pendorong(
      hasil.hasil,
      KB,
      hasil.hasil.daftar[0].id,
      hasil.hasil.daftar[1].id,
    ).map((p) => `pendorong-${p.variabelId}`);
    const tampil = screen
      .getAllByTestId(/^pendorong-/)
      .map((el) => el.props.testID as string);
    expect(tampil).toEqual(urutan);
  });

  it('semua angka identik dengan HasilInferensi di store', async () => {
    await render(<LayarKenapa />);
    const { hasil } = useDeteksi.getState();
    const top1 = hasil.hasil.daftar[0];
    await expect(
      screen.findByText(formatPersen(top1.posterior * 100)),
    ).resolves.toBeTruthy();
    await expect(
      screen.findByText(formatSkor(hasil.hasil.penyebut)),
    ).resolves.toBeTruthy();
    await expect(
      screen.findByText(formatSkor(top1.skor)),
    ).resolves.toBeTruthy();
  });

  it('skor sangat kecil tampil sebagai notasi ilmiah', async () => {
    aturBukti(BUKTI_G10);
    await render(<LayarKenapa />);
    await expect(screen.findByText('4,5e-6')).resolves.toBeTruthy();
    await expect(screen.findByText('2,5e-6')).resolves.toBeTruthy();
  });
});
