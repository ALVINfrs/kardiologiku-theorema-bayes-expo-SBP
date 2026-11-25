// Strip EKG nyata dari sintesisEkg (T-402): jendela berhalaman, playhead
// menyapu kiri→kanan dalam halaman; reduceMotion ⇒ jendela awal + diam.
// Skala DESIGN §10: 1 mV = 35dp; 25 mm/s ⇒ 25 × 3,5 = 87,5 dp/detik.
import { useEffect, useRef, useState } from 'react';
import { useDerivedValue, useSharedValue } from 'react-native-reanimated';
import { Canvas, Line, Path, Skia } from '@shopify/react-native-skia';
import { sintesisEkg } from '../../sim/ekgSynth';
import type { BeatSchedule } from '../../sim/beatSchedule';
import { useTema } from '../useTema';
import { useReduceMotion } from '../useReduceMotion';

const DP_PER_MV = 35;
const DP_PER_DETIK = 87.5;
const FREKUENSI_CUPLIK_HZ = 250;
const INTERVAL_TICK_MS = 32;

function bulatkan1(n: number): number {
  return Math.round(n * 10) / 10;
}

function buatSvgPath(
  schedule: BeatSchedule,
  awalDetik: number,
  jendelaDetik: number,
  lebar: number,
  tinggi: number,
): string {
  const jumlah = Math.round(jendelaDetik * FREKUENSI_CUPLIK_HZ) + 1;
  const tengah = tinggi / 2;
  const titik: string[] = [];
  for (let i = 0; i < jumlah; i++) {
    const fraksi = jumlah === 1 ? 0 : i / (jumlah - 1);
    const tDetik = awalDetik + fraksi * jendelaDetik;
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
}: {
  schedule: BeatSchedule;
  getTime: () => number;
  lebar?: number;
  tinggi?: number;
  testID?: string;
}) {
  const warna = useTema();
  const reduceMotion = useReduceMotion();
  const jendelaDetik = lebar / DP_PER_DETIK;

  const getTimeRef = useRef(getTime);
  useEffect(() => {
    getTimeRef.current = getTime;
  });

  const awalJendela = (tDetik: number): number =>
    reduceMotion ? 0 : Math.floor(tDetik / jendelaDetik) * jendelaDetik;
  const posisiPlayhead = (tDetik: number): number =>
    Math.min(Math.max(((tDetik - awalJendela(tDetik)) / jendelaDetik) * lebar, 0), lebar);

  const playheadX = useSharedValue(posisiPlayhead(getTime()));
  const p1 = useDerivedValue(() => ({ x: playheadX.value, y: 0 }));
  const p2 = useDerivedValue(() => ({ x: playheadX.value, y: tinggi }));

  const [, setDetik] = useState(0);
  useEffect(() => {
    if (reduceMotion) return;
    const id = setInterval(() => {
      const t = getTimeRef.current();
      playheadX.value = posisiPlayhead(t);
      setDetik(t);
    }, INTERVAL_TICK_MS);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- interval membaca getTime lewat ref
  }, [reduceMotion]);

  // Path dihitung saat render dari getTime() — jendela berhalaman, jadi
  // render ulang dengan getTime di halaman lain ⇒ path berbeda.
  const tKini = getTime();
  const awal = awalJendela(tKini);
  const path = Skia.Path.MakeFromSVGString(
    buatSvgPath(schedule, awal, jendelaDetik, lebar, tinggi),
  );
  if (!path) return null;
  return (
    <Canvas style={{ width: lebar, height: tinggi }} testID={testID ?? 'ekg-strip'}>
      <Line
        p1={{ x: 0, y: tinggi * 0.25 }}
        p2={{ x: lebar, y: tinggi * 0.25 }}
        color={warna.gridSmall}
        strokeWidth={1}
      />
      <Line
        p1={{ x: 0, y: tinggi * 0.5 }}
        p2={{ x: lebar, y: tinggi * 0.5 }}
        color={warna.gridSmall}
        strokeWidth={1}
      />
      <Line
        p1={{ x: 0, y: tinggi * 0.75 }}
        p2={{ x: lebar, y: tinggi * 0.75 }}
        color={warna.gridSmall}
        strokeWidth={1}
      />
      <Path path={path} color={warna.trace} strokeWidth={2} style="stroke" />
      {/* Playhead: Line Skia tidak menerima testID (tipenya), jadi di Jest
          ia ikut terhitung sebagai 'skia-line' — total 4 garis (3 kisi +
          1 playhead). Posisinya dari shared value (lihat p1/p2). */}
      <Line p1={p1} p2={p2} color={warna.trace} strokeWidth={1} />
    </Canvas>
  );
}
