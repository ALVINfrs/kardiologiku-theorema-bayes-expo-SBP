// T-511: bank soal seed — ≥ 70 soal (§14.4; contoh Lampiran F.3).
// Vitest (konten murni). Aturan F.3: soal dengan acuan TBD (belum
// terverifikasi) wajib berstatus 'draf' dan disembunyikan.
import { describe, expect, it } from 'vitest';
import { SOAL } from '../soal';
import { KB } from '../../knowledge/seed';
import { SUMBER_TAMBAHAN } from '../sumberTambahan';
import type { SoalBaru } from '../../data/repositories/belajar';

const SUMBER_DIKENAL = new Set([
  ...Object.keys(KB.acuan),
  ...SUMBER_TAMBAHAN.map((s) => s.id),
  'aturan_aplikasi',
]);

const TOPIK = [
  'konduksi_ekg',
  'sinus',
  'fibrilasi_atrium',
  'atrial_flutter',
  'svt',
  'pvc',
  'vt',
  'wpw',
  'long_qt',
  'brugada',
  'blok_av',
  'tanda_bahaya',
  'gaya_hidup',
  'bayes',
];

const TIPE: SoalBaru['tipe'][] = ['pg', 'bs', 'urut', 'cocok', 'ekg', 'hitung', 'kasus'];

describe('bank soal seed (T-511)', () => {
  it('≥ 70 soal yang siap dipakai (sumber terverifikasi)', () => {
    const siap = SOAL.filter((s) => SUMBER_DIKENAL.has(s.sumberId));
    expect(siap.length).toBeGreaterThanOrEqual(70);
  });

  it('≥ 5 soal siap per topik (14 topik)', () => {
    for (const t of TOPIK) {
      const jumlah = SOAL.filter(
        (s) => s.topikId === t && SUMBER_DIKENAL.has(s.sumberId),
      ).length;
      expect(jumlah).toBeGreaterThanOrEqual(5);
    }
  });

  it('id unik; tingkat 1|2|3; topikId salah satu dari 14 topik', () => {
    const ids = SOAL.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of SOAL) {
      expect([1, 2, 3]).toContain(s.tingkat);
      expect(TOPIK).toContain(s.topikId);
    }
  });

  it('tiap soal punya sumberId + penjelasan (tidak kosong)', () => {
    for (const s of SOAL) {
      expect(s.sumberId.trim().length).toBeGreaterThan(0);
      expect(s.penjelasan.trim().length).toBeGreaterThan(0);
    }
  });

  it('soal dengan sumber belum terverifikasi wajib berstatus draf (F.3)', () => {
    for (const s of SOAL) {
      if (!SUMBER_DIKENAL.has(s.sumberId)) {
        expect(s.status).toBe('draf');
      }
    }
  });

  it('tipe campur: ketujuh tipe soal muncul', () => {
    const ada = new Set(SOAL.map((s) => s.tipe));
    for (const t of TIPE) {
      expect(ada.has(t)).toBe(true);
    }
  });

  it('opsiJson + kunciJson valid JSON bila ada', () => {
    for (const s of SOAL) {
      if (s.opsiJson) {
        expect(() => JSON.parse(s.opsiJson as string)).not.toThrow();
      }
      expect(() => JSON.parse(s.kunciJson)).not.toThrow();
    }
  });
});
