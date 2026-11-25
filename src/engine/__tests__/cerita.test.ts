// T-311: cerita hasil — penjelasan bahasa awam dari angka Bayes (fungsi murni).
// Vitest: ceritaHasil + PENJELASAN_IRAMA.
import { describe, expect, it } from 'vitest';
import { ceritaHasil } from '../cerita';
import { PENJELASAN_IRAMA } from '../../content/penjelasanIrama';
import { KB } from '../../knowledge/seed';
import { DeteksiService } from '../../services/deteksi';

const G01 = { bpm: 'lebih_100', ritme: 'tidak_teratur', berdebar: true };
const G07 = { bpm: 'lebih_100', qrs: 'lebar', pingsan: true };
// Daftar yang sama dengan pemindaian T-307.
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

/** Semua teks cerita digabung jadi satu blob untuk pemindaian nama obat. */
function gabungTeks(cerita: ReturnType<typeof ceritaHasil>): string {
  return [
    cerita.judulUtama,
    ...cerita.kalimatPendorong.map((k) => k.kalimat),
    ...cerita.kalimatPelemah.map((k) => k.kalimat),
    cerita.artiJudul,
    cerita.artiIsi,
    cerita.tentang.judul,
    cerita.tentang.isi,
    ...cerita.hidupSehat.map((h) => h.teks),
  ]
    .join(' ')
    .toLowerCase();
}

describe('ceritaHasil (T-311)', () => {
  it('(a) G01 ⇒ judul + pendorong ritme + pelemah bpm', () => {
    const cerita = ceritaHasil(KB, DeteksiService.hitung(G01));
    expect(cerita.judulUtama).toContain('Fibrilasi Atrium');
    expect(cerita.judulUtama).toContain('81,9%');
    expect(cerita.kalimatPendorong[0].variabelId).toBe('ritme');
    expect(cerita.kalimatPendorong[0].kalimat).toContain('Fibrilasi Atrium');
    expect(cerita.kalimatPendorong[0].kalimat).toMatch(/menaikkan/);
    expect(cerita.kalimatPelemah.length).toBeGreaterThan(0);
    expect(cerita.kalimatPelemah[0].kalimat).toMatch(/menurunkan/);
  });

  it('(b) tentang.acuan tiap hipotesis SAMA PERSIS dengan seed', () => {
    for (const h of KB.hipotesis) {
      expect(PENJELASAN_IRAMA[h.id].acuan).toEqual(h.acuan);
    }
    expect(PENJELASAN_IRAMA.normal.acuan).toEqual([]);
    const cerita = ceritaHasil(KB, DeteksiService.hitung(G01));
    expect(cerita.tentang.acuan).toEqual(['esc_af_2020', 'martis_2013']);
  });

  it('(c) hidupSehat selalu memuat "Jaga pola hidup sehat." dari seed', () => {
    const cerita = ceritaHasil(KB, DeteksiService.hitung(G01));
    const jaga = cerita.hidupSehat.find((h) => h.teks === 'Jaga pola hidup sehat.');
    expect(jaga).toBeDefined();
    expect(jaga?.sumberId).toBe('normal');
    for (const item of cerita.hidupSehat) {
      const sumber = KB.hipotesis.find((h) => h.id === item.sumberId);
      expect(sumber).toBeDefined();
      expect(sumber?.saran.includes(item.teks)).toBe(true);
    }
  });

  it('(d) tidak ada nama obat di output G01 + G07 + bukti kosong', () => {
    const hasil = [
      ceritaHasil(KB, DeteksiService.hitung(G01)),
      ceritaHasil(KB, DeteksiService.hitung(G07)),
      ceritaHasil(KB, DeteksiService.hitung({})),
    ];
    for (const cerita of hasil) {
      const blob = gabungTeks(cerita);
      for (const obat of NAMA_OBAT) {
        expect(blob).not.toContain(obat);
      }
    }
  });

  it('(e) bukti kosong ⇒ Irama Sinus Normal 30%', () => {
    const cerita = ceritaHasil(KB, DeteksiService.hitung({}));
    expect(cerita.judulUtama).toContain('Irama Sinus Normal');
    expect(cerita.judulUtama).toContain('30%');
  });
});
