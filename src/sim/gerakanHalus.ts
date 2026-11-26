// T-427: gerakan halus — murni (putar/geser + kilau impuls).
// Paritas mockup (index.html): ketuk = gerak < 12 px + < 500 ms;
// kilau bilik/pembuluh merapat ke target ×0,35 per frame (bukan
// nyala/mati biner); seret mockup langsung 0,01 rad/px tanpa zona mati.

// Ketuk vs seret (mockup: handleTap bila gerak < 12 px). Dipakai
// onMoveShouldSetPanResponder — ketuk tidak boleh dicuri responder.
export const AMBANG_KETUK_PX = 12;

// Kilau (mockup: p.glow += (target - p.glow) * 0.35).
export const FAKTOR_KILAU = 0.35;

// Putar halus: kekakuan lerp eksponensial (konstanta waktu ~55 ms —
// responsif tapi tidak kaku) + inersia saat lepas (gesekan 0,92/frame).
export const KEKAKUAN_PUTAR_PER_DETIK = 18;
export const GESEKAN_INERSIA_PER_FRAME = 0.92;
export const AMBANG_KECEPATAN_RAD_PER_MS = 0.0001;

// Merapat satu langkah ke target (faktor 0..1).
export function mendekat(nilai: number, target: number, faktor: number): number {
  return nilai + (target - nilai) * faktor;
}

// Lerp eksponensial bebas laju frame: hasil 1×16 ms ≈ 2×8 ms.
export function halusLangkah(
  halus: number,
  target: number,
  dtMs: number,
  kekakuanPerDetik: number,
): number {
  const faktor = 1 - Math.exp(-(dtMs / 1000) * kekakuanPerDetik);
  return mendekat(halus, target, faktor);
}

// Apakah gerak ini sudah seretan (bukan ketuk)? Cubit selalu seretan.
export function mulaSeret(dx: number, dy: number, jumlahSentuhan: number): boolean {
  return (
    jumlahSentuhan === 2 ||
    Math.abs(dx) > AMBANG_KETUK_PX ||
    Math.abs(dy) > AMBANG_KETUK_PX
  );
}

// Inersia satu frame: target meluncur mengikuti kecepatan sisa, diredam
// gesekan, dijepit batas. Mentok di batas ⇒ kecepatan ke arah itu habis.
export function inersiaLangkah(
  target: number,
  kecRadPerMs: number,
  dtMs: number,
  batas: number,
): { target: number; kec: number } {
  const gesekan = Math.pow(GESEKAN_INERSIA_PER_FRAME, dtMs / 16.7);
  const kecBaru = kecRadPerMs * gesekan;
  if (Math.abs(kecBaru) < AMBANG_KECEPATAN_RAD_PER_MS) return { target, kec: 0 };
  const tanpaJepit = target + kecBaru * dtMs;
  const baru = Math.max(-batas, Math.min(batas, tanpaJepit));
  return { target: baru, kec: baru === tanpaJepit ? kecBaru : 0 };
}
