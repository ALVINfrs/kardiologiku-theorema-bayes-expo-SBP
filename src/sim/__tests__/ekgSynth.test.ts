// T-402: sintesis EKG dari jadwal (PRD §12.4) — Gaussian P/Q/R/S/T + modifikasi per irama.
import { describe, expect, it } from 'vitest';
import { buatJadwal } from '../beatSchedule';
import type { BeatSchedule } from '../beatSchedule';
import { iramaDariId } from '../rhythms';
import { sintesisEkg } from '../ekgSynth';

function ventKetiga(jadwal: BeatSchedule): number {
  return jadwal.events.filter((e) => e.kind === 'VENT_START')[2].tMs;
}

describe('sintesisEkg — irama normal', () => {
  const jadwal = buatJadwal(iramaDariId('normal'), 10000, 1);
  const r = ventKetiga(jadwal);

  it('puncak R ≈ +1,00 mV', () => {
    expect(sintesisEkg(jadwal, r)).toBeCloseTo(1, 1);
  });

  it('gelombang P ≈ +0,15 mV pada R−120 ms', () => {
    expect(sintesisEkg(jadwal, r - 120)).toBeCloseTo(0.15, 1);
  });

  it('puncak P setelah ATRIA_START (T-409: bukan R−200)', () => {
    const atria = jadwal.events.filter((e) => e.kind === 'ATRIA_START')[2].tMs;
    expect(sintesisEkg(jadwal, atria + 40)).toBeCloseTo(0.15, 1);
    expect(Math.abs(sintesisEkg(jadwal, atria - 40))).toBeLessThan(0.05);
  });

  it('nilai di antara detak ≈ 0', () => {
    expect(Math.abs(sintesisEkg(jadwal, r + 400))).toBeLessThan(0.02);
  });

  it('deterministik (panggil 2× → sama)', () => {
    expect(sintesisEkg(jadwal, r + 123)).toBe(sintesisEkg(jadwal, r + 123));
  });
});

describe('sintesisEkg — irama khusus', () => {
  it('WPW: ada defleksi delta sebelum QRS', () => {
    const jadwal = buatJadwal(iramaDariId('wpw'), 10000, 1);
    const r = ventKetiga(jadwal);
    expect(sintesisEkg(jadwal, r - 50)).toBeGreaterThan(0.1);
  });

  it('PVC: detak ektopik tanpa P + T terbalik', () => {
    const jadwal = buatJadwal(iramaDariId('pvc'), 30000, 1);
    const idx = jadwal.events.findIndex((e) => e.kind === 'ECTOPIC_FIRE');
    expect(idx).toBeGreaterThanOrEqual(0);
    const r = jadwal.events.find((e, i) => i > idx && e.kind === 'VENT_START')?.tMs;
    expect(r).toBeDefined();
    // Titik cek tetap R−200: posisi P baru (R−120) pada detak prematur
    // berimpit dengan gelombang T sinus sebelumnya (nilai ≈ 0,26 dari
    // ekor T saja), jadi bukan titik cek "tanpa P" yang bersih.
    expect(Math.abs(sintesisEkg(jadwal, (r ?? 0) - 200))).toBeLessThan(0.05);
    const repol = jadwal.events.find((e, i) => i > idx && e.kind === 'REPOL_PEAK')?.tMs;
    expect(repol).toBeDefined();
    expect(sintesisEkg(jadwal, repol ?? 0)).toBeLessThan(0);
  });

  it('AF: tidak ada P pada detak dengan RR > 550 ms', () => {
    const jadwal = buatJadwal(iramaDariId('fibrilasi_atrium'), 30000, 1);
    const vent = jadwal.events.filter((e) => e.kind === 'VENT_START').map((e) => e.tMs);
    let diperiksa = 0;
    for (let i = 1; i < vent.length; i++) {
      if (vent[i] - vent[i - 1] > 550) {
        expect(Math.abs(sintesisEkg(jadwal, vent[i] - 120))).toBeLessThan(0.05);
        diperiksa += 1;
      }
    }
    expect(diperiksa).toBeGreaterThan(0);
  });

  it('Long QT: jarak R→T lebih jauh dari normal', () => {
    const argmaxT = (jadwal: BeatSchedule): number => {
      const r = ventKetiga(jadwal);
      let maks = -Infinity;
      let tMaks = 0;
      for (let t = r + 100; t <= r + 600; t += 4) {
        const v = sintesisEkg(jadwal, t);
        if (v > maks) {
          maks = v;
          tMaks = t;
        }
      }
      return tMaks - r;
    };
    const dNormal = argmaxT(buatJadwal(iramaDariId('normal'), 10000, 1));
    expect(dNormal).toBeGreaterThanOrEqual(200);
    expect(dNormal).toBeLessThanOrEqual(300);
    const dPanjang = argmaxT(buatJadwal(iramaDariId('long_qt'), 10000, 1));
    expect(dPanjang).toBeGreaterThan(300);
  });
});
