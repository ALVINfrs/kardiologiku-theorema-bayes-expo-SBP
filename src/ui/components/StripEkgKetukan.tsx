// Strip dari ketukan asli pengguna (T-308): jejak timing ketukan (hanya
// puncak R, tanpa P/T) digambar sebagai Path Skia. Statis — yang
// beranimasi hanya titik denyut di TapNadi.
import { Canvas, Line, Path, Skia } from '@shopify/react-native-skia';
import { buatSvgStrip, stripKetukan } from '../../sim/polaStrip';
import { useTema } from '../useTema';

export function StripEkgKetukan({
  waktuMs,
  lebar = 320,
  tinggi = 96,
  testID,
}: {
  waktuMs: number[];
  lebar?: number;
  tinggi?: number;
  testID?: string;
}) {
  const warna = useTema();
  const path = Skia.Path.MakeFromSVGString(
    buatSvgStrip(stripKetukan(waktuMs), lebar, tinggi),
  );
  if (!path) return null;
  return (
    <Canvas style={{ width: lebar, height: tinggi }} testID={testID ?? 'strip-ketukan'}>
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
    </Canvas>
  );
}
