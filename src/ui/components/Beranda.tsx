// Beranda (T-111): sapaan, strip EKG, aksi utama, hasil terakhir, darurat.
// "Hasil terakhir" hanya tampil bila sudah ada jawaban deteksi; tampilannya
// saja (tanpa tekan) — mengetuk hasil terakhir adalah Fase 3.
import { useEffect, useMemo, useRef } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Settings } from 'lucide-react-native';
import { bukaDarurat } from '../../lib/tautan';
import { formatPersen } from '../../lib/format';
import { buatJadwal } from '../../sim/beatSchedule';
import { iramaDariId } from '../../sim/rhythms';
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
  SIMULASI_NOTE,
} from '../../content/strings';
import { useTema } from '../useTema';
import { Button } from './Button';
import { Card } from './Card';
import { KartuKuisKilat, KartuLanjutkanBeranda, KartuMitosFakta } from './KartuBeranda';
import { TraceDraw } from './motion';
import { EkgStrip } from '../sim/EkgStrip';
import { RUANG_TAB_BAWAH } from '../theme';

export function Beranda() {
  const router = useRouter();
  const warna = useTema();
  const { width } = useWindowDimensions();
  const { bukti, hasil } = useDeteksi();
  const adaBukti = Object.keys(bukti).length > 0;
  const teratas = hasil.hasil.daftar[0];

  // Strip hero (T-402): irama normal 10 detik, jam berjalan lokal halaman
  // (putar terus, bukan dari store simulasi). Jam berupa ref biasa (bukan
  // shared value): getTimeHero dipakai EkgStrip SAAT RENDER, dan membaca
  // shared value di render memicu peringatan Reanimated tiap tick 32ms
  // (E2E-1: 4964 peringatan di log Metro — Beranda adalah tab utama dan
  // tetap ter-mount). Ref tidak memicu render dan tidak diperingatkan.
  const jadwalHero = useMemo(() => buatJadwal(iramaDariId('normal'), 10000, 1), []);
  const waktuHeroRef = useRef(0);
  useEffect(() => {
    const id = setInterval(() => {
      waktuHeroRef.current += 32;
    }, 32);
    return () => clearInterval(id);
  }, []);
  const getTimeHero = (): number => (waktuHeroRef.current % 10000) / 1000;

  return (
    <ScrollView className="flex-1 bg-paper px-6 pt-14" contentContainerStyle={{ paddingBottom: RUANG_TAB_BAWAH }}>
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

      {/* T-429: strip hero full-bleed — keluar dari px-6 (24dp) wadah,
          kertas + kisi + trace mentok ke tepi layar (seperti strip
          Simulasi T-427). Catatan SIMULASI_NOTE tetap di dalam padding. */}
      <View className="mt-6">
        <View testID="beranda-strip-penuh" style={{ marginHorizontal: -24 }}>
          <EkgStrip
            schedule={jadwalHero}
            getTime={getTimeHero}
            lebar={width}
            testID="beranda-strip-ekg"
          />
        </View>
        <Text className="mt-2 text-center font-sans text-[13px] leading-[18px] text-ink-muted">
          {SIMULASI_NOTE}
        </Text>
      </View>

      {/* R3-17: komponen dashboard — lanjutkan membaca (cache),
          kuis kilat (statis), mitos & fakta (konten seed). Tanpa
          loading baru: ketiganya tampil instan atau tidak tampil. */}
      <KartuLanjutkanBeranda />
      <KartuKuisKilat />
      <KartuMitosFakta />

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
