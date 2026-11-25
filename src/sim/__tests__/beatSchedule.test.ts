// T-401: BeatScheduler — satu jadwal, tiga keluaran (PRD §12.1).
import { describe, expect, it } from 'vitest';
import { iramaDariId } from '../rhythms';
import { buatJadwal } from '../beatSchedule';

describe('buatJadwal — irama normal', () => {
  it('BPM rata-rata dalam ±3% dari 75', () => {
    const jadwal = buatJadwal(iramaDariId('normal'), 10000, 1);
    const vent = jadwal.events.filter((e) => e.kind === 'VENT_START').map((e) => e.tMs);
    expect(vent.length).toBeGreaterThan(5);
    const rr = vent.slice(1).map((t, i) => t - vent[i]);
    const rerata = rr.reduce((a, b) => a + b, 0) / rr.length;
    const bpm = 60000 / rerata;
    expect(Math.abs(bpm - 75) / 75).toBeLessThanOrEqual(0.03);
  });

  it('urutan event satu detak valid', () => {
    const jadwal = buatJadwal(iramaDariId('normal'), 10000, 1);
    const atria = jadwal.events.filter((e) => e.kind === 'ATRIA_START').map((e) => e.tMs);
    expect(atria.length).toBeGreaterThanOrEqual(2);
    const detakPertama = jadwal.events
      .filter((e) => e.tMs < atria[1])
      .map((e) => e.kind);
    expect(detakPertama).toEqual([
      'SA_FIRE',
      'ATRIA_START',
      'AV_ENTER',
      'AV_EXIT',
      'HIS',
      'PURKINJE',
      'VENT_START',
      'VENT_END',
      'REPOL_PEAK',
    ]);
  });

  it('AV_ENTER = ATRIA_START + 60 ms dan VENT_START − ATRIA_START = PR (160 ms)', () => {
    const jadwal = buatJadwal(iramaDariId('normal'), 10000, 1);
    const cari = (kind: string) => jadwal.events.find((e) => e.kind === kind)?.tMs;
    const atria = cari('ATRIA_START');
    expect(atria).toBeDefined();
    expect(cari('AV_ENTER')).toBe((atria ?? 0) + 60);
    expect((cari('VENT_START') ?? 0) - (atria ?? 0)).toBe(160);
  });

  it('deterministik: seed sama → events sama persis', () => {
    const a = buatJadwal(iramaDariId('normal'), 10000, 1);
    const b = buatJadwal(iramaDariId('normal'), 10000, 1);
    expect(b).toEqual(a);
  });
});

describe('buatJadwal — irama khusus', () => {
  it('AF: jarak RR tidak beraturan (CV > 0,15)', () => {
    const jadwal = buatJadwal(iramaDariId('fibrilasi_atrium'), 30000, 1);
    const vent = jadwal.events.filter((e) => e.kind === 'VENT_START').map((e) => e.tMs);
    const rr = vent.slice(1).map((t, i) => t - vent[i]);
    const rerata = rr.reduce((a, b) => a + b, 0) / rr.length;
    const simpangan = Math.sqrt(rr.reduce((a, b) => a + (b - rerata) ** 2, 0) / rr.length);
    expect(simpangan / rerata).toBeGreaterThan(0.15);
  });

  it('flutter: ada event FLUTTER_WAVE', () => {
    const jadwal = buatJadwal(iramaDariId('atrial_flutter'), 10000, 1);
    expect(jadwal.events.some((e) => e.kind === 'FLUTTER_WAVE')).toBe(true);
  });

  it('blok_av: ada event BLOCKED + sebagian detak tanpa VENT_START', () => {
    const jadwal = buatJadwal(iramaDariId('blok_av'), 10000, 1);
    expect(jadwal.events.some((e) => e.kind === 'BLOCKED')).toBe(true);
    const atria = jadwal.events.filter((e) => e.kind === 'ATRIA_START').length;
    const vent = jadwal.events.filter((e) => e.kind === 'VENT_START').length;
    expect(atria).toBeGreaterThan(vent);
  });

  it('wpw: ada event ACCESSORY_START', () => {
    const jadwal = buatJadwal(iramaDariId('wpw'), 10000, 1);
    expect(jadwal.events.some((e) => e.kind === 'ACCESSORY_START')).toBe(true);
  });

  it('pvc: ada ECTOPIC_FIRE + detak PVC tanpa ATRIA_START + jeda kompensasi', () => {
    const jadwal = buatJadwal(iramaDariId('pvc'), 30000, 1);
    const events = jadwal.events;
    const idxEktopik = events.findIndex((e) => e.kind === 'ECTOPIC_FIRE');
    expect(idxEktopik).toBeGreaterThanOrEqual(0);
    const idxVentPvc = events.findIndex((e, i) => i > idxEktopik && e.kind === 'VENT_START');
    expect(idxVentPvc).toBeGreaterThan(idxEktopik);
    let idxVentSebelum = -1;
    for (let i = idxEktopik - 1; i >= 0; i -= 1) {
      if (events[i].kind === 'VENT_START') {
        idxVentSebelum = i;
        break;
      }
    }
    const antara = events.slice(idxVentSebelum + 1, idxVentPvc);
    expect(antara.some((e) => e.kind === 'ATRIA_START')).toBe(false);
    const idxVentSesudah = events.findIndex((e, i) => i > idxVentPvc && e.kind === 'VENT_START');
    expect(idxVentSesudah).toBeGreaterThan(idxVentPvc);
    const jeda = events[idxVentSesudah].tMs - events[idxVentPvc].tMs;
    expect(jeda).toBeGreaterThan(1.2 * (60000 / 75));
  });
});
