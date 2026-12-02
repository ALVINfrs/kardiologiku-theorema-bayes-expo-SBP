// T-509: model blok artikel + validator zod (PRD §9.5 + blok `video`
// DEC-64). Vitest; modul murni, tanpa react-native.
import { describe, expect, it } from 'vitest';
import {
  SkemaArtikel,
  SkemaBlokArtikel,
  uraiBlok,
  type BlokArtikel,
} from '../artikelSchema';

const BLOK_VALID: BlokArtikel[] = [
  { tipe: 'judul', teks: 'Apa itu fibrilasi atrium?', level: 2 },
  { tipe: 'paragraf', teks: 'Gelombang [[istilah:qrs]] sempit.' },
  { tipe: 'gambar', ilustrasiId: 'il_ekg_fibrilasi_atrium', alt: 'Strip EKG FA' },
  { tipe: 'callout', gaya: 'info', teks: 'Ingat: ini edukasi, bukan diagnosis.' },
  { tipe: 'daftar', butir: ['Satu', 'Dua'] },
  {
    tipe: 'interaktif',
    widget: 'bayes-slider',
    props: { prior: 0.3, lhA: 0.8, lhB: 0.2 },
  },
  { tipe: 'cek-paham', soalId: 'soal-fa-1' },
  { tipe: 'video', sumber: 'youtube', url: 'https://www.youtube.com/watch?v=contoh', judul: 'Video FA', durasi: '5:00' },
  { tipe: 'video', sumber: 'bundel', assetId: 'vid-fa-1', judul: 'Video bundel FA' },
  { tipe: 'sumber', sumberIds: ['esc_af_2020'] },
];

const ARTIKEL_VALID = {
  id: 'a-fa',
  judul: 'Mengenal fibrilasi atrium',
  topikId: 'fibrilasi_atrium',
  blok: BLOK_VALID,
  sumberId: 'esc_af_2020',
  status: 'siap',
  menitBaca: 3,
};

describe('artikelSchema (T-509)', () => {
  it('artikel valid lolos (semua tipe blok incl. video)', () => {
    const hasil = SkemaArtikel.safeParse(ARTIKEL_VALID);
    expect(hasil.success).toBe(true);
  });

  it('gambar tanpa alt ditolak', () => {
    const blok = { tipe: 'gambar', ilustrasiId: 'il_konduksi', alt: '' };
    expect(SkemaBlokArtikel.safeParse(blok).success).toBe(false);
  });

  it('klaim tanpa sumber_id ditolak (artikel tanpa sumberId)', () => {
    const tanpaSumber: Record<string, unknown> = { ...ARTIKEL_VALID };
    delete tanpaSumber.sumberId;
    expect(SkemaArtikel.safeParse(tanpaSumber).success).toBe(false);
  });

  it('video youtube tanpa url ditolak; video bundel tanpa assetId ditolak', () => {
    expect(
      SkemaBlokArtikel.safeParse({ tipe: 'video', sumber: 'youtube', judul: 'V' }).success,
    ).toBe(false);
    expect(
      SkemaBlokArtikel.safeParse({ tipe: 'video', sumber: 'bundel', judul: 'V' }).success,
    ).toBe(false);
    expect(
      SkemaBlokArtikel.safeParse({
        tipe: 'video',
        sumber: 'youtube',
        url: 'https://www.youtube.com/watch?v=contoh',
        judul: 'V',
      }).success,
    ).toBe(true);
  });

  it('blok gif lolos (asetId + keterangan)', () => {
    expect(
      SkemaBlokArtikel.safeParse({ tipe: 'gif', asetId: 'jantung', keterangan: 'Jantung berdetak.' })
        .success,
    ).toBe(true);
    expect(uraiBlok({ tipe: 'gif', asetId: 'jantung' })).toEqual({
      tipe: 'gif',
      asetId: 'jantung',
    });
    expect(SkemaBlokArtikel.safeParse({ tipe: 'gif' }).success).toBe(false);
  });

  it('tipe blok tak dikenal ditolak skema; uraiBlok mengembalikan null', () => {
    const blok = { tipe: 'tak-dikenal', teks: 'rusak' };
    expect(SkemaBlokArtikel.safeParse(blok).success).toBe(false);
    expect(uraiBlok(blok)).toBeNull();
  });

  it('uraiBlok mengembalikan blok valid yang terurai', () => {
    const blok = { tipe: 'paragraf', teks: 'Halo.' };
    expect(uraiBlok(blok)).toEqual(blok);
  });
});
