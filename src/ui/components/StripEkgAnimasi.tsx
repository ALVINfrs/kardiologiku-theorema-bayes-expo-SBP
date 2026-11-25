// Strip EKG animasi (T-306): jejak contoh (irama teratur) yang tergambar
// dari kiri ke kanan berulang (shared value Reanimated + Path start/end
// Skia). reduceMotion ⇒ statis (jejak penuh, tanpa animasi).
// Irisan kecil komponen Skia Fase 4 (T-402) — dipakai ulang di sana.
import { useEffect } from 'react';
import { useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { Canvas, Line, Path, Skia } from '@shopify/react-native-skia';
import { buatSvgStrip, polaStrip, type PolaStrip } from '../../sim/polaStrip';
import { useTema } from '../useTema';
import { useReduceMotion } from '../useReduceMotion';

export function StripEkgAnimasi({
  lebar = 320,
  tinggi = 96,
  pola = 'teratur',
  testID,
}: {
  lebar?: number;
  tinggi?: number;
  /** Pola strip yang digambar (T-310); default 'teratur' (T-306). */
  pola?: PolaStrip;
  testID?: string;
}) {
  const warna = useTema();
  const reduceMotion = useReduceMotion();
  const progress = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;
    progress.value = withRepeat(withTiming(1, { duration: 2400 }), -1, false);
  }, [progress, reduceMotion]);

  const path = Skia.Path.MakeFromSVGString(buatSvgStrip(polaStrip(pola), lebar, tinggi));
  if (!path) return null;
  return (
    <Canvas style={{ width: lebar, height: tinggi }} testID={testID ?? 'strip-animasi'}>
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
      <Path
        path={path}
        start={0}
        end={reduceMotion ? 1 : progress}
        color={warna.trace}
        strokeWidth={2}
        style="stroke"
      />
    </Canvas>
  );
}
