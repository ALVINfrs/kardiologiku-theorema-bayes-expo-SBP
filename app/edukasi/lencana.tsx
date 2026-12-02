// Layar Lencana (T-514, PRD F.4): katalog lencana + status diraih.
import { ScrollView, Text, View } from 'react-native';
import { GAMIFIKASI_LENCANA_JUDUL } from '../../src/content/strings';
import { useSesi } from '../../src/store/sesi';
import { LencanaView } from '../../src/ui/belajar/LencanaView';

export default function LayarLencana() {
  const pengguna = useSesi((s) => s.pengguna);
  return (
    <ScrollView className="flex-1 bg-paper px-6 pb-8 pt-14">
      <View className="gap-4">
        <Text className="font-display text-[24px] leading-[30px] text-ink">
          {GAMIFIKASI_LENCANA_JUDUL}
        </Text>
        <LencanaView pengguna={pengguna} />
      </View>
    </ScrollView>
  );
}
