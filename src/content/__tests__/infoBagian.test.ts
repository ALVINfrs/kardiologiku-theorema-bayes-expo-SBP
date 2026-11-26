// T-411: info bagian jantung — port verbatim PART_INFO mockup web.
// Vitest: pemetaan id app → info ter-resolve; semua entri lengkap;
// tidak ada nama obat (aturan T-307/T-311).
// T-425: ringkas + kelompok per entri; semua id label Pahatan + label
// jalur kebab ter-resolve (tidak ada lagi ketuk yang diam).
import { describe, expect, it } from 'vitest';
import { LABEL_PAHATAN } from '../../sim/pahatan';
import {
  INFO_BAGIAN,
  PEMETA_BAGIAN_APP,
  infoDariIdBagian,
  kunciDariIdBagian,
  type KelompokBagian,
} from '../infoBagian';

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
      .map((info) => `${info.nama} ${info.desk} ${info.peran} ${info.ringkas}`)
      .join(' ')
      .toLowerCase();
    for (const obat of NAMA_OBAT) {
      expect(blob.includes(obat), `nama obat ${obat}`).toBe(false);
    }
  });

  it('semua entri punya ringkas + kelompok valid (T-425)', () => {
    const KELOMPOK: KelompokBagian[] = [
      'serambi',
      'bilik',
      'katup',
      'pembuluh',
      'simpul',
      'jalur',
      'otot',
      'dinding',
      'lain',
    ];
    for (const [kunci, info] of Object.entries(INFO_BAGIAN)) {
      expect(info.ringkas.trim().length, kunci).toBeGreaterThan(0);
      expect(KELOMPOK.includes(info.kelompok), kunci).toBe(true);
    }
  });

  it('infoDariIdBagian: semua id label Pahatan ter-resolve (T-425)', () => {
    const ids = new Set<string>();
    for (const daftar of Object.values(LABEL_PAHATAN)) {
      for (const l of daftar) ids.add(l.id);
    }
    expect(ids.size).toBeGreaterThan(20);
    for (const id of ids) {
      expect(infoDariIdBagian(id), `label Pahatan ${id}`).toBeDefined();
    }
  });

  it('infoDariIdBagian: id label jalur kebab + chip mode khusus terpetakan (T-425)', () => {
    expect(infoDariIdBagian('nodus-av')?.nama).toBe('Nodus AV (atrioventrikular)');
    expect(infoDariIdBagian('berkas-his')?.nama).toBe('Berkas His');
    expect(infoDariIdBagian('cabang-berkas')?.nama).toBe('Cabang berkas (kanan & kiri)');
    expect(infoDariIdBagian('serabut-purkinje')?.nama).toBe('Serabut Purkinje');
    expect(infoDariIdBagian('fokus-ektopik')?.nama).toBe('Fokus ektopik ventrikel');
    expect(infoDariIdBagian('sirkuit-flutter')?.nama).toBe('Sirkuit flutter atrium');
    expect(infoDariIdBagian('kent')?.nama).toBe('Jalur Kent (jalur aksesori)');
  });

  it('kunciDariIdBagian: id mesh GLB → kunci info (T-425)', () => {
    expect(kunciDariIdBagian('ventricle_l')).toBe('ventrikel_kiri');
    expect(kunciDariIdBagian('VH_F_ascending_aorta')).toBe('aorta');
    expect(kunciDariIdBagian('tidak_dikenal')).toBeUndefined();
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
