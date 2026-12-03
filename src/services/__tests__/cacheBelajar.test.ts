// R3-24: tulis lokal gamifikasi (tambahXpLokal) + baca jawaban lokal
// + tulis-terus monotonik (aturGamifikasiLokal tidak pernah menurunkan
// XP cache). Vitest; modul ini murni memori, tanpa DB.
import { beforeEach, describe, expect, it } from 'vitest';
import {
  aturGamifikasiLokal,
  bacaJawabanLaluLokal,
  batalkanCacheBelajar,
  cachePengguna,
  tambahXpLokal,
} from '../cacheBelajar';
import type { Gamifikasi } from '../../data/repositories/belajar';

const BARIS = (xp: number): Gamifikasi => ({
  userId: 'u1',
  xp,
  streak: 5,
  streakTerpanjang: 5,
  hariAktifTerakhir: '2026-12-02',
  pembekuanMinggu: null,
});

describe('tambahXpLokal + bacaJawabanLaluLokal (R3-24)', () => {
  beforeEach(() => batalkanCacheBelajar());

  it('slot gamifikasi belum dimuat ⇒ null, tanpa fabrikasi', () => {
    expect(tambahXpLokal('u1', 10)).toBeNull();
    expect(cachePengguna.has('u1')).toBe(false);
  });

  it('slot null (pengguna tanpa baris) ⇒ baris baru dari 0 + delta', () => {
    cachePengguna.set('u1', { gamifikasi: null });
    const hasil = tambahXpLokal('u1', 10);
    expect(hasil?.xp).toBe(10);
    expect(hasil?.streak).toBe(0);
    expect(cachePengguna.get('u1')?.gamifikasi?.xp).toBe(10);
  });

  it('slot berisi baris ⇒ xp naik, streak + field lain dipertahankan', () => {
    aturGamifikasiLokal('u1', BARIS(120));
    const hasil = tambahXpLokal('u1', 10);
    expect(hasil?.xp).toBe(130);
    expect(hasil?.streak).toBe(5);
    expect(hasil?.hariAktifTerakhir).toBe('2026-12-02');
  });

  it('tulis-terus monotonik: baris DB lebih rendah tidak menurunkan cache', () => {
    aturGamifikasiLokal('u1', BARIS(130));
    aturGamifikasiLokal('u1', BARIS(120));
    expect(cachePengguna.get('u1')?.gamifikasi?.xp).toBe(130);
    aturGamifikasiLokal('u1', BARIS(150));
    expect(cachePengguna.get('u1')?.gamifikasi?.xp).toBe(150);
  });

  it('bacaJawabanLaluLokal: belum dimuat ⇒ null; dimuat ⇒ daftarnya', () => {
    expect(bacaJawabanLaluLokal('u1')).toBeNull();
    cachePengguna.set('u1', {
      jawabanLalu: [{ soalId: 'S-sinus-01', dijawabPada: '2026-12-02T00:00:00.000Z' }],
    });
    expect(bacaJawabanLaluLokal('u1')).toEqual([
      { soalId: 'S-sinus-01', dijawabPada: '2026-12-02T00:00:00.000Z' },
    ]);
  });
});
