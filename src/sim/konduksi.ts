// KonduksiModel: posisi impuls pada satu waktu (PRD §12.2, Lampiran E.3/E.5).
// Satu penanda; bila impuls terbelah (Purkinje, Kent) penanda mengikuti
// jalur utama (bb_l / cabang Purkinje pertama / Kent). Di luar detak → null.
import { mulberry32 } from '../lib/rng';
import type { BeatEvent, BeatKind, BeatSchedule } from './beatSchedule';
import {
  BAGIAN,
  FOKUS_EKTOPIK,
  JALUR,
  NODE_AV,
  NODE_SA,
  titikLoopFlutter,
} from './heartGeometry';
import type { BagianJantung, JalurId, Titik3 } from './heartGeometry';

export interface PosisiImpuls {
  x: number;
  y: number;
  z: number;
  jalurId: string; // id JALUR, atau 'loop_flutter' / 'loop_af' / 'fokus_ektopik'
}

// T-414: offset y grup panggung 3D (HeartView3D: grup putar di y +0.3;
// koordinat E.3 berpusat di y 0.30 — lihat posisiDunia).
export const POSISI_Y_GRUP = 0.3;

// T-414: titik jalur (frame E.3, berpusat di y 0.30) → titik dunia di
// panggung: rotasi Euler 'XYZ' three.js (R = Rx · Ry, z = 0) + translate
// (0, POSISI_Y_GRUP, 0). Dipakai lookAt ikutiImpuls — jalur kini berada
// DI DALAM grup putar, jadi posisinya ikut rotasi + offset grup.
export function posisiDunia(
  p: Titik3,
  putaranX: number,
  putaranY: number,
): Titik3 {
  const c1 = Math.cos(putaranX);
  const s1 = Math.sin(putaranX);
  const c2 = Math.cos(putaranY);
  const s2 = Math.sin(putaranY);
  const [x, y, z] = p;
  return [
    c2 * x + s2 * z,
    c1 * y + s1 * s2 * x - s1 * c2 * z + POSISI_Y_GRUP,
    s1 * y - c1 * s2 * x + c1 * c2 * z,
  ];
}

// T-420: detak kini — awal detak (ATRIA_START) + RR-nya (ke ATRIA_START
// berikutnya; detak ektopik PVC tanpa ATRIA_START dilewati). Dipakai
// ikuti-impuls: berakhir setelah satu detak RR penuh.
export function detakKini(schedule: BeatSchedule, tMs: number): { mulaiMs: number; rrMs: number } {
  const awal = schedule.events
    .filter((e) => e.kind === 'ATRIA_START')
    .map((e) => e.tMs)
    .sort((a, b) => a - b);
  if (awal.length === 0) return { mulaiMs: 0, rrMs: 800 };
  let idx = 0;
  for (let i = 0; i < awal.length; i++) {
    if (awal[i] <= tMs) idx = i;
    else break;
  }
  const mulaiMs = awal[idx] ?? 0;
  const berikutnya = awal[idx + 1];
  const rrMs =
    berikutnya !== undefined
      ? berikutnya - mulaiMs
      : idx > 0
        ? mulaiMs - (awal[idx - 1] ?? mulaiMs)
        : 800;
  return { mulaiMs, rrMs };
}

// Bilik menyala mengikuti jendela event (dipakai HeartView 2D + 3D):
// atrium ATRIA_START..AV_EXIT (atau BLOCKED pada detak terblokir),
// ventrikel VENT_START..VENT_END.
// T-411: fase impuls untuk readout — dari jalurId posisiImpuls.
// null = di luar detak (impuls tidak terlihat).
export function faseDariJalur(jalurId: string | null): string {
  switch (jalurId) {
    case 'internodal':
      return 'Nodus SA';
    case 'bundle_his':
      return 'Berkas His';
    case 'bb_l':
    case 'bb_r':
      return 'Cabang berkas';
    case 'purkinje_l':
    case 'purkinje_r':
      return 'Serabut Purkinje';
    case 'accessory_kent':
      return 'Jalur Kent';
    case 'loop_avrt':
      return 'Sirkuit AVRT';
    case 'loop_af':
      return 'Fibrilasi atrium';
    case 'loop_flutter':
      return 'Sirkuit flutter';
    case 'fokus_ektopik':
      return 'Fokus ektopik';
    default:
      return '—';
  }
}

export function bagianAktif(
  schedule: BeatSchedule,
  tMs: number,
): { atrium: boolean; ventrikel: boolean } {
  let atriaStart: number | undefined;
  let ventStart: number | undefined;
  for (const e of schedule.events) {
    if (e.tMs > tMs) continue;
    if (e.kind === 'ATRIA_START' && (atriaStart === undefined || e.tMs > atriaStart)) {
      atriaStart = e.tMs;
    }
    if (e.kind === 'VENT_START' && (ventStart === undefined || e.tMs > ventStart)) {
      ventStart = e.tMs;
    }
  }
  // Batas = event penutup pertama SETELAH awal (bisa di masa depan dari tMs).
  let batasAtrium: number | undefined;
  if (atriaStart !== undefined) {
    for (const e of schedule.events) {
      if (
        (e.kind === 'AV_EXIT' || e.kind === 'BLOCKED') &&
        e.tMs > atriaStart &&
        (batasAtrium === undefined || e.tMs < batasAtrium)
      ) {
        batasAtrium = e.tMs;
      }
    }
    batasAtrium ??= atriaStart + 140;
  }
  let ventEnd: number | undefined;
  if (ventStart !== undefined) {
    for (const e of schedule.events) {
      if (e.kind === 'VENT_END' && e.tMs > ventStart && (ventEnd === undefined || e.tMs < ventEnd)) {
        ventEnd = e.tMs;
      }
    }
  }
  return {
    atrium:
      atriaStart !== undefined &&
      batasAtrium !== undefined &&
      tMs >= atriaStart &&
      tMs <= batasAtrium,
    ventrikel:
      ventStart !== undefined &&
      ventEnd !== undefined &&
      tMs >= ventStart &&
      tMs <= ventEnd,
  };
}

function posisi(p: Titik3, jalurId: string): PosisiImpuls {
  return { x: p[0], y: p[1], z: p[2], jalurId };
}

// Jendela mode khusus (T-407, dipakai HeartView 3D + 2D). Pola yang sama
// seperti bagianAktif: cari awal TERAKHIR ≤ tMs, lalu batas pertamanya.
// Delta WPW: dari ACCESSORY_START sampai VENT_START detak itu.
export function jendelaDelta(schedule: BeatSchedule, tMs: number): boolean {
  let mulai: number | undefined;
  for (const e of schedule.events) {
    if (e.kind === 'ACCESSORY_START' && e.tMs <= tMs) mulai = e.tMs;
  }
  if (mulai === undefined) return false;
  const vent = schedule.events.find((v) => v.kind === 'VENT_START' && v.tMs >= mulai);
  return vent !== undefined && tMs <= vent.tMs;
}

// Detak terblokir: dari BLOCKED sampai ATRIA_START berikutnya.
export function jendelaTerblokir(schedule: BeatSchedule, tMs: number): boolean {
  let mulai: number | undefined;
  for (const e of schedule.events) {
    if (e.kind === 'BLOCKED' && e.tMs <= tMs) mulai = e.tMs;
  }
  if (mulai === undefined) return false;
  const atriaBerikut = schedule.events.find(
    (a) => a.kind === 'ATRIA_START' && a.tMs > mulai,
  );
  return atriaBerikut === undefined || tMs < atriaBerikut.tMs;
}

// Detak ektopik: dari ECTOPIC_FIRE sampai VENT_END pertama setelahnya.
export function jendelaEktopik(schedule: BeatSchedule, tMs: number): boolean {
  let mulai: number | undefined;
  for (const e of schedule.events) {
    if (e.kind === 'ECTOPIC_FIRE' && e.tMs <= tMs) mulai = e.tMs;
  }
  if (mulai === undefined) return false;
  const ventEnd = schedule.events.find((v) => v.kind === 'VENT_END' && v.tMs >= mulai);
  return ventEnd !== undefined && tMs <= ventEnd.tMs;
}

function lerp(a: Titik3, b: Titik3, f: number): Titik3 {
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}

// Interpolasi linear antar titik kontrol (kemajuan dibagi rata per segmen).
function sepanjang(titik: Titik3[], kemajuan: number): Titik3 {
  const k = Math.min(Math.max(kemajuan, 0), 1) * (titik.length - 1);
  const i = Math.min(Math.floor(k), titik.length - 2);
  return lerp(titik[i], titik[i + 1], k - i);
}

function jalur(id: JalurId): Titik3[] {
  const ketemu = JALUR.find((j) => j.id === id);
  if (!ketemu) throw new Error(`Jalur tidak dikenal: ${id}`);
  return ketemu.titik;
}

interface DetakJadwal {
  awal: BeatEvent;
  event: BeatEvent[];
}

// Kelompokkan event per detak (awal = SA_FIRE / ECTOPIC_FIRE). FLUTTER_WAVE
// dan FIB_WAVELET bukan bagian fase detak — ditangani mode khusus.
function kelompokDetak(schedule: BeatSchedule): DetakJadwal[] {
  const detak: DetakJadwal[] = [];
  for (const e of schedule.events) {
    if (e.kind === 'FLUTTER_WAVE' || e.kind === 'FIB_WAVELET') continue;
    if (e.kind === 'SA_FIRE' || e.kind === 'ECTOPIC_FIRE') {
      detak.push({ awal: e, event: [e] });
    } else if (detak.length > 0) {
      detak[detak.length - 1].event.push(e);
    }
  }
  return detak;
}

function waktuDetak(d: DetakJadwal, kind: BeatKind): number | undefined {
  return d.event.find((e) => e.kind === kind)?.tMs;
}

function posisiInternodal(tMs: number, saMs: number, avEnterMs: number | undefined): PosisiImpuls {
  if (avEnterMs !== undefined && avEnterMs > saMs) {
    return posisi(
      sepanjang(jalur('internodal'), (tMs - saMs) / (avEnterMs - saMs)),
      'internodal',
    );
  }
  return posisi(NODE_SA, 'internodal');
}

// Loop flutter: elips periode 0,2 s (E.3), fase dari FLUTTER_WAVE terakhir.
function posisiFlutter(schedule: BeatSchedule, tMs: number): PosisiImpuls {
  let terakhir: BeatEvent | undefined;
  for (const e of schedule.events) {
    if (e.kind === 'FLUTTER_WAVE' && e.tMs <= tMs) {
      if (terakhir === undefined || e.tMs > terakhir.tMs) terakhir = e;
    }
  }
  const tGelombang = terakhir?.tMs ?? 0;
  const fase = (2 * Math.PI * ((tMs - tGelombang) % 200)) / 200;
  return posisi(titikLoopFlutter(fase), 'loop_flutter');
}

// Fibrilasi: titik acak ber-seed di atrium (E.3), umur wavelet 0,25 dtk.
const UMUR_WAVELET_MS = 250;
function titikAcakAtrium(seed: number, tWaveMs: number): Titik3 {
  const rng = mulberry32((seed ^ Math.round(tWaveMs)) >>> 0);
  const bagian: BagianJantung = rng() < 0.5 ? 'atrium_r' : 'atrium_l';
  const { posisi: c, skala: s, rotZ: th } = BAGIAN[bagian];
  const theta = 2 * Math.PI * rng();
  const phi = Math.acos(2 * rng() - 1);
  const r = Math.cbrt(rng()) * 0.9;
  const ux = Math.sin(phi) * Math.cos(theta);
  const uy = Math.sin(phi) * Math.sin(theta);
  const uz = Math.cos(phi);
  const lx = ux * s[0] * r;
  const ly = uy * s[1] * r;
  const lz = uz * s[2] * r;
  return [
    c[0] + Math.cos(th) * lx - Math.sin(th) * ly,
    c[1] + Math.sin(th) * lx + Math.cos(th) * ly,
    c[2] + lz,
  ];
}

// Partikel wavelet AF untuk divisualkan (T-407): 3 titik ber-seed tetap
// di atrium (bukan mengikuti waktu — partikelnya sendiri yang berdenyut
// lewat useFrame; posisinya deterministik dari seed jadwal).
export function posisiWaveletAf(schedule: BeatSchedule): Titik3[] {
  return [0, 1, 2].map((k) => titikAcakAtrium(schedule.seed, k * 100));
}

function posisiAf(schedule: BeatSchedule, tMs: number): PosisiImpuls | null {
  let terakhir: BeatEvent | undefined;
  for (const e of schedule.events) {
    if (e.kind === 'FIB_WAVELET' && e.tMs <= tMs) {
      if (terakhir === undefined || e.tMs > terakhir.tMs) terakhir = e;
    }
  }
  if (!terakhir || tMs - terakhir.tMs > UMUR_WAVELET_MS) return null;
  return posisi(titikAcakAtrium(schedule.seed, terakhir.tMs), 'loop_af');
}

function posisiDalamDetak(
  d: DetakJadwal,
  tMs: number,
  berikutMs: number,
): PosisiImpuls | null {
  // Detak ektopik (PVC/VT): impuls muncul di fokus, tanpa aktivasi atrium.
  if (d.awal.kind === 'ECTOPIC_FIRE') {
    const ventEnd = waktuDetak(d, 'VENT_END');
    if (ventEnd !== undefined && tMs <= ventEnd) {
      return posisi(FOKUS_EKTOPIK, 'fokus_ektopik');
    }
    return null;
  }

  const sa = d.awal.tMs;
  const avEnter = waktuDetak(d, 'AV_ENTER');
  const avExit = waktuDetak(d, 'AV_EXIT');
  const his = waktuDetak(d, 'HIS');
  const ventStart = waktuDetak(d, 'VENT_START');
  const ventEnd = waktuDetak(d, 'VENT_END');
  const blocked = waktuDetak(d, 'BLOCKED');
  const accessoryStart = waktuDetak(d, 'ACCESSORY_START');
  const accessoryEnd = waktuDetak(d, 'ACCESSORY_END');
  const retro = waktuDetak(d, 'RETRO_ATRIA');

  // Detak terblokir: impuls berhenti di nodus AV, lalu memudar.
  if (blocked !== undefined) {
    if (avEnter !== undefined && tMs >= avEnter && tMs <= blocked) {
      return posisi(NODE_AV, 'internodal');
    }
    if (avEnter === undefined || tMs < avEnter) {
      return posisiInternodal(tMs, sa, avEnter);
    }
    return null;
  }

  // WPW: jalur Kent selama aksesori aktif (delta) — jalur khas WPW.
  if (
    accessoryStart !== undefined &&
    accessoryEnd !== undefined &&
    tMs >= accessoryStart &&
    tMs <= accessoryEnd
  ) {
    return posisi(
      sepanjang(jalur('accessory_kent'), (tMs - accessoryStart) / (accessoryEnd - accessoryStart)),
      'accessory_kent',
    );
  }

  if (avEnter !== undefined && tMs < avEnter) {
    return posisiInternodal(tMs, sa, avEnter);
  }
  if (avEnter !== undefined && avExit !== undefined && tMs < avExit) {
    return posisi(NODE_AV, 'internodal');
  }
  if (avExit !== undefined && his !== undefined && tMs < his) {
    return posisi(
      sepanjang(jalur('bundle_his'), (tMs - avExit) / (his - avExit)),
      'bundle_his',
    );
  }
  // His → VENT_START: impuls terbelah ke bb; penanda mengikuti bb_l.
  if (his !== undefined && ventStart !== undefined && tMs <= ventStart) {
    return posisi(
      sepanjang(jalur('bb_l'), (tMs - his) / (ventStart - his)),
      'bb_l',
    );
  }
  // VENT_START → VENT_END: cabang Purkinje (cabang pertama, kiri).
  if (ventStart !== undefined && ventEnd !== undefined && tMs > ventStart && tMs <= ventEnd) {
    const purk = jalur('purkinje_l');
    return posisi(
      sepanjang([purk[0], purk[1]], (tMs - ventStart) / (ventEnd - ventStart)),
      'purkinje_l',
    );
  }
  // AVRT: Kent arah balik (VENT_END → RETRO_ATRIA), lalu masuk lagi lewat AV.
  if (retro !== undefined && ventEnd !== undefined && tMs > ventEnd && tMs <= retro) {
    const kent = jalur('accessory_kent');
    return posisi(
      sepanjang([...kent].reverse(), (tMs - ventEnd) / (retro - ventEnd)),
      'accessory_kent',
    );
  }
  if (retro !== undefined && tMs > retro && tMs < berikutMs) {
    return posisi(
      sepanjang(jalur('internodal'), (tMs - retro) / (berikutMs - retro)),
      'internodal',
    );
  }
  return null;
}

export function posisiImpuls(schedule: BeatSchedule, tMs: number): PosisiImpuls | null {
  if (schedule.iramaId === 'atrial_flutter') {
    return posisiFlutter(schedule, tMs);
  }
  if (schedule.iramaId === 'fibrilasi_atrium') {
    const w = posisiAf(schedule, tMs);
    if (w) return w;
    // Di luar umur wavelet: jatuh ke fase detak (konduksi ventrikel nyata).
  }
  const detak = kelompokDetak(schedule);
  for (let i = 0; i < detak.length; i++) {
    const d = detak[i];
    const berikutMs = detak[i + 1]?.awal.tMs ?? schedule.durasiMs;
    if (tMs < d.awal.tMs || tMs >= berikutMs) continue;
    return posisiDalamDetak(d, tMs, berikutMs);
  }
  return null;
}

// T-416: bola impuls KEDUA (impBall2 mockup) — jalur sekunder yang
// berjalan BERSAMAAN dengan bola utama: bachmann saat sebar atrium
// (paralel internodal), bb_r saat belah cabang (paralel bb_l), purkinje_r
// saat Purkinje (paralel purkinje_l). Di fase lain (tahan AV, His
// tunggal, detak khusus) hanya satu bola → null. Urutan fase mengikuti
// posisiDalamDetak supaya keduanya tidak pernah berlawanan fase.
export function posisiImpulsKedua(schedule: BeatSchedule, tMs: number): PosisiImpuls | null {
  if (schedule.iramaId === 'atrial_flutter' || schedule.iramaId === 'fibrilasi_atrium') {
    return null;
  }
  const detak = kelompokDetak(schedule);
  for (let i = 0; i < detak.length; i++) {
    const d = detak[i];
    const berikutMs = detak[i + 1]?.awal.tMs ?? schedule.durasiMs;
    if (tMs < d.awal.tMs || tMs >= berikutMs) continue;
    // Detak ektopik: impuls muncul di satu fokus saja.
    if (d.awal.kind === 'ECTOPIC_FIRE') return null;
    const sa = d.awal.tMs;
    const avEnter = waktuDetak(d, 'AV_ENTER');
    const avExit = waktuDetak(d, 'AV_EXIT');
    const his = waktuDetak(d, 'HIS');
    const ventStart = waktuDetak(d, 'VENT_START');
    const ventEnd = waktuDetak(d, 'VENT_END');
    // Sebar atrium: bachmann (paralel internodal bola utama).
    if (avEnter !== undefined && tMs < avEnter) {
      return posisi(
        sepanjang(jalur('bachmann'), (tMs - sa) / (avEnter - sa)),
        'bachmann',
      );
    }
    // Tahan AV: satu bola (di nodus AV).
    if (avEnter !== undefined && avExit !== undefined && tMs < avExit) return null;
    // His tunggal: satu bola (di berkas His).
    if (avExit !== undefined && his !== undefined && tMs < his) return null;
    // His → VENT_START: belah cabang — 40% pertama His tunggal, 60%
    // sisanya bola utama bb_l + bola kedua bb_r (cermin mockup: u<0,4
    // pHis saja, lalu pBbR + pBbL).
    if (his !== undefined && ventStart !== undefined && tMs <= ventStart) {
      const u = (tMs - his) / (ventStart - his);
      if (u < 0.4) return null;
      return posisi(sepanjang(jalur('bb_r'), (u - 0.4) / 0.6), 'bb_r');
    }
    // VENT_START → VENT_END: Purkinje kanan (paralel purkinje_l).
    if (ventStart !== undefined && ventEnd !== undefined && tMs > ventStart && tMs <= ventEnd) {
      const purk = jalur('purkinje_r');
      return posisi(
        sepanjang([purk[0], purk[1]], (tMs - ventStart) / (ventEnd - ventStart)),
        'purkinje_r',
      );
    }
    return null;
  }
  return null;
}

// T-416: jendela aktif nodus (dipakai skalaNodus + nodeAktif
// HeartView3D): SA ≤150 ms setelah SA_FIRE terakhir; AV dari AV_ENTER
// terakhir s.d. AV_EXIT PERTAMA SETELAHNYA (bisa di masa depan dari tMs
// — AV_EXIT terjadi 80 ms setelah AV_ENTER, jadi jendela tidak boleh
// menunggu AV_EXIT lewat dulu; nodeAktif lama punya cacat ini sehingga
// nodus AV praktis tidak pernah menyala).
export function jendelaNodus(schedule: BeatSchedule, tMs: number): { sa: boolean; av: boolean } {
  let saTerakhir: number | undefined;
  let avMasuk: number | undefined;
  for (const e of schedule.events) {
    if (e.tMs > tMs) continue;
    if (e.kind === 'SA_FIRE' && (saTerakhir === undefined || e.tMs > saTerakhir)) {
      saTerakhir = e.tMs;
    }
    if (e.kind === 'AV_ENTER' && (avMasuk === undefined || e.tMs > avMasuk)) {
      avMasuk = e.tMs;
    }
  }
  let avKeluar: number | undefined;
  if (avMasuk !== undefined) {
    for (const e of schedule.events) {
      if (
        e.kind === 'AV_EXIT' &&
        e.tMs > avMasuk &&
        (avKeluar === undefined || e.tMs < avKeluar)
      ) {
        avKeluar = e.tMs;
      }
    }
  }
  return {
    sa: saTerakhir !== undefined && tMs - saTerakhir <= 150,
    av: avMasuk !== undefined && avKeluar !== undefined && tMs >= avMasuk && tMs <= avKeluar,
  };
}

// T-416: denyut nodus ala mockup (pNodeSA/pNodeAV scale 1,55 di jendela
// aktif, else 1+0,18*sin).
export function skalaNodus(schedule: BeatSchedule, tMs: number): { sa: number; av: number } {
  const jendela = jendelaNodus(schedule, tMs);
  const detik = tMs / 1000;
  return {
    sa: jendela.sa ? 1.55 : 1 + 0.18 * Math.sin(detik * 6),
    av: jendela.av ? 1.55 : 1 + 0.18 * Math.sin(detik * 6 + 1.5),
  };
}

// T-416: denyut halo ala mockup (impHalo scale 1+0,30*sin(simTime*10)).
export function skalaHalo(tMs: number): number {
  return 1 + 0.3 * Math.sin((tMs / 1000) * 10);
}
