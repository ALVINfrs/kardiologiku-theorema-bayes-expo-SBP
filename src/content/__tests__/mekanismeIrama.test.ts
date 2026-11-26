// T-419: penjelasan mekanisme super detail per irama (panel "Apa yang
// terjadi?" di pemutar Simulasi). Isi HANYA dari seed deskripsi/saran +
// PRD §12.2/§12.3/§12.4/§12.5 + SIM-VALIDASI.md + ciriIrama.ts —
// tanpa angka/klaim klinis baru, tanpa nama obat.
import { describe, expect, it } from 'vitest';
import { KB } from '../../knowledge/seed';
import { MEKANISME_IRAMA } from '../mekanismeIrama';

// Daftar yang sama dengan pemindaian T-307/T-311/T-410/T-413.
const NAMA_OBAT = [
  'amiodaron', 'metoprolol', 'loprolol', 'bisoprolol', 'atenolol',
  'propranolol', 'sotalol', 'flekainid', 'propafenon', 'diltiazem',
  'verapamil', 'digoksin', 'warfarin', 'aspirin', 'klopidogrel',
  'heparin', 'rivaroksaban', 'apiksaban', 'dabigatran', 'atorvastatin',
  'statin',
];

// Frasa pin per irama — angka/istilah kunci dari spec IRAMA + seed.
const FRASA_PIN: Record<string, string> = {
  normal: 'nodus SA',
  sinus_takikardia: '130',
  sinus_bradikardia: '48',
  fibrilasi_atrium: 'tidak beraturan',
  atrial_flutter: '300',
  svt: '330 ms',
  pvc: '140 ms',
  vt: '170',
  wpw: '100 ms',
  long_qt: '520 ms',
  brugada: 'coved',
  blok_av: '220 ms',
};

describe('MEKANISME_IRAMA (T-419)', () => {
  it('12 irama ada, 3 seksi non-kosong', () => {
    for (const h of KB.hipotesis) {
      const m = MEKANISME_IRAMA[h.id];
      expect(m, h.id).toBeDefined();
      expect(m.jalur.length).toBeGreaterThan(20);
      expect(m.ekg.length).toBeGreaterThan(20);
      expect(m.angka.length).toBeGreaterThan(20);
    }
  });

  it('tiap irama mengandung frasa pin-nya', () => {
    for (const [id, frasa] of Object.entries(FRASA_PIN)) {
      const m = MEKANISME_IRAMA[id];
      const gabung = `${m.jalur} ${m.ekg} ${m.angka}`;
      expect(gabung).toContain(frasa);
    }
  });

  it('seksi jalur menyebut impuls/jalur, ekg menyebut gelombang/strip, angka menyebut satuan', () => {
    for (const h of KB.hipotesis) {
      const m = MEKANISME_IRAMA[h.id];
      expect(m.jalur.toLowerCase()).toMatch(/impuls|nodus|jalur/);
      expect(m.ekg.toLowerCase()).toMatch(/gelombang|qrs|strip/);
      expect(m.angka).toMatch(/bpm|ms|—/);
    }
  });

  it('tidak ada nama obat', () => {
    for (const h of KB.hipotesis) {
      const m = MEKANISME_IRAMA[h.id];
      const isi = `${m.jalur} ${m.ekg} ${m.angka}`.toLowerCase();
      for (const obat of NAMA_OBAT) {
        expect(isi).not.toContain(obat);
      }
    }
  });
});
