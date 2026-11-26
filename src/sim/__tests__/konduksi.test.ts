import { describe, expect, it } from 'vitest';
import { buatJadwal } from '../beatSchedule';
import { iramaDariId } from '../rhythms';
import type { BeatSchedule } from '../beatSchedule';
import {
  detakKini,
  faseDariJalur,
  jendelaDelta,
  jendelaEktopik,
  jendelaTerblokir,
  posisiDunia,
  posisiImpuls,
  posisiImpulsKedua,
  posisiWaveletAf,
  skalaHalo,
  skalaNodus,
} from '../konduksi';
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

describe('jendela mode khusus (T-407)', () => {
  it('jendelaDelta: true di [ACCESSORY_START, VENT_START], false di luar', () => {
    const s = jadwal('wpw');
    const akses = s.events.find((e) => e.kind === 'ACCESSORY_START');
    expect(akses).toBeDefined();
    const vent = s.events.find((e) => e.kind === 'VENT_START' && e.tMs >= (akses?.tMs ?? 0));
    expect(vent).toBeDefined();
    expect(jendelaDelta(s, (akses?.tMs ?? 0) + 10)).toBe(true);
    expect(jendelaDelta(s, (vent?.tMs ?? 0) + 10)).toBe(false);
    expect(jendelaDelta(s, (akses?.tMs ?? 0) - 10)).toBe(false);
  });

  it('jendelaTerblokir: true setelah BLOCKED sampai ATRIA_START berikut', () => {
    const s = jadwal('blok_av');
    const blok = s.events.find((e) => e.kind === 'BLOCKED');
    expect(blok).toBeDefined();
    const atriaBerikut = s.events.find(
      (e) => e.kind === 'ATRIA_START' && e.tMs > (blok?.tMs ?? 0),
    );
    expect(atriaBerikut).toBeDefined();
    expect(jendelaTerblokir(s, (blok?.tMs ?? 0) + 10)).toBe(true);
    expect(jendelaTerblokir(s, (atriaBerikut?.tMs ?? 0) + 10)).toBe(false);
    expect(jendelaTerblokir(s, (blok?.tMs ?? 0) - 10)).toBe(false);
  });

  it('jendelaEktopik: true di [ECTOPIC_FIRE, VENT_END], false di luar', () => {
    const s = buatJadwal(iramaDariId('pvc'), 30000, 1);
    const ekto = s.events.find((e) => e.kind === 'ECTOPIC_FIRE');
    expect(ekto).toBeDefined();
    const ventEnd = s.events.find(
      (e) => e.kind === 'VENT_END' && e.tMs > (ekto?.tMs ?? 0),
    );
    expect(ventEnd).toBeDefined();
    expect(jendelaEktopik(s, (ekto?.tMs ?? 0) + 5)).toBe(true);
    expect(jendelaEktopik(s, (ventEnd?.tMs ?? 0) + 50)).toBe(false);
    expect(jendelaEktopik(s, (ekto?.tMs ?? 0) - 10)).toBe(false);
  });

  it('posisiWaveletAf: 3 titik, semuanya di dalam atrium', () => {
    const s = jadwal('fibrilasi_atrium');
    const titik = posisiWaveletAf(s);
    expect(titik).toHaveLength(3);
    for (const p of titik) {
      expect(
        Math.min(normDalamVolume(p, 'atrium_r'), normDalamVolume(p, 'atrium_l')),
      ).toBeLessThan(0.9);
    }
    expect(posisiWaveletAf(s)).toEqual(titik);
  });
});

describe('faseDariJalur (T-411)', () => {
  it('memetakan jalurId posisiImpuls ke label fase readout', () => {
    expect(faseDariJalur('internodal')).toBe('Nodus SA');
    expect(faseDariJalur('bundle_his')).toBe('Berkas His');
    expect(faseDariJalur('bb_l')).toBe('Cabang berkas');
    expect(faseDariJalur('purkinje_l')).toBe('Serabut Purkinje');
    expect(faseDariJalur('accessory_kent')).toBe('Jalur Kent');
    expect(faseDariJalur('loop_flutter')).toBe('Sirkuit flutter');
    expect(faseDariJalur('loop_af')).toBe('Fibrilasi atrium');
    expect(faseDariJalur('fokus_ektopik')).toBe('Fokus ektopik');
    expect(faseDariJalur(null)).toBe('—');
    expect(faseDariJalur('tidak_dikenal')).toBe('—');
  });

  it('fase awal FA (t=0) adalah Nodus SA — konsisten dengan posisiImpuls', () => {
    const p = posisiImpuls(jadwal('fibrilasi_atrium'), 0);
    expect(p).not.toBeNull();
    expect(faseDariJalur(p?.jalurId ?? null)).toBe('Nodus SA');
  });
});

describe('posisiDunia (T-414)', () => {
  it('tanpa putaran → titik E.3 + offset y 0.3', () => {
    expect(posisiDunia([-0.66, 0.84, 0.08], 0, 0)).toEqual([-0.66, 1.14, 0.08]);
  });

  it('tidak mengubah titik asal', () => {
    const p: [number, number, number] = [0.5, -0.2, 0.1];
    posisiDunia(p, 0.3, -0.5);
    expect(p).toEqual([0.5, -0.2, 0.1]);
  });

  it('putaran Y 90° → (x,y,z) jadi (z, y, -x) + 0.3', () => {
    const [x, y, z] = posisiDunia([1, 0, 0], 0, Math.PI / 2);
    expect(x).toBeCloseTo(0, 10);
    expect(y).toBeCloseTo(0.3, 10);
    expect(z).toBeCloseTo(-1, 10);
  });

  it('putaran X 90° → (0,1,0) jadi (0, 0.3, 1)', () => {
    const [x, y, z] = posisiDunia([0, 1, 0], Math.PI / 2, 0);
    expect(x).toBeCloseTo(0, 10);
    expect(y).toBeCloseTo(0.3, 10);
    expect(z).toBeCloseTo(1, 10);
  });
});

// T-416: bola impuls kedua (impBall2 mockup) + denyut nodus + halo.
describe('posisiImpulsKedua (T-416)', () => {
  it('sebar atrium (t=30 ms normal): bola kedua di bachmann', () => {
    const p = posisiImpulsKedua(jadwal('normal'), 30);
    expect(p).not.toBeNull();
    expect(p?.jalurId).toBe('bachmann');
  });

  it('tahan AV (t=100 ms): hanya satu bola (null)', () => {
    expect(posisiImpulsKedua(jadwal('normal'), 100)).toBeNull();
  });

  it('His tunggal (t=145 ms): hanya satu bola (null)', () => {
    expect(posisiImpulsKedua(jadwal('normal'), 145)).toBeNull();
  });

  it('awal belah His (t=152 ms, u<0,4): masih satu bola (null)', () => {
    expect(posisiImpulsKedua(jadwal('normal'), 152)).toBeNull();
  });

  it('belah cabang (t=155 ms, u>=0,4): bola kedua di bb_r', () => {
    const p = posisiImpulsKedua(jadwal('normal'), 155);
    expect(p).not.toBeNull();
    expect(p?.jalurId).toBe('bb_r');
  });

  it('Purkinje (t=200 ms): bola kedua di purkinje_r', () => {
    const p = posisiImpulsKedua(jadwal('normal'), 200);
    expect(p).not.toBeNull();
    expect(p?.jalurId).toBe('purkinje_r');
  });

  it('di luar detak (t=400 ms): null', () => {
    expect(posisiImpulsKedua(jadwal('normal'), 400)).toBeNull();
  });

  it('AF / flutter / detak ektopik: hanya satu bola (null)', () => {
    expect(posisiImpulsKedua(jadwal('fibrilasi_atrium'), 100)).toBeNull();
    expect(posisiImpulsKedua(jadwal('atrial_flutter'), 100)).toBeNull();
    // PVC: ECTOPIC_FIRE seed 1 di 4483 ms (T-410) — detak ektopik.
    const pvc = buatJadwal(iramaDariId('pvc'), 30000, 1);
    expect(posisiImpulsKedua(pvc, 4500)).toBeNull();
  });
});

describe('skalaNodus + skalaHalo (T-416)', () => {
  it('nodus SA menyala 1,55 di jendela SA (t=30 ms)', () => {
    const s = skalaNodus(jadwal('normal'), 30);
    expect(s.sa).toBe(1.55);
    expect(s.av).toBeCloseTo(1 + 0.18 * Math.sin(0.03 * 6 + 1.5), 10);
  });

  it('nodus AV menyala 1,55 di jendela AV (t=100 ms) — SA masih menyala (jendela 150 ms)', () => {
    const s = skalaNodus(jadwal('normal'), 100);
    expect(s.av).toBe(1.55);
    expect(s.sa).toBe(1.55);
  });

  it('di luar jendela: denyut lembut 1+0,18*sin (t=500 ms)', () => {
    const s = skalaNodus(jadwal('normal'), 500);
    expect(s.sa).toBeCloseTo(1 + 0.18 * Math.sin(0.5 * 6), 10);
    expect(s.av).toBeCloseTo(1 + 0.18 * Math.sin(0.5 * 6 + 1.5), 10);
  });

  it('halo: 1 saat t=0, ~1,3 saat sin mencapai puncak', () => {
    expect(skalaHalo(0)).toBe(1);
    expect(skalaHalo(157)).toBeCloseTo(1.3, 2);
  });
});

// T-420: detak kini (ikuti-impuls berakhir setelah satu detak RR).
describe('detakKini (T-420)', () => {
  it('normal 75 bpm: di tengah detak kedua → awal detak kedua + RR-nya', () => {
    const j = jadwal('normal');
    const awal = j.events
      .filter((e) => e.kind === 'ATRIA_START')
      .map((e) => e.tMs)
      .sort((a, b) => a - b);
    const d = detakKini(j, 850);
    expect(d.mulaiMs).toBe(awal[1]);
    expect(d.rrMs).toBe(awal[2] - awal[1]);
    // RR normal ≈ 800 ms (± jitter kecil).
    expect(d.rrMs).toBeGreaterThan(700);
    expect(d.rrMs).toBeLessThan(900);
  });

  it('normal: sebelum detak pertama → detak pertama', () => {
    const j = jadwal('normal');
    const awal = j.events
      .filter((e) => e.kind === 'ATRIA_START')
      .map((e) => e.tMs)
      .sort((a, b) => a - b);
    const d = detakKini(j, 0);
    expect(d.mulaiMs).toBe(awal[0]);
    expect(d.rrMs).toBe(awal[1] - awal[0]);
  });

  it('FA: RR dari event nyata (jitter), mulai <= tMs', () => {
    const j = jadwal('fibrilasi_atrium');
    const d = detakKini(j, 5000);
    expect(d.mulaiMs).toBeLessThanOrEqual(5000);
    expect(d.rrMs).toBeGreaterThan(0);
    const awal = j.events.filter((e) => e.kind === 'ATRIA_START').map((e) => e.tMs);
    expect(awal).toContain(d.mulaiMs);
  });

  it('jadwal tanpa ATRIA_START → fallback 0 / 800', () => {
    expect(detakKini({ ...jadwal('normal'), events: [] }, 100)).toEqual({
      mulaiMs: 0,
      rrMs: 800,
    });
  });
});
