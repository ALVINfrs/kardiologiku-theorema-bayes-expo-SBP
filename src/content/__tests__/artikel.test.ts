// T-511: artikel seed — ≥ 16 artikel (§14.2: 12 aritmia + 4 umum).
// Vitest (konten murni). Daftar ilustrasi dibangun dari IRAMA (bukan
// impor UI — registry ILUSTRASI tinggal di Jest).
import { describe, expect, it } from 'vitest';
import { ARTIKEL } from '../artikel';
import { SkemaArtikel } from '../artikelSchema';
import { IRAMA } from '../../sim/rhythms';
import { KB } from '../../knowledge/seed';
import { SUMBER_TAMBAHAN } from '../sumberTambahan';

const ID_ILUSTRASI = new Set([
  'il_konduksi',
  'il_gelombang_pqrst',
  ...IRAMA.map((s) => `il_ekg_${s.id}`),
  'il_bpm_kategori',
  'il_bayes_alur',
  'il_nadi_cara',
]);

const SUMBER_DIKENAL = new Set([
  ...Object.keys(KB.acuan),
  ...SUMBER_TAMBAHAN.map((s) => s.id),
  'aturan_aplikasi',
]);

const TOPIK_RITME = [
  'sinus',
  'fibrilasi_atrium',
  'atrial_flutter',
  'svt',
  'pvc',
  'vt',
  'wpw',
  'long_qt',
  'brugada',
  'blok_av',
];

const TOPIK_UMUM = ['konduksi_ekg', 'bayes', 'gaya_hidup', 'tanda_bahaya'];

describe('artikel seed (T-511)', () => {
  it('≥ 16 artikel (12 aritmia + 4 umum)', () => {
    expect(ARTIKEL.length).toBeGreaterThanOrEqual(16);
    expect(ARTIKEL.filter((a) => TOPIK_RITME.includes(a.topikId)).length).toBeGreaterThanOrEqual(12);
    expect(ARTIKEL.filter((a) => TOPIK_UMUM.includes(a.topikId)).length).toBeGreaterThanOrEqual(4);
  });

  it('id unik; topikId salah satu dari 14 topik (Lampiran F.1)', () => {
    const ids = ARTIKEL.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    const topik = new Set([...TOPIK_RITME, ...TOPIK_UMUM]);
    for (const a of ARTIKEL) {
      expect(topik.has(a.topikId)).toBe(true);
    }
  });

  it('tiap artikel lolos SkemaArtikel (T-509)', () => {
    for (const a of ARTIKEL) {
      expect(() => SkemaArtikel.parse(a)).not.toThrow();
    }
  });

  it('tiap artikel ≥ 1 gambar dan 1–3 cek-paham', () => {
    for (const a of ARTIKEL) {
      const gambar = a.blok.filter((b) => b.tipe === 'gambar');
      const cek = a.blok.filter((b) => b.tipe === 'cek-paham');
      expect(gambar.length).toBeGreaterThanOrEqual(1);
      expect(cek.length).toBeGreaterThanOrEqual(1);
      expect(cek.length).toBeLessThanOrEqual(3);
    }
  });

  it('semua ilustrasiId valid (Lampiran F.5)', () => {
    for (const a of ARTIKEL) {
      for (const b of a.blok) {
        if (b.tipe === 'gambar' && b.ilustrasiId) {
          expect(ID_ILUSTRASI.has(b.ilustrasiId)).toBe(true);
        }
      }
    }
  });

  it('semua sumberId ada di tabel sumber (cek referensial)', () => {
    for (const a of ARTIKEL) {
      expect(SUMBER_DIKENAL.has(a.sumberId)).toBe(true);
    }
  });
});
