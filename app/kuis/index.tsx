// Pemilih mode kuis (T-513, PRD §14.4): 5 mode. Bila dibuka dengan
// param topik (dari tombol "Kuis topik ini" di pembaca artikel),
// tampilkan jalan pintas Ujian topik itu.
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  KUIS_JUDUL,
  KUIS_MODE_EKG,
  KUIS_MODE_EKG_DESKRIPSI,
  KUIS_MODE_HARIAN,
  KUIS_MODE_HARIAN_DESKRIPSI,
  KUIS_MODE_KASUS,
  KUIS_MODE_KASUS_DESKRIPSI,
  KUIS_MODE_LATIHAN,
  KUIS_MODE_LATIHAN_DESKRIPSI,
  KUIS_MODE_UJIAN,
  KUIS_MODE_UJIAN_DESKRIPSI,
  KUIS_PILIH_MODE,
} from '../../src/content/strings';
import * as layananBelajar from '../../src/services/belajar';
import { Button } from '../../src/ui/components/Button';
import { Card } from '../../src/ui/components/Card';
import { IKON_MODE } from '../../src/ui/belajar/ikonKuis';
import { RUANG_TAB_BAWAH } from '../../src/ui/theme';
import { useTema } from '../../src/ui/useTema';

const MODE: { id: string; nama: string; deskripsi: string }[] = [
  { id: 'latihan', nama: KUIS_MODE_LATIHAN, deskripsi: KUIS_MODE_LATIHAN_DESKRIPSI },
  { id: 'ujian', nama: KUIS_MODE_UJIAN, deskripsi: KUIS_MODE_UJIAN_DESKRIPSI },
  { id: 'ekg', nama: KUIS_MODE_EKG, deskripsi: KUIS_MODE_EKG_DESKRIPSI },
  { id: 'kasus', nama: KUIS_MODE_KASUS, deskripsi: KUIS_MODE_KASUS_DESKRIPSI },
  { id: 'harian', nama: KUIS_MODE_HARIAN, deskripsi: KUIS_MODE_HARIAN_DESKRIPSI },
];

export default function LayarKuisIndex() {
  const warna = useTema();
  const params = useLocalSearchParams<{ topik?: string }>();
  const { push } = useRouter();
  const [namaTopik, setNamaTopik] = useState<string | null>(null);
  useEffect(() => {
    const topikId = params.topik;
    if (!topikId) return;
    let terpasang = true;
    void (async () => {
      const repo = await layananBelajar.buatTopikRepository();
      const daftar = await repo.daftar();
      if (!terpasang) return;
      setNamaTopik(daftar.find((t) => t.id === topikId)?.nama ?? topikId);
    })();
    return () => {
      terpasang = false;
    };
  }, [params.topik]);
  return (
    <ScrollView className="flex-1 bg-paper px-6 pt-14" contentContainerStyle={{ paddingBottom: RUANG_TAB_BAWAH }}>
      <View className="gap-4">
        <Text className="font-display text-[24px] leading-[30px] text-ink">
          {KUIS_JUDUL}
        </Text>
        <Text className="font-sans text-[14px] leading-[20px] text-ink-muted">
          {KUIS_PILIH_MODE}
        </Text>
        {params.topik && namaTopik ? (
          <Button
            label={`${KUIS_MODE_UJIAN}: ${namaTopik}`}
            onPress={() =>
              push({ pathname: '/kuis/[mode]', params: { mode: 'ujian', topik: params.topik } })
            }
          />
        ) : null}
        {MODE.map((m) => {
          const Ikon = IKON_MODE[m.id];
          return (
            <Pressable
              key={m.id}
              testID={`kuis-mode-${m.id}`}
              accessibilityLabel={`mode-${m.id}`}
              onPress={() => push({ pathname: '/kuis/[mode]', params: { mode: m.id } })}
            >
              <Card>
                <View className="flex-row items-center gap-3">
                  <View testID={`kuis-mode-ikon-${m.id}`}>
                    <Ikon size={28} strokeWidth={1.75} color={warna.ink} />
                  </View>
                  <View className="flex-1">
                    <Text className="font-sans-bold text-[17px] leading-[24px] text-ink">
                      {m.nama}
                    </Text>
                    <Text className="font-sans text-[14px] leading-[20px] text-ink-muted">
                      {m.deskripsi}
                    </Text>
                  </View>
                </View>
              </Card>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}
