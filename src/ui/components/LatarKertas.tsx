// Latar kertas EKG (DEC-49, DESIGN §10 "Kertas EKG"): grid halus di balik
// konten layar. Garis kecil tiap 20dp (token gridSmall), garis besar tiap
// 100dp (token gridBold). Overlay absolut tanpa sentuhan — konten layar
// diletakkan sebagai saudara sesudah komponen ini, bukan di dalamnya.
import type { ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import { useTema } from '../useTema';

const LANGKAH_KECIL = 20;
const LANGKAH_BESAR = 100;

export function LatarKertas() {
  const { width, height } = useWindowDimensions();
  const warna = useTema();
  const garis: ReactNode[] = [];
  for (let x = 0; x <= width; x += LANGKAH_KECIL) {
    const besar = x % LANGKAH_BESAR === 0;
    garis.push(
      <Line
        key={`v${x}`}
        x1={x}
        y1={0}
        x2={x}
        y2={height}
        stroke={besar ? warna.gridBold : warna.gridSmall}
        strokeWidth={1}
      />,
    );
  }
  for (let y = 0; y <= height; y += LANGKAH_KECIL) {
    const besar = y % LANGKAH_BESAR === 0;
    garis.push(
      <Line
        key={`h${y}`}
        x1={0}
        y1={y}
        x2={width}
        y2={y}
        stroke={besar ? warna.gridBold : warna.gridSmall}
        strokeWidth={1}
      />,
    );
  }
  return (
    <View testID="latar-kertas" pointerEvents="none" className="absolute inset-0">
      <Svg width={width} height={height}>
        {garis}
      </Svg>
    </View>
  );
}
