// Layar Pengaturan (T-111): tema, haptic, gerak (reduceMotion).
// State lokal diisi default, lalu bacaSetelan() saat mount menimpa dengan
// nilai tersimpan. Setiap perubahan langsung disimpan via simpanSetelan().
import { useEffect, useState } from 'react';
import { ScrollView, Switch, Text, View } from 'react-native';
import { useColorScheme } from 'nativewind';
import {
  bacaSetelan,
  SETELAN_DEFAULT,
  simpanSetelan,
  type SetelanApp,
} from '../src/services/setelan';
import { usePengaturanGerak } from '../src/store/pengaturan';
import {
  PENGATURAN_GELAP,
  PENGATURAN_GERAK,
  PENGATURAN_HAPTIC,
  PENGATURAN_JUDUL,
  PENGATURAN_KURANGI,
  PENGATURAN_PENUH,
  PENGATURAN_SISTEM,
  PENGATURAN_TAMPILAN_3D,
  PENGATURAN_TEMA,
  PENGATURAN_TERANG,
} from '../src/content/strings';
import { Chip } from '../src/ui/components/Chip';
import { RUANG_TAB_BAWAH } from '../src/ui/theme';

const PILIHAN_TEMA: { nilai: SetelanApp['tema']; label: string }[] = [
  { nilai: 'sistem', label: PENGATURAN_SISTEM },
  { nilai: 'terang', label: PENGATURAN_TERANG },
  { nilai: 'gelap', label: PENGATURAN_GELAP },
];

const PILIHAN_GERAK: { nilai: SetelanApp['reduceMotion']; label: string }[] = [
  { nilai: 'sistem', label: PENGATURAN_SISTEM },
  { nilai: 'penuh', label: PENGATURAN_PENUH },
  { nilai: 'kurangi', label: PENGATURAN_KURANGI },
];

export default function Pengaturan() {
  const { setColorScheme } = useColorScheme();
  const setManual = usePengaturanGerak((s) => s.setManual);
  const setTampilan3d = usePengaturanGerak((s) => s.setTampilan3d);
  const [setelan, setSetelan] = useState<SetelanApp>(SETELAN_DEFAULT);

  useEffect(() => {
    let terpasang = true;
    bacaSetelan().then((s) => {
      if (terpasang) {
        setSetelan(s);
      }
    });
    return () => {
      terpasang = false;
    };
  }, []);

  const pilihTema = (tema: SetelanApp['tema']) => {
    setSetelan((s) => ({ ...s, tema }));
    setColorScheme(
      tema === 'terang' ? 'light' : tema === 'gelap' ? 'dark' : 'system',
    );
    void simpanSetelan({ tema });
  };

  const ubahHaptic = (nilai: boolean) => {
    setSetelan((s) => ({ ...s, haptic: nilai }));
    void simpanSetelan({ haptic: nilai });
  };

  // T-408: toggle 3D/2D — setelan lokal + store (dipakai HeartView) + simpan.
  const ubahTampilan3d = (nilai: boolean) => {
    setSetelan((s) => ({ ...s, simulasi_3d: nilai }));
    setTampilan3d(nilai);
    void simpanSetelan({ simulasi_3d: nilai });
  };

  const pilihGerak = (gerak: SetelanApp['reduceMotion']) => {
    setSetelan((s) => ({ ...s, reduceMotion: gerak }));
    // 'sistem' = ikuti sistem (null), 'penuh' = gerak penuh (false),
    // 'kurangi' = kurangi gerak (true).
    setManual(gerak === 'sistem' ? null : gerak === 'kurangi');
    void simpanSetelan({ reduceMotion: gerak });
  };

  return (
    <ScrollView className="flex-1 bg-paper px-6 pt-14" contentContainerStyle={{ paddingBottom: RUANG_TAB_BAWAH }}>
      <Text className="font-display text-[28px] leading-[34px] text-ink">
        {PENGATURAN_JUDUL}
      </Text>

      <Text className="mt-6 font-sans-bold text-[15px] leading-[22px] text-ink">
        {PENGATURAN_TEMA}
      </Text>
      <View className="mt-2 flex-row flex-wrap gap-2">
        {PILIHAN_TEMA.map((p) => (
          <Chip
            key={p.nilai}
            label={p.label}
            aktif={setelan.tema === p.nilai}
            onPress={() => pilihTema(p.nilai)}
          />
        ))}
      </View>

      <View className="mt-6 flex-row items-center justify-between">
        <Text className="font-sans-bold text-[15px] leading-[22px] text-ink">
          {PENGATURAN_HAPTIC}
        </Text>
        <Switch
          value={setelan.haptic}
          onValueChange={ubahHaptic}
          accessibilityLabel="haptic"
        />
      </View>

      <View className="mt-6 flex-row items-center justify-between">
        <Text className="font-sans-bold text-[15px] leading-[22px] text-ink">
          {PENGATURAN_TAMPILAN_3D}
        </Text>
        <Switch
          value={setelan.simulasi_3d}
          onValueChange={ubahTampilan3d}
          accessibilityLabel="tampilan-3d"
        />
      </View>

      <Text className="mt-6 font-sans-bold text-[15px] leading-[22px] text-ink">
        {PENGATURAN_GERAK}
      </Text>
      <View className="mt-2 flex-row flex-wrap gap-2">
        {PILIHAN_GERAK.map((p) => (
          <Chip
            key={p.nilai}
            label={p.label}
            aktif={setelan.reduceMotion === p.nilai}
            onPress={() => pilihGerak(p.nilai)}
          />
        ))}
      </View>
    </ScrollView>
  );
}
