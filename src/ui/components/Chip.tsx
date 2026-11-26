import { Pressable, Text } from 'react-native';
import { Check } from 'lucide-react-native';
import { useTema } from '../useTema';

interface ChipProps {
  label: string;
  aktif?: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
  // T-420: solid = gaya `.ctl-btn.on` mockup (latar trace penuh, teks
  // putih, tanpa ikon Check) — untuk tombol sim Jalur/Pembuluh/Ledakkan/Label.
  solid?: boolean;
}

export function Chip({ label, aktif, onPress, accessibilityLabel, solid }: ChipProps) {
  const warna = useTema();
  const aktifSolid = aktif && solid;
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityRole="button"
      accessibilityState={{ selected: aktif }}
      className={`h-10 flex-row items-center gap-1 rounded-chip border-[1.5px] px-4 ${
        aktifSolid
          ? 'border-trace bg-trace'
          : aktif
            ? 'border-trace bg-trace-soft'
            : 'border-line bg-surface'
      }`}
    >
      {aktif && !solid ? <Check size={16} color={warna.trace} /> : null}
      <Text
        className={`font-sans-medium text-[15px] leading-[22px] ${
          aktifSolid ? 'text-surface' : aktif ? 'text-trace' : 'text-ink'
        }`}
      >
        {label}
      </Text>
    </Pressable>
  );
}
