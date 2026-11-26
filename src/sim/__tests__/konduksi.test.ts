import { describe, expect, it } from 'vitest';
import { buatJadwal } from '../beatSchedule';
import { iramaDariId } from '../rhythms';
import type { BeatSchedule } from '../beatSchedule';
import {
  detakKini,
  JARI_BOLA_IMPULS,
  JARI_BOLA_IMPULS_DALAM,
  JARI_HALO_IMPULS,
  JEJAK_IMPULS,
  jejakPerbarui,
  jendelaDelta,
  jendelaEktopik,
  jendelaTerblokir,
  kedipTerblokir,
  posisiDunia,
  posisiImpuls,
  posisiImpulsKedua,
  posisiWaveletAf,
  skalaHalo,
  skalaNodus,
  teksFaseImpuls,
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

  it('pada VENT_START bola utama di bb_r (swap T-422: mockup BbR)', () => {
    const s = jadwal('normal');
    const vent = s.events.find((e) => e.kind === 'VENT_START');
    expect(vent).toBeDefined();
    const p = posisiImpuls(s, vent?.tMs ?? 0);
    expect(p).not.toBeNull();
    expect(p?.jalurId).toBe('bb_r');
  });

  it('tahan di ujung cabang sampai VENT_END, lalu hilang (T-428: dulu VENT_START+50)', () => {
    const s = jadwal('normal');
    const vent = s.events.find((e) => e.kind === 'VENT_START');
    const ventEnd = s.events.find((e) => e.kind === 'VENT_END');
    expect(vent).toBeDefined();
    expect(ventEnd).toBeDefined();
    const vs = vent?.tMs ?? 0;
    const ve = ventEnd?.tMs ?? 0;
    // Hold di ujung cabang sampai VENT_END (paritas fase mockup: bola
    // hilang 50 ms setelah puncak R; VENT_END ≈ 45 ms setelah puncak R).
    const tahan = posisiImpuls(s, vs + 40);
    expect(tahan).not.toBeNull();
    expect(tahan?.jalurId).toBe('bb_r');
    expect(posisiImpuls(s, vs + 60)).not.toBeNull();
    expect(posisiImpulsKedua(s, vs + 60)).not.toBeNull();
    expect(posisiImpuls(s, ve)).not.toBeNull();
    expect(posisiImpulsKedua(s, ve)).not.toBeNull();
    expect(posisiImpuls(s, ve + 1)).toBeNull();
    expect(posisiImpulsKedua(s, ve + 1)).toBeNull();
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

  it('blok AV: bola di nodus AV BERKEDIP (sin(t*18) > -0,3; T-422)', () => {
    const s = jadwal('blok_av');
    const blokir = s.events.find((e) => e.kind === 'BLOCKED');
    expect(blokir).toBeDefined();
    const bMs = blokir?.tMs ?? 0;
    const avEnter = [...s.events]
      .filter((e) => e.kind === 'AV_ENTER' && e.tMs < bMs)
      .at(-1)?.tMs;
    expect(avEnter).toBeDefined();
    let tNyala: number | undefined;
    let tMati: number | undefined;
    for (let t = avEnter ?? 0; t <= bMs; t++) {
      if (kedipTerblokir(t)) tNyala ??= t;
      else tMati ??= t;
    }
    expect(tNyala).toBeDefined();
    const p = posisiImpuls(s, tNyala ?? 0);
    expect(p).not.toBeNull();
    expect(p?.x).toBeCloseTo(NODE_AV[0]);
    expect(p?.y).toBeCloseTo(NODE_AV[1]);
    expect(p?.z).toBeCloseTo(NODE_AV[2]);
    if (tMati !== undefined) {
      expect(posisiImpuls(s, tMati)).toBeNull();
    }
    expect(posisiImpuls(s, bMs + 100)).toBeNull();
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

  it('PVC: bola di fokus sampai VENT_START+150 ms, hilang sesudahnya (T-422)', () => {
    const s = jadwal('pvc');
    const ektopik = s.events.find((e) => e.kind === 'ECTOPIC_FIRE');
    expect(ektopik).toBeDefined();
    const vent = s.events.find(
      (e) => e.kind === 'VENT_START' && e.tMs > (ektopik?.tMs ?? 0),
    );
    expect(vent).toBeDefined();
    const vs = vent?.tMs ?? 0;
    const p = posisiImpuls(s, vs + 140);
    expect(p).not.toBeNull();
    expect(p?.jalurId).toBe('fokus_ektopik');
    expect(posisiImpuls(s, vs + 160)).toBeNull();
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

  it('flutter: detak ventrikel jalan → bola di AV (T-422)', () => {
    const s = jadwal('atrial_flutter');
    const vent = s.events.find((e) => e.kind === 'VENT_START');
    expect(vent).toBeDefined();
    const p = posisiImpuls(s, (vent?.tMs ?? 0) + 10);
    expect(p).not.toBeNull();
    expect(p?.x).toBeCloseTo(NODE_AV[0]);
    expect(p?.y).toBeCloseTo(NODE_AV[1]);
    expect(p?.z).toBeCloseTo(NODE_AV[2]);
  });

  it('AF: detak ventrikel jalan → bola di AV; di luar itu hilang (T-422)', () => {
    const s = jadwal('fibrilasi_atrium');
    const vent = s.events.find((e) => e.kind === 'VENT_START');
    expect(vent).toBeDefined();
    const p = posisiImpuls(s, (vent?.tMs ?? 0) + 10);
    expect(p).not.toBeNull();
    expect(p?.x).toBeCloseTo(NODE_AV[0]);
    expect(p?.y).toBeCloseTo(NODE_AV[1]);
    expect(p?.z).toBeCloseTo(NODE_AV[2]);
    // Cari wavelet di luar jendela ventrikel mana pun → bola hilang
    // (fibrilasi divisualkan lewat dot wavelet terpisah, bukan bola).
    const ventJendela = s.events
      .filter((e) => e.kind === 'VENT_START')
      .map((v) => {
        const akhir = s.events.find(
          (e) => e.kind === 'VENT_END' && e.tMs >= v.tMs,
        )?.tMs;
        return [v.tMs, akhir ?? v.tMs] as const;
      });
    const waveletLuar = s.events.find(
      (e) =>
        e.kind === 'FIB_WAVELET' &&
        !ventJendela.some(([a, b]) => e.tMs + 10 >= a && e.tMs + 10 <= b),
    );
    expect(waveletLuar).toBeDefined();
    expect(posisiImpuls(s, (waveletLuar?.tMs ?? 0) + 10)).toBeNull();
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

describe('teksFaseImpuls (T-422)', () => {
  it('normal: tiap fase deskriptif ala mockup phaseTxt', () => {
    const s = jadwal('normal');
    expect(teksFaseImpuls(s, -1)).toBe('—');
    expect(teksFaseImpuls(s, 30)).toBe('Atrium terdepolarisasi (gelombang P)');
    expect(teksFaseImpuls(s, 100)).toBe('Nodus AV menahan impuls (interval PR)');
    expect(teksFaseImpuls(s, 145)).toBe('Berkas His → cabang berkas → Purkinje');
    expect(teksFaseImpuls(s, 155)).toBe('Berkas His → cabang berkas → Purkinje');
    expect(teksFaseImpuls(s, 200)).toBe('Berkas His → cabang berkas → Purkinje');
    expect(teksFaseImpuls(s, 230)).toBe('Ventrikel terdepolarisasi (QRS)');
    expect(teksFaseImpuls(s, 400)).toBe('Repolarisasi ventrikel (gelombang T)');
  });

  it('WPW: jendela aksesori → teks Kent', () => {
    const s = jadwal('wpw');
    const aksesoris = s.events.find((e) => e.kind === 'ACCESSORY_START');
    expect(aksesoris).toBeDefined();
    expect(teksFaseImpuls(s, (aksesoris?.tMs ?? 0) + 10)).toBe(
      'AV tertahan — Kent sudah sampai duluan',
    );
  });

  it('AF: gV → AV meneruskan; di luar → atrium bergetar', () => {
    const s = jadwal('fibrilasi_atrium');
    const vent = s.events.find((e) => e.kind === 'VENT_START');
    expect(vent).toBeDefined();
    expect(teksFaseImpuls(s, (vent?.tMs ?? 0) + 10)).toBe(
      'AV meneruskan tak beraturan → ventrikel',
    );
    expect(teksFaseImpuls(s, 30)).toBe('Atrium bergetar (banyak wavelet)');
  });

  it('flutter: gV → ventrikel 2:1; di luar → sirkuit berputar', () => {
    const s = jadwal('atrial_flutter');
    const vent = s.events.find((e) => e.kind === 'VENT_START');
    expect(vent).toBeDefined();
    expect(teksFaseImpuls(s, (vent?.tMs ?? 0) + 10)).toBe(
      'Ventrikel (konduksi 2:1)',
    );
    expect(teksFaseImpuls(s, 50)).toBe(
      'Sirkuit flutter berputar di atrium (300/menit)',
    );
  });

  it('blok AV: jendela terblokir → teks TERBLOKIR', () => {
    const s = jadwal('blok_av');
    const blokir = s.events.find((e) => e.kind === 'BLOCKED');
    expect(blokir).toBeDefined();
    expect(teksFaseImpuls(s, blokir?.tMs ?? 0)).toBe(
      'Impuls TERBLOKIR di nodus AV — tanpa QRS',
    );
  });

  it('ektopik: fokus menembak lalu repolarisasi dari fokus', () => {
    const s = jadwal('pvc');
    const ektopik = s.events.find((e) => e.kind === 'ECTOPIC_FIRE');
    expect(ektopik).toBeDefined();
    const vent = s.events.find(
      (e) => e.kind === 'VENT_START' && e.tMs > (ektopik?.tMs ?? 0),
    );
    expect(vent).toBeDefined();
    const vs = vent?.tMs ?? 0;
    expect(teksFaseImpuls(s, (ektopik?.tMs ?? 0) + 5)).toBe(
      'Fokus ektopik ventrikel menembak (QRS lebar)',
    );
    expect(teksFaseImpuls(s, vs + 450)).toBe(
      'Repolarisasi dari fokus ektopik',
    );
  });

  it('AVRT: jendela retro → teks loop AVRT', () => {
    const s = jadwal('svt');
    const retro = s.events.find((e) => e.kind === 'RETRO_ATRIA');
    expect(retro).toBeDefined();
    expect(teksFaseImpuls(s, (retro?.tMs ?? 0) - 5)).toBe(
      'Loop AVRT: impuls naik lewat Kent ke atrium',
    );
  });
});

describe('kedipTerblokir (T-422)', () => {
  it('nyala saat sin(t*18) > -0,3; mati saat <= -0,3', () => {
    expect(kedipTerblokir(0)).toBe(true);
    expect(kedipTerblokir(100)).toBe(true);
    expect(kedipTerblokir(192)).toBe(false);
    expect(kedipTerblokir(500)).toBe(true);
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

  it('belah cabang (t=152 ms): bola kedua di bb_l (swap T-422 — fase His sudah di jendela avExit–his)', () => {
    const p = posisiImpulsKedua(jadwal('normal'), 152);
    expect(p).not.toBeNull();
    expect(p?.jalurId).toBe('bb_l');
  });

  it('belah cabang (t=155 ms): bola kedua di bb_l', () => {
    const p = posisiImpulsKedua(jadwal('normal'), 155);
    expect(p).not.toBeNull();
    expect(p?.jalurId).toBe('bb_l');
  });

  it('tahan ujung cabang (t=200 ms, hold VENT_START+50): bola kedua di bb_l', () => {
    const p = posisiImpulsKedua(jadwal('normal'), 200);
    expect(p).not.toBeNull();
    expect(p?.jalurId).toBe('bb_l');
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

describe('bola impuls besar + jejak (T-428)', () => {
  it('jari bola/halo = 2× mockup (0,062/0,115) — samakan tampak + BESAR', () => {
    // Kamera mockup identik app (fov 40, z 7,6); panggung 470 vs 320 px
    // → samakan tampak butuh ×1,47; Alvin minta BESAR → ×2.
    expect(JARI_BOLA_IMPULS).toBe(0.124);
    expect(JARI_BOLA_IMPULS).toBe(0.062 * 2);
    expect(JARI_BOLA_IMPULS_DALAM).toBe(0.1);
    expect(JARI_BOLA_IMPULS_DALAM).toBe(0.05 * 2);
    expect(JARI_HALO_IMPULS).toBe(0.23);
    expect(JARI_HALO_IMPULS).toBe(0.115 * 2);
    expect(JARI_BOLA_IMPULS).toBeGreaterThan(0.062 * 1.47);
  });

  it('jejak: 6 hantu, jari + alfa mengecil ke belakang', () => {
    expect(JEJAK_IMPULS).toHaveLength(6);
    for (let i = 1; i < JEJAK_IMPULS.length; i++) {
      expect(JEJAK_IMPULS[i].jari).toBeLessThan(JEJAK_IMPULS[i - 1].jari);
      expect(JEJAK_IMPULS[i].alfa).toBeLessThan(JEJAK_IMPULS[i - 1].alfa);
    }
    expect(JEJAK_IMPULS[0].alfa).toBeLessThanOrEqual(0.5);
    expect(JEJAK_IMPULS[0].jari).toBeLessThan(JARI_BOLA_IMPULS);
  });

  it('jejakPerbarui: null → kosong; jalur sama → unshift + cap 7', () => {
    const s = jadwal('normal');
    const p30 = posisiImpuls(s, 30);
    expect(p30).not.toBeNull();
    expect(jejakPerbarui([], null)).toEqual([]);
    let jejak = jejakPerbarui([], p30);
    expect(jejak).toEqual([p30]);
    // 8 pembaruan jalur sama → antrean mentok 7 (6 hantu + posisi kini).
    for (let t = 31; t <= 38; t++) {
      const p = posisiImpuls(s, t);
      if (p) jejak = jejakPerbarui(jejak, p);
    }
    expect(jejak.length).toBe(7);
    expect(jejak[0].jalurId).toBe('internodal');
    // Bola hilang (antar detak) → jejak kosong.
    expect(jejakPerbarui(jejak, null)).toEqual([]);
  });

  it('jejakPerbarui: ganti jalur → reset (tanpa garis lurus Kent/retro)', () => {
    const s = jadwal('normal');
    const pInternodal = posisiImpuls(s, 30);
    const pHis = posisiImpuls(s, 145);
    expect(pInternodal?.jalurId).toBe('internodal');
    expect(pHis?.jalurId).toBe('bundle_his');
    const jejak = jejakPerbarui([pInternodal!], pHis);
    expect(jejak).toEqual([pHis]);
  });
});
