// T-424: EKG interaktif — x→tMs, gelombang di titik, info ketuk (murni).
import { describe, expect, it } from 'vitest';
import { buatJadwal } from '../beatSchedule';
import type { BeatKind, BeatSchedule } from '../beatSchedule';
import { iramaDariId } from '../rhythms';
import { gelombangDiTitik, infoKetuk, penandaDetak, waktuDariX } from '../ekgInteraktif';

const normal = buatJadwal(iramaDariId('normal'), 10000, 1);
const fa = buatJadwal(iramaDariId('fibrilasi_atrium'), 10000, 1);
const pvc = buatJadwal(iramaDariId('pvc'), 30000, 1);

function cari(jadwal: BeatSchedule, kind: BeatKind): number {
  const e = jadwal.events.find((x) => x.kind === kind);
  if (!e) throw new Error(`tidak ada ${kind}`);
  return e.tMs;
}

describe('waktuDariX (T-424)', () => {
  it('ujung kiri → awal jendela, tengah → setengah, ujung kanan → akhir', () => {
    expect(waktuDariX(0, 175, 0, 2)).toBe(0);
    expect(waktuDariX(87.5, 175, 0, 2)).toBe(1000);
    expect(waktuDariX(175, 175, 0, 2)).toBe(2000);
    expect(waktuDariX(87.5, 175, 5, 2)).toBe(6000);
  });

  it('x di luar strip di-clamp ke jendela', () => {
    expect(waktuDariX(-10, 175, 0, 2)).toBe(0);
    expect(waktuDariX(200, 175, 0, 2)).toBe(2000);
  });
});

describe('penandaDetak (T-424: p null bila ektopik)', () => {
  it('normal: P = ATRIA_START+40, QRS = VENT_START, T = REPOL_PEAK pertama', () => {
    const p = penandaDetak(normal, 500);
    expect(p?.p).toBe(cari(normal, 'ATRIA_START') + 40);
    expect(p?.qrs).toBe(cari(normal, 'VENT_START'));
    expect(p?.t).toBe(cari(normal, 'REPOL_PEAK'));
  });

  it('detak ektopik PVC (tanpa ATRIA_START) → p null, bukan QRS−200 hantu', () => {
    const api = pvc.events.find((e) => e.kind === 'ECTOPIC_FIRE');
    expect(api).toBeTruthy();
    const vent = pvc.events.find((e) => e.kind === 'VENT_START' && e.tMs > (api?.tMs ?? 0));
    expect(vent).toBeTruthy();
    expect(penandaDetak(pvc, vent?.tMs ?? 0)?.p).toBeNull();
  });
});

describe('gelombangDiTitik (T-424)', () => {
  it('normal: puncak P/QRS/T dikenali; garis datar → lain', () => {
    expect(gelombangDiTitik(normal, 40)).toBe('P');
    expect(gelombangDiTitik(normal, 160)).toBe('QRS');
    expect(gelombangDiTitik(normal, cari(normal, 'REPOL_PEAK'))).toBe('T');
    expect(gelombangDiTitik(normal, 600)).toBe('lain');
  });

  it('tepi jendela: P di +50 ms masih P, +51 ms sudah lain', () => {
    expect(gelombangDiTitik(normal, 90)).toBe('P');
    expect(gelombangDiTitik(normal, 91)).toBe('lain');
  });

  it('FA: dekat ATRIA_START+40 bukan P (tidak ada gelombang P diskret)', () => {
    const atria = cari(fa, 'ATRIA_START');
    expect(gelombangDiTitik(fa, atria + 40)).toBe('lain');
    expect(gelombangDiTitik(fa, cari(fa, 'VENT_START'))).toBe('QRS');
  });

  it('PVC: dekat QRS−200 bukan P; di QRS ektopik tetap QRS', () => {
    const api = pvc.events.find((e) => e.kind === 'ECTOPIC_FIRE');
    const vent = pvc.events.find((e) => e.kind === 'VENT_START' && e.tMs > (api?.tMs ?? 0));
    const v = vent?.tMs ?? 0;
    expect(gelombangDiTitik(pvc, v - 200)).toBe('lain');
    expect(gelombangDiTitik(pvc, v)).toBe('QRS');
  });
});

describe('infoKetuk (T-424)', () => {
  it('di QRS normal: gelombang QRS + mV R tinggi (> 0,5 mV)', () => {
    const info = infoKetuk(normal, 160);
    expect(info.gelombang).toBe('QRS');
    expect(info.mV).toBeGreaterThan(0.5);
    expect(info.tMs).toBe(160);
  });

  it('di garis datar: lain + mV mendekati nol', () => {
    const info = infoKetuk(normal, 600);
    expect(info.gelombang).toBe('lain');
    expect(Math.abs(info.mV)).toBeLessThan(0.1);
  });
});
