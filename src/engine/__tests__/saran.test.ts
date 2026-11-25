// T-307: Saran tindakan di Hasil — pemetaan deterministik dari keparahan +
// red flag (tanpa angka klinis baru); pengingat obat selalu umum (tanpa nama
// obat); ringkas kenapa memakai pendorong() yang sudah ada (T-110).
// Vitest: saranUntuk(kb, hasil).
import { describe, expect, it } from 'vitest';
import { pendorong } from '../bayes';
import { saranUntuk } from '../saran';
import { KB } from '../../knowledge/seed';
import { DeteksiService } from '../../services/deteksi';
import {
  SARAN_DARURAT_JUDUL,
  SARAN_PENGINGAT_OBAT,
  SARAN_RENDAH_JUDUL,
  SARAN_SEDANG_JUDUL,
  SARAN_TINGGI_JUDUL,
} from '../../content/strings';

const G01 = { bpm: 'lebih_100', ritme: 'tidak_teratur', berdebar: true } as const;
const G07 = { bpm: 'lebih_100', qrs: 'lebar', pingsan: true } as const;
const BRADI = { bpm: 'kurang_60' } as const;

// Nama/jenis obat yang TIDAK BOLEH muncul di output mana pun (DEC-52).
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

function teksSaran(s: ReturnType<typeof saranUntuk>): string {
  return [
    s.judul,
    s.isi,
    s.pengingatObat,
    ...s.kenapa.map((k) => `${k.pertanyaan} ${k.nilaiLabel}`),
  ].join(' ');
}

describe('saranUntuk (T-307)', () => {
  it('(a) darurat ⇒ tingkat darurat + teleponDarurat + isi menyebut IGD/119', () => {
    const s = saranUntuk(KB, DeteksiService.hitung({ ...G07 }));
    expect(s.tingkat).toBe('darurat');
    expect(s.judul).toBe(SARAN_DARURAT_JUDUL);
    expect(s.teleponDarurat).toBe(true);
    expect(s.isi).toMatch(/IGD/);
    expect(s.isi).toMatch(/119/);
  });

  it('(b) tinggi ⇒ konsultasi dokter jantung segera', () => {
    const s = saranUntuk(KB, DeteksiService.hitung({ ...G01 }));
    expect(s.tingkat).toBe('tinggi');
    expect(s.judul).toBe(SARAN_TINGGI_JUDUL);
    expect(s.teleponDarurat).toBe(false);
  });

  it('(c) sedang ⇒ konsultasi dokter', () => {
    const s = saranUntuk(KB, DeteksiService.hitung({ ...BRADI }));
    expect(s.tingkat).toBe('sedang');
    expect(s.judul).toBe(SARAN_SEDANG_JUDUL);
    expect(s.teleponDarurat).toBe(false);
  });

  it('(d) rendah ⇒ pantau + konsultasi bila menetap', () => {
    const s = saranUntuk(KB, DeteksiService.hitung({}));
    expect(s.tingkat).toBe('rendah');
    expect(s.judul).toBe(SARAN_RENDAH_JUDUL);
    expect(s.isi).toMatch(/Pantau/);
    expect(s.isi).toMatch(/menetap/);
    expect(s.teleponDarurat).toBe(false);
  });

  it('(e) pengingat obat SELALU umum — tidak ada nama/jenis obat di output', () => {
    const kasus = [
      DeteksiService.hitung({ ...G07 }),
      DeteksiService.hitung({ ...G01 }),
      DeteksiService.hitung({ ...BRADI }),
      DeteksiService.hitung({}),
    ];
    for (const h of kasus) {
      const s = saranUntuk(KB, h);
      expect(s.pengingatObat).toBe(SARAN_PENGINGAT_OBAT);
      const teks = teksSaran(s).toLowerCase();
      for (const obat of NAMA_OBAT) {
        expect(teks).not.toContain(obat);
      }
    }
  });

  it('(f) ringkas kenapa = 1–2 pendorong teratas dari pendorong()', () => {
    const hasil = DeteksiService.hitung({ ...G01 });
    const s = saranUntuk(KB, hasil);
    expect(s.kenapa.length).toBeGreaterThanOrEqual(1);
    expect(s.kenapa.length).toBeLessThanOrEqual(2);
    // Pendorong teratas G01 adalah ritme (tidak beraturan).
    expect(s.kenapa[0].nilaiLabel).toBe('Tidak beraturan');
    // Sama persis dengan 2 teratas pendorong() — bukan hitungan baru.
    const langsung = pendorong(hasil.hasil, KB, 'fibrilasi_atrium', 'atrial_flutter');
    expect(s.kenapa.map((k) => k.variabelId)).toEqual(
      langsung.slice(0, 2).map((p) => p.variabelId),
    );
  });
});
