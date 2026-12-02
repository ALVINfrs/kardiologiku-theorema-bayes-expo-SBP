// Layar detail riwayat (T-205): render hasil tersimpan IDENTIK lewat
// LayarHasil (hasilAwal — tanpa hitung ulang, tanpa simpan lagi) + baris
// kb_versi + tombol Hapus (⇒ hapus ⇒ kembali ke daftar).
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  MUAT_RIWAYAT,
  RIWAYAT_HAPUS,
  RIWAYAT_VERSI_KB,
} from '../../src/content/strings';
import type { RiwayatTersimpan } from '../../src/data/repositories/riwayat';
import * as layananRiwayat from '../../src/services/riwayat';
import { Button } from '../../src/ui/components/Button';
import { LayarHasil } from '../../src/ui/components/LayarHasil';
import { Muatan } from '../../src/ui/components/Muatan';

export default function LayarDetailRiwayat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [baris, setBaris] = useState<RiwayatTersimpan | null>(null);

  useEffect(() => {
    let terpasang = true;
    (async () => {
      const repo = await layananRiwayat.buatRiwayatRepository();
      const d = await repo.detail(id);
      if (terpasang) setBaris(d);
    })();
    return () => {
      terpasang = false;
    };
  }, [id]);

  if (!baris) {
    return (
      <View className="flex-1 items-center justify-center bg-paper px-6">
        <Muatan label={MUAT_RIWAYAT} />
      </View>
    );
  }

  const hapus = async () => {
    const repo = await layananRiwayat.buatRiwayatRepository();
    await repo.hapus(baris.id);
    router.replace('/riwayat');
  };

  return (
    <View className="flex-1 bg-paper">
      <View className="flex-row items-center justify-between px-4 pb-2 pt-4">
        <Text className="font-sans text-[13px] leading-[18px] text-ink-muted">
          {RIWAYAT_VERSI_KB}
        </Text>
        <Text className="font-mono text-[13px] leading-[18px] text-ink">{baris.kbVersi}</Text>
      </View>
      <View className="flex-1">
        <LayarHasil hasilAwal={{ hasil: baris.hasil, flags: baris.flags }} />
      </View>
      <View className="px-4 pb-6 pt-2">
        <Button label={RIWAYAT_HAPUS} varian="danger" onPress={hapus} />
      </View>
    </View>
  );
}
