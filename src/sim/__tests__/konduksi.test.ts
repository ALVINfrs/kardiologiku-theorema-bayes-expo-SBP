import { describe, expect, it } from 'vitest';
import { buatJadwal } from '../beatSchedule';
import { iramaDariId } from '../rhythms';
import type { BeatSchedule } from '../beatSchedule';
import { posisiImpuls } from '../konduksi';
import { FOKUS_EKTOPIK, NODE_AV, normDalamVolume } from '../heartGeometry';

function jadwal(id: string): BeatSchedule {
  return buatJadwal(iramaDariId(id), 10000, 1);
}

describe('posisiImpuls (T-403)', () => {
  it('ATRIA_START + 30 ms berada di jalur internodal', () => {
    const s = jadwal('normal');
    const atria = s.events.find((e) => e.kind === 'ATRIA_START');
    expect(atria).toBeDefined();
    const p = posisiImpuls(s, (atria?.tMs ?? 0) + 30);
    expect(p).not.toBeNull();
    expect(p?.jalurId).toBe('internodal');
  });

  it('pada VENT_START berada di bb_l atau bb_r', () => {
    const s = jadwal('normal');
    const vent = s.events.find((e) => e.kind === 'VENT_START');
    expect(vent).toBeDefined();
    const p = posisiImpuls(s, vent?.tMs ?? 0);
    expect(p).not.toBeNull();
    expect(['bb_l', 'bb_r']).toContain(p?.jalurId);
  });

  it('sebelum SA_FIRE pertama → null', () => {
    const s = jadwal('normal');
    const sa = s.events.find((e) => e.kind === 'SA_FIRE');
    expect(sa).toBeDefined();
    expect(posisiImpuls(s, (sa?.tMs ?? 0) - 1)).toBeNull();
  });

  it('di antara detak (setelah VENT_END, sebelum SA_FIRE berikut) → null', () => {
    const s = jadwal('normal');
    const ventEnd = s.events.find((e) => e.kind === 'VENT_END');
    expect(ventEnd).toBeDefined();
    expect(posisiImpuls(s, (ventEnd?.tMs ?? 0) + 100)).toBeNull();
  });

  it('deterministik (panggil 2× → sama)', () => {
    const s = jadwal('normal');
    expect(posisiImpuls(s, 400)).toEqual(posisiImpuls(s, 400));
  });

  it('WPW: selama aksesori aktif berada di accessory_kent', () => {
    const s = jadwal('wpw');
    const aksesoris = s.events.find((e) => e.kind === 'ACCESSORY_START');
    expect(aksesoris).toBeDefined();
    const p = posisiImpuls(s, (aksesoris?.tMs ?? 0) + 10);
    expect(p).not.toBeNull();
    expect(p?.jalurId).toBe('accessory_kent');
  });

  it('blok AV: pada BLOCKED impuls berhenti di nodus AV, lalu null', () => {
    const s = jadwal('blok_av');
    const blokir = s.events.find((e) => e.kind === 'BLOCKED');
    expect(blokir).toBeDefined();
    const p = posisiImpuls(s, blokir?.tMs ?? 0);
    expect(p).not.toBeNull();
    expect(p?.jalurId).toBe('internodal');
    expect(p?.x).toBeCloseTo(NODE_AV[0]);
    expect(p?.y).toBeCloseTo(NODE_AV[1]);
    expect(p?.z).toBeCloseTo(NODE_AV[2]);
    expect(posisiImpuls(s, (blokir?.tMs ?? 0) + 100)).toBeNull();
  });

  it('PVC: saat ECTOPIC_FIRE impuls di fokus ektopik', () => {
    const s = jadwal('pvc');
    const ektopik = s.events.find((e) => e.kind === 'ECTOPIC_FIRE');
    expect(ektopik).toBeDefined();
    const p = posisiImpuls(s, (ektopik?.tMs ?? 0) + 5);
    expect(p).not.toBeNull();
    expect(p?.jalurId).toBe('fokus_ektopik');
    expect(p?.x).toBeCloseTo(FOKUS_EKTOPIK[0]);
    expect(p?.y).toBeCloseTo(FOKUS_EKTOPIK[1]);
    expect(p?.z).toBeCloseTo(FOKUS_EKTOPIK[2]);
  });

  it('flutter: impuls mengikuti loop elips (z = 0,32)', () => {
    const s = jadwal('atrial_flutter');
    const gelombang = s.events.find((e) => e.kind === 'FLUTTER_WAVE');
    expect(gelombang).toBeDefined();
    const p = posisiImpuls(s, (gelombang?.tMs ?? 0) + 50);
    expect(p).not.toBeNull();
    expect(p?.jalurId).toBe('loop_flutter');
    expect(p?.z).toBeCloseTo(0.32);
  });

  it('AF: wavelet memberi titik ber-seed di atrium, deterministik', () => {
    const s = jadwal('fibrilasi_atrium');
    const wavelet = s.events.find((e) => e.kind === 'FIB_WAVELET');
    expect(wavelet).toBeDefined();
    const t = (wavelet?.tMs ?? 0) + 10;
    const p = posisiImpuls(s, t);
    expect(p).not.toBeNull();
    expect(p?.jalurId).toBe('loop_af');
    const titik: [number, number, number] = [p?.x ?? 0, p?.y ?? 0, p?.z ?? 0];
    expect(
      Math.min(
        normDalamVolume(titik, 'atrium_r'),
        normDalamVolume(titik, 'atrium_l'),
      ),
    ).toBeLessThan(1.12);
    expect(posisiImpuls(s, t)).toEqual(p);
  });
});
