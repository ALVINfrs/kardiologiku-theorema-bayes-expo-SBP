// Strip EKG mini (T-306): satu pola dari polaStrip digambar sebagai Path
// Skia + kisi tipis. Dipakai sebagai opsi ketuk-jawab (ritme, gelombang_p).
import { Canvas, Line, Path, Skia } from '@shopify/react-native-skia';
import { buatSvgStrip, polaStrip, type PolaStrip } from '../../sim/polaStrip';
import { useTema } from '../useTema';

export function StripEkgMini({
  pola,
  lebar = 280,
  tinggi = 64,
  testID,
}: {
  pola: PolaStrip;
  lebar?: number;
  tinggi?: number;
  testID?: string;
}) {
  const warna = useTema();
  const path = Skia.Path.MakeFromSVGString(buatSvgStrip(polaStrip(pola), lebar, tinggi));
  if (!path) return null;
  return (
    <Canvas style={{ width: lebar, height: tinggi }} testID={testID ?? `strip-mini-${pola}`}>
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
        color={warna.trace}
        strokeWidth={2}
        style="stroke"
      />
    </Canvas>
  );
}
