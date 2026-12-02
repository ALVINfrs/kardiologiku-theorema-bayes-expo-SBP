// Strip EKG statis (T-510): sampel sintesisEkg satu jendela, digambar
// sebagai Path Skia + kisi — tanpa interval/playhead (beda dari EkgStrip
// yang hidup). Dipakai ilustrasi il_ekg_<irama> dan il_gelombang_pqrst.
import { useMemo } from 'react';
import { Canvas, Path, Skia } from '@shopify/react-native-skia';
import { buatJadwal, type BeatSchedule } from '../../../sim/beatSchedule';
import { sintesisEkg } from '../../../sim/ekgSynth';
import { iramaDariId } from '../../../sim/rhythms';
import { buatJalurKisi } from '../../../sim/kisiEkg';
import { useTema } from '../../useTema';

export const STRIP_DP_PER_MV = 35;
export const STRIP_DP_PER_DETIK = 87.5;
const FREKUENSI_CUPLIK_HZ = 250;

export function buatJalurTrace(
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
    const x = Math.round(fraksi * lebar * 10) / 10;
    const y = Math.round(Math.min(Math.max(tengah - nilai * STRIP_DP_PER_MV, 0), tinggi) * 10) / 10;
    titik.push(`${x},${y}`);
  }
  return `M ${titik.join(' L ')}`;
}

export function StripStatis({
  iramaId,
  lebar = 320,
  tinggi = 140,
  jendelaDetik = 3,
}: {
  iramaId: string;
  lebar?: number;
  tinggi?: number;
  jendelaDetik?: number;
}) {
  const warna = useTema();
  const schedule = useMemo(
    () => buatJadwal(iramaDariId(iramaId), 10000, 1),
    [iramaId],
  );
  const kisi = useMemo(() => buatJalurKisi(lebar, tinggi), [lebar, tinggi]);
  const jalur = useMemo(
    () => buatJalurTrace(schedule, 0, jendelaDetik, lebar, tinggi),
    [schedule, jendelaDetik, lebar, tinggi],
  );
  const path = useMemo(() => Skia.Path.MakeFromSVGString(jalur), [jalur]);
  const pathKisiKecil = useMemo(() => Skia.Path.MakeFromSVGString(kisi.kecil), [kisi]);
  const pathKisiTebal = useMemo(() => Skia.Path.MakeFromSVGString(kisi.tebal), [kisi]);
  if (!path || !pathKisiKecil || !pathKisiTebal) return null;
  return (
    <Canvas style={{ width: lebar, height: tinggi }}>
      <Path path={pathKisiKecil} color={warna.gridSmall} strokeWidth={1} style="stroke" />
      <Path path={pathKisiTebal} color={warna.gridBold} strokeWidth={1} style="stroke" />
      <Path path={path} color={warna.trace} strokeWidth={2} style="stroke" />
    </Canvas>
  );
}
