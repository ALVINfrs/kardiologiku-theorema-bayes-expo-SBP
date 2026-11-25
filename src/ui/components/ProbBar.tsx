// T-002: bar probabilitas. Lebar menganimasikan pegas saat persen berubah (T-108).
import { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { formatPersen, formatPersenAngka } from '../../lib/format';
import { PEGAS_BAR } from '../motion';
import { petaKeparahan, type Keparahan } from '../theme';
import { useReduceMotion } from '../useReduceMotion';

interface ProbBarProps {
  nama: string;
  persen: number;
  keparahan: Keparahan;
}

const KELAS_ISI: Record<Keparahan, string> = {
  rendah: 'bg-ok',
  sedang: 'bg-warn',
  tinggi: 'bg-high',
  darurat: 'bg-danger',
};

export function ProbBar({ nama, persen, keparahan }: ProbBarProps) {
  const labelPersen = formatPersen(persen);
  const reduceMotion = useReduceMotion();
  const lebar = useSharedValue(persen);

  useEffect(() => {
    lebar.value = reduceMotion ? persen : withSpring(persen, PEGAS_BAR);
  }, [persen, reduceMotion, lebar]);

  const gayaIsi = useAnimatedStyle(() => ({ width: `${lebar.value}%` }));

  return (
    <View
      accessibilityLabel={`${nama}, ${formatPersenAngka(persen)} persen`}
      accessibilityRole="progressbar"
      accessibilityValue={{ now: persen, min: 0, max: 100 }}
    >
      <View className="flex-row items-baseline justify-between">
        <Text className="font-sans text-[15px] leading-[22px] text-ink">
          {nama}
        </Text>
        <Text className="font-mono-bold text-[13px] leading-[16px] text-ink">
          {labelPersen}
        </Text>
      </View>
      <View className="mt-1 h-3 overflow-hidden rounded-bar bg-grid-small">
        <Animated.View
          testID="probbar-isi"
          style={gayaIsi}
          className={`h-full rounded-bar ${KELAS_ISI[keparahan]}`}
        />
      </View>
      <Text className="mt-1 font-sans text-[12px] leading-[16px] text-ink-muted">
        {petaKeparahan[keparahan].label}
      </Text>
    </View>
  );
}
