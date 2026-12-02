// il_bpm_kategori (T-510, Lampiran F.5): skala denyut < 60 / 60–100 /
// > 100. Lebar zona proporsional pada skala 30–200 bpm.
import { Text, View } from 'react-native';
import {
  EDUKASI_BPM_CEPAT,
  EDUKASI_BPM_LAMBAT,
  EDUKASI_BPM_NORMAL,
} from '../../../content/strings';

const ZONA = [
  { label: EDUKASI_BPM_LAMBAT, persen: ((60 - 30) / 170) * 100, kelas: 'bg-warn' },
  { label: EDUKASI_BPM_NORMAL, persen: ((100 - 60) / 170) * 100, kelas: 'bg-ok' },
  { label: EDUKASI_BPM_CEPAT, persen: ((200 - 100) / 170) * 100, kelas: 'bg-high' },
];

export function IlBpmKategori() {
  return (
    <View testID="ilustrasi-il_bpm_kategori" className="gap-2">
      <View className="flex-row">
        {ZONA.map((z) => (
          <View
            key={z.label}
            className={`h-10 ${z.kelas}`}
            style={{ width: `${z.persen}%` }}
          />
        ))}
      </View>
      <View className="flex-row">
        {ZONA.map((z) => (
          <Text
            key={z.label}
            className="text-center font-sans text-[13px] leading-[18px] text-ink-muted"
            style={{ width: `${z.persen}%` }}
          >
            {z.label}
          </Text>
        ))}
      </View>
    </View>
  );
}
