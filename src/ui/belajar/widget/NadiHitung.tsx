// Widget nadi-hitung (T-509, §14.2): mini Tap Nadi — ketuk mengikuti
// denyut, BPM dari analisisKetukan (engine Fase 3). `sekarang` bisa
// disuntik (tes memakai jam palsu).
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { analisisKetukan } from '../../../engine/tapNadi';
import { formatBpm } from '../../../lib/format';
import {
  EDUKASI_NADI_ULANGI,
  EDUKASI_WIDGET_NADI,
  TAP_NADI_BELUM_CUKUP,
  TAP_NADI_JUMLAH,
  TAP_NADI_KETUK,
} from '../../../content/strings';
import { Button } from '../../components/Button';

export function NadiHitung({ sekarang = Date.now }: { sekarang?: () => number }) {
  const [ketukan, setKetukan] = useState<number[]>([]);
  const hasil = analisisKetukan(ketukan);

  return (
    <View className="gap-3">
      <Text className="font-sans-bold text-[17px] leading-[24px] text-ink">
        {EDUKASI_WIDGET_NADI}
      </Text>
      <Pressable
        testID="nadi-ketuk"
        onPress={() => setKetukan((k) => [...k, sekarang()])}
        accessibilityLabel={TAP_NADI_KETUK}
        accessibilityRole="button"
        className="h-24 items-center justify-center rounded-card border-[1.5px] border-line bg-surface"
      >
        <Text className="font-sans-bold text-[17px] leading-[24px] text-ink">
          {TAP_NADI_KETUK}
        </Text>
      </Pressable>
      <Text className="font-sans text-[15px] leading-[22px] text-ink-muted">
        {TAP_NADI_JUMLAH.replace('{n}', String(ketukan.length))}
      </Text>
      {hasil.bpm === null ? (
        <Text className="font-sans text-[15px] leading-[22px] text-ink-muted">
          {TAP_NADI_BELUM_CUKUP}
        </Text>
      ) : (
        <Text className="font-mono-bold text-[20px] leading-[26px] text-ink">
          {formatBpm(Math.round(hasil.bpm))}
        </Text>
      )}
      <Button label={EDUKASI_NADI_ULANGI} onPress={() => setKetukan([])} />
    </View>
  );
}
