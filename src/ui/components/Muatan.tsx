// Muatan (B4): spinner + label + persen muat yang jujur (bukan progres
// baca). Tanpa persen ⇒ spinner + label saja, jangan persen palsu.
import { ActivityIndicator, Text, View } from 'react-native';
import { useTema } from '../useTema';

export function Muatan({ label, persen }: { label: string; persen?: number }) {
  const warna = useTema();
  const teks = persen === undefined ? label : `${label} ${persen}%`;
  return (
    <View
      testID="muatan"
      accessibilityRole="progressbar"
      accessibilityLabel={teks}
      className="items-center gap-3 py-8"
    >
      <ActivityIndicator color={warna.ink} />
      <Text className="font-sans text-[15px] leading-[22px] text-ink-muted">
        {teks}
      </Text>
    </View>
  );
}
