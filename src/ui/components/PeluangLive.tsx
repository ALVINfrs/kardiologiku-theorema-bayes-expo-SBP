// T-108: panel probabilitas live — top 3 posterior dari store deteksi,
// diperbarui sinkron setiap setBukti (< 100 ms: infer < 20 ms); bisa dilipat.
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { PELUANG_LIVE_JUDUL } from '../../content/strings';
import { KB } from '../../knowledge/seed';
import { useDeteksi } from '../../store/deteksi';
import { useTema } from '../useTema';
import { Card } from './Card';
import { ProbBar } from './ProbBar';

export function PeluangLive() {
  const { hasil } = useDeteksi();
  const warna = useTema();
  const [dilipat, setDilipat] = useState(false);
  const tigaTeratas = hasil.hasil.daftar.slice(0, 3);
  const IkonLipat = dilipat ? ChevronDown : ChevronUp;

  return (
    <Card>
      <Pressable
        accessibilityLabel="peluang-live-header"
        accessibilityRole="button"
        onPress={() => setDilipat((d) => !d)}
        className="h-12 flex-row items-center justify-between"
      >
        <Text className="font-sans-bold text-[15px] leading-[22px] text-ink">
          {PELUANG_LIVE_JUDUL}
        </Text>
        <IkonLipat size={24} strokeWidth={1.75} color={warna.ink} />
      </Pressable>
      {!dilipat ? (
        <View className="gap-3 pt-1">
          {tigaTeratas.map((baris) => {
            const keparahan =
              KB.hipotesis.find((h) => h.id === baris.id)?.keparahan ?? 'rendah';
            return (
              <ProbBar
                key={baris.id}
                nama={baris.nama}
                persen={baris.posterior * 100}
                keparahan={keparahan}
              />
            );
          })}
        </View>
      ) : null}
    </Card>
  );
}
