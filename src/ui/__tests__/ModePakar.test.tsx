// T-506: layar Mode Pakar. Layanan di-mock (asli teruji di vitest);
// sesi via useSesi; router + SecureStore di-mock (pola T-504).
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import LayarPakar from '../../../app/pakar/index';
import LayarHipotesis from '../../../app/pakar/hipotesis/[id]';
import LayarVariabel from '../../../app/pakar/variabel/[id]';
import LayarArtikel from '../../../app/pakar/artikel/[id]';
import {
  GERBANG_COBA_LAGI,
  PAKAR_BERHASIL,
  PAKAR_EKSPOR,
  PAKAR_EKSPOR_BERHASIL,
  PAKAR_GAGAL_MUAT,
  PAKAR_IMPOR,
  PAKAR_IMPOR_BERHASIL,
  PAKAR_IMPOR_JUDUL,
  PAKAR_IMPOR_KONFIRMASI,
  PAKAR_JUDUL,
  PAKAR_SIMPAN,
  PAKAR_TIDAK_DITEMUKAN,
} from '../../content/strings';
import { useSesi } from '../../store/sesi';
import * as cacheAwal from '../../services/cacheAwal';
import type { BasisPengetahuan } from '../../engine/types';import type { DetailHipotesis, DetailVariabel } from '../../data/repositories/kb';
import type { Artikel } from '../../data/repositories/belajar';
import type { HasilImpor } from '../../services/kb';

// B25: batas muat kecil supaya tes tahap menggantung cepat selesai
// (pola Kuis.test.tsx — hang test butuh BATAS_MUAT_MS kecil).
jest.mock('../../lib/batasWaktu', () => ({
  ...(jest.requireActual('../../lib/batasWaktu') as Record<string, unknown>),
  BATAS_MUAT_MS: 50,
  BATAS_MUAT_KB_MS: 50,
}));

const KB_PALSU: BasisPengetahuan = {
  versi: '0.1.0',
  status: 'estimasi',
  catatan: '',
  acuan: { esc_af_2020: 'ESC AF 2020' },
  hipotesis: [
    {
      id: 'normal',
      urutan: 0,
      nama: 'Normal',
      ringkas: 'Irama normal.',
      deskripsi: 'Deskripsi normal.',
      saran: 'Saran normal.',
      keparahan: 'rendah',
      prior: 0.3,
      acuan: [],
    },
    {
      id: 'svt',
      urutan: 5,
      nama: 'SVT',
      ringkas: 'Takikardia supraventrikel.',
      deskripsi: 'Deskripsi SVT.',
      saran: 'Saran SVT.',
      keparahan: 'sedang',
      prior: 0.09,
      acuan: [],
    },
  ],
  variabel: [
    {
      id: 'onset_mendadak',
      kelompok: 'denyut',
      tipe: 'biner',
      pertanyaan: 'Apakah debarannya mulai dan berhenti secara mendadak?',
      bantuan: 'Bantuan onset.',
      pYa: [0.03, 0.9],
    },
  ],
};

const DETAIL_HIPOTESIS: DetailHipotesis = {
  id: 'normal',
  urutan: 0,
  nama: 'Normal',
  ringkas: 'Irama normal.',
  deskripsi: 'Deskripsi normal.',
  saran: 'Saran normal.',
  keparahan: 'rendah',
  prior: 0.3,
  status: 'estimasi',
  acuan: [],
};

const DETAIL_VARIABEL: DetailVariabel = {
  id: 'onset_mendadak',
  kelompok: 'denyut',
  tipe: 'biner',
  pertanyaan: 'Apakah debarannya mulai dan berhenti secara mendadak?',
  bantuan: 'Bantuan onset.',
  nilai: [
    { id: 'ya', label: 'Ya' },
    { id: 'tidak', label: 'Tidak' },
  ],
  likelihood: [
    { hipotesisId: 'normal', nilaiId: 'ya', p: 0.03, sumberId: null, status: 'estimasi' },
    { hipotesisId: 'normal', nilaiId: 'tidak', p: 0.97, sumberId: null, status: 'estimasi' },
    { hipotesisId: 'svt', nilaiId: 'ya', p: 0.9, sumberId: null, status: 'estimasi' },
    { hipotesisId: 'svt', nilaiId: 'tidak', p: 0.1, sumberId: null, status: 'estimasi' },
  ],
};

const mockMuatKb = jest.fn(async (): Promise<BasisPengetahuan> => KB_PALSU);
const mockVersiKb = jest.fn(async (): Promise<string> => '0.1.0');
const mockDaftarLog = jest.fn(async () => [
  {
    id: 1,
    userId: 'u1',
    waktu: '2026-12-02T10:00:00.000Z',
    entitas: 'hipotesis',
    entitasRef: 'normal',
    nilaiLama: '{"prior":0.3}',
    nilaiBaru: '{"prior":0.35}',
    alasan: 'Koreksi prior',
  },
]);
const mockDetailHipotesis = jest.fn(
  async (..._args: unknown[]): Promise<DetailHipotesis | null> => DETAIL_HIPOTESIS,
);
const mockDetailVariabel = jest.fn(
  async (..._args: unknown[]): Promise<DetailVariabel | null> => DETAIL_VARIABEL,
);
const mockUbahHipotesis = jest.fn(async (..._args: unknown[]): Promise<void> => undefined);
const mockUbahVariabel = jest.fn(async (..._args: unknown[]): Promise<void> => undefined);
const mockUbahStatusArtikel = jest.fn(
  async (..._args: unknown[]): Promise<void> => undefined,
);
const mockUbahStatusSoal = jest.fn(async (..._args: unknown[]): Promise<void> => undefined);
const mockTambahSoal = jest.fn(async (..._args: unknown[]): Promise<string> => 'S-baru-1');
const mockEksporKb = jest.fn(async (): Promise<string> => '{"versi":"0.1.0"}');
const mockImporKb = jest.fn(
  async (..._args: unknown[]): Promise<HasilImpor> => ({ ok: true, versi: '0.1.1' }),
);
const mockBagikanKb = jest.fn(async (..._args: unknown[]): Promise<void> => undefined);

jest.mock('../../services/kb', () => ({
  muatKb: () => mockMuatKb(),
  versiKb: () => mockVersiKb(),
  daftarLog: () => mockDaftarLog(),
  detailHipotesis: (...args: unknown[]) => mockDetailHipotesis(...args),
  detailVariabel: (...args: unknown[]) => mockDetailVariabel(...args),
  ubahHipotesis: (...args: unknown[]) => mockUbahHipotesis(...args),
  ubahVariabel: (...args: unknown[]) => mockUbahVariabel(...args),
  ubahStatusArtikel: (...args: unknown[]) => mockUbahStatusArtikel(...args),
  ubahStatusSoal: (...args: unknown[]) => mockUbahStatusSoal(...args),
  tambahSoal: (...args: unknown[]) => mockTambahSoal(...args),
  eksporKb: () => mockEksporKb(),
  imporKb: (...args: unknown[]) => mockImporKb(...args),
  bagikanKb: (...args: unknown[]) => mockBagikanKb(...args),
}));

const mockDaftarArtikel = jest.fn(async () => [
  {
    id: 'art-bayes',
    kategori: 'bayes',
    judul: 'Teorema Bayes',
    ringkasan: null,
    isiMd: '',
    hipotesisId: null,
    sumberId: 'wiki_bayes',
    divalidasi: 0,
    bawaan: 1,
    topikId: 'bayes',
    blokJson: null,
    menitBaca: 5,
    status: 'draf' as const,
  },
]);
const mockDetailArtikel = jest.fn(async (): Promise<Artikel | null> => ({
  id: 'art-bayes',
  kategori: 'bayes',
  judul: 'Teorema Bayes',
  ringkasan: null,
  isiMd: '',
  hipotesisId: null,
  sumberId: 'wiki_bayes',
  divalidasi: 0,
  bawaan: 1,
  topikId: 'bayes',
  blokJson: null,
  menitBaca: 5,
  status: 'draf',
}));
const mockDaftarSoal = jest.fn(async () => []);
const mockDetailSoal = jest.fn(async () => null);
const mockDaftarTopik = jest.fn(async () => []);
const mockBuatArtikelRepository = jest.fn(async () => ({
  daftar: () => mockDaftarArtikel(),
  daftarRingkasan: () => mockDaftarArtikel(),
  detail: () => mockDetailArtikel(),
}));
const mockBuatSoalRepository = jest.fn(async () => ({
  daftar: () => mockDaftarSoal(),
  daftarRingkasan: () => mockDaftarSoal(),
  detail: () => mockDetailSoal(),
}));
const mockBuatTopikRepository = jest.fn(async () => ({
  daftar: () => mockDaftarTopik(),
}));

jest.mock('../../services/belajar', () => ({
  buatArtikelRepository: () => mockBuatArtikelRepository(),
  buatSoalRepository: () => mockBuatSoalRepository(),
  buatTopikRepository: () => mockBuatTopikRepository(),
}));

let mockParamsPalsu: Record<string, string> = {};
const mockDorong = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: jest.fn(), push: mockDorong, back: jest.fn() }),
  useLocalSearchParams: () => mockParamsPalsu,
  Redirect: () => null,
}));

jest.mock('expo-secure-store', () => ({
  __esModule: true,
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

function penggunaPakar() {
  return {
    id: 'u1',
    nama: 'Alvin',
    email: 'a@contoh.id',
    passwordHash: 'hash',
    salt: 'garam',
    kdf: 'pbkdf2',
    role: 'pakar' as const,
    createdAt: '2026-12-02',
    lastLoginAt: null,
    disabled: false,
  };
}

function penggunaUser() {
  return { ...penggunaPakar(), id: 'u2', role: 'user' as const };
}

beforeEach(() => {
  useSesi.setState({ pengguna: penggunaPakar(), tamu: false });
  mockParamsPalsu = {};
  mockDorong.mockClear();
  // R3-8: hub + editor pakar baca daftar dari cache — spy mendelegasikan
  // ke mockDaftar* supaya tes B25 tetap bisa menukar implementasinya.
  jest
    .spyOn(cacheAwal, 'bacaArtikelRingkasan')
    .mockImplementation(() => mockDaftarArtikel());
  jest
    .spyOn(cacheAwal, 'bacaSoalRingkasan')
    .mockImplementation(() => mockDaftarSoal());
  mockUbahHipotesis.mockClear();
  mockUbahVariabel.mockClear();
  mockUbahStatusArtikel.mockClear();
  mockEksporKb.mockClear();
  mockImporKb.mockClear();
  mockImporKb.mockImplementation(async () => ({ ok: true, versi: '0.1.1' }));
  mockBagikanKb.mockClear();
});

describe('Hub Mode Pakar (T-506)', () => {
  it('pakar melihat daftar hipotesis/variabel/artikel + riwayat', async () => {
    await render(<LayarPakar />);
    await waitFor(() => expect(screen.getByText('Normal')).toBeTruthy());
    expect(screen.getByText('SVT')).toBeTruthy();
    expect(screen.getByText('Apakah debarannya mulai dan berhenti secara mendadak?')).toBeTruthy();
    expect(screen.getByText('Teorema Bayes')).toBeTruthy();
    expect(screen.getByText('hipotesis normal')).toBeTruthy();
    expect(screen.getByText('Koreksi prior · 2026-12-02')).toBeTruthy();
  });

  it('ketuk hipotesis ⇒ editor hipotesis', async () => {
    await render(<LayarPakar />);
    await waitFor(() => expect(screen.getByText('Normal')).toBeTruthy());
    fireEvent.press(screen.getByTestId('pakar-hipotesis-normal'));
    expect(mockDorong).toHaveBeenCalledWith('/pakar/hipotesis/normal');
  });

  it('user biasa dialihkan (RequireRole)', async () => {
    useSesi.setState({ pengguna: penggunaUser(), tamu: false });
    await render(<LayarPakar />);
    await waitFor(() => expect(screen.queryByText('Mode Pakar')).toBeNull());
  });

  it('tamu dialihkan (RequireRole)', async () => {
    useSesi.setState({ pengguna: null, tamu: true });
    await render(<LayarPakar />);
    await waitFor(() => expect(screen.queryByText('Mode Pakar')).toBeNull());
  });
});

describe('Editor hipotesis (T-506)', () => {
  it('pakar ubah prior + alasan ⇒ ubahHipotesis dipanggil + berhasil', async () => {
    mockParamsPalsu = { id: 'normal' };
    await render(<LayarHipotesis />);
    await waitFor(() =>
      expect(screen.getByTestId('pakar-prior')).toHaveDisplayValue('0,3'),
    );
    fireEvent.changeText(screen.getByTestId('pakar-prior'), '0,35');
    await waitFor(() =>
      expect(screen.getByTestId('pakar-prior')).toHaveDisplayValue('0,35'),
    );
    fireEvent.changeText(screen.getByTestId('pakar-alasan'), 'Koreksi');
    await waitFor(() =>
      expect(screen.getByTestId('pakar-alasan')).toHaveDisplayValue('Koreksi'),
    );
    fireEvent.press(screen.getByText(PAKAR_SIMPAN));
    await waitFor(() =>
      expect(mockUbahHipotesis).toHaveBeenCalledWith(
        'pakar',
        'normal',
        {
          prior: 0.35,
          nama: 'Normal',
          ringkas: 'Irama normal.',
          deskripsi: 'Deskripsi normal.',
          saran: 'Saran normal.',
          keparahan: 'rendah',
          status: 'estimasi',
          acuan: [],
        },
        'Koreksi',
        'u1',
      ),
    );
    await waitFor(() => expect(screen.getByText(PAKAR_BERHASIL)).toBeTruthy());
  });

  it('user biasa dialihkan dari editor', async () => {
    useSesi.setState({ pengguna: penggunaUser(), tamu: false });
    mockParamsPalsu = { id: 'normal' };
    await render(<LayarHipotesis />);
    await waitFor(() => expect(screen.queryByTestId('pakar-prior')).toBeNull());
  });
});

describe('Editor variabel (T-506)', () => {
  it('pakar ubah p ⇒ ubahVariabel dipanggil', async () => {
    mockParamsPalsu = { id: 'onset_mendadak' };
    await render(<LayarVariabel />);
    await waitFor(() =>
      expect(screen.getByTestId('pakar-p-ya')).toHaveDisplayValue('0,03'),
    );
    fireEvent.changeText(screen.getByTestId('pakar-p-ya'), '0,1');
    await waitFor(() =>
      expect(screen.getByTestId('pakar-p-ya')).toHaveDisplayValue('0,1'),
    );
    fireEvent.changeText(screen.getByTestId('pakar-alasan'), 'Koreksi');
    await waitFor(() =>
      expect(screen.getByTestId('pakar-alasan')).toHaveDisplayValue('Koreksi'),
    );
    fireEvent.press(screen.getByText(PAKAR_SIMPAN));
    await waitFor(() =>
      expect(mockUbahVariabel).toHaveBeenCalledWith(
        'pakar',
        'onset_mendadak',
        {
          pertanyaan: 'Apakah debarannya mulai dan berhenti secara mendadak?',
          bantuan: 'Bantuan onset.',
          likelihood: [
            { hipotesisId: 'normal', nilaiId: 'ya', p: 0.1 },
            { hipotesisId: 'normal', nilaiId: 'tidak', p: 0.97 },
          ],
        },
        'Koreksi',
        'u1',
      ),
    );
  });
});

describe('Ekspor/impor KB (T-507)', () => {
  // Catatan urutan: blok ini HARUS di atas 'Editor status artikel' —
  // tes editor artikel meracuni render berikutnya di file yang sama
  // (pola yang sama seperti urutan describe di Simulasi.test.tsx).
  async function bukaHub() {
    await render(<LayarPakar />);
    await waitFor(() => expect(screen.getByText('Normal')).toBeTruthy());
  }

  async function isiImpor(json: string, alasan: string) {
    fireEvent.changeText(screen.getByTestId('pakar-impor-json'), json);
    await waitFor(() =>
      expect(screen.getByTestId('pakar-impor-json')).toHaveDisplayValue(json),
    );
    fireEvent.changeText(screen.getByTestId('pakar-impor-alasan'), alasan);
    await waitFor(() =>
      expect(screen.getByTestId('pakar-impor-alasan')).toHaveDisplayValue(alasan),
    );
  }

  it('ekspor ⇒ bagikan berkas JSON', async () => {
    await bukaHub();
    fireEvent.press(screen.getByText(PAKAR_EKSPOR));
    await waitFor(() => expect(mockEksporKb).toHaveBeenCalled());
    await waitFor(() =>
      expect(mockBagikanKb).toHaveBeenCalledWith('{"versi":"0.1.0"}', '0.1.0'),
    );
    await waitFor(() => expect(screen.getByText(PAKAR_EKSPOR_BERHASIL)).toBeTruthy());
  });

  it('impor minta konfirmasi dulu; batal ⇒ tidak berjalan', async () => {
    await bukaHub();
    await isiImpor('{"versi":"0.1.0"}', 'Koreksi');
    fireEvent.press(screen.getByText(PAKAR_IMPOR));
    await waitFor(() => expect(screen.getByText(PAKAR_IMPOR_JUDUL)).toBeTruthy());
    fireEvent.press(screen.getByText('Batal'));
    await waitFor(() => expect(screen.queryByText(PAKAR_IMPOR_JUDUL)).toBeNull());
    expect(mockImporKb).not.toHaveBeenCalled();
  });

  it('impor dikonfirmasi ⇒ imporKb dipanggil + berhasil', async () => {
    await bukaHub();
    await isiImpor('{"versi":"0.1.0"}', 'Koreksi');
    fireEvent.press(screen.getByText(PAKAR_IMPOR));
    await waitFor(() => expect(screen.getByText(PAKAR_IMPOR_JUDUL)).toBeTruthy());
    fireEvent.press(screen.getByText(PAKAR_IMPOR_KONFIRMASI));
    await waitFor(() =>
      expect(mockImporKb).toHaveBeenCalledWith(
        'pakar',
        '{"versi":"0.1.0"}',
        'Koreksi',
        'u1',
      ),
    );
    await waitFor(() => expect(screen.getByText(PAKAR_IMPOR_BERHASIL)).toBeTruthy());
  });

  it('impor gagal ⇒ pesan galat tampil', async () => {
    mockImporKb.mockImplementation(async () => ({
      ok: false,
      galat: 'Berkas bukan JSON yang valid.',
    }));
    await bukaHub();
    await isiImpor('bukan json', 'Koreksi');
    fireEvent.press(screen.getByText(PAKAR_IMPOR));
    await waitFor(() => expect(screen.getByText(PAKAR_IMPOR_JUDUL)).toBeTruthy());
    fireEvent.press(screen.getByText(PAKAR_IMPOR_KONFIRMASI));
    await waitFor(() =>
      expect(screen.getByText('Berkas bukan JSON yang valid.')).toBeTruthy(),
    );
  });
});

describe('B11: masih memuat ⇒ Muatan', () => {
  it('hub pakar: kb belum datang ⇒ Muatan', async () => {
    mockMuatKb.mockImplementation(() => new Promise<never>(() => {}));
    await render(<LayarPakar />);
    expect(screen.getByTestId('muatan')).toBeTruthy();
  });

  it('editor hipotesis: detail belum datang ⇒ Muatan', async () => {
    mockParamsPalsu = { id: 'normal' };
    mockDetailHipotesis.mockImplementation(() => new Promise<never>(() => {}));
    await render(<LayarHipotesis />);
    expect(screen.getByTestId('muatan')).toBeTruthy();
  });
});

describe('B25: satu tahap muat gagal/menggantung ⇒ pakar tetap tampil', () => {
  it('hub: muatKb menolak ⇒ galat + coba lagi, bukan Muatan selamanya', async () => {
    mockMuatKb.mockImplementation(async () => {
      throw new Error('db rusak');
    });
    try {
      await render(<LayarPakar />);
      await waitFor(() => expect(screen.getByText(PAKAR_GAGAL_MUAT)).toBeTruthy());
      expect(screen.queryByTestId('muatan')).toBeNull();
      expect(screen.getByText(GERBANG_COBA_LAGI)).toBeTruthy();
    } finally {
      mockMuatKb.mockImplementation(async () => KB_PALSU);
    }
  });

  it('hub: muatKb menggantung ⇒ sesudah batas waktu tampil galat + coba lagi', async () => {
    mockMuatKb.mockImplementation(() => new Promise<never>(() => {}));
    try {
      await render(<LayarPakar />);
      await waitFor(() => expect(screen.getByText(PAKAR_GAGAL_MUAT)).toBeTruthy());
      expect(screen.queryByTestId('muatan')).toBeNull();
    } finally {
      mockMuatKb.mockImplementation(async () => KB_PALSU);
    }
  });

  it('hub: daftar artikel menolak ⇒ hub tetap tampil (artikel kosong)', async () => {
    const implAsli = mockDaftarArtikel.getMockImplementation();
    mockDaftarArtikel.mockImplementation(async () => {
      throw new Error('db rusak');
    });
    try {
      await render(<LayarPakar />);
      await waitFor(() => expect(screen.getByText(PAKAR_JUDUL)).toBeTruthy());
      expect(screen.queryByText(PAKAR_GAGAL_MUAT)).toBeNull();
    } finally {
      if (implAsli) mockDaftarArtikel.mockImplementation(implAsli);
    }
  });

  it('hub: coba lagi sesudah gagal ⇒ muat ulang dan tampil', async () => {
    mockMuatKb.mockImplementation(async () => {
      throw new Error('db rusak');
    });
    await render(<LayarPakar />);
    await waitFor(() => expect(screen.getByText(PAKAR_GAGAL_MUAT)).toBeTruthy());
    mockMuatKb.mockImplementation(async () => KB_PALSU);
    fireEvent.press(screen.getByText(GERBANG_COBA_LAGI));
    await waitFor(() => expect(screen.getByText(PAKAR_JUDUL)).toBeTruthy());
  });

  it('editor hipotesis: detail tidak ada ⇒ "Data tidak ditemukan.", bukan Muatan selamanya', async () => {
    mockParamsPalsu = { id: 'normal' };
    mockDetailHipotesis.mockImplementation(async () => null);
    try {
      await render(<LayarHipotesis />);
      await waitFor(() =>
        expect(screen.getByText(PAKAR_TIDAK_DITEMUKAN)).toBeTruthy(),
      );
      expect(screen.queryByTestId('muatan')).toBeNull();
    } finally {
      mockDetailHipotesis.mockImplementation(async () => DETAIL_HIPOTESIS);
    }
  });

  it('editor hipotesis: detail menggantung ⇒ sesudah batas waktu tampil galat', async () => {
    mockParamsPalsu = { id: 'normal' };
    mockDetailHipotesis.mockImplementation(() => new Promise<never>(() => {}));
    try {
      await render(<LayarHipotesis />);
      await waitFor(() => expect(screen.getByText(PAKAR_GAGAL_MUAT)).toBeTruthy());
    } finally {
      mockDetailHipotesis.mockImplementation(async () => DETAIL_HIPOTESIS);
    }
  });

  it('editor artikel: detail tidak ada ⇒ "Data tidak ditemukan."', async () => {
    mockParamsPalsu = { id: 'art-bayes' };
    // R3-8: editor baca dari daftar cache — "tidak ada" = daftar kosong.
    const implAsli = mockDaftarArtikel.getMockImplementation();
    mockDaftarArtikel.mockImplementation(async () => []);
    try {
      await render(<LayarArtikel />);
      await waitFor(() =>
        expect(screen.getByText(PAKAR_TIDAK_DITEMUKAN)).toBeTruthy(),
      );
      expect(screen.queryByTestId('muatan')).toBeNull();
    } finally {
      if (implAsli) mockDaftarArtikel.mockImplementation(implAsli);
    }
  });

  it('editor artikel: repo menolak ⇒ galat + coba lagi', async () => {
    mockParamsPalsu = { id: 'art-bayes' };
    // R3-8: penolakan disimulasikan lewat daftar cache.
    const implAsli = mockDaftarArtikel.getMockImplementation();
    mockDaftarArtikel.mockImplementation(async () => {
      throw new Error('db rusak');
    });
    try {
      await render(<LayarArtikel />);
      await waitFor(() => expect(screen.getByText(PAKAR_GAGAL_MUAT)).toBeTruthy());
      expect(screen.getByText(GERBANG_COBA_LAGI)).toBeTruthy();
    } finally {
      if (implAsli) mockDaftarArtikel.mockImplementation(implAsli);
    }
  });
});

describe('Editor status artikel (T-506)', () => {
  it('pakar ubah status ke siap ⇒ ubahStatusArtikel dipanggil', async () => {
    mockParamsPalsu = { id: 'art-bayes' };
    await render(<LayarArtikel />);
    await waitFor(() => expect(screen.getByText('Teorema Bayes')).toBeTruthy());
    fireEvent.press(screen.getByText('siap'));
    fireEvent.changeText(screen.getByTestId('pakar-alasan'), 'Sudah dicek');
    await waitFor(() =>
      expect(screen.getByTestId('pakar-alasan')).toHaveDisplayValue('Sudah dicek'),
    );
    fireEvent.press(screen.getByText(PAKAR_SIMPAN));
    await waitFor(() =>
      expect(mockUbahStatusArtikel).toHaveBeenCalledWith(
        'pakar',
        'art-bayes',
        'siap',
        'Sudah dicek',
        'u1',
      ),
    );
  });
});
