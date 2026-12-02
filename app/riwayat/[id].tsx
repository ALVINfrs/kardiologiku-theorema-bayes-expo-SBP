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
import { BATAS_MUAT_MS, denganBatasWaktu } from '../../src/lib/batasWaktu';
import { catatKetuk, mulaiKetuk } from '../../src/lib/ketuk';
import * as layananRiwayat from '../../src/services/riwayat';
import { Button } from '../../src/ui/components/Button';
import { LayarHasil } from '../../src/ui/components/LayarHasil';
import { Muatan } from '../../src/ui/components/Muatan';

export default function LayarDetailRiwayat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [baris, setBaris] = useState<RiwayatTersimpan | null>(null);
  const [menghapus, setMenghapus] = useState(false);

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

  // B20: tombol Hapus memberi umpan balik seketika (spinner) + hapus dibatasi
  // 5 dtk — DB menggantung tidak boleh membuat ketuk terasa mati; gagal ⇒
  // tetap di detail dengan warn, bukan pindah dengan baris masih ada.
  const hapus = async () => {
    const mulai = mulaiKetuk();
    setMenghapus(true);
    catatKetuk('hapus-riwayat', mulai);
    try {
      const repo = await denganBatasWaktu(
        layananRiwayat.buatRiwayatRepository(),
        BATAS_MUAT_MS,
      );
      await denganBatasWaktu(repo.hapus(baris.id), BATAS_MUAT_MS);
      router.replace('/riwayat');
    } catch (e) {
      console.warn('[riwayat] hapus gagal — tetap di detail', e);
      setMenghapus(false);
    }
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
        <Button label={RIWAYAT_HAPUS} varian="danger" onPress={hapus} loading={menghapus} />
      </View>
    </View>
  );
}
