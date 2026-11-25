// T-302: layar Bagaimana kalau? (what-if, PRD §11.4).
// Jest + RNTL; render async; expo-router di-mock pola T-107/T-111.
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { hitungWhatIf } from '../../engine/whatif';
import { KB } from '../../knowledge/seed';
import { formatPersen } from '../../lib/format';
import { DeteksiService } from '../../services/deteksi';
import { useDeteksi } from '../../store/deteksi';
import { RiwayatRepositorySqlite } from '../../data/repositories/riwayat';
import {
  WHATIF_KOSONG,
  WHATIF_PERINGKAT_BERUBAH,
  WHATIF_SEBELUM,
  WHATIF_SESUDAH,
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
    // Selisih tampil sebagai teks pendek "+xx pp" — narasi (T-312) juga
    // mengandung "pp" di tengah kalimat, jadi cocokkan pola utuh.
    expect(within(teratur).getByText(/^[+-]?\d[\d,]* pp$/)).toBeTruthy();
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

describe('WhatIf diperdetail (T-312)', () => {
  beforeEach(() => {
    mockDorong.mockClear();
    seedG01();
  });

  it('tiap baris menampilkan narasi; ringkasan menyebut perubahan paling besar', async () => {
    await render(<LayarWhatIf />);
    // Variabel default = bpm (terjawab pertama urutan KB).
    const baris = hitungWhatIf(KB, G01, 'bpm');
    for (const b of baris) {
      await expect(screen.findByText(b.narasi)).resolves.toBeTruthy();
    }
    const ringkasan = await screen.findByTestId('whatif-ringkasan');
    const teks = String(ringkasan.props.children);
    expect(teks).toContain('Berapa kira-kira denyut jantung (nadi) per menit?');
    // Paling berpengaruh untuk bpm: kurang_60 (selisih terbesar).
    expect(teks).toContain('Kurang dari 60');
  });

  it('baris ritme:teratur menampilkan strip mini; baris biner tanpa strip', async () => {
    await render(<LayarWhatIf />);
    fireEvent.press(await screen.findByLabelText('whatif:ritme'));
    fireEvent.press(await screen.findByLabelText('whatif-baris:teratur'));
    await expect(screen.findByTestId('strip-mini-teratur')).resolves.toBeTruthy();
    fireEvent.press(await screen.findByLabelText('whatif:berdebar'));
    // Buka baris biner (Ya) — tetap tanpa strip.
    fireEvent.press(await screen.findByLabelText('whatif-baris:true'));
    expect(screen.queryByTestId(/^strip-mini-/)).toBeNull();
  });

  it('menekan baris membuka perbandingan top-3 sebelum vs sesudah', async () => {
    await render(<LayarWhatIf />);
    fireEvent.press(await screen.findByLabelText('whatif:ritme'));
    fireEvent.press(await screen.findByLabelText('whatif-baris:teratur'));
    await expect(screen.findByText(WHATIF_SEBELUM)).resolves.toBeTruthy();
    await expect(screen.findByText(WHATIF_SESUDAH)).resolves.toBeTruthy();
    const sebelum = await screen.findByTestId('whatif-sebelum:teratur');
    expect(within(sebelum).getByText('Fibrilasi Atrium — 81,9%')).toBeTruthy();
    const sesudah = await screen.findByTestId('whatif-sesudah:teratur');
    const baris = hitungWhatIf(KB, G01, 'ritme');
    const teratur = baris.find((b) => b.nilai === 'teratur')!;
    const topBaru = teratur.top3[0];
    const namaBaru =
      KB.hipotesis.find((h) => h.id === topBaru.id)?.nama ?? topBaru.id;
    expect(
      within(sesudah).getByText(
        `${namaBaru} — ${formatPersen(topBaru.posterior * 100)}`,
      ),
    ).toBeTruthy();
  });
});
