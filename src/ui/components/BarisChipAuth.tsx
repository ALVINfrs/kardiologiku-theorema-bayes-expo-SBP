// Strip chip detail di layar auth (DEC-49): 12 irama, Teorema Bayes,
// 100% offline. Satu komponen dipakai Setup Admin, Masuk, dan Daftar.
import { Text, View } from 'react-native';
import { HeartPulse, Sigma, WifiOff } from 'lucide-react-native';
import {
  AUTH_CHIP_BAYES,
  AUTH_CHIP_IRAMA,
  AUTH_CHIP_OFFLINE,
} from '../../content/strings';
import { useTema } from '../useTema';

const CHIP = [
  { ikon: HeartPulse, teks: AUTH_CHIP_IRAMA },
  { ikon: Sigma, teks: AUTH_CHIP_BAYES },
  { ikon: WifiOff, teks: AUTH_CHIP_OFFLINE },
];

export function BarisChipAuth() {
  const warna = useTema();
  return (
    <View
      testID="baris-chip-auth"
      className="flex-row flex-wrap items-center justify-center gap-2"
    >
      {CHIP.map(({ ikon: Ikon, teks }) => (
        <View
          key={teks}
          className="flex-row items-center gap-1.5 rounded-card border border-line bg-surface px-3 py-1.5"
        >
          <Ikon size={14} color={warna.trace} strokeWidth={1.75} />
          <Text className="font-sans text-[12px] text-ink-muted">{teks}</Text>
        </View>
      ))}
    </View>
  );
}
