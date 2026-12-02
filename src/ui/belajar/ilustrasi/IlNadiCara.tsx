// il_nadi_cara (T-510, Lampiran F.5): cara meraba nadi dan menghitung.
import { Text, View } from 'react-native';
import {
  EDUKASI_NADI_CARA_1,
  EDUKASI_NADI_CARA_2,
  EDUKASI_NADI_CARA_3,
} from '../../../content/strings';

const LANGKAH = [EDUKASI_NADI_CARA_1, EDUKASI_NADI_CARA_2, EDUKASI_NADI_CARA_3];

export function IlNadiCara() {
  return (
    <View testID="ilustrasi-il_nadi_cara" className="gap-3">
      <View className="h-16 items-center justify-center rounded-card border-[1.5px] border-line bg-surface">
        <View className="flex-row gap-3">
          <View className="h-6 w-6 rounded-chip bg-trace" />
          <View className="h-6 w-6 rounded-chip bg-trace" />
        </View>
      </View>
      {LANGKAH.map((l, i) => (
        <View key={l} className="flex-row gap-3">
          <Text className="font-mono-bold text-[15px] leading-[22px] text-ink">
            {`${i + 1}.`}
          </Text>
          <Text className="flex-1 font-sans text-[15px] leading-[22px] text-ink">{l}</Text>
        </View>
      ))}
    </View>
  );
}
