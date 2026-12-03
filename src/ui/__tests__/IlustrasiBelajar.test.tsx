// T-510: ilustrasi kode Lampiran F.5 + gambar berlisensi (0 dipakai —
// semua ilustrasi digambar dari kode, DEC-29). Jest + RNTL; tema
// terang/gelap lewat mock nativewind (pola Pengaturan.test.tsx).
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { render, screen } from '@testing-library/react-native';
import { describe, expect, it } from '@jest/globals';
import { ILUSTRASI, Ilustrasi } from '../belajar/ilustrasi';
import { IRAMA } from '../../sim/rhythms';

let mockSkemaWarna: 'light' | 'dark' = 'light';
jest.mock('nativewind', () => ({
  __esModule: true,
  useColorScheme: () => ({
    colorScheme: mockSkemaWarna,
    setColorScheme: jest.fn(),
    toggleColorScheme: jest.fn(),
  }),
}));

const ID_F5 = [
  'il_konduksi',
  'il_gelombang_pqrst',
  ...IRAMA.map((s) => `il_ekg_${s.id}`),
  'il_bpm_kategori',
  'il_bayes_alur',
  'il_nadi_cara',
];

describe('ilustrasi belajar (T-510)', () => {
  it('registry memuat semua id Lampiran F.5 (17)', () => {
    expect(Object.keys(ILUSTRASI).sort()).toEqual([...ID_F5].sort());
  });

  it.each(ID_F5)('ilustrasi %s render terang + gelap', async (id) => {
    mockSkemaWarna = 'light';
    const { rerender } = await render(<Ilustrasi id={id} />);
    expect(screen.getByTestId(`ilustrasi-${id}`)).toBeTruthy();
    mockSkemaWarna = 'dark';
    await rerender(<Ilustrasi id={id} />);
    expect(screen.getByTestId(`ilustrasi-${id}`)).toBeTruthy();
  });

  it('gambar berlisensi tanpa baris ATTRIBUTION.md ⇒ gagal', () => {
    let berkas: string[] = [];
    try {
      berkas = readdirSync(join(process.cwd(), 'assets/edukasi'));
    } catch {
      berkas = [];
    }
    const attribution = readFileSync(join(process.cwd(), 'docs/ATTRIBUTION.md'), 'utf8');
    for (const b of berkas) {
      expect(attribution).toContain(b);
    }
    // Keadaan saat ini: 0 gambar berlisensi (semua ilustrasi dari kode);
    // isinya hanya direktori video/ (video buatan Muse) + gif/ (GIF buatan
    // Muse) — tanpa konten pihak ketiga, tercatat di ATTRIBUTION.md.
    expect(berkas).toEqual(['gif', 'video']);
  });
});

describe('miniatur 64×64 (R3-12)', () => {
  it.each(ID_F5)('miniatur %s render + testID sama dengan varian penuh', async (id) => {
    await render(<Ilustrasi id={id} mini />);
    expect(screen.getByTestId(`ilustrasi-${id}`)).toBeTruthy();
  });

  it('miniatur strip tanpa label teks (tidak terpotong di kotak kecil)', async () => {
    await render(<Ilustrasi id="il_ekg_normal" mini />);
    expect(screen.queryByText('Irama Sinus Normal')).toBeNull();
  });

  it('miniatur pqrst tanpa label P (tidak terpotong di kotak kecil)', async () => {
    await render(<Ilustrasi id="il_gelombang_pqrst" mini />);
    expect(screen.queryByText('P')).toBeNull();
  });

  it('miniatur bayes tanpa kotak/× (tidak terpotong di kotak kecil)', async () => {
    await render(<Ilustrasi id="il_bayes_alur" mini />);
    expect(screen.queryByText('×')).toBeNull();
    expect(screen.queryByText('Prior')).toBeNull();
    expect(screen.getByTestId('miniatur-ikon-il_bayes_alur')).toBeTruthy();
  });

  it.each(['il_konduksi', 'il_bpm_kategori', 'il_nadi_cara'])(
    'miniatur diagram %s memakai ikon (bukan teks terpotong)',
    async (id) => {
      await render(<Ilustrasi id={id} mini />);
      expect(screen.getByTestId(`miniatur-ikon-${id}`)).toBeTruthy();
    },
  );
});
