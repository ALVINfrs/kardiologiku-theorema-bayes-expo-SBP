// Strip EKG nyata dari sintesisEkg (T-402): jendela berhalaman, playhead
// menyapu kiri→kanan dalam halaman; reduceMotion ⇒ jendela awal + diam.
// Skala DESIGN §10: 1 mV = 35dp; 25 mm/s ⇒ 25 × 3,5 = 87,5 dp/detik.
// T-413: kertas EKG beneran — lembar surface + kisi kecil 3,5dp & tebal
// 17,5dp dua arah + pulsa kalibrasi 1 mV + label skala.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useDerivedValue, useSharedValue } from 'react-native-reanimated';
import { Canvas, Line, Path, Skia } from '@shopify/react-native-skia';
import { sintesisEkg } from '../../sim/ekgSynth';
import { penandaDetak, waktuDariX } from '../../sim/ekgInteraktif';
import { buatJalurKalibrasi, buatJalurKisi } from '../../sim/kisiEkg';
import type { BeatSchedule } from '../../sim/beatSchedule';
import { SIMULASI_KETUK_STRIP, SIMULASI_SKALA } from '../../content/strings';
import { useTema } from '../useTema';
import { warnaSimulasi } from '../theme';
import { useReduceMotion } from '../useReduceMotion';

// T-424: penandaDetak tinggal di src/sim/ekgInteraktif (logika murni);
// di-re-export agar impor lama tetap jalan.
export { penandaDetak } from '../../sim/ekgInteraktif';

const DP_PER_MV = 35;
const DP_PER_DETIK = 87.5;
const FREKUENSI_CUPLIK_HZ = 250;
const INTERVAL_TICK_MS = 32;
/** Jarak garis kaliper dari playhead (200 ms × 87,5 dp/detik). */
const JARAK_KALIPER_DP = 17.5;

/** Toggle penanda gelombang pada strip (T-406): pr = garis P+QRS, qt = garis QRS+T. */
export interface LabelStrip {
  p: boolean;
  qrs: boolean;
  t: boolean;
  pr: boolean;
  qt: boolean;
}

export const LABEL_MATI: LabelStrip = { p: false, qrs: false, t: false, pr: false, qt: false };

/**
 * Waktu penanda detak saat ini — lihat src/sim/ekgInteraktif.ts
 * (dipindah ke sana T-424; di sini hanya re-export di atas).
 */

function bulatkan1(n: number): number {
  return Math.round(n * 10) / 10;
}

function buatSvgPath(
  schedule: BeatSchedule,
  awalDetik: number,
  jendelaDetik: number,
  lebar: number,
  tinggi: number,
  // B24: durasi loop (detik) — sampel dibungkus modulo durasi jadwal
  // supaya strip berulang; tanpa ini sampel melewati akhir jadwal ⇒
  // sintesis mengembalikan datar (0). 0 = tanpa loop (jadwal tak berdurasi).
  durasiDetik = 0,
): string {
  const jumlah = Math.round(jendelaDetik * FREKUENSI_CUPLIK_HZ) + 1;
  const tengah = tinggi / 2;
  const titik: string[] = [];
  for (let i = 0; i < jumlah; i++) {
    const fraksi = jumlah === 1 ? 0 : i / (jumlah - 1);
    const tMentah = awalDetik + fraksi * jendelaDetik;
    const tDetik = durasiDetik > 0 ? tMentah % durasiDetik : tMentah;
    const nilai = sintesisEkg(schedule, tDetik * 1000);
    const x = bulatkan1(fraksi * lebar);
    const y = bulatkan1(Math.min(Math.max(tengah - nilai * DP_PER_MV, 0), tinggi));
    titik.push(`${x},${y}`);
  }
  return `M ${titik.join(' L ')}`;
}

export function EkgStrip({
  schedule,
  getTime,
  lebar = 320,
  tinggi = 140,
  testID,
  label = LABEL_MATI,
  caliper = false,
  // T-424: ketuk strip → lompat ke titik itu (pemutar yang menangani
  // jeda + kartu info); sorot = marker gelombang yang disorot emas.
  onKetuk,
  sorot = null,
}: {
  schedule: BeatSchedule;
  getTime: () => number;
  lebar?: number;
  tinggi?: number;
  testID?: string;
  label?: LabelStrip;
  caliper?: boolean;
  onKetuk?: (tMs: number) => void;
  sorot?: 'P' | 'QRS' | 'T' | null;
}) {
  const warna = useTema();
  const reduceMotion = useReduceMotion();
  const jendelaDetik = lebar / DP_PER_DETIK;
  // B24: strip berulang (loop) — jadwal berhingga (widget/kuis: 10 dtk);
  // waktu dibungkus modulo durasi jadwal supaya gelombang terus berulang,
  // bukan datar sesudah jadwal habis. Dipakai jendela, playhead, penanda,
  // dan tiap sampel path (halaman terakhir melewati akhir jadwal).
  const durasiDetik = schedule.durasiMs > 0 ? schedule.durasiMs / 1000 : 0;
  const waktuLoop = (tDetik: number): number =>
    durasiDetik > 0 ? tDetik % durasiDetik : tDetik;

  const getTimeRef = useRef(getTime);
  useEffect(() => {
    getTimeRef.current = getTime;
  });

  const awalJendela = (tDetik: number): number =>
    reduceMotion ? 0 : Math.floor(tDetik / jendelaDetik) * jendelaDetik;
  const posisiPlayhead = (tDetik: number): number =>
    Math.min(Math.max(((tDetik - awalJendela(tDetik)) / jendelaDetik) * lebar, 0), lebar);

  const playheadX = useSharedValue(posisiPlayhead(waktuLoop(getTime())));
  const p1 = useDerivedValue(() => ({ x: playheadX.value, y: 0 }));
  const p2 = useDerivedValue(() => ({ x: playheadX.value, y: tinggi }));

  const [, setDetik] = useState(0);
  useEffect(() => {
    if (reduceMotion) return;
    const id = setInterval(() => {
      const t = getTimeRef.current();
      playheadX.value = posisiPlayhead(waktuLoop(t));
      setDetik(t);
    }, INTERVAL_TICK_MS);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- interval membaca getTime lewat ref
  }, [reduceMotion]);

  // Path dihitung saat render dari getTime() — jendela berhalaman, jadi
  // render ulang dengan getTime di halaman lain ⇒ path berbeda.
  // B24: waktu di-loop dulu (lihat waktuLoop di atas).
  const tKini = waktuLoop(getTime());
  const awal = awalJendela(tKini);
  const path = Skia.Path.MakeFromSVGString(
    buatSvgPath(schedule, awal, jendelaDetik, lebar, tinggi, durasiDetik),
  );
  // Kisi + kalibrasi dihitung sekali per ukuran (DESIGN §10: kisi di-cache,
  // bukan per frame) — jejak saja yang dihitung ulang tiap tick.
  const kisi = useMemo(() => buatJalurKisi(lebar, tinggi), [lebar, tinggi]);
  const jalurKalibrasi = useMemo(() => buatJalurKalibrasi(tinggi), [tinggi]);
  const pathKisiKecil = useMemo(() => Skia.Path.MakeFromSVGString(kisi.kecil), [kisi]);
  const pathKisiTebal = useMemo(() => Skia.Path.MakeFromSVGString(kisi.tebal), [kisi]);
  const pathKalibrasi = useMemo(
    () => Skia.Path.MakeFromSVGString(jalurKalibrasi),
    [jalurKalibrasi],
  );
  if (!path || !pathKisiKecil || !pathKisiTebal || !pathKalibrasi) return null;

  // Penanda gelombang (T-406): garis vertikal di P/QRS/T detak saat ini.
  // x hanya bila di dalam jendela (0..lebar); di luar ⇒ tidak digambar.
  // T-424: P dilewati bila penanda.p null (detak ektopik tanpa ATRIA_START);
  // garis yang disorot (sorot) tampil emas tebal 2.
  const penanda = penandaDetak(schedule, tKini * 1000);
  const xDari = (tMs: number): number | null => {
    const x = (tMs / 1000 - awal) * DP_PER_DETIK;
    return x >= 0 && x <= lebar ? x : null;
  };
  const garisPenanda: { x: number; kunci: string; sorot: boolean }[] = [];
  if (penanda) {
    const mauP = label.p || label.pr;
    const mauQrs = label.qrs || label.pr || label.qt;
    const mauT = label.t || label.qt;
    if (mauP && penanda.p !== null) {
      const x = xDari(penanda.p);
      if (x !== null) garisPenanda.push({ x, kunci: 'penanda-p', sorot: sorot === 'P' });
    }
    if (mauQrs) {
      const x = xDari(penanda.qrs);
      if (x !== null) garisPenanda.push({ x, kunci: 'penanda-qrs', sorot: sorot === 'QRS' });
    }
    if (mauT && penanda.t !== null) {
      const x = xDari(penanda.t);
      if (x !== null) garisPenanda.push({ x, kunci: 'penanda-t', sorot: sorot === 'T' });
    }
  }
  // Kaliper (T-406): garis di playhead + 200 ms setelahnya.
  const garisKaliper: number[] = [];
  if (caliper) {
    const x0 = posisiPlayhead(tKini);
    garisKaliper.push(x0);
    if (x0 + JARAK_KALIPER_DP <= lebar) garisKaliper.push(x0 + JARAK_KALIPER_DP);
  }

  // T-424: kertas dibungkus Pressable hanya bila onKetuk ada — tanpa
  // onKetuk, struktur lama utuh (pemakaian lain tidak berubah).
  const kertas = (
    <View
      testID={`${testID ?? 'ekg-strip'}-kertas`}
      style={{ width: lebar, height: tinggi, backgroundColor: warna.surface }}
    >
      <Canvas style={{ width: lebar, height: tinggi }} testID={testID ?? 'ekg-strip'}>
          <Path
            testID="kisi-kecil"
            path={pathKisiKecil}
            color={warna.gridSmall}
            strokeWidth={1}
            style="stroke"
          />
          <Path
            testID="kisi-tebal"
            path={pathKisiTebal}
            color={warna.gridBold}
            strokeWidth={1}
            style="stroke"
          />
          <Path path={path} color={warna.trace} strokeWidth={2} style="stroke" />
          <Path
            testID="kalibrasi-1mv"
            path={pathKalibrasi}
            color={warna.inkMuted}
            strokeWidth={1.5}
            style="stroke"
          />
          {/* Playhead: Line Skia tidak menerima testID (tipenya), jadi di
              Jest ia ikut terhitung sebagai 'skia-line' — 1 garis,
              ditambah penanda/kaliper bila aktif. Posisinya dari
              shared value (lihat p1/p2). */}
          <Line p1={p1} p2={p2} color={warna.trace} strokeWidth={1} />
          {garisPenanda.map((g) => (
            <Line
              key={g.kunci}
              p1={{ x: g.x, y: 0 }}
              p2={{ x: g.x, y: tinggi }}
              color={g.sorot ? warnaSimulasi.impulse : warna.trace}
              strokeWidth={g.sorot ? 2 : 1}
            />
          ))}
          {garisKaliper.map((x, i) => (
            <Line
              key={`kaliper-${i}`}
              p1={{ x, y: 0 }}
              p2={{ x, y: tinggi }}
              color={warna.trace}
              strokeWidth={1}
            />
          ))}
        </Canvas>
        <Text
          style={{ position: 'absolute', left: 10, top: tinggi / 2 + 12 }}
          className="font-mono text-[9px] leading-[12px] text-ink-muted"
        >
          1 mV
        </Text>
      </View>
    );
  return (
    <View>
      {/* Lembar kertas EKG (T-413): surface putih di atas layar paper —
          seperti kanvas mockup di atas halaman rose. */}
      {onKetuk ? (
        <Pressable
          testID={`${testID ?? 'ekg-strip'}-ketuk`}
          accessibilityLabel={SIMULASI_KETUK_STRIP}
          accessibilityRole="button"
          onPress={(e) =>
            onKetuk(waktuDariX(e.nativeEvent.locationX, lebar, awal, jendelaDetik))
          }
        >
          {kertas}
        </Pressable>
      ) : (
        kertas
      )}
      <Text
        testID="ekg-skala"
        className="mt-1 text-center font-mono text-[11px] leading-[16px] text-ink-muted"
      >
        {SIMULASI_SKALA}
      </Text>
    </View>
  );
}
