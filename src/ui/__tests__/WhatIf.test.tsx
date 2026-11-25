// T-302: layar Bagaimana kalau? (what-if, PRD §11.4).
// Jest + RNTL; render async; expo-router di-mock pola T-107/T-111.
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { DeteksiService } from '../../services/deteksi';
import { useDeteksi } from '../../store/deteksi';
import { RiwayatRepositorySqlite } from '../../data/repositories/riwayat';
import {
  WHATIF_KOSONG,
  WHATIF_PERINGKAT_BERUBAH,
} from '../../content/strings';
import LayarWhatIf from '../../../app/whatif';

const mockDorong = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockDorong }) }));

const G01 = { bpm: 'lebih_100', ritme: 'tidak_teratur', berdebar: true };

function seedG01() {
  useDeteksi.setState({
    mode: 'lanjutan',
    langkah: 0,
    bukti: G01,
    hasil: DeteksiService.hitung(G01),
    adaptif: false,
  });
}

describe('WhatIf (T-302)', () => {
  beforeEach(() => {
    mockDorong.mockClear();
    jest.restoreAllMocks();
    useDeteksi.setState({
      mode: 'lanjutan',
      langkah: 0,
      bukti: {},
      hasil: DeteksiService.hitung({}),
      adaptif: false,
    });
  });

  it('bukti kosong menampilkan state kosong', async () => {
    await render(<LayarWhatIf />);
    await expect(screen.findByText(WHATIF_KOSONG)).resolves.toBeTruthy();
  });

  it('pemilih hanya menampilkan variabel terjawab', async () => {
    seedG01();
    await render(<LayarWhatIf />);
    // Terjawab: bpm, ritme, berdebar. Belum: gelombang_p, pingsan, dst.
    expect(await screen.findByLabelText('whatif:bpm')).toBeTruthy();
    expect(await screen.findByLabelText('whatif:ritme')).toBeTruthy();
    expect(await screen.findByLabelText('whatif:berdebar')).toBeTruthy();
    expect(screen.queryByLabelText('whatif:gelombang_p')).toBeNull();
    expect(screen.queryByLabelText('whatif:pingsan')).toBeNull();
  });

  it('tabel menampilkan alternatif + selisih + penanda peringkat berubah', async () => {
    seedG01();
    await render(<LayarWhatIf />);
    // Pilih ritme (terjawab) — alternatifnya: teratur / loncat / tidak_teratur / tidak tahu.
    fireEvent.press(await screen.findByLabelText('whatif:ritme'));
    const teratur = await screen.findByLabelText('whatif-baris:teratur');
    expect(within(teratur).getByText(/pp/)).toBeTruthy();
    // ritme -> teratur: top-1 berganti (FA -> Sinus Takikardia) -> penanda tampil.
    expect(within(teratur).getByText(WHATIF_PERINGKAT_BERUBAH)).toBeTruthy();
    // Baris nilai saat ini (tidak_teratur): peringkat tidak berubah.
    const saatIni = await screen.findByLabelText('whatif-baris:tidak_teratur');
    expect(within(saatIni).queryByText(WHATIF_PERINGKAT_BERUBAH)).toBeNull();
  });

  it('memilih variabel tidak menulis riwayat', async () => {
    const spy = jest.spyOn(RiwayatRepositorySqlite.prototype, 'simpan');
    seedG01();
    await render(<LayarWhatIf />);
    fireEvent.press(await screen.findByLabelText('whatif:ritme'));
    await screen.findByLabelText('whatif-baris:teratur');
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});
