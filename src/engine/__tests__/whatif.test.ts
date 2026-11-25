// T-302: bagaimana kalau? (what-if, PRD §11.4).
// Vitest; globals (tanpa import 'vitest'); KB asli.
import { infer } from '../bayes';
import { hitungWhatIf, palingBerpengaruh } from '../whatif';
import type { Bukti } from '../types';
import { KB } from '../../knowledge/seed';
import { RiwayatRepositorySqlite } from '../../data/repositories/riwayat';

const G01: Bukti = { bpm: 'lebih_100', ritme: 'tidak_teratur', berdebar: true };

describe('what-if (T-302)', () => {
  it('tiap baris sama dengan infer manual (top 3 persis)', () => {
    const baris = hitungWhatIf(KB, G01, 'gelombang_p');
    expect(baris.map((b) => b.nilai)).toEqual(['normal', 'tidak_ada', 'gergaji', null]);
    for (const b of baris) {
      const buktiUbah: Bukti = { ...G01 };
      if (b.nilai === null) delete buktiUbah.gelombang_p;
      else buktiUbah.gelombang_p = b.nilai;
      const manual = infer(KB, buktiUbah).daftar.slice(0, 3);
      expect(b.top3.map((t) => t.id)).toEqual(manual.map((m) => m.id));
      for (let i = 0; i < 3; i++) {
        expect(b.top3[i].posterior).toBeCloseTo(manual[i].posterior, 12);
      }
    }
  });

  it('selisihPp melacak hipotesis top-1 awal (dalam pp, tanda benar)', () => {
    const awal = infer(KB, G01).daftar[0]; // fibrilasi_atrium
    const baris = hitungWhatIf(KB, G01, 'gelombang_p');
    for (const b of baris) {
      const buktiUbah: Bukti = { ...G01 };
      if (b.nilai === null) delete buktiUbah.gelombang_p;
      else buktiUbah.gelombang_p = b.nilai;
      const baru = infer(KB, buktiUbah).daftar.find((d) => d.id === awal.id)!;
      expect(b.selisihPp).toBeCloseTo((awal.posterior - baru.posterior) * 100, 9);
    }
  });

  it('peringkatBerubah benar saat top-1 berganti', () => {
    const baris = hitungWhatIf(KB, G01, 'gelombang_p');
    const gergaji = baris.find((b) => b.nilai === 'gergaji')!;
    expect(gergaji.top3[0].id).toBe('atrial_flutter');
    expect(gergaji.peringkatBerubah).toBe(true);
    expect(gergaji.selisihPp).toBeGreaterThan(0);
    const tidakAda = baris.find((b) => b.nilai === 'tidak_ada')!;
    expect(tidakAda.top3[0].id).toBe('fibrilasi_atrium');
    expect(tidakAda.peringkatBerubah).toBe(false);
  });

  it('menghapus satu-satunya bukti mengembalikan posterior ke prior', () => {
    const bukti: Bukti = { berdebar: true };
    const baris = hitungWhatIf(KB, bukti, 'berdebar');
    const hapus = baris.find((b) => b.nilai === null)!;
    expect(hapus.top3[0].id).toBe('normal');
    expect(hapus.top3[0].posterior).toBeCloseTo(0.3, 9);
    expect(hapus.peringkatBerubah).toBe(true);
  });

  it('tidak menulis riwayat (fungsi murni, tanpa service riwayat)', () => {
    // Spy manual (tanpa `vi` — repo melarang import 'vitest' di file tes):
    // ganti sementara simpan() dengan pencatat, lalu kembalikan.
    const asli = RiwayatRepositorySqlite.prototype.simpan;
    let terpanggil = 0;
    RiwayatRepositorySqlite.prototype.simpan = async () => {
      terpanggil++;
    };
    try {
      hitungWhatIf(KB, G01, 'gelombang_p');
      expect(terpanggil).toBe(0);
    } finally {
      RiwayatRepositorySqlite.prototype.simpan = asli;
    }
  });

  it('variabel tak dikenal melempar galat', () => {
    expect(() => hitungWhatIf(KB, G01, 'tidak_ada')).toThrow();
  });
});

describe('what-if narasi (T-312)', () => {
  it('ritme:teratur ⇒ narasi menyebut top-1 baru + top-1 awal + pp', () => {
    const baris = hitungWhatIf(KB, G01, 'ritme');
    const teratur = baris.find((b) => b.nilai === 'teratur')!;
    expect(teratur.narasi).toContain('Sinus Takikardia');
    expect(teratur.narasi).toContain('Fibrilasi Atrium');
    expect(teratur.narasi).toContain('pp');
  });

  it('bpm:kurang_60 ⇒ narasi SAMA (top-1 tetap FA)', () => {
    const baris = hitungWhatIf(KB, G01, 'bpm');
    const kurang = baris.find((b) => b.nilai === 'kurang_60')!;
    expect(kurang.peringkatBerubah).toBe(false);
    expect(kurang.narasi).toContain('tetap di peringkat 1');
    expect(kurang.narasi).toContain('Fibrilasi Atrium');
  });

  it('"Tidak tahu" pada bukti satu-satunya ⇒ kembali ke prior + narasi menyebut normal', () => {
    const bukti: Bukti = { berdebar: true };
    const baris = hitungWhatIf(KB, bukti, 'berdebar');
    const hapus = baris.find((b) => b.nilai === null)!;
    expect(hapus.top3[0].id).toBe('normal');
    expect(hapus.top3[0].posterior).toBeCloseTo(0.3, 9);
    expect(hapus.narasi).toContain('Irama Sinus Normal');
  });

  it('palingBerpengaruh G01/ritme ⇒ baris teratur; kosong ⇒ null', () => {
    const baris = hitungWhatIf(KB, G01, 'ritme');
    expect(palingBerpengaruh(baris)?.nilai).toBe('teratur');
    expect(palingBerpengaruh([])).toBeNull();
  });
});
