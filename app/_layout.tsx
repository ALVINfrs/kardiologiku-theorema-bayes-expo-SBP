import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'nativewind';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { bacaSetelan } from '../src/services/setelan';
import { usePengaturanGerak } from '../src/store/pengaturan';
import { Splash } from '../src/ui/components/Logo';
import { petaFont } from '../src/ui/fonts';
import { varsTema } from '../src/ui/themeVars';
import '../global.css';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontDimuat] = useFonts(petaFont);
  // setColorScheme berasal dari useColorScheme() nativewind — BUKAN dari
  // useTema() (yang hanya mengembalikan token warna).
  const { colorScheme, setColorScheme } = useColorScheme();
  const [waktuHabis, setWaktuHabis] = useState(false);
  const [splashSelesai, setSplashSelesai] = useState(false);

  // Jangan blokir splash lebih dari 1,5 detik (DESIGN §4).
  useEffect(() => {
    const pengatur = setTimeout(() => setWaktuHabis(true), 1500);
    return () => clearTimeout(pengatur);
  }, []);

  const siap = fontDimuat || waktuHabis;
  useEffect(() => {
    if (siap) SplashScreen.hideAsync();
  }, [siap]);

  // T-111: begitu font siap, terapkan setelan tersimpan (tema + gerak).
  useEffect(() => {
    if (!siap) {
      return;
    }
    let terpasang = true;
    bacaSetelan().then((s) => {
      if (!terpasang) {
        return;
      }
      usePengaturanGerak
        .getState()
        .setManual(
          s.reduceMotion === 'sistem' ? null : s.reduceMotion === 'kurangi',
        );
      usePengaturanGerak.getState().setTampilan3d(s.simulasi_3d);
      setColorScheme(
        s.tema === 'terang' ? 'light' : s.tema === 'gelap' ? 'dark' : 'system',
      );
    });
    return () => {
      terpasang = false;
    };
  }, [siap, setColorScheme]);

  if (!siap) return null;

  return (
    <View
      style={varsTema(colorScheme === 'dark' ? 'dark' : 'light')}
      className="flex-1 bg-paper"
    >
      {!splashSelesai ? (
        <Splash onSelesai={() => setSplashSelesai(true)} />
      ) : (
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="(onboarding)"
            options={{ headerShown: false }}
          />
        </Stack>
      )}
    </View>
  );
}
