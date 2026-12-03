// T-513: UI Kuis — ketujuh tipe soal, alur jawab⇒Cek⇒umpan balik,
// mastery + kuis_jawaban (User+), tamu di memori, soal ekg dari
// IramaSpec, rekomendasi di Hasil Deteksi. Jest.
// Catatan: tes ekg HARUS pertama (EkgStrip interval — lihat
// WidgetBelajar.test.tsx).
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { SOAL } from '../../content/soal';
import {
  KUIS_BACA_ARTIKEL,
  KUIS_BENAR,
  KUIS_CEK,
  KUIS_JUDUL,
  KUIS_KOSONG,
  KUIS_LANJUT,
  KUIS_PILIH_JAWABAN_DULU,
  KUIS_REKOMENDASI_JUDUL,
  KUIS_RINGKASAN_JUDUL,
  KUIS_SALAH,
  KUIS_SEBELUMNYA,
  KUIS_TAMU_CATATAN,
} from '../../content/strings';
import * as layananBelajar from '../../services/belajar';
import * as cacheAwal from '../../services/cacheAwal';
import {
  aturGamifikasiLokal,
  batalkanCacheBelajar,
  cachePengguna,
} from '../../services/cacheBelajar';
import { useSesi } from '../../store/sesi';
import LayarKuisMode from '../../../app/kuis/[mode]';
import { KartuRekomendasi } from '../belajar/KartuRekomendasi';
import { CekPaham } from '../belajar/CekPaham';
import { SoalEkg } from '../belajar/soal/SoalEkg';
import * as jadwalBeat from '../../sim/beatSchedule';
import { SoalPg } from '../belajar/soal/SoalPg';
import { SoalBs } from '../belajar/soal/SoalBs';
import { SoalUrut } from '../belajar/soal/SoalUrut';
import { SoalCocok } from '../belajar/soal/SoalCocok';
import { SoalHitung } from '../belajar/soal/SoalHitung';
import { SoalKasus } from '../belajar/soal/SoalKasus';
import { benarUntuk } from '../../engine/penilaian';

const mockDorong = jest.fn();
let mockParams: Record<string, string> = { mode: 'latihan' };
jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: jest.fn(), push: mockDorong, back: jest.fn() }),
  useLocalSearchParams: () => mockParams,
  Redirect: () => null,
}));

jest.mock('expo-secure-store', () => ({
  __esModule: true,
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

// B13: batas muat dipersingkat supaya tes gantung tidak menunggu 5 detik.
jest.mock('../../lib/batasWaktu', () => ({
  ...(jest.requireActual('../../lib/batasWaktu') as Record<string, unknown>),
  BATAS_MUAT_MS: 50,
}));

function penggunaU1() {
  return {
    id: 'u1',
    nama: 'Alvin',
    email: 'a@contoh.id',
    passwordHash: 'hash',
    salt: 'salt',
    kdf: 'pbkdf2-sha256:100000:32',
    role: 'user' as const,
    createdAt: new Date().toISOString(),
    lastLoginAt: null,
    disabled: false,
  };
}

const mockSimpanMastery = jest.fn();
const mockCatatJawaban = jest.fn();
const mockSimpanGamifikasi = jest.fn();
const mockSimpanSkor = jest.fn();

function pasangRepoPalsu(bank: typeof SOAL = SOAL.filter((s) => s.id === 'S-sinus-01')) {
  // R3-3: bank/topik/peta/mastery awal dari cache (pembaca cacheAwal);
  // pabrik repo tetap di-mock untuk repo tulis sesi kuis.
  jest.spyOn(cacheAwal, 'bacaBankSoal').mockResolvedValue(bank);
  jest
    .spyOn(cacheAwal, 'bacaTopik')
    .mockResolvedValue([{ id: 'sinus', urutan: 2, nama: 'Sinus' }]);
  jest
    .spyOn(cacheAwal, 'bacaPetaHipotesis')
    .mockResolvedValue({ sinus: ['normal', 'sinus_takikardia', 'sinus_bradikardia'] });
  jest.spyOn(cacheAwal, 'bacaMastery').mockResolvedValue([]);
  // R3-9: riwayat jawaban dari cache (bukan rj.daftar).
  jest.spyOn(cacheAwal, 'bacaJawabanLalu').mockResolvedValue([]);
  jest.spyOn(layananBelajar, 'buatMasteryRepository').mockResolvedValue({
    daftar: async () => [],
    muat: async () => null,
    simpan: mockSimpanMastery,
  } as never);
  jest.spyOn(layananBelajar, 'buatKuisJawabanRepository').mockResolvedValue({
    catat: mockCatatJawaban,
    daftar: async () => [],
    hitungBenarPerTipe: async () => 0,
    pernahBenar: async () => false,
    hitungHariIni: async () => 0,
  } as never);
  jest.spyOn(layananBelajar, 'buatGamifikasiRepository').mockResolvedValue({
    muat: async () => null,
    simpan: mockSimpanGamifikasi,
  } as never);
  jest.spyOn(layananBelajar, 'buatKuisSkorRepository').mockResolvedValue({
    simpan: mockSimpanSkor,
    daftar: async () => [],
  } as never);
  jest.spyOn(layananBelajar, 'buatLencanaRepository').mockResolvedValue({
    daftar: async () => [],
    simpan: jest.fn(),
    sudahPunya: async () => false,
  } as never);
  jest.spyOn(layananBelajar, 'buatProgresBacaRepository').mockResolvedValue({
    simpan: jest.fn(),
    muat: async () => null,
    hitungSelesai: async () => 0,
  } as never);
}

beforeEach(() => {
  jest.restoreAllMocks();
  mockSimpanMastery.mockClear();
  mockCatatJawaban.mockClear();
  mockDorong.mockClear();
  mockParams = { mode: 'latihan' };
  useSesi.setState({ pengguna: penggunaU1(), tamu: false });
});

const soalDariId = (id: string) => SOAL.find((s) => s.id === id) as (typeof SOAL)[number];

describe('SoalEkg (HARUS pertama — interval EkgStrip)', () => {
  it('strip dibangkitkan dari irama kunci; gambar bisa diketuk (perbesar)', async () => {
    const soal = soalDariId('S-ekg-01');
    const onUbah = jest.fn();
    await render(
      <SoalEkg soal={soal} jawaban={null} onUbahJawaban={onUbah} terkunci={false} />,
    );
    expect(await screen.findByTestId('ekg-soal-strip')).toBeTruthy();
    expect(screen.getByText('Fibrilasi atrium')).toBeTruthy();
    fireEvent.press(screen.getByTestId('ekg-gambar'));
    await waitFor(() =>
      expect(screen.getByTestId('ekg-gambar-besar')).toBeTruthy(),
    );

    fireEvent.press(screen.getByTestId('ekg-gambar'));
    await waitFor(() =>
      expect(screen.queryByTestId('ekg-gambar-besar')).toBeNull(),
    );
  });

  it('strip memakai irama kunci bank soal, bukan normal (B10)', async () => {
    const soal = soalDariId('S-ekg-01');
    const mata = jest.spyOn(jadwalBeat, 'buatJadwal');
    await render(
      <SoalEkg soal={soal} jawaban={null} onUbahJawaban={jest.fn()} terkunci={false} />,
    );
    expect(await screen.findByTestId('ekg-soal-strip')).toBeTruthy();
    expect(mata).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'fibrilasi_atrium' }),
      10000,
      expect.any(Number),
    );
  });

  it('strip tetap bergelombang 15 detik kemudian (B24: getTime detik, bukan ms)', async () => {
    const basis = 1_700_000_000_000;
    const spyNow = jest.spyOn(Date, 'now').mockReturnValue(basis);
    try {
      const soal = soalDariId('S-ekg-01');
      await render(
        <SoalEkg soal={soal} jawaban={null} onUbahJawaban={jest.fn()} terkunci={false} />,
      );
      expect(await screen.findByTestId('ekg-soal-strip')).toBeTruthy();
      // 15 detik kemudian (jam di-mock): interval 32 ms men-tick ⇒
      // render ulang dengan getTime() baru. Satuan salah (ms) ⇒ strip
      // membaca t = 15000 "detik" ⇒ datar; satuan benar (detik) ⇒
      // t = 15 dtk ⇒ loop ke 5 dtk ⇒ tetap bergelombang.
      spyNow.mockReturnValue(basis + 15000);
      await new Promise((r) => setTimeout(r, 120));
      const path = (
        (await screen.findAllByTestId('skia-path'))[0].props.path as string
      );
      const ys = [...path.matchAll(/,(-?[\d.]+)/g)].map((m) => Number(m[1]));
      expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(10);
    } finally {
      spyNow.mockRestore();
    }
  });
});

describe('benarUntuk (7 tipe)', () => {
  it('pg/bs/ekg/kasus: teks jawaban', () => {
    expect(benarUntuk(soalDariId('S-sinus-01'), '60–100 kali/menit')).toBe(true);
    expect(benarUntuk(soalDariId('S-sinus-01'), '40–60 kali/menit')).toBe(false);
    expect(benarUntuk(soalDariId('S-fa-01'), true)).toBe(true);
    expect(benarUntuk(soalDariId('S-fa-01'), false)).toBe(false);
    expect(benarUntuk(soalDariId('S-ekg-01'), 'Fibrilasi atrium')).toBe(true);
    expect(benarUntuk(soalDariId('S-fa-04'), 'Fibrilasi atrium')).toBe(true);
    expect(benarUntuk(soalDariId('S-fa-04'), 'WPW')).toBe(false);
  });

  it('urut: urutan persis', () => {
    const benar = [
      'Nodus SA',
      'Atrium',
      'Nodus AV',
      'Berkas His',
      'Serabut Purkinje',
    ];
    expect(benarUntuk(soalDariId('S-konduksi-01'), benar)).toBe(true);
    expect(
      benarUntuk(soalDariId('S-konduksi-01'), [...benar].reverse()),
    ).toBe(false);
  });

  it('cocok: pasangan persis', () => {
    const benar = {
      'Pingsan + nyeri dada': 'Segera ke IGD',
      'Pernah pingsan saja': 'Periksa ke dokter dalam waktu dekat',
      'Pingsan + riwayat keluarga meninggal mendadak':
        'Periksa ke dokter spesialis jantung sesegera mungkin',
    };
    expect(benarUntuk(soalDariId('S-bahaya-01'), benar)).toBe(true);
    expect(
      benarUntuk(soalDariId('S-bahaya-01'), {
        ...benar,
        'Pingsan + nyeri dada': 'Periksa ke dokter dalam waktu dekat',
      }),
    ).toBe(false);
  });

  it('hitung: toleransi', () => {
    expect(benarUntuk(soalDariId('S-bayes-01'), 0.63)).toBe(true);
    expect(benarUntuk(soalDariId('S-bayes-01'), 0.635)).toBe(true);
    expect(benarUntuk(soalDariId('S-bayes-01'), 0.7)).toBe(false);
  });
});

describe('komponen soal: pilih + terkunci', () => {
  it('SoalPg: pilih opsi', async () => {
    const soal = soalDariId('S-sinus-01');
    const onUbah = jest.fn();
    await render(
      <SoalPg soal={soal} jawaban={null} onUbahJawaban={onUbah} terkunci={false} />,
    );
    fireEvent.press(screen.getByText('60–100 kali/menit'));
    expect(onUbah).toHaveBeenCalledWith('60–100 kali/menit');
  });

  it('SoalPg: terkunci benar tampil Benar, salah tampil Belum tepat', async () => {
    const soal = soalDariId('S-sinus-01');
    const onUbah = jest.fn();
    await render(
      <SoalPg
        soal={soal}
        jawaban="60–100 kali/menit"
        onUbahJawaban={onUbah}
        terkunci
      />,
    );
    await waitFor(() => expect(screen.getByText(KUIS_BENAR)).toBeTruthy());
  });

  it('SoalPg: terkunci salah tampil Belum tepat', async () => {
    const soal = soalDariId('S-sinus-01');
    const onUbah = jest.fn();
    await render(
      <SoalPg
        soal={soal}
        jawaban="40–60 kali/menit"
        onUbahJawaban={onUbah}
        terkunci
      />,
    );
    await waitFor(() => expect(screen.getByText(KUIS_SALAH)).toBeTruthy());
  });

  it('SoalBs: pilih Benar/Salah', async () => {
    const soal = soalDariId('S-fa-01');
    const onUbah = jest.fn();
    await render(
      <SoalBs soal={soal} jawaban={null} onUbahJawaban={onUbah} terkunci={false} />,
    );
    fireEvent.press(screen.getByTestId('bs-benar'));
    expect(onUbah).toHaveBeenCalledWith(true);
  });

  it('SoalUrut: geser dengan tombol naik/turun', async () => {
    const soal = soalDariId('S-konduksi-01');
    const onUbah = jest.fn();
    await render(
      <SoalUrut soal={soal} jawaban={null} onUbahJawaban={onUbah} terkunci={false} />,
    );
    // Urutan awal = opsiJson (acak); naikkan butir terakhir ke atas.
    fireEvent.press(screen.getByTestId('urut-naik-4'));
    expect(onUbah).toHaveBeenCalled();
    const urutan = onUbah.mock.calls[0][0] as string[];
    expect(urutan).toHaveLength(5);
    expect(urutan[3]).toBe('Berkas His');
    expect(urutan[4]).toBe('Atrium');
  });

  it('SoalCocok: ketuk kiri lalu kanan memasangkan', async () => {
    const soal = soalDariId('S-bahaya-01');
    const onUbah = jest.fn();
    await render(
      <SoalCocok soal={soal} jawaban={null} onUbahJawaban={onUbah} terkunci={false} />,
    );
    // Tekan teks di dalam Pressable (pola SoalPg). Tunggu re-render
    // (kiri terpilih ⇒ kanan aktif) sebelum ketuk kanan — pelajaran T-502.
    fireEvent.press(screen.getByText('Pingsan + nyeri dada'));
    await waitFor(() =>
      expect(
        (screen.getByTestId('cocok-kiri-0').props as Record<string, unknown>)
          .accessibilityState,
      ).toEqual({ selected: true, disabled: false }),
    );
    fireEvent.press(screen.getByText('Segera ke IGD'));
    await waitFor(() =>
      expect(onUbah).toHaveBeenCalledWith({
        'Pingsan + nyeri dada': 'Segera ke IGD',
      }),
    );
  });

  it('SoalHitung: ketik angka (koma desimal diterima)', async () => {
    const soal = soalDariId('S-bayes-01');
    const onUbah = jest.fn();
    await render(
      <SoalHitung soal={soal} jawaban={null} onUbahJawaban={onUbah} terkunci={false} />,
    );
    fireEvent.changeText(screen.getByTestId('hitung-input'), '0,63');
    expect(onUbah).toHaveBeenCalledWith(0.63);
  });

  it('SoalKasus: tampilkan vignette + opsi hipotesis', async () => {
    const soal = soalDariId('S-fa-04');
    const onUbah = jest.fn();
    await render(
      <SoalKasus soal={soal} jawaban={null} onUbahJawaban={onUbah} terkunci={false} />,
    );
    expect(screen.getByText(/Perempuan 68 tahun/)).toBeTruthy();
    fireEvent.press(screen.getByText('Fibrilasi atrium'));
    expect(onUbah).toHaveBeenCalledWith('Fibrilasi atrium');
  });
});

describe('sesi kuis (latihan, bank 1 soal)', () => {
  it('jawab ⇒ Cek ⇒ umpan balik ⇒ ringkasan; mastery + jawaban tersimpan (User)', async () => {
    pasangRepoPalsu();
    await render(<LayarKuisMode />);
    expect(screen.getByText(KUIS_JUDUL)).toBeTruthy();
    await waitFor(() =>
      expect(
        screen.getByText('Berapa rentang denyut istirahat normal?'),
      ).toBeTruthy(),
    );
    fireEvent.press(screen.getByText('60–100 kali/menit'));
    // Tunggu re-render (pilihan terpilih) sebelum Cek — pelajaran T-502.
    await waitFor(() =>
      expect(
        (screen.getByTestId('pg-opsi-1').props as Record<string, unknown>)
          .accessibilityState,
      ).toEqual({ selected: true, disabled: false }),
    );
    fireEvent.press(screen.getByText(KUIS_CEK));
    await waitFor(() => expect(screen.getByText(KUIS_BENAR)).toBeTruthy());
    expect(screen.getByText(/Irama sinus normal/)).toBeTruthy();
    // R3-9: simpan jalan di latar — tunggu sampai selesai.
    await waitFor(() =>
      expect(mockSimpanMastery).toHaveBeenCalledWith(
        'u1',
        'sinus',
        expect.any(Number),
        1,
      ),
    );
    await waitFor(() =>
      expect(mockCatatJawaban).toHaveBeenCalledWith(
        expect.objectContaining({ soalId: 'S-sinus-01', benar: 1 }),
      ),
    );
    fireEvent.press(screen.getByText(KUIS_LANJUT));
    await waitFor(() => expect(screen.getByText(KUIS_RINGKASAN_JUDUL)).toBeTruthy());
    expect(screen.getByTestId('ringkasan-skor')).toBeTruthy();
    expect(screen.getByText('1/1')).toBeTruthy();
    // XP sesi: 1 jawaban benar pertama +10 (latihan tanpa bonus selesai).
    await waitFor(() => expect(screen.getByText('+10 XP')).toBeTruthy());
    await waitFor(() =>
      expect(mockSimpanSkor).toHaveBeenCalledWith(
        expect.objectContaining({ userId: 'u1', benar: 1, jumlah: 1 }),
      ),
    );
  });

  it('tamu: jawaban tidak menulis DB, ada catatan tamu', async () => {
    useSesi.setState({ pengguna: null, tamu: true });
    mockParams = { mode: 'ujian', topik: 'sinus' };
    pasangRepoPalsu();
    await render(<LayarKuisMode />);
    await waitFor(() =>
      expect(
        screen.getByText('Berapa rentang denyut istirahat normal?'),
      ).toBeTruthy(),
    );
    expect(screen.getByText(KUIS_TAMU_CATATAN)).toBeTruthy();
    fireEvent.press(screen.getByText('60–100 kali/menit'));
    await waitFor(() =>
      expect(
        (screen.getByTestId('pg-opsi-1').props as Record<string, unknown>)
          .accessibilityState,
      ).toEqual({ selected: true, disabled: false }),
    );
    fireEvent.press(screen.getByText(KUIS_CEK));
    await waitFor(() => expect(screen.getByText(KUIS_BENAR)).toBeTruthy());
    expect(mockSimpanMastery).not.toHaveBeenCalled();
    expect(mockCatatJawaban).not.toHaveBeenCalled();
  });
});

describe('KartuRekomendasi (Hasil Deteksi)', () => {
  it('tampilkan 3 teratas tanpa persentase diagnosis', async () => {
    pasangRepoPalsu();
    const daftar = [
      { id: 'fibrilasi_atrium', nama: 'Fibrilasi Atrium', posterior: 0.8 },
      { id: 'normal', nama: 'Irama Sinus Normal', posterior: 0.05 },
    ];
    await render(<KartuRekomendasi daftar={daftar} />);
    await waitFor(() => expect(screen.getByText(KUIS_REKOMENDASI_JUDUL)).toBeTruthy());
    expect(screen.getByText('Sinus')).toBeTruthy();
    expect(screen.queryByText(/%/)).toBeNull();
    expect(screen.queryByText(/0,8/)).toBeNull();
  });
});

describe('cek-paham di pembaca artikel', () => {
  it('pg/bs/hitung dijawab inline + mastery diperbarui', async () => {
    pasangRepoPalsu();
    await render(<CekPaham soalId="S-fa-01" pengguna={penggunaU1()} />);
    expect(
      screen.getByText(
        'Fibrilasi atrium meningkatkan risiko pembentukan bekuan darah dan stroke.',
      ),
    ).toBeTruthy();
    fireEvent.press(screen.getByTestId('bs-benar'));
    await waitFor(() =>
      expect(
        (screen.getByTestId('bs-benar').props as Record<string, unknown>)
          .accessibilityState,
      ).toEqual({ selected: true, disabled: false }),
    );
    fireEvent.press(screen.getByText(KUIS_CEK));
    await waitFor(() => expect(screen.getByText(KUIS_BENAR)).toBeTruthy());
    expect(mockSimpanMastery).toHaveBeenCalledWith(
      'u1',
      'fibrilasi_atrium',
      expect.any(Number),
      1,
    );
  });

  it('tipe lain ⇒ tombol "Jawab di Kuis"', async () => {
    await render(<CekPaham soalId="S-konduksi-01" pengguna={penggunaU1()} />);
    fireEvent.press(screen.getByText('Jawab di Kuis'));
    expect(mockDorong).toHaveBeenCalledWith('/kuis');
  });
});

describe('B1: bank DB kosong ⇒ fallback ke modul SOAL', () => {
  it('pengguna login, daftar() kosong ⇒ soal tetap tampil', async () => {
    const spyPeringat = jest.spyOn(console, 'warn').mockImplementation(() => {});
    pasangRepoPalsu([]);
    await render(<LayarKuisMode />);
    await waitFor(() => expect(screen.getByText('Soal 1 dari 10')).toBeTruthy());
    expect(screen.queryByText(KUIS_KOSONG)).toBeNull();
    spyPeringat.mockRestore();
  });
});

describe('B4: bank masih null ⇒ Muatan (bukan EmptyState)', () => {
  it('daftar() belum selesai ⇒ Muatan, bukan "Belum ada soal."', async () => {
    jest
      .spyOn(cacheAwal, 'bacaTopik')
      .mockResolvedValue([{ id: 'sinus', urutan: 2, nama: 'Sinus' }]);
    jest
      .spyOn(cacheAwal, 'bacaPetaHipotesis')
      .mockResolvedValue({ sinus: ['normal', 'sinus_takikardia', 'sinus_bradikardia'] });
    jest
      .spyOn(cacheAwal, 'bacaBankSoal')
      .mockImplementation(() => new Promise(() => {}));
    await render(<LayarKuisMode />);
    await waitFor(() => expect(screen.getByTestId('muatan')).toBeTruthy());
    expect(screen.queryByText(KUIS_KOSONG)).toBeNull();
  });
});

describe('B10: visual di pilihan jawaban kuis', () => {
  it('opsi kasus yang menyebut irama ⇒ thumbnail strip', async () => {
    pasangRepoPalsu([soalDariId('S-fa-04')]);
    await render(<LayarKuisMode />);
    await waitFor(() =>
      expect(screen.getByTestId('kasus-opsi-0')).toBeTruthy(),
    );
    for (let i = 0; i < 4; i++) {
      expect(screen.getByTestId(`opsi-gambar-${i}`)).toBeTruthy();
    }
  });

  it('opsi pg yang bukan irama ⇒ tanpa gambar', async () => {
    pasangRepoPalsu([soalDariId('S-fa-03')]);
    await render(<LayarKuisMode />);
    await waitFor(() => expect(screen.getByTestId('pg-opsi-0')).toBeTruthy());
    for (let i = 0; i < 4; i++) {
      expect(screen.queryByTestId(`opsi-gambar-${i}`)).toBeNull();
    }
  });
});

describe('B13: bank DB lambat/gagal → fallback modul SOAL', () => {
  it('repo soal menolak → kuis tetap jalan dari modul SOAL', async () => {
    pasangRepoPalsu();
    jest
      .spyOn(cacheAwal, 'bacaBankSoal')
      .mockRejectedValue(new Error('database is locked'));
    const spyPeringat = jest.spyOn(console, 'warn').mockImplementation(() => {});
    await render(<LayarKuisMode />);
    await waitFor(() => expect(screen.getByText(KUIS_CEK)).toBeTruthy());
    expect(screen.queryByTestId('muatan')).toBeNull();
    expect(spyPeringat).toHaveBeenCalled();
    spyPeringat.mockRestore();
  });

  it('repo soal menggantung → kuis tetap jalan sesudah batas waktu', async () => {
    pasangRepoPalsu();
    jest
      .spyOn(cacheAwal, 'bacaBankSoal')
      .mockImplementation(() => new Promise<never>(() => {}));
    await render(<LayarKuisMode />);
    await waitFor(() => expect(screen.getByText(KUIS_CEK)).toBeTruthy(), {
      timeout: 8000,
    });
    expect(screen.queryByTestId('muatan')).toBeNull();
  });
});

describe('B15: mastery/jawaban menggantung ⇒ kuis tetap jalan', () => {
  it('daftar() mastery tidak pernah selesai ⇒ soal tetap tampil', async () => {
    pasangRepoPalsu();
    jest
      .spyOn(cacheAwal, 'bacaMastery')
      .mockImplementation(() => new Promise<never>(() => {}));
    await render(<LayarKuisMode />);
    await waitFor(() => expect(screen.getByText(KUIS_CEK)).toBeTruthy(), {
      timeout: 8000,
    });
    expect(screen.queryByTestId('muatan')).toBeNull();
  });
});

describe('B17: soal bisa dijawab di semua mode', () => {
  it('ekg: soal pertama render + jawab ⇒ umpan balik tampil', async () => {
    mockParams = { mode: 'ekg' };
    pasangRepoPalsu();
    await render(<LayarKuisMode />);
    await waitFor(() => expect(screen.getByTestId('ekg-soal-strip')).toBeTruthy());
    fireEvent.press(screen.getByTestId('ekg-opsi-0'));
    await waitFor(() =>
      expect(
        (screen.getByTestId('ekg-opsi-0').props as Record<string, unknown>)
          .accessibilityState,
      ).toEqual({ selected: true, disabled: false }),
    );
    fireEvent.press(screen.getByText(KUIS_CEK));
    await waitFor(() => expect(screen.getByText(KUIS_LANJUT)).toBeTruthy());
    expect(
      screen.queryByText(KUIS_BENAR) ?? screen.queryByText(KUIS_SALAH),
    ).toBeTruthy();
  });

  it('kasus: soal pertama render + jawab ⇒ umpan balik tampil', async () => {
    mockParams = { mode: 'kasus' };
    pasangRepoPalsu();
    await render(<LayarKuisMode />);
    await waitFor(() => expect(screen.getByTestId('kasus-opsi-0')).toBeTruthy());
    fireEvent.press(screen.getByTestId('kasus-opsi-0'));
    await waitFor(() =>
      expect(
        (screen.getByTestId('kasus-opsi-0').props as Record<string, unknown>)
          .accessibilityState,
      ).toEqual({ selected: true, disabled: false }),
    );
    fireEvent.press(screen.getByText(KUIS_CEK));
    await waitFor(() => expect(screen.getByText(KUIS_LANJUT)).toBeTruthy());
  });

  it('harian: soal pertama render + jawab benar ⇒ umpan balik benar', async () => {
    mockParams = { mode: 'harian' };
    pasangRepoPalsu();
    await render(<LayarKuisMode />);
    await waitFor(() =>
      expect(
        screen.getByText('Berapa rentang denyut istirahat normal?'),
      ).toBeTruthy(),
    );
    fireEvent.press(screen.getByText('60–100 kali/menit'));
    await waitFor(() =>
      expect(
        (screen.getByTestId('pg-opsi-1').props as Record<string, unknown>)
          .accessibilityState,
      ).toEqual({ selected: true, disabled: false }),
    );
    fireEvent.press(screen.getByText(KUIS_CEK));
    await waitFor(() => expect(screen.getByText(KUIS_BENAR)).toBeTruthy());
  });

  it('catat jawaban menolak ⇒ umpan balik tetap tampil', async () => {
    pasangRepoPalsu();
    mockCatatJawaban.mockImplementation(async () => {
      throw new Error('db rusak');
    });
    await render(<LayarKuisMode />);
    await waitFor(() =>
      expect(
        screen.getByText('Berapa rentang denyut istirahat normal?'),
      ).toBeTruthy(),
    );
    fireEvent.press(screen.getByText('60–100 kali/menit'));
    await waitFor(() =>
      expect(
        (screen.getByTestId('pg-opsi-1').props as Record<string, unknown>)
          .accessibilityState,
      ).toEqual({ selected: true, disabled: false }),
    );
    fireEvent.press(screen.getByText(KUIS_CEK));
    await waitFor(() => expect(screen.getByText(KUIS_BENAR)).toBeTruthy());
  });

  it('pernahBenar menggantung ⇒ umpan balik tetap tampil (simpan tetap jalan)', async () => {
    pasangRepoPalsu();
    jest.spyOn(layananBelajar, 'buatKuisJawabanRepository').mockResolvedValue({
      catat: mockCatatJawaban,
      daftar: async () => [],
      hitungBenarPerTipe: async () => 0,
      pernahBenar: () => new Promise<never>(() => {}),
      hitungHariIni: async () => 0,
    } as never);
    await render(<LayarKuisMode />);
    await waitFor(() =>
      expect(
        screen.getByText('Berapa rentang denyut istirahat normal?'),
      ).toBeTruthy(),
    );
    fireEvent.press(screen.getByText('60–100 kali/menit'));
    await waitFor(() =>
      expect(
        (screen.getByTestId('pg-opsi-1').props as Record<string, unknown>)
          .accessibilityState,
      ).toEqual({ selected: true, disabled: false }),
    );
    fireEvent.press(screen.getByText(KUIS_CEK));
    await waitFor(() => expect(screen.getByText(KUIS_BENAR)).toBeTruthy(), {
      timeout: 8000,
    });
    // R3-9: simpan jalan di latar — tunggu sampai selesai.
    await waitFor(() => expect(mockCatatJawaban).toHaveBeenCalled());
  });

  it('proses jawaban menggantung ⇒ umpan balik lokal langsung tampil, tombol tidak memuat (R3-9)', async () => {
    pasangRepoPalsu();
    jest
      .spyOn(layananBelajar, 'prosesJawabanKuis')
      .mockImplementation(() => new Promise<never>(() => {}));
    await render(<LayarKuisMode />);
    await waitFor(() =>
      expect(
        screen.getByText('Berapa rentang denyut istirahat normal?'),
      ).toBeTruthy(),
    );
    fireEvent.press(screen.getByText('60–100 kali/menit'));
    await waitFor(() =>
      expect(
        (screen.getByTestId('pg-opsi-1').props as Record<string, unknown>)
          .accessibilityState,
      ).toEqual({ selected: true, disabled: false }),
    );
    fireEvent.press(screen.getByText(KUIS_CEK));
    // R3-9: umpan balik tampil seketika tanpa menunggu simpan — tombol
    // Cek langsung berganti Lanjut (tidak ada jendela "memuat").
    await waitFor(() => expect(screen.getByText(KUIS_BENAR)).toBeTruthy());
    expect(screen.getByText(KUIS_LANJUT)).toBeTruthy();
    expect(mockCatatJawaban).not.toHaveBeenCalled();
  });

  it('Cek tanpa jawaban ⇒ pesan terlihat, tetap di fase jawab', async () => {
    pasangRepoPalsu();
    await render(<LayarKuisMode />);
    await waitFor(() =>
      expect(
        screen.getByText('Berapa rentang denyut istirahat normal?'),
      ).toBeTruthy(),
    );
    fireEvent.press(screen.getByText(KUIS_CEK));
    await waitFor(() =>
      expect(screen.getByText(KUIS_PILIH_JAWABAN_DULU)).toBeTruthy(),
    );
    expect(screen.getByText(KUIS_CEK)).toBeTruthy();
    expect(screen.queryByText(KUIS_BENAR)).toBeNull();
  });
});

describe('B23: navigasi Sebelumnya + Lanjut di sesi kuis', () => {
  const bankDua = [soalDariId('S-sinus-01'), soalDariId('S-sinus-02')];

  function kunciSoal(soal: (typeof SOAL)[number]) {
    const opsi = JSON.parse(soal.opsiJson as string) as string[];
    const kunci = JSON.parse(soal.kunciJson as string) as string;
    return { opsi, kunci, indeks: opsi.indexOf(kunci) };
  }

  async function jawabBenar(soal: (typeof SOAL)[number]) {
    const { kunci, indeks } = kunciSoal(soal);
    fireEvent.press(screen.getByText(kunci));
    await waitFor(() =>
      expect(
        (screen.getByTestId(`pg-opsi-${indeks}`).props as Record<string, unknown>)
          .accessibilityState,
      ).toEqual({ selected: true, disabled: false }),
    );
    fireEvent.press(screen.getByText(KUIS_CEK));
    await waitFor(() => expect(screen.getByText(KUIS_BENAR)).toBeTruthy());
  }

  it('jawab Q1 ⇒ Lanjut ⇒ Q2; Sebelumnya ⇒ Q1 + jawaban + umpan balik; Lanjut ⇒ Q2 lagi tanpa jawab ulang', async () => {
    mockParams = { mode: 'ujian', topik: 'sinus' };
    pasangRepoPalsu(bankDua);
    await render(<LayarKuisMode />);
    await waitFor(() =>
      expect(
        screen.getByText('Berapa rentang denyut istirahat normal?'),
      ).toBeTruthy(),
    );
    // Belum ada riwayat: tidak ada tombol Sebelumnya.
    expect(screen.queryByText(KUIS_SEBELUMNYA)).toBeNull();
    await jawabBenar(bankDua[0]);
    fireEvent.press(screen.getByText(KUIS_LANJUT));
    await waitFor(() =>
      expect(
        screen.getByText('Sinus takikardia paling sering disebabkan oleh...?'),
      ).toBeTruthy(),
    );
    expect(screen.getByText('Soal 2 dari 2')).toBeTruthy();
    // Mundur: Q1 tampil lagi lengkap dengan jawaban + umpan baliknya.
    fireEvent.press(screen.getByText(KUIS_SEBELUMNYA));
    await waitFor(() =>
      expect(
        screen.getByText('Berapa rentang denyut istirahat normal?'),
      ).toBeTruthy(),
    );
    expect(screen.getByText(KUIS_BENAR)).toBeTruthy();
    expect(screen.getByText('Soal 1 dari 2')).toBeTruthy();
    expect(
      (screen.getByTestId('pg-opsi-1').props as Record<string, unknown>)
        .accessibilityState,
    ).toEqual({ selected: true, disabled: true });
    // Riwayat hanya-baca: tidak ada tombol Cek (tidak bisa jawab ulang).
    expect(screen.queryByText(KUIS_CEK)).toBeNull();
    // Maju lagi: Q2 kembali belum dijawab.
    fireEvent.press(screen.getByText(KUIS_LANJUT));
    await waitFor(() =>
      expect(
        screen.getByText('Sinus takikardia paling sering disebabkan oleh...?'),
      ).toBeTruthy(),
    );
    expect(screen.getByText(KUIS_CEK)).toBeTruthy();
    expect(screen.getByText('Soal 2 dari 2')).toBeTruthy();
    // Menengok riwayat tidak menyimpan ulang: mastery + jawaban Q1 tetap 1×.
    expect(mockSimpanMastery).toHaveBeenCalledTimes(1);
    expect(mockCatatJawaban).toHaveBeenCalledTimes(1);
  });

  it('Q1 baru dicek ⇒ Sebelumnya tidak tampil (tidak ada soal lebih awal)', async () => {
    mockParams = { mode: 'ujian', topik: 'sinus' };
    pasangRepoPalsu(bankDua);
    await render(<LayarKuisMode />);
    await waitFor(() =>
      expect(
        screen.getByText('Berapa rentang denyut istirahat normal?'),
      ).toBeTruthy(),
    );
    await jawabBenar(bankDua[0]);
    expect(screen.queryByText(KUIS_SEBELUMNYA)).toBeNull();
  });
});

describe('E2E-3: kuis harian jalan walau topik kosong', () => {
  it('topik kosong + bank ada ⇒ sesi harian 5 soal (bukan langsung selesai 0/5)', async () => {
    mockParams = { mode: 'harian' };
    const bankLima = SOAL.filter((s) => s.tipe === 'pg').slice(0, 5);
    expect(bankLima.length).toBe(5);
    pasangRepoPalsu(bankLima);
    // Topik gagal dimuat (kasus HP Alvin: muat topik timeout) ⇒ daftar kosong.
    jest.spyOn(cacheAwal, 'bacaTopik').mockResolvedValue([]);
    jest.spyOn(cacheAwal, 'bacaPetaHipotesis').mockResolvedValue({});
    await render(<LayarKuisMode />);
    await waitFor(() => expect(screen.getByText('Soal 1 dari 5')).toBeTruthy());
    expect(screen.queryByText(KUIS_RINGKASAN_JUDUL)).toBeNull();
  });
});

describe('R3-15: "Baca artikel terkait" di kuis membuka artikel topik soal', () => {
  const ARTIKEL_SINUS = {
    id: 'a-sinus',
    kategori: 'umum',
    judul: 'Irama sinus normal',
    ringkasan: 'Ringkasan sinus.',
    hipotesisId: null,
    sumberId: null,
    divalidasi: 0,
    bawaan: 1,
    topikId: 'sinus',
    blokJson: '[]',
    menitBaca: 3,
    status: 'siap' as const,
  };

  it('umpan balik ⇒ ketuk ⇒ pindah ke artikel topik itu', async () => {
    pasangRepoPalsu();
    jest
      .spyOn(cacheAwal, 'bacaArtikelRingkasan')
      .mockResolvedValue([ARTIKEL_SINUS]);
    await render(<LayarKuisMode />);
    await waitFor(() =>
      expect(
        screen.getByText('Berapa rentang denyut istirahat normal?'),
      ).toBeTruthy(),
    );
    fireEvent.press(screen.getByText('60–100 kali/menit'));
    await waitFor(() =>
      expect(
        (screen.getByTestId('pg-opsi-1').props as Record<string, unknown>)
          .accessibilityState,
      ).toEqual({ selected: true, disabled: false }),
    );
    fireEvent.press(screen.getByText(KUIS_CEK));
    await waitFor(() => expect(screen.getByText(KUIS_BENAR)).toBeTruthy());
    fireEvent.press(screen.getByText(KUIS_BACA_ARTIKEL));
    await waitFor(() =>
      expect(mockDorong).toHaveBeenCalledWith('/edukasi/artikel/a-sinus'),
    );
  });
});

/** XP optimis (R3-24): simpan menggantung selamanya ⇒ XP sesi + cache
    tetap naik seketika, tanpa menunggu kaskade latar. */
describe('XP optimis — langsung nambah walau simpan menggantung (R3-24)', () => {
  beforeEach(() => {
    batalkanCacheBelajar();
  });

  it('simpan menggantung selamanya ⇒ ringkasan tetap tampil +10 XP', async () => {
    pasangRepoPalsu();
    // Slot gamifikasi dimuat (gerbang) — bump optimis butuh basis.
    aturGamifikasiLokal('u1', {
      userId: 'u1',
      xp: 0,
      streak: 0,
      streakTerpanjang: 0,
      hariAktifTerakhir: null,
      pembekuanMinggu: null,
    });
    jest
      .spyOn(layananBelajar, 'prosesJawabanKuis')
      .mockImplementation(() => new Promise<never>(() => {}));
    await render(<LayarKuisMode />);
    await waitFor(() =>
      expect(
        screen.getByText('Berapa rentang denyut istirahat normal?'),
      ).toBeTruthy(),
    );
    fireEvent.press(screen.getByText('60–100 kali/menit'));
    await waitFor(() =>
      expect(
        (screen.getByTestId('pg-opsi-1').props as Record<string, unknown>)
          .accessibilityState,
      ).toEqual({ selected: true, disabled: false }),
    );
    fireEvent.press(screen.getByText(KUIS_CEK));
    await waitFor(() => expect(screen.getByText(KUIS_BENAR)).toBeTruthy());
    fireEvent.press(screen.getByText(KUIS_LANJUT));
    await waitFor(() =>
      expect(screen.getByText(KUIS_RINGKASAN_JUDUL)).toBeTruthy(),
    );
    // Simpan tidak pernah selesai — XP sesi tetap +10 (optimis).
    expect(screen.getByText('+10 XP')).toBeTruthy();
    expect(cachePengguna.get('u1')?.gamifikasi?.xp).toBe(10);
  });
});

/** Kaskade ramping (R3-26): lencana dicek di akhir sesi (sesudah antrean
    kosong), bukan per jawaban. */
describe('Kaskade ramping — lencana dicek di akhir sesi (R3-26)', () => {
  beforeEach(() => {
    batalkanCacheBelajar();
  });

  it('satu jawaban ⇒ daftar lencana dipanggil sekali (akhir sesi, bukan per jawaban)', async () => {
    pasangRepoPalsu();
    const mockDaftarLencana = jest.fn(async () => [] as string[]);
    jest.spyOn(layananBelajar, 'buatLencanaRepository').mockResolvedValue({
      daftar: mockDaftarLencana,
      simpan: jest.fn(),
      sudahPunya: async () => false,
    } as never);
    await render(<LayarKuisMode />);
    await waitFor(() =>
      expect(
        screen.getByText('Berapa rentang denyut istirahat normal?'),
      ).toBeTruthy(),
    );
    fireEvent.press(screen.getByText('60–100 kali/menit'));
    await waitFor(() =>
      expect(
        (screen.getByTestId('pg-opsi-1').props as Record<string, unknown>)
          .accessibilityState,
      ).toEqual({ selected: true, disabled: false }),
    );
    fireEvent.press(screen.getByText(KUIS_CEK));
    await waitFor(() => expect(screen.getByText(KUIS_BENAR)).toBeTruthy());
    fireEvent.press(screen.getByText(KUIS_LANJUT));
    await waitFor(() =>
      expect(screen.getByText(KUIS_RINGKASAN_JUDUL)).toBeTruthy(),
    );
    // Akhir sesi (sudah menunggu antrean kosong): daftar lencana SEKALI.
    // Bila periksaLencana masih jalan per jawaban, hitungannya jadi 2.
    await waitFor(() => expect(mockDaftarLencana).toHaveBeenCalledTimes(1));
  });
});
