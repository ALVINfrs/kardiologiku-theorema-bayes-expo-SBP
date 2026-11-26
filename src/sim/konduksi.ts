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
// T-422: kedip bola AV detak terblokir ala mockup
// (impBall.visible = sin(simTime*18) > -0.3; simTime dalam detik).
export function kedipTerblokir(tMs: number): boolean {
  return Math.sin((tMs / 1000) * 18) > -0.3;
}

// T-422: teks fase DESKRIPTIF ala mockup phaseTxt (bukan label pendek
// per jalurId) — mengikuti fase BOLA, bukan glow. Dipakai readout
// "Fase impuls" PemutarSimulasi. 'Nodus SA menembak' tak punya jendela
// sendiri di app (SA hold tak diimplementasikan — (d) audit T-422);
// tembakan SA disampaikan nodus menyala (1,55) + bola muncul di SA.
export function teksFaseImpuls(schedule: BeatSchedule, tMs: number): string {
  // AF: bola di AV bila detak ventrikel jalan, else atrium bergetar.
  if (schedule.iramaId === 'fibrilasi_atrium') {
    return jendelaVentrikel(schedule, tMs)
      ? 'AV meneruskan tak beraturan → ventrikel'
      : 'Atrium bergetar (banyak wavelet)';
  }
  // Flutter: bola di AV bila detak ventrikel jalan, else sirkuit.
  if (schedule.iramaId === 'atrial_flutter') {
    return jendelaVentrikel(schedule, tMs)
      ? 'Ventrikel (konduksi 2:1)'
      : 'Sirkuit flutter berputar di atrium (300/menit)';
  }
  const detak = kelompokDetak(schedule);
  let kini: DetakJadwal | undefined;
  for (let i = 0; i < detak.length; i++) {
    const d = detak[i];
    const berikutMs = detak[i + 1]?.awal.tMs ?? schedule.durasiMs;
    if (tMs >= d.awal.tMs && tMs < berikutMs) {
      kini = d;
      break;
    }
  }
  if (!kini) return '—';
  const avEnter = waktuDetak(kini, 'AV_ENTER');
  const avExit = waktuDetak(kini, 'AV_EXIT');
  const ventStart = waktuDetak(kini, 'VENT_START');
  const ventEnd = waktuDetak(kini, 'VENT_END');
  const blocked = waktuDetak(kini, 'BLOCKED');
  const accessoryStart = waktuDetak(kini, 'ACCESSORY_START');
  const accessoryEnd = waktuDetak(kini, 'ACCESSORY_END');
  const retro = waktuDetak(kini, 'RETRO_ATRIA');
  // Detak ektopik (PVC/VT): fokus menembak lalu repolarisasi dari fokus.
  if (kini.awal.kind === 'ECTOPIC_FIRE') {
    if (ventStart !== undefined && tMs < ventStart + 400) {
      return 'Fokus ektopik ventrikel menembak (QRS lebar)';
    }
    return 'Repolarisasi dari fokus ektopik';
  }
  // WPW: jendela aksesori → teks Kent (pre-eksitasi = cerita WPW).
  if (
    schedule.iramaId === 'wpw' &&
    accessoryStart !== undefined &&
    accessoryEnd !== undefined &&
    tMs >= accessoryStart &&
    tMs <= accessoryEnd
  ) {
    return 'AV tertahan — Kent sudah sampai duluan';
  }
  // AVRT: jendela retro → teks loop; sesudahnya atrium teraktivasi lagi.
  if (retro !== undefined && ventEnd !== undefined && tMs > ventEnd && tMs <= retro) {
    return 'Loop AVRT: impuls naik lewat Kent ke atrium';
  }
  if (retro !== undefined && tMs > retro) {
    return 'Atrium terdepolarisasi (gelombang P)';
  }
  // Detak terblokir: dari AV_ENTER sampai detak berikut → TERBLOKIR.
  if (blocked !== undefined && avEnter !== undefined && tMs >= avEnter) {
    return 'Impuls TERBLOKIR di nodus AV — tanpa QRS';
  }
  if (avEnter !== undefined && tMs < avEnter) {
    return blocked !== undefined
      ? 'Atrium (gelombang P)'
      : 'Atrium terdepolarisasi (gelombang P)';
  }
  if (avExit !== undefined && tMs < avExit) {
    return 'Nodus AV menahan impuls (interval PR)';
  }
  if (ventStart !== undefined && tMs <= ventStart + 50) {
    return 'Berkas His → cabang berkas → Purkinje';
  }
  if (ventEnd !== undefined && tMs <= ventEnd) {
    return 'Ventrikel terdepolarisasi (QRS)';
  }
  return 'Repolarisasi ventrikel (gelombang T)';
}

// T-422: gV ala mockup — detak ventrikel sedang jalan (jendela
// VENT_START–VENT_END detak kini). Dipakai teks + bola AF/flutter.
function jendelaVentrikel(schedule: BeatSchedule, tMs: number): boolean {
  const detak = kelompokDetak(schedule);
  for (let i = 0; i < detak.length; i++) {
    const d = detak[i];
    const berikutMs = detak[i + 1]?.awal.tMs ?? schedule.durasiMs;
    if (tMs < d.awal.tMs || tMs >= berikutMs) continue;
    const ventStart = waktuDetak(d, 'VENT_START');
    const ventEnd = waktuDetak(d, 'VENT_END');
    return (
      ventStart !== undefined &&
      ventEnd !== undefined &&
      tMs >= ventStart &&
      tMs <= ventEnd
    );
  }
  return false;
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

// Fibrilasi: titik acak ber-seed di atrium (E.3).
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

function posisiDalamDetak(
  d: DetakJadwal,
  tMs: number,
  berikutMs: number,
): PosisiImpuls | null {
  // Detak ektopik (PVC/VT): impuls muncul di fokus, tanpa aktivasi atrium.
  // T-422 (mockup): bola di fokus selama s < sR+0,15 → tMs < VENT_START+150.
  if (d.awal.kind === 'ECTOPIC_FIRE') {
    const ventStart = waktuDetak(d, 'VENT_START');
    const ventEnd = waktuDetak(d, 'VENT_END');
    const batas = ventStart !== undefined ? ventStart + 150 : ventEnd;
    if (batas !== undefined && tMs < batas) {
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
      // T-422: bola AV berkedip ala mockup (sin(t*18) > -0,3).
      return kedipTerblokir(tMs) ? posisi(NODE_AV, 'internodal') : null;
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
  // His → VENT_START: impuls terbelah ke bb; penanda mengikuti bb_r
  // (mockup: bola UTAMA BbR — swap T-422; fase His u<0,4 mockup sudah
  // tercakup jendela avExit–his di atas).
  if (his !== undefined && ventStart !== undefined && tMs <= ventStart) {
    return posisi(
      sepanjang(jalur('bb_r'), (tMs - his) / (ventStart - his)),
      'bb_r',
    );
  }
  // T-428: bola menahan di ujung cabang sampai VENT_END (dulu
  // VENT_START+50) — paritas fase mockup: mockup menyembunyikan bola
  // 50 ms SETELAH puncak R (0,35 vs 0,30); puncak R app ≈ VENT_START +
  // QRS/2, jadi VENT_END ≈ 45 ms setelah puncak R. Teks fase selama
  // tahan ini sudah benar ('Ventrikel terdepolarisasi (QRS)').
  const batasTahan =
    ventEnd ?? (ventStart !== undefined ? ventStart + 50 : undefined);
  if (
    ventStart !== undefined &&
    batasTahan !== undefined &&
    tMs > ventStart &&
    tMs <= batasTahan
  ) {
    const bbR = jalur('bb_r');
    return posisi(bbR[bbR.length - 1], 'bb_r');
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

// T-428: bola impuls BESAR + jelas (keluhan Alvin 12:39 WIB — "kekecilan").
// Kamera mockup identik dengan app (fov 40, CAM_HOME z 7,6) — yang beda
// hanya lebar panggung (mockup 470 px vs app 320 px) → samakan ukuran
// TAMPAK butuh ×1,47; Alvin minta BESAR dan jelas terlihat → ×2.
// Bola: diameter 0,248 unit ≈ 14 px di panggung 320 px (≈4,5% lebar).
export const JARI_BOLA_IMPULS = 0.124; // bola emas overlay (dulu 0,062)
export const JARI_BOLA_IMPULS_DALAM = 0.1; // bola dalam condGroup (dulu 0,05)
export const JARI_HALO_IMPULS = 0.23; // halo (dulu 0,115)

// T-428: jejak bola — hantu emas yang mengikuti bola utama, memudar.
// Antrean posisi (terbaru dulu), maks 7 = 6 hantu + posisi kini; hantu
// ke-i memakai posisi i+1 frame lalu. Reset tiap ganti jalur (Kent,
// retro, cabang) supaya jejak tak menarik garis lurus saat bola
// "melompat" antar jalur.
export const JEJAK_IMPULS: { jari: number; alfa: number }[] = [
  { jari: 0.1, alfa: 0.5 },
  { jari: 0.085, alfa: 0.4 },
  { jari: 0.07, alfa: 0.3 },
  { jari: 0.055, alfa: 0.22 },
  { jari: 0.04, alfa: 0.14 },
  { jari: 0.03, alfa: 0.08 },
];

export function jejakPerbarui(
  jejak: PosisiImpuls[],
  posisi: PosisiImpuls | null,
): PosisiImpuls[] {
  if (posisi === null) return [];
  if (jejak.length === 0 || jejak[0].jalurId !== posisi.jalurId) return [posisi];
  return [posisi, ...jejak].slice(0, JEJAK_IMPULS.length + 1);
}

export function posisiImpuls(schedule: BeatSchedule, tMs: number): PosisiImpuls | null {
  // T-422 (mockup): AF/flutter — bola di AV bila detak ventrikel jalan
  // (gV>0); flutter else di loop; AF else hilang (fibrilasi divisualkan
  // lewat dot wavelet posisiWaveletAf, bukan bola).
  if (schedule.iramaId === 'atrial_flutter') {
    if (jendelaVentrikel(schedule, tMs)) return posisi(NODE_AV, 'internodal');
    return posisiFlutter(schedule, tMs);
  }
  if (schedule.iramaId === 'fibrilasi_atrium') {
    if (jendelaVentrikel(schedule, tMs)) return posisi(NODE_AV, 'internodal');
    return null;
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
// (paralel internodal), bb_l saat belah cabang (paralel bb_r — swap
// T-422: mockup bola KEDUA BbL). Di fase lain (tahan AV, His tunggal,
// detak khusus) hanya satu bola → null. Urutan fase mengikuti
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
    // His → VENT_START: belah cabang — bola kedua BbL, SELURUH jendela
    // (fase His u<0,4 mockup sudah di jendela avExit–his).
    if (his !== undefined && ventStart !== undefined && tMs <= ventStart) {
      return posisi(sepanjang(jalur('bb_l'), (tMs - his) / (ventStart - his)), 'bb_l');
    }
    // T-428: hold di ujung cabang sampai VENT_END (seperti bola utama).
    const batasTahanKedua =
      ventEnd ?? (ventStart !== undefined ? ventStart + 50 : undefined);
    if (
      ventStart !== undefined &&
      batasTahanKedua !== undefined &&
      tMs > ventStart &&
      tMs <= batasTahanKedua
    ) {
      const bbL = jalur('bb_l');
      return posisi(bbL[bbL.length - 1], 'bb_l');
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
