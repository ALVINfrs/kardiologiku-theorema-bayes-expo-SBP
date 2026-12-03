// R3-24: tulis lokal gamifikasi (tambahXpLokal) + baca jawaban lokal
// + tulis-terus monotonik (aturGamifikasiLokal tidak pernah menurunkan
// XP cache). Vitest; modul ini murni memori, tanpa DB.
import { beforeEach, describe, expect, it } from 'vitest';
import {
  aturGamifikasiLokal,
  aturMasteryLokal,
  bacaJawabanLaluLokal,
  batalkanCacheBelajar,
  batalkanLencanaLokal,
  cachePengguna,
  tambahJawabanLaluLokal,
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

describe('invalidasi tertarget + tulis-terus (R3-25)', () => {
  beforeEach(() => batalkanCacheBelajar());

  it('aturMasteryLokal: topik ada ⇒ pl + jumlahJawab diperbarui; baru ⇒ ditambah', () => {
    cachePengguna.set('u1', {
      mastery: [
        { userId: 'u1', topikId: 'sinus', pl: 0.2, jumlahJawab: 1, diperbarui: '2026-12-02T00:00:00.000Z' },
      ],
    });
    aturMasteryLokal('u1', 'sinus', 0.5526, 2);
    expect(cachePengguna.get('u1')?.mastery).toEqual([
      { userId: 'u1', topikId: 'sinus', pl: 0.5526, jumlahJawab: 2, diperbarui: expect.any(String) },
    ]);
    aturMasteryLokal('u1', 'pvc', 0.3, 1);
    expect(cachePengguna.get('u1')?.mastery).toHaveLength(2);
  });

  it('aturMasteryLokal: slot belum dimuat ⇒ no-op', () => {
    aturMasteryLokal('u1', 'sinus', 0.5, 1);
    expect(cachePengguna.has('u1')).toBe(false);
  });

  it('tambahJawabanLaluLokal: slot belum dimuat ⇒ no-op; dimuat ⇒ menambah', () => {
    tambahJawabanLaluLokal('u1', 'S-sinus-01');
    expect(cachePengguna.has('u1')).toBe(false);
    cachePengguna.set('u1', { jawabanLalu: [] });
    tambahJawabanLaluLokal('u1', 'S-sinus-01');
    expect(cachePengguna.get('u1')?.jawabanLalu).toHaveLength(1);
    expect(cachePengguna.get('u1')?.jawabanLalu?.[0].soalId).toBe('S-sinus-01');
  });

  it('batalkanLencanaLokal: hanya lencana yang hilang, gamifikasi tetap', () => {
    cachePengguna.set('u1', { gamifikasi: BARIS(120), lencana: ['a', 'b'] });
    batalkanLencanaLokal('u1');
    expect(cachePengguna.get('u1')?.lencana).toBeUndefined();
    expect(cachePengguna.get('u1')?.gamifikasi?.xp).toBe(120);
  });
});
