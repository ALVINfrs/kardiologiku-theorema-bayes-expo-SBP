// Layar daftar riwayat (T-205): baris per hasil tersimpan (nama top +
// persen + tanggal); ketuk ⇒ detail. Tamu melihat ajakan masuk.
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  AUTH_MASUK_TOMBOL,
  MUAT_RIWAYAT,
  RIWAYAT_JUDUL,
  RIWAYAT_KOSONG,
  RIWAYAT_MASUK_DULU,
} from '../../src/content/strings';
import type { RiwayatTersimpan } from '../../src/data/repositories/riwayat';
import { KB } from '../../src/knowledge/seed';
import { formatPersen, formatTanggal } from '../../src/lib/format';
import * as layananRiwayat from '../../src/services/riwayat';
import { useSesi } from '../../src/store/sesi';
import { Button } from '../../src/ui/components/Button';
import { Muatan } from '../../src/ui/components/Muatan';
import { Card } from '../../src/ui/components/Card';
import { EmptyState } from '../../src/ui/components/EmptyState';
import { GrafikTren } from '../../src/ui/components/GrafikTren';
import { RUANG_TAB_BAWAH } from '../../src/ui/theme';

export default function LayarDaftarRiwayat() {
  const router = useRouter();
  const pengguna = useSesi((s) => s.pengguna);
  const [daftar, setDaftar] = useState<RiwayatTersimpan[] | null>(null);

  useEffect(() => {
    if (!pengguna) return;
    let terpasang = true;
    (async () => {
      const repo = await layananRiwayat.buatRiwayatRepository();
      const baris = await repo.daftar(pengguna.id);
      if (terpasang) setDaftar(baris);
    })();
    return () => {
      terpasang = false;
    };
  }, [pengguna]);

  if (!pengguna) {
    return (
      <View className="flex-1 items-center justify-center bg-paper px-6">
        <Text className="text-center font-sans text-[15px] leading-[22px] text-ink-muted">
          {RIWAYAT_MASUK_DULU}
        </Text>
        <View className="mt-4 w-full">
          <Button label={AUTH_MASUK_TOMBOL} onPress={() => router.push('/(auth)/login')} />
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-paper">
      <ScrollView className="flex-1 px-4 pt-4" contentContainerStyle={{ paddingBottom: RUANG_TAB_BAWAH }}>
        <Text className="mb-4 font-display text-[24px] leading-[30px] text-ink">
          {RIWAYAT_JUDUL}
        </Text>
        {daftar === null ? <Muatan label={MUAT_RIWAYAT} /> : daftar.length === 0 ? (
          <EmptyState judul={RIWAYAT_JUDUL} isi={RIWAYAT_KOSONG} />
        ) : (
          <>
            <View className="mb-3">
              <GrafikTren baris={daftar} />
            </View>
            <View className="gap-3 pb-4">
            {daftar.map((baris) => {
              const nama =
                KB.hipotesis.find((h) => h.id === baris.topHipotesisId)?.nama ??
                baris.topHipotesisId;
              return (
                <Pressable
                  key={baris.id}
                  accessibilityRole="button"
                  onPress={() => router.push(`/riwayat/${baris.id}`)}
                >
                  <Card>
                    <Text className="font-sans-bold text-[17px] leading-[24px] text-ink">
                      {nama}
                    </Text>
                    <Text className="mt-1 font-mono text-[15px] leading-[20px] text-ink">
                      {formatPersen(baris.topPosterior * 100)}
                    </Text>
                    <Text className="mt-1 font-sans text-[13px] leading-[18px] text-ink-muted">
                      {formatTanggal(new Date(baris.dibuatPada))}
                    </Text>
                  </Card>
                </Pressable>
              );
            })}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}
