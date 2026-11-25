// Beranda (T-111): sapaan, strip EKG, aksi utama, hasil terakhir, darurat.
// "Hasil terakhir" hanya tampil bila sudah ada jawaban deteksi; tampilannya
// saja (tanpa tekan) — mengetuk hasil terakhir adalah Fase 3.
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Settings } from 'lucide-react-native';
import { bukaDarurat } from '../../lib/tautan';
import { formatPersen } from '../../lib/format';
import { useDeteksi } from '../../store/deteksi';
import {
  BERANDA_HALO,
  BERANDA_HASIL_TERAKHIR,
  BERANDA_KUIS,
  BERANDA_MULAI_DETEKSI,
  BERANDA_SIMULASI,
  BERANDA_TAP_NADI,
  DISCLAIMER_SHORT,
  EMERGENCY_BUTTON,
} from '../../content/strings';
import { useTema } from '../useTema';
import { Button } from './Button';
import { Card } from './Card';
import { TraceDraw } from './motion';

export function Beranda() {
  const router = useRouter();
  const warna = useTema();
  const { bukti, hasil } = useDeteksi();
  const adaBukti = Object.keys(bukti).length > 0;
  const teratas = hasil.hasil.daftar[0];

  return (
    <ScrollView className="flex-1 bg-paper px-6 pb-8 pt-14">
      <View className="flex-row items-center justify-between">
        <Text className="font-display text-[28px] leading-[34px] text-ink">
          {BERANDA_HALO}
        </Text>
        <Pressable
          onPress={() => router.push('/pengaturan')}
          accessibilityLabel="pengaturan"
          accessibilityRole="button"
          className="h-12 w-12 items-center justify-center"
        >
          <Settings size={24} color={warna.ink} strokeWidth={1.75} />
        </Pressable>
      </View>

      <TraceDraw />

      <Button
        label={BERANDA_MULAI_DETEKSI}
        onPress={() => router.push('/(tabs)/deteksi')}
      />
      <View className="mt-3 gap-3">
        <Button
          label={BERANDA_SIMULASI}
          varian="secondary"
          onPress={() => router.push('/(tabs)/simulasi')}
        />
        <Button
          label={BERANDA_KUIS}
          varian="secondary"
          onPress={() => router.push('/kuis')}
        />
        <Button
          label={BERANDA_TAP_NADI}
          varian="secondary"
          onPress={() => router.push('/tap-nadi')}
        />
      </View>

      {adaBukti && teratas && (
        <View className="mt-6">
          <Card>
            <Text className="font-sans-bold text-[15px] leading-[22px] text-ink">
              {BERANDA_HASIL_TERAKHIR}
            </Text>
            <View className="mt-2 flex-row items-baseline justify-between">
              <Text className="font-sans text-[15px] leading-[22px] text-ink">
                {teratas.nama}
              </Text>
              <Text className="font-sans-bold text-[15px] leading-[22px] text-ink">
                {formatPersen(teratas.posterior * 100)}
              </Text>
            </View>
          </Card>
        </View>
      )}

      <View className="mt-6">
        <Button
          label={EMERGENCY_BUTTON}
          varian="danger"
          onPress={bukaDarurat}
        />
      </View>
      <Text className="mt-4 text-center font-sans text-[13px] leading-[18px] text-ink-muted">
        {DISCLAIMER_SHORT}
      </Text>
    </ScrollView>
  );
}
