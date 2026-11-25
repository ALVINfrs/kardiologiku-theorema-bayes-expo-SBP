// T-410: tur terpandu per irama — naskah hanya dari seed/acuan (§6 design).
// Vitest: 12 tur lengkap; tiap langkah merujuk event yang ada di jadwal;
// seek berurutan (PVC/VT/blok); tidak ada nama obat; tiap isi tertelusur.
import { describe, expect, it } from 'vitest';
import { buatJadwal } from '../../sim/beatSchedule';
import { iramaDariId } from '../../sim/rhythms';
import { TUR, cariWaktuLangkah, linimasaTur } from '../turSimulasi';

// Daftar yang sama dengan pemindaian T-307/T-311.
const NAMA_OBAT = [
  'amiodaron', 'metoprolol', 'loprolol', 'bisoprolol', 'atenolol',
  'propranolol', 'sotalol', 'flekainid', 'propafenon', 'diltiazem',
  'verapamil', 'digoksin', 'warfarin', 'aspirin', 'klopidogrel',
  'heparin', 'rivaroksaban', 'apiksaban', 'dabigatran', 'atorvastatin',
  'statin',
];

// Frasa sumber per irama — disalin dari deskripsi/saran seed (kb-seed.v0.1.json).
const FRASA_PER_IRAMA: Record<string, string[]> = {
  normal: [
    'Impuls listrik berasal dari nodus SA',
    'irama teratur',
    'berdebar',
    'cemas, kafein, atau kurang tidur',
  ],
  sinus_takikardia: [
    'di atas 100 kali per menit',
    'respons wajar',
    'demam, cemas, nyeri, kafein',
    'istirahat, cukup cairan, kurangi kafein',
  ],
  sinus_bradikardia: [
    'di bawah 60 kali per menit',
    'pada atlet atau saat tidur',
    'pusing, lemas, atau pingsan',
    'pusing, mudah lelah, atau pingsan',
  ],
  fibrilasi_atrium: [
    'Aktivitas listrik atrium kacau',
    'tidak beraturan',
    'bekuan darah dan stroke',
    'penilaian risiko stroke',
  ],
  atrial_flutter: [
    'Sirkuit listrik berputar di atrium',
    'bergerigi seperti gergaji',
    'hanya sebagian impuls yang diteruskan',
    'Denyut ventrikel sering teratur dan cepat',
  ],
  svt: [
    'QRS sempit',
    'mulai dan berhenti tiba-tiba',
    'nyeri dada, sesak berat, atau pingsan',
    'berasal dari atas ventrikel',
  ],
  pvc: [
    'Detak tambahan',
    'QRS lebar',
    'jantung loncat',
    'Kurangi kafein dan stres',
  ],
  vt: [
    'berasal dari ventrikel',
    'QRS lebar',
    'menurunkan tekanan darah',
    'henti jantung',
    'Kondisi darurat',
  ],
  wpw: [
    'jalur tambahan (berkas Kent)',
    'PR pendek dan gelombang delta',
    'memudahkan terjadinya SVT',
    'terangsang lebih awal',
  ],
  long_qt: [
    'Fase pemulihan listrik ventrikel memanjang',
    'QTc memanjang',
    'torsades de pointes',
    'gangguan elektrolit',
  ],
  brugada: [
    'kanal natrium',
    'elevasi segmen ST berbentuk coved',
    'henti jantung mendadak',
    'dipicu demam atau muncul saat tidur',
  ],
  blok_av: [
    'terhambat saat melewati nodus AV',
    'PR memanjang',
    'tidak diikuti QRS',
    'denyut lambat',
    'risiko pingsan',
  ],
};

// Istilah jalur konduksi §12.2 + mode khusus §12.5 (narasi perjalanan impuls).
const ISTILAH_KONDUKSI = [
  'nodus SA', 'nodus AV', 'berkas His', 'serabut Purkinje', 'berkas Kent',
  'gelombang delta', 'sirkuit', 'QRS lebar', 'QRS sempit', 'gelombang P',
  'PR pendek', 'PR memanjang', 'QTc memanjang', 'terhambat', 'berputar',
  'bergetar', 'gergaji', 'fokus', 'ventrikel', 'atrium', 'irama teratur',
  'tidak beraturan',
];

const FRASA_GLOBAL = [
  ...Object.values(FRASA_PER_IRAMA).flat(),
  ...ISTILAH_KONDUKSI,
];

const IRAMA_ID = Object.keys(FRASA_PER_IRAMA);

describe('turSimulasi (T-410)', () => {
  it('12 irama punya tur', () => {
    for (const id of IRAMA_ID) {
      expect(TUR[id]).toBeDefined();
    }
    expect(Object.keys(TUR)).toHaveLength(12);
  });

  it('tiap tur ≥ 3 langkah; id unik; judul + isi tak kosong', () => {
    for (const id of IRAMA_ID) {
      const langkah = TUR[id];
      expect(langkah.length).toBeGreaterThanOrEqual(3);
      const ids = langkah.map((l) => l.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const l of langkah) {
        expect(l.judul.trim().length).toBeGreaterThan(0);
        expect(l.isi.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('tiap langkah merujuk event yang ada di jadwal irama itu', () => {
    for (const id of IRAMA_ID) {
      const jadwal = buatJadwal(iramaDariId(id), 30000, 1);
      const kinds = new Set(jadwal.events.map((e) => e.kind));
      for (const l of TUR[id]) {
        expect(kinds.has(l.event)).toBe(true);
      }
    }
  });

  it('cariWaktuLangkah: berurutan; tak ditemukan → null', () => {
    const pvc = buatJadwal(iramaDariId('pvc'), 30000, 1);
    expect(cariWaktuLangkah(pvc, 'ECTOPIC_FIRE', -1)).toBe(4483);
    // VENT_START setelah detak ektopik = VENT_START detak ektopik itu,
    // BUKAN detak sinus pertama (t=160).
    expect(cariWaktuLangkah(pvc, 'VENT_START', 4483)).toBe(4493);
    const vt = buatJadwal(iramaDariId('vt'), 30000, 1);
    expect(cariWaktuLangkah(vt, 'ECTOPIC_FIRE', -1)).toBe(0);
    expect(cariWaktuLangkah(vt, 'VENT_START', 0)).toBe(10);
    const normal = buatJadwal(iramaDariId('normal'), 30000, 1);
    expect(cariWaktuLangkah(normal, 'BLOCKED', -1)).toBeNull();
  });

  it('linimasaTur: menaik ketat, semua langkah punya waktu', () => {
    for (const id of IRAMA_ID) {
      const jadwal = buatJadwal(iramaDariId(id), 30000, 1);
      const waktu = linimasaTur(jadwal, TUR[id]);
      expect(waktu).toHaveLength(TUR[id].length);
      for (let i = 0; i < waktu.length; i += 1) {
        expect(waktu[i]).not.toBeNull();
        if (i > 0) {
          expect(waktu[i] as number).toBeGreaterThan(waktu[i - 1] as number);
        }
      }
    }
  });

  it('tidak ada nama obat di seluruh isi tur', () => {
    const semuaIsi = IRAMA_ID.flatMap((id) => TUR[id].map((l) => l.isi.toLowerCase()));
    for (const obat of NAMA_OBAT) {
      for (const isi of semuaIsi) {
        expect(isi.includes(obat)).toBe(false);
      }
    }
  });

  it('tiap isi mengandung ≥1 frasa dari daftar sumber', () => {
    for (const id of IRAMA_ID) {
      for (const l of TUR[id]) {
        const isi = l.isi.toLowerCase();
        const kena = FRASA_GLOBAL.some((f) => isi.includes(f.toLowerCase()));
        expect(kena).toBe(true);
      }
    }
  });

  it('tiap tur mengandung ≥1 frasa dari deskripsi/saran iramanya sendiri', () => {
    for (const id of IRAMA_ID) {
      const gabung = TUR[id].map((l) => l.isi.toLowerCase()).join(' ');
      const kena = FRASA_PER_IRAMA[id].some((f) => gabung.includes(f.toLowerCase()));
      expect(kena).toBe(true);
    }
  });
});
