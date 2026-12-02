// T-107: wizard deteksi — pertanyaan data-driven dari KB, mode awam/lanjutan,
// navigasi langkah, validasi min 1 jawaban sebelum ke /hasil.
// Jest + RNTL; render async; perubahan store di act().
// CATATAN: komponen ini subscribe zustand (useSyncExternalStore). Di Jest +
// React 19, commit render/pasca-interaksi mendarat async — getByText sinkron
// tepat setelah render/tekan bisa balapan dan gagal ("pohon kosong").
// Karena itu semua query UI di file ini async (findBy*), dan tekan() menunggu
// elemennya dulu. Aserti state store (getState) tetap sinkron.
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import {
  ADAPTIF_KELUAR,
  ADAPTIF_SELESAI,
  ADAPTIF_TOMBOL,
  WIZARD_MIN_SATU_JAWABAN,
  WIZARD_VISUAL_DENYUT,
  WIZARD_VISUAL_GEJALA,
  WIZARD_VISUAL_RISIKO,
} from '../../content/strings';
import { KB } from '../../knowledge/seed';
import { DeteksiService } from '../../services/deteksi';
import { useDeteksi } from '../../store/deteksi';
import { WizardDeteksi } from '../components/WizardDeteksi';
import * as modulNative from '../../lib/modulNative';

const mockDorong = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockDorong }) }));

const pertanyaanKelompok = (kelompok: string) =>
  KB.variabel.filter((v) => v.kelompok === kelompok).map((v) => v.pertanyaan);

/** Tekan tombol berteks tertentu (menunggu elemennya dulu agar pohon settle). */
const tekan = async (teks: string) => {
  fireEvent.press(await screen.findByText(teks));
};

/** Tekan elemen ber-label aksesibilitas tertentu. */
const tekanLabel = async (label: string) => {
  fireEvent.press(await screen.findByLabelText(label));
};

describe('WizardDeteksi (T-107)', () => {
  beforeEach(() => {
    mockDorong.mockClear();
    // Reset store TANPA act(): act() sinkron di beforeEach merusak render
    // async RNTL v14 (pohon hasil render jadi kosong).
    useDeteksi.setState({
      mode: 'awam',
      langkah: 0,
      bukti: {},
      hasil: DeteksiService.hitung({}),
      adaptif: false,
    });
  });

  it('semua 24 variabel tampil per kelompok (data-driven dari KB)', async () => {
    await render(<WizardDeteksi />);
    for (const t of pertanyaanKelompok('denyut')) {
      await expect(screen.findByText(t)).resolves.toBeTruthy();
    }
    await tekan('Lanjut');
    for (const t of pertanyaanKelompok('gejala')) {
      await expect(screen.findByText(t)).resolves.toBeTruthy();
    }
    await tekan('Lanjut');
    for (const t of pertanyaanKelompok('risiko')) {
      await expect(screen.findByText(t)).resolves.toBeTruthy();
    }
    // ekg hanya di mode lanjutan
    expect(screen.queryByText(pertanyaanKelompok('ekg')[0])).toBeNull();
    await tekanLabel('mode-lanjutan');
    await tekan('Lanjut');
    for (const t of pertanyaanKelompok('ekg')) {
      await expect(screen.findByText(t)).resolves.toBeTruthy();
    }
  });

  it('"Tidak tahu" menghapus bukti', async () => {
    await render(<WizardDeteksi />);
    await tekan('Lanjut'); // ke gejala
    // Re-query blok sebelum tiap tekan: referensi hasil within() basi setelah
    // render ulang (tekan pertama me-render ulang TriToggle) dan memakai
    // referensi basi memicu "overlapping act()" yang merusak tes berikut.
    fireEvent.press(
      within(await screen.findByLabelText('berdebar')).getByLabelText('Ya'),
    );
    expect(useDeteksi.getState().bukti.berdebar).toBe(true);
    fireEvent.press(
      within(await screen.findByLabelText('berdebar')).getByLabelText('Tidak tahu'),
    );
    expect(useDeteksi.getState().bukti.berdebar).toBeUndefined();
  });

  it('"Cukup, lihat hasil" butuh minimal 1 jawaban', async () => {
    await render(<WizardDeteksi />);
    await tekan('Cukup, lihat hasil');
    await expect(screen.findByText(WIZARD_MIN_SATU_JAWABAN)).resolves.toBeTruthy();
    expect(mockDorong).not.toHaveBeenCalled();
    const blok = await screen.findByLabelText('onset_mendadak');
    fireEvent.press(within(blok).getByLabelText('Ya'));
    await tekan('Cukup, lihat hasil');
    expect(mockDorong).toHaveBeenCalledWith('/hasil');
  });

  it('pindah ke Awam menyembunyikan kelompok ekg', async () => {
    await render(<WizardDeteksi />);
    await tekanLabel('mode-lanjutan');
    await tekan('Lanjut');
    await tekan('Lanjut');
    await tekan('Lanjut'); // ke ekg (langkah 3 dari 4)
    await expect(screen.findByText(pertanyaanKelompok('ekg')[0])).resolves.toBeTruthy();
    await tekanLabel('mode-awam');
    await screen.findByText('Langkah 3 dari 3');
    expect(screen.queryByText(pertanyaanKelompok('ekg')[0])).toBeNull();
  });

  it('Stepper menampilkan teksLangkah yang benar per langkah', async () => {
    await render(<WizardDeteksi />);
    await expect(screen.findByText('Langkah 1 dari 3')).resolves.toBeTruthy();
    await tekan('Lanjut');
    await expect(screen.findByText('Langkah 2 dari 3')).resolves.toBeTruthy();
    await tekanLabel('mode-lanjutan');
    await expect(screen.findByText('Langkah 2 dari 4')).resolves.toBeTruthy();
    await tekan('Lanjut');
    await tekan('Lanjut');
    await expect(screen.findByText('Langkah 4 dari 4')).resolves.toBeTruthy();
  });

  it('mode adaptif: satu pertanyaan + alasan, bukan seluruh kelompok', async () => {
    const g01 = { bpm: 'lebih_100', ritme: 'tidak_teratur', berdebar: true };
    useDeteksi.setState({
      mode: 'lanjutan',
      langkah: 0,
      bukti: g01,
      hasil: DeteksiService.hitung(g01),
      adaptif: false,
    });
    await render(<WizardDeteksi />);
    await tekan(ADAPTIF_TOMBOL);
    const gelombangP = KB.variabel.find((v) => v.id === 'gelombang_p')!;
    await expect(screen.findByText(gelombangP.pertanyaan)).resolves.toBeTruthy();
    await expect(
      screen.findByText(/membantu membedakan Fibrilasi Atrium dan Atrial Flutter/),
    ).resolves.toBeTruthy();
    const bpm = KB.variabel.find((v) => v.id === 'bpm')!;
    expect(screen.queryByText(bpm.pertanyaan)).toBeNull();
  });

  it('"Cukup, lihat hasil" di mode adaptif mengarah ke Hasil', async () => {
    const g01 = { bpm: 'lebih_100', ritme: 'tidak_teratur', berdebar: true };
    useDeteksi.setState({
      mode: 'lanjutan',
      langkah: 0,
      bukti: g01,
      hasil: DeteksiService.hitung(g01),
      adaptif: false,
    });
    await render(<WizardDeteksi />);
    await tekan(ADAPTIF_TOMBOL);
    await tekan('Cukup, lihat hasil');
    expect(mockDorong).toHaveBeenCalledWith('/hasil');
  });

  it('menjawab di mode adaptif menampilkan selesai bila sudah cukup yakin', async () => {
    const g01 = { bpm: 'lebih_100', ritme: 'tidak_teratur', berdebar: true };
    useDeteksi.setState({
      mode: 'lanjutan',
      langkah: 0,
      bukti: g01,
      hasil: DeteksiService.hitung(g01),
      adaptif: false,
    });
    await render(<WizardDeteksi />);
    await tekan(ADAPTIF_TOMBOL);
    // gelombang_p = tidak_ada -> top FA 0.957 >= 0.90 -> tidak ada saran lagi.
    fireEvent.press(
      within(await screen.findByLabelText('gelombang_p')).getByLabelText(
        'gelombang_p:tidak_ada',
      ),
    );
    await expect(screen.findByText(ADAPTIF_SELESAI)).resolves.toBeTruthy();
  });

  it('"Lihat semua pertanyaan" keluar dari mode adaptif', async () => {
    const g01 = { bpm: 'lebih_100', ritme: 'tidak_teratur', berdebar: true };
    useDeteksi.setState({
      mode: 'lanjutan',
      langkah: 0,
      bukti: g01,
      hasil: DeteksiService.hitung(g01),
      adaptif: false,
    });
    await render(<WizardDeteksi />);
    await tekan(ADAPTIF_TOMBOL);
    await tekan(ADAPTIF_KELUAR);
    const bpm = KB.variabel.find((v) => v.id === 'bpm')!;
    await expect(screen.findByText(bpm.pertanyaan)).resolves.toBeTruthy();
  });
});

describe('WizardDeteksi visual (T-306)', () => {
  beforeEach(() => {
    mockDorong.mockClear();
    jest.restoreAllMocks();
    // B22: GambarAman memuat expo-image lewat muatModul (dynamic import
    // tidak jalan di Jest); arahkan ke modul aslinya.
    jest
      .spyOn(modulNative, 'muatModul')
      .mockResolvedValue(jest.requireActual('expo-image') as never);
    useDeteksi.setState({
      mode: 'awam',
      langkah: 0,
      bukti: {},
      hasil: DeteksiService.hitung({}),
      adaptif: false,
    });
  });

  it('tiap langkah kelompok menampilkan ilustrasinya; langkah EKG menampilkan strip animasi', async () => {
    await render(<WizardDeteksi />);
    await expect(
      screen.findByLabelText(WIZARD_VISUAL_DENYUT),
    ).resolves.toBeTruthy();
    await tekan('Lanjut');
    await expect(
      screen.findByLabelText(WIZARD_VISUAL_GEJALA),
    ).resolves.toBeTruthy();
    await tekan('Lanjut');
    await expect(
      screen.findByLabelText(WIZARD_VISUAL_RISIKO),
    ).resolves.toBeTruthy();
    // EKG hanya di mode lanjutan — ilustrasi diganti strip animasi.
    await tekanLabel('mode-lanjutan');
    await tekan('Lanjut');
    await expect(screen.findByTestId('strip-animasi')).resolves.toBeTruthy();
    expect(screen.queryByLabelText(WIZARD_VISUAL_DENYUT)).toBeNull();
  });

  it('menekan strip ritme memilih nilai (dengan label teks)', async () => {
    await render(<WizardDeteksi />);
    const blok = await screen.findByLabelText('ritme');
    // 3 strip mini (teratur/loncat/tidak_teratur), masing-masing berlabel teks.
    expect(within(blok).getAllByTestId('skia-path')).toHaveLength(3);
    await expect(
      within(blok).findByText('Teratur tapi sesekali "loncat"'),
    ).resolves.toBeTruthy();
    fireEvent.press(within(blok).getByLabelText('ritme:loncat'));
    expect(useDeteksi.getState().bukti.ritme).toBe('loncat');
    // Chip "Tidak tahu" tetap ada.
    expect(within(blok).getByLabelText('ritme:tidak-tahu')).toBeTruthy();
  });

  it('menekan strip gelombang_p memilih nilai; tidak tampil di mode awam', async () => {
    // Mode awam: variabel ekg tidak ditanyakan.
    await render(<WizardDeteksi />);
    expect(screen.queryByLabelText('gelombang_p')).toBeNull();
    // Mode lanjutan, langkah EKG.
    useDeteksi.setState({
      mode: 'lanjutan',
      langkah: 3,
      bukti: {},
      hasil: DeteksiService.hitung({}),
      adaptif: false,
    });
    await render(<WizardDeteksi />);
    const blok = await screen.findByLabelText('gelombang_p');
    expect(within(blok).getAllByTestId('skia-path')).toHaveLength(3);
    fireEvent.press(within(blok).getByLabelText('gelombang_p:gergaji'));
    expect(useDeteksi.getState().bukti.gelombang_p).toBe('gergaji');
  });
});

describe('WizardDeteksi visual (T-309)', () => {
  beforeEach(() => {
    mockDorong.mockClear();
    jest.restoreAllMocks();
    // B22: GambarAman memuat expo-image lewat muatModul (dynamic import
    // tidak jalan di Jest); arahkan ke modul aslinya.
    jest
      .spyOn(modulNative, 'muatModul')
      .mockResolvedValue(jest.requireActual('expo-image') as never);
    useDeteksi.setState({
      mode: 'awam',
      langkah: 0,
      bukti: {},
      hasil: DeteksiService.hitung({}),
      adaptif: false,
    });
  });

  it('langkah Denyut menampilkan kartu strip bpm; menekan memilih nilai', async () => {
    await render(<WizardDeteksi />);
    await tekanLabel('mode-lanjutan');
    const blok = await screen.findByLabelText('bpm');
    expect(within(blok).getAllByTestId('skia-path')).toHaveLength(3);
    fireEvent.press(within(blok).getByLabelText('bpm:lebih_100'));
    expect(useDeteksi.getState().bukti.bpm).toBe('lebih_100');
  });

  it('langkah EKG menampilkan kartu strip qrs dan pr; menekan memilih nilai', async () => {
    useDeteksi.setState({
      mode: 'lanjutan',
      langkah: 3,
      bukti: {},
      hasil: DeteksiService.hitung({}),
      adaptif: false,
    });
    await render(<WizardDeteksi />);
    const blokQrs = await screen.findByLabelText('qrs');
    expect(within(blokQrs).getAllByTestId('skia-path')).toHaveLength(2);
    fireEvent.press(within(blokQrs).getByLabelText('qrs:lebar'));
    expect(useDeteksi.getState().bukti.qrs).toBe('lebar');
    const blokPr = await screen.findByLabelText('pr');
    expect(within(blokPr).getAllByTestId('skia-path')).toHaveLength(3);
    fireEvent.press(within(blokPr).getByLabelText('pr:panjang'));
    expect(useDeteksi.getState().bukti.pr).toBe('panjang');
  });

  it('pertanyaan sesak menampilkan ilustrasi gejala; TriToggle tetap ada', async () => {
    await render(<WizardDeteksi />);
    await tekan('Lanjut'); // ke gejala
    await expect(screen.findByTestId('wizard-gejala-sesak')).resolves.toBeTruthy();
    const blok = await screen.findByLabelText('sesak');
    expect(within(blok).getByLabelText('Ya')).toBeTruthy();
    expect(within(blok).getByLabelText('Tidak')).toBeTruthy();
  });

  it('mode adaptif yang menyarankan qrs menampilkan VisualLangkah EKG + kartu strip', async () => {
    // Probe: bukti ini membuat adaptif menyarankan qrs (gain 0,509).
    const bukti = { bpm: 'lebih_100', pr: 'panjang', pingsan: true };
    useDeteksi.setState({
      mode: 'lanjutan',
      langkah: 0,
      bukti,
      hasil: DeteksiService.hitung(bukti),
      adaptif: false,
    });
    await render(<WizardDeteksi />);
    await tekan(ADAPTIF_TOMBOL);
    await expect(screen.findByTestId('strip-animasi')).resolves.toBeTruthy();
    const blok = await screen.findByLabelText('qrs');
    expect(within(blok).getAllByTestId('skia-path')).toHaveLength(2);
  });
});
