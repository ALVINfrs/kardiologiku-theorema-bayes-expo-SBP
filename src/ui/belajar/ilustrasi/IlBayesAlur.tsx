// il_bayes_alur (T-510, Lampiran F.5): prior × likelihood → posterior.
import { Text, View } from 'react-native';
import {
  EDUKASI_BAYES_LIKELIHOOD,
  EDUKASI_BAYES_PRIOR,
  EDUKASI_BAYES_POSTERIOR,
} from '../../../content/strings';

function Kotak({ teks }: { teks: string }) {
  return (
    <View className="flex-1 items-center rounded-card border-[1.5px] border-line bg-surface px-2 py-3">
      <Text className="text-center font-sans-bold text-[15px] leading-[22px] text-ink">
        {teks}
      </Text>
    </View>
  );
}

export function IlBayesAlur() {
  return (
    <View testID="ilustrasi-il_bayes_alur" className="flex-row items-center gap-2">
      <Kotak teks={EDUKASI_BAYES_PRIOR} />
      <Text className="font-mono-bold text-[20px] leading-[26px] text-ink">×</Text>
      <Kotak teks={EDUKASI_BAYES_LIKELIHOOD} />
      <Text className="font-mono-bold text-[20px] leading-[26px] text-ink">→</Text>
      <Kotak teks={EDUKASI_BAYES_POSTERIOR} />
    </View>
  );
}
