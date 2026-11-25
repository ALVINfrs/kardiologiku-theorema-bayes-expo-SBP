// Onboarding 3 slide (T-111, DESIGN §18.1).
// Slide 1: logo + judul; slide 2: ketuk jantung (denyut + jejak EKG digambar
// ulang tiap ketukan); slide 3: disclaimer + persetujuan wajib — tombol
// "Lewati" tidak ada di slide 3 karena persetujuan tidak bisa dilewati.
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Check } from 'lucide-react-native';
import { buatAuthService } from '../../services/auth';
import { simpanSetelan } from '../../services/setelan';
import {
  DISCLAIMER_SHORT,
  ONBOARDING_JUDUL_1,
  ONBOARDING_JUDUL_2,
  ONBOARDING_LANJUT,
  ONBOARDING_LEWATI,
  ONBOARDING_PERSETUJUAN,
  ONBOARDING_SUBJUDUL_1,
  ONBOARDING_SUBJUDUL_2,
} from '../../content/strings';
import { useTema } from '../useTema';
import { Button } from './Button';
import { LogoHero } from './Logo';
import { PressScale, TraceDraw } from './motion';

const JUMLAH_SLIDE = 3;

export function Onboarding() {
  const router = useRouter();
  const warna = useTema();
  const [slide, setSlide] = useState(0);
  const [setuju, setSetuju] = useState(false);
  const [ketukan, setKetukan] = useState(0);

  const slideTerakhir = slide === JUMLAH_SLIDE - 1;

  const lanjut = async () => {
    if (!slideTerakhir) {
      setSlide(slide + 1);
      return;
    }
    await simpanSetelan({ onboardingSelesai: true });
    // Tujuan selesai bergantung sesi (T-201): sudah masuk (mis. baru
    // selesai Setup Admin) ⇒ tab; tanpa sesi ⇒ login.
    const auth = await buatAuthService();
    const sesi = await auth.sesiAktif();
    router.replace(sesi ? '/(tabs)' : '/(auth)/login');
  };

  return (
    <View className="flex-1 bg-paper px-6 pb-8 pt-16">
      {/* Indikator slide: titik aktif memanjang. */}
      <View className="flex-row justify-center gap-2">
        {Array.from({ length: JUMLAH_SLIDE }, (_, i) => (
          <View
            key={i}
            style={{
              width: i === slide ? 24 : 8,
              height: 8,
              borderRadius: 4,
              backgroundColor: i === slide ? warna.trace : warna.line,
            }}
          />
        ))}
      </View>

      <View className="flex-1 items-center justify-center">
        {slide === 0 && (
          <>
            <LogoHero tinggi={220} />
            <Text className="mt-6 text-center font-display text-[32px] leading-[38px] text-ink">
              {ONBOARDING_JUDUL_1}
            </Text>
            <Text className="mt-2 text-center font-sans text-[15px] leading-[22px] text-ink-muted">
              {ONBOARDING_SUBJUDUL_1}
            </Text>
          </>
        )}
        {slide === 1 && (
          <>
            <PressScale onPress={() => setKetukan((k) => k + 1)}>
              <LogoHero tinggi={200} />
            </PressScale>
            <Text className="mt-6 text-center font-display text-[28px] leading-[34px] text-ink">
              {ONBOARDING_JUDUL_2}
            </Text>
            <Text className="mt-2 text-center font-sans text-[15px] leading-[22px] text-ink-muted">
              {ONBOARDING_SUBJUDUL_2}
            </Text>
            <TraceDraw key={ketukan} />
          </>
        )}
        {slide === 2 && (
          <>
            <Text className="text-center font-sans text-[15px] leading-[22px] text-ink">
              {DISCLAIMER_SHORT}
            </Text>
            <Pressable
              onPress={() => setSetuju((s) => !s)}
              accessibilityLabel="persetujuan"
              accessibilityRole="checkbox"
              accessibilityState={{ checked: setuju }}
              className="mt-6 flex min-h-[48px] flex-row items-center gap-3"
            >
              <View
                className="h-6 w-6 items-center justify-center rounded-[6px] border-[1.5px]"
                style={{
                  borderColor: setuju ? warna.trace : warna.line,
                  backgroundColor: setuju ? warna.trace : 'transparent',
                }}
              >
                {setuju && (
                  <Check size={16} color={warna.surface} strokeWidth={2.5} />
                )}
              </View>
              <Text className="flex-1 font-sans text-[15px] leading-[22px] text-ink">
                {ONBOARDING_PERSETUJUAN}
              </Text>
            </Pressable>
          </>
        )}
      </View>

      <View className="flex-row items-center justify-between gap-3">
        {!slideTerakhir ? (
          <Button
            label={ONBOARDING_LEWATI}
            varian="ghost"
            onPress={() => setSlide(JUMLAH_SLIDE - 1)}
          />
        ) : (
          <View className="flex-1" />
        )}
        <Button
          label={ONBOARDING_LANJUT}
          onPress={lanjut}
          disabled={slideTerakhir && !setuju}
        />
      </View>
    </View>
  );
}
