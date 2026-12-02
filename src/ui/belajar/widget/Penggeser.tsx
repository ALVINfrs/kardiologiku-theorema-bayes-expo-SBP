// Penggeser (T-509): kontrol geser nilai — trek yang bisa diketuk +
// tombol kurang/tambah (aksesibel, target 48dp). Dipakai widget belajar
// (BPM, prior/likelihood, pembanding). Tanpa library slider baru.
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

interface PenggeserProps {
  label: string;
  nilai: number;
  min: number;
  maks: number;
  langkah: number;
  formatNilai: (n: number) => string;
  onUbah: (n: number) => void;
  testID: string;
}

function jepit(n: number, min: number, maks: number): number {
  return Math.min(Math.max(n, min), maks);
}

export function Penggeser({
  label,
  nilai,
  min,
  maks,
  langkah,
  formatNilai,
  onUbah,
  testID,
}: PenggeserProps) {
  const [lebarTrek, setLebarTrek] = useState(0);
  const persen = maks === min ? 0 : ((nilai - min) / (maks - min)) * 100;

  return (
    <View className="gap-2">
      <View className="flex-row items-baseline justify-between">
        <Text className="font-sans-bold text-[15px] leading-[22px] text-ink">{label}</Text>
        <Text className="font-mono-bold text-[15px] leading-[22px] text-ink">
          {formatNilai(nilai)}
        </Text>
      </View>
      <View className="flex-row items-center gap-2">
        <Pressable
          testID={`${testID}-kurang`}
          onPress={() => onUbah(jepit(nilai - langkah, min, maks))}
          accessibilityLabel={`${label}, kurangi`}
          accessibilityRole="button"
          className="h-12 w-12 items-center justify-center rounded-chip border-[1.5px] border-line bg-surface"
        >
          <Text className="font-sans-bold text-[20px] leading-[26px] text-ink">−</Text>
        </Pressable>
        <Pressable
          testID={testID}
          onPress={(e) => {
            if (lebarTrek <= 0) return;
            const fraksi = e.nativeEvent.locationX / lebarTrek;
            const mentah = min + fraksi * (maks - min);
            const langkahJumlah = Math.round((mentah - min) / langkah);
            onUbah(jepit(min + langkahJumlah * langkah, min, maks));
          }}
          onLayout={(e) => setLebarTrek(e.nativeEvent.layout.width)}
          accessibilityLabel={label}
          accessibilityRole="adjustable"
          accessibilityValue={{ now: nilai, min, max: maks }}
          className="h-12 flex-1 justify-center rounded-chip border-[1.5px] border-line bg-surface px-2"
        >
          <View className="h-[6px] overflow-hidden rounded-chip bg-line">
            <View className="h-full bg-trace" style={{ width: `${persen}%` }} />
          </View>
        </Pressable>
        <Pressable
          testID={`${testID}-tambah`}
          onPress={() => onUbah(jepit(nilai + langkah, min, maks))}
          accessibilityLabel={`${label}, tambah`}
          accessibilityRole="button"
          className="h-12 w-12 items-center justify-center rounded-chip border-[1.5px] border-line bg-surface"
        >
          <Text className="font-sans-bold text-[20px] leading-[26px] text-ink">+</Text>
        </Pressable>
      </View>
    </View>
  );
}
