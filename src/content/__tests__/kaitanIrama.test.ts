// T-425: hubungan bagian ↔ irama kini — seksi ketiga kartu detail.
// Vitest: exhaustif 41 bagian × 12 irama non-kosong; spot-check pasangan
// kunci; fallback menyebut sumber gangguan; tanpa nama obat (T-307/T-311).
import { describe, expect, it } from 'vitest';
import { KB } from '../../knowledge/seed';
import { INFO_BAGIAN } from '../infoBagian';
import { KAITAN_IRAMA, SUMBER_IRAMA, kaitanIrama } from '../kaitanIrama';

// Daftar yang sama dengan pemindaian T-307/T-311.
const NAMA_OBAT = [
  'amiodaron',
  'metoprolol',
  'loprolol',
  'bisoprolol',
  'atenolol',
  'propranolol',
  'sotalol',
  'flekainid',
  'propafenon',
  'diltiazem',
  'verapamil',
  'digoksin',
  'warfarin',
  'aspirin',
  'klopidogrel',
  'heparin',
  'rivaroksaban',
  'apiksaban',
  'dabigatran',
  'atorvastatin',
  'statin',
];

describe('kaitanIrama (T-425)', () => {
  it('semua pasangan bagian × irama menghasilkan teks non-kosong', () => {
    for (const h of KB.hipotesis) {
      for (const kunci of Object.keys(INFO_BAGIAN)) {
        const teks = kaitanIrama(kunci, h.id, h.nama);
        expect(teks.trim().length, `${kunci} × ${h.id}`).toBeGreaterThan(0);
      }
    }
  });

  it('spot-check pasangan kunci (angka = spec §12.3)', () => {
    expect(kaitanIrama('nodus_av', 'blok_av', 'Blok AV')).toContain('45 kali per menit');
    expect(kaitanIrama('kent', 'wpw', 'WPW')).toContain('gelombang delta');
    expect(kaitanIrama('fokus_ektopik', 'vt', 'VT')).toContain('170 kali per menit');
    expect(kaitanIrama('atrium_kanan', 'fibrilasi_atrium', 'FA')).toContain('wavelet');
    expect(kaitanIrama('sirkuit_flutter', 'atrial_flutter', 'Flutter')).toContain(
      '300 kali per menit',
    );
    expect(kaitanIrama('nodus_sa', 'normal', 'Normal')).toContain('75 kali per menit');
    expect(kaitanIrama('ventrikel_kiri', 'long_qt', 'Long QT')).toContain('520 ms');
  });

  it('fallback: bagian tak terlibat menyebut sumber gangguan; normal tanpa gangguan', () => {
    expect(kaitanIrama('aorta', 'vt', 'Takikardia Ventrikel (VT)')).toContain(
      'bukan sumber gangguannya',
    );
    expect(kaitanIrama('aorta', 'vt', 'Takikardia Ventrikel (VT)')).toContain(
      'fokus ektopik di ventrikel',
    );
    expect(kaitanIrama('aorta', 'normal', 'Irama Sinus Normal')).toContain('tidak ada gangguan');
    expect(kaitanIrama('kent', 'sinus_takikardia', 'Sinus Takikardia')).toContain(
      'tidak berperan',
    );
    expect(kaitanIrama('fokus_ektopik', 'normal', 'Irama Sinus Normal')).toContain(
      'tidak ada fokus ektopik yang menembak',
    );
    expect(kaitanIrama('sirkuit_flutter', 'blok_av', 'Blok AV')).toContain(
      'tidak ada sirkuit yang berputar',
    );
  });

  it('SUMBER_IRAMA mencakup 11 irama non-normal', () => {
    const nonNormal = KB.hipotesis.map((h) => h.id).filter((id) => id !== 'normal');
    expect(nonNormal).toHaveLength(11);
    for (const id of nonNormal) {
      expect(SUMBER_IRAMA[id]?.trim().length, id).toBeGreaterThan(0);
    }
  });

  it('peta KAITAN_IRAMA hanya memakai id irama KB yang dikenal', () => {
    const ids = new Set(KB.hipotesis.map((h) => h.id));
    for (const [kunci, peta] of Object.entries(KAITAN_IRAMA)) {
      for (const id of Object.keys(peta)) {
        expect(ids.has(id), `${kunci} × ${id}`).toBe(true);
      }
    }
  });

  it('tidak ada nama obat di teks kaitan', () => {
    const blob = Object.keys(INFO_BAGIAN)
      .flatMap((k) => KB.hipotesis.map((h) => kaitanIrama(k, h.id, h.nama)))
      .join(' ')
      .toLowerCase();
    for (const obat of NAMA_OBAT) {
      expect(blob.includes(obat), `nama obat ${obat}`).toBe(false);
    }
  });
});
