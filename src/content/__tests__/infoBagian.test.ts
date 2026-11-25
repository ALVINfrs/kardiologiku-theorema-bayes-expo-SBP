// T-411: info bagian jantung — port verbatim PART_INFO mockup web.
// Vitest: pemetaan id app → info ter-resolve; semua entri lengkap;
// tidak ada nama obat (aturan T-307/T-311).
import { describe, expect, it } from 'vitest';
import { INFO_BAGIAN, PEMETA_BAGIAN_APP, infoDariIdBagian } from '../infoBagian';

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

describe('infoBagian (T-411)', () => {
  it('setiap id app di pemetaan ter-resolve ke info lengkap', () => {
    for (const [idApp, kunci] of Object.entries(PEMETA_BAGIAN_APP)) {
      const info = INFO_BAGIAN[kunci];
      expect(info, `pemetaan ${idApp} → ${kunci}`).toBeDefined();
      expect(info.nama.trim().length).toBeGreaterThan(0);
      expect(info.desk.trim().length).toBeGreaterThan(0);
      expect(info.peran.trim().length).toBeGreaterThan(0);
    }
  });

  it('semua entri info punya nama + deskripsi + peran tak kosong', () => {
    for (const [kunci, info] of Object.entries(INFO_BAGIAN)) {
      expect(info.nama.trim().length, kunci).toBeGreaterThan(0);
      expect(info.desk.trim().length, kunci).toBeGreaterThan(0);
      expect(info.peran.trim().length, kunci).toBeGreaterThan(0);
    }
  });

  it('tidak ada nama obat di teks info bagian', () => {
    const blob = Object.values(INFO_BAGIAN)
      .map((info) => `${info.nama} ${info.desk} ${info.peran}`)
      .join(' ')
      .toLowerCase();
    for (const obat of NAMA_OBAT) {
      expect(blob.includes(obat), `nama obat ${obat}`).toBe(false);
    }
  });

  it('infoDariIdBagian: id bilik/katup + nama mesh pembuluh GLB terpetakan', () => {
    expect(infoDariIdBagian('ventricle_l')?.nama).toBe('Ventrikel kiri');
    expect(infoDariIdBagian('katup_mitral')?.nama).toBe('Katup mitral');
    expect(infoDariIdBagian('VH_F_ascending_aorta')?.nama).toBe('Aorta');
    expect(infoDariIdBagian('VH_F_superior_vena_cava')?.nama).toBe('Vena kava superior');
    expect(infoDariIdBagian('VH_F_left_anterior_descending_artery')?.nama).toBe('Arteri koroner LAD');
    expect(infoDariIdBagian('VH_F_great_cardiac_vein')?.nama).toBe('Vena kardiaka (vena jantung)');
    expect(infoDariIdBagian('tidak_dikenal')).toBeUndefined();
  });
});
