// T-406: daftar 12 irama — kartu (nama + ringkas + strip mini); ketuk → pemutar.
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { KB } from '../../src/knowledge/seed';
import { polaIrama } from '../../src/sim/polaStrip';
import { SIMULASI_DAFTAR_JUDUL } from '../../src/content/strings';
import { useSimulasi } from '../../src/store/simulasi';
import { Card } from '../../src/ui/components/Card';
import { StripEkgMini } from '../../src/ui/components/StripEkgMini';

export default function Layar() {
  const { push } = useRouter();
  const setIrama = useSimulasi((s) => s.setIrama);

  return (
    <ScrollView testID="daftar-simulasi" contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Text className="font-serif text-[22px] leading-[28px] text-ink">{SIMULASI_DAFTAR_JUDUL}</Text>
      {KB.hipotesis.map((h) => (
        <Pressable
          key={h.id}
          testID={`kartu-irama-${h.id}`}
          accessibilityLabel={h.nama}
          accessibilityRole="button"
          onPress={() => {
            setIrama(h.id);
            push(`/simulasi/${h.id}`);
          }}
        >
          <Card>
            <View className="gap-1">
              <Text className="font-sans-medium text-[17px] leading-[24px] text-ink">{h.nama}</Text>
              <Text className="font-sans text-[14px] leading-[20px] text-ink-muted">{h.ringkas}</Text>
              <StripEkgMini pola={polaIrama(h.id)} />
            </View>
          </Card>
        </Pressable>
      ))}
    </ScrollView>
  );
}
