// T-413: cerita mekanisme per irama ("Apa yang terjadi?") — disalin dari
// `ciri` mockup; tiap kalimat tertelusur ke seed deskripsi/saran +
// PRD §12.2/§12.5 + spec IRAMA. Vitest: 12 irama lengkap; frasa pin;
// kosakata mekanisme; tidak ada nama obat.
import { describe, expect, it } from 'vitest';
import { KB } from '../../knowledge/seed';
import { CIRI_IRAMA } from '../ciriIrama';

// Daftar yang sama dengan pemindaian T-307/T-311/T-410.
const NAMA_OBAT = [
  'amiodaron', 'metoprolol', 'loprolol', 'bisoprolol', 'atenolol',
  'propranolol', 'sotalol', 'flekainid', 'propafenon', 'diltiazem',
  'verapamil', 'digoksin', 'warfarin', 'aspirin', 'klopidogrel',
  'heparin', 'rivaroksaban', 'apiksaban', 'dabigatran', 'atorvastatin',
  'statin',
];

// Frasa pin per irama — angka/istilah kunci dari spec IRAMA + §12.5.
const FRASA_PIN: Record<string, string> = {
  normal: 'Purkinje',
  sinus_takikardia: 'lebih cepat',
  sinus_bradikardia: '48 bpm',
  fibrilasi_atrium: 'wavelet',
  atrial_flutter: '300×/menit',
  svt: '330 ms',
  pvc: 'fokus ektopik',
  vt: '170 bpm',
  wpw: 'jalur Kent',
  long_qt: '520 ms',
  brugada: 'coved',
  blok_av: '2:1',
};

const ISTILAH_MEKANISME = [
  'atrium', 'ventrikel', 'nodus', 'jalur', 'qrs', 'gelombang p',
  'impuls', 'sadapan', 'repolarisasi',
];

describe('CIRI_IRAMA (T-413)', () => {
  it('12 irama ada + non-kosong', () => {
    for (const h of KB.hipotesis) {
      expect(CIRI_IRAMA[h.id]).toBeTruthy();
      expect(CIRI_IRAMA[h.id].length).toBeGreaterThan(20);
    }
  });

  it('tiap ciri mengandung frasa pin-nya', () => {
    for (const [id, frasa] of Object.entries(FRASA_PIN)) {
      expect(CIRI_IRAMA[id]).toContain(frasa);
    }
  });

  it('tiap ciri memakai kosakata mekanisme', () => {
    for (const h of KB.hipotesis) {
      const isi = CIRI_IRAMA[h.id].toLowerCase();
      expect(ISTILAH_MEKANISME.some((ist) => isi.includes(ist))).toBe(true);
    }
  });

  it('tidak ada nama obat', () => {
    for (const h of KB.hipotesis) {
      const isi = CIRI_IRAMA[h.id].toLowerCase();
      for (const obat of NAMA_OBAT) {
        expect(isi).not.toContain(obat);
      }
    }
  });
});
