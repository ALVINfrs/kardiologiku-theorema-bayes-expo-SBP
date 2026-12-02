// T-503: layar Jurnal — chip hipotesis, daftar hasil, label cache,
// tautan PubMed. Modul pubmed di-mock (klien asli teruji di vitest).
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Linking } from 'react-native';
import LayarJurnal from '../../../app/edukasi/jurnal';
import { KB } from '../../knowledge/seed';
import {
  EDUKASI_JURNAL_BUKA,
  EDUKASI_JURNAL_TERSIMPAN,
  EDUKASI_JURNAL_TIDAK_ADA,
} from '../../content/strings';
import type { HasilJurnal } from '../../services/pubmed';

const JURNAL_PALSU: HasilJurnal = {
  jurnal: [
    {
      pmid: '123',
      judul: 'Atrial fibrillation: a review',
      penulis: 'Smith J',
      jurnal: 'Heart Rhythm',
      tahun: 2021,
      doi: null,
      url: 'https://pubmed.ncbi.nlm.nih.gov/123/',
    },
    {
      pmid: '456',
      judul: 'Managing AF in practice',
      penulis: 'Roe P',
      jurnal: 'Lancet',
      tahun: 2020,
      doi: null,
      url: 'https://pubmed.ncbi.nlm.nih.gov/456/',
    },
  ],
  dariCache: false,
};

const mockCariJurnal = jest.fn(
  async (_query: string, _hipotesisId?: string): Promise<HasilJurnal> => JURNAL_PALSU,
);
jest.mock('../../services/pubmed', () => ({
  // Bungkus fungsi: pabrik jest.mock dievaluasi sebelum const
  // mockCariJurnal terinisialisasi — referensi langsung jadi undefined.
  cariJurnal: (...args: [string, string?]) => mockCariJurnal(...args),
  kueriHipotesis: (id: string) => `kueri-${id}`,
}));

describe('Layar Jurnal (T-503)', () => {
  beforeEach(() => {
    mockCariJurnal.mockClear();
    mockCariJurnal.mockImplementation(async () => JURNAL_PALSU);
    jest.spyOn(Linking, 'openURL').mockResolvedValue(true as never);
  });

  it('buka dengan hipotesis normal + tampilkan hasil', async () => {
    await render(<LayarJurnal />);
    await waitFor(() =>
      expect(mockCariJurnal).toHaveBeenCalledWith('kueri-normal', 'normal'),
    );
    await waitFor(() =>
      expect(screen.getByText('Atrial fibrillation: a review')).toBeTruthy(),
    );
    expect(screen.getByText(/Smith J · Heart Rhythm · 2021/)).toBeTruthy();
    expect(screen.queryByTestId('jurnal-tersimpan')).toBeNull();
  });

  it('ganti hipotesis ⇒ cari lagi + 12 chip tampil', async () => {
    await render(<LayarJurnal />);
    await waitFor(() =>
      expect(screen.getByText('Atrial fibrillation: a review')).toBeTruthy(),
    );
    expect(KB.hipotesis).toHaveLength(12);
    fireEvent.press(screen.getByLabelText('jurnal-hipotesis-fibrilasi_atrium'));
    await waitFor(() =>
      expect(mockCariJurnal).toHaveBeenCalledWith(
        'kueri-fibrilasi_atrium',
        'fibrilasi_atrium',
      ),
    );
  });

  it('dariCache ⇒ label "Data tersimpan"', async () => {
    mockCariJurnal.mockImplementation(async () => ({ ...JURNAL_PALSU, dariCache: true }));
    await render(<LayarJurnal />);
    await waitFor(() =>
      expect(screen.getByTestId('jurnal-tersimpan')).toBeTruthy(),
    );
    expect(screen.getByText(EDUKASI_JURNAL_TERSIMPAN)).toBeTruthy();
  });

  it('hasil kosong ⇒ EmptyState', async () => {
    mockCariJurnal.mockImplementation(async () => ({ jurnal: [], dariCache: false }));
    await render(<LayarJurnal />);
    await waitFor(() => expect(screen.getByText(EDUKASI_JURNAL_TIDAK_ADA)).toBeTruthy());
  });

  it('tombol buka ⇒ Linking.openURL ke tautan PubMed', async () => {
    await render(<LayarJurnal />);
    await waitFor(() =>
      expect(screen.getByText('Atrial fibrillation: a review')).toBeTruthy(),
    );
    fireEvent.press(screen.getAllByText(EDUKASI_JURNAL_BUKA)[0]);
    expect(Linking.openURL).toHaveBeenCalledWith('https://pubmed.ncbi.nlm.nih.gov/123/');
  });
});

describe('B11: masih memuat ⇒ Muatan', () => {
  it('jurnal belum datang ⇒ Muatan, bukan teks polos', async () => {
    mockCariJurnal.mockImplementation(() => new Promise<never>(() => {}));
    await render(<LayarJurnal />);
    expect(screen.getByTestId('muatan')).toBeTruthy();
  });
});

describe('B15: cariJurnal menolak ⇒ EmptyState, bukan Muatan abadi', () => {
  it('galat total ⇒ EmptyState tampil', async () => {
    mockCariJurnal.mockImplementation(async () => {
      throw new Error('jaringan mati');
    });
    await render(<LayarJurnal />);
    await waitFor(() => expect(screen.getByText(EDUKASI_JURNAL_TIDAK_ADA)).toBeTruthy());
    expect(screen.queryByTestId('muatan')).toBeNull();
  });
});
