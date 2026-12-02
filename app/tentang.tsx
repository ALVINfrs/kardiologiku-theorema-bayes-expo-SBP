// Layar Tentang (T-111): versi KB, status data, daftar acuan, disclaimer.
import { ScrollView, Text, View } from 'react-native';
import { KB } from '../src/knowledge/seed';
import {
  ATRIBUSI_JANTUNG,
  BANNER_DATA_ESTIMASI,
  BANNER_DATA_ESTIMASI_JUDUL,
  DISCLAIMER_LONG,
  TENTANG_ACUAN,
  TENTANG_JUDUL,
  TENTANG_STATUS_DATA,
  TENTANG_VERSI_KB,
} from '../src/content/strings';
import { Banner } from '../src/ui/components/Banner';
import { RUANG_TAB_BAWAH } from '../src/ui/theme';

export default function Tentang() {
  return (
    <ScrollView className="flex-1 bg-paper px-6 pt-14" contentContainerStyle={{ paddingBottom: RUANG_TAB_BAWAH }}>
      <Text className="font-display text-[28px] leading-[34px] text-ink">
        {TENTANG_JUDUL}
      </Text>

      {KB.status !== 'tervalidasi' && (
        <View className="mt-4">
          <Banner
            varian="dataEstimasi"
            judul={BANNER_DATA_ESTIMASI_JUDUL}
            isi={BANNER_DATA_ESTIMASI}
          />
        </View>
      )}

      <View className="mt-6 gap-2">
        <View className="flex-row justify-between">
          <Text className="font-sans text-[15px] leading-[22px] text-ink-muted">
            {TENTANG_VERSI_KB}
          </Text>
          <Text className="font-sans-bold text-[15px] leading-[22px] text-ink">
            {KB.versi}
          </Text>
        </View>
        <View className="flex-row justify-between">
          <Text className="font-sans text-[15px] leading-[22px] text-ink-muted">
            {TENTANG_STATUS_DATA}
          </Text>
          <Text className="font-sans-bold text-[15px] leading-[22px] text-ink">
            {KB.status}
          </Text>
        </View>
      </View>

      <Text className="mt-6 font-sans-bold text-[15px] leading-[22px] text-ink">
        {TENTANG_ACUAN}
      </Text>
      <View className="mt-2 gap-3">
        {Object.entries(KB.acuan).map(([kunci, sitasi]) => (
          <View key={kunci}>
            <Text className="font-mono text-[13px] leading-[18px] text-trace">
              {kunci}
            </Text>
            <Text className="font-sans text-[13px] leading-[18px] text-ink">
              {sitasi}
            </Text>
          </View>
        ))}
      </View>

      <Text className="mt-6 font-sans text-[13px] leading-[18px] text-ink-muted">
        {DISCLAIMER_LONG}
      </Text>
      <Text className="mt-2 font-sans text-[13px] leading-[18px] text-ink-muted">
        {ATRIBUSI_JANTUNG}
      </Text>
    </ScrollView>
  );
}
