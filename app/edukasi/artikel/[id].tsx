// Layar artikel (T-509): memuat artikel dari ArtikelRepository lalu
// menampilkan PembacaArtikel; tak ditemukan ⇒ EmptyState.
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { EDUKASI_ARTIKEL_TAK_DITEMUKAN } from '../../../src/content/strings';
import type { Artikel } from '../../../src/data/repositories/belajar';
import * as layananBelajar from '../../../src/services/belajar';
import { useSesi } from '../../../src/store/sesi';
import { PembacaArtikel } from '../../../src/ui/belajar/PembacaArtikel';
import { EmptyState } from '../../../src/ui/components/EmptyState';

export default function Layar() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const pengguna = useSesi((s) => s.pengguna);
  const [artikel, setArtikel] = useState<Artikel | null | undefined>(undefined);

  useEffect(() => {
    if (!id) return;
    let terpasang = true;
    (async () => {
      const repo = await layananBelajar.buatArtikelRepository();
      const baris = await repo.detail(id);
      if (terpasang) setArtikel(baris);
    })();
    return () => {
      terpasang = false;
    };
  }, [id]);

  if (artikel === undefined) {
    return <View className="flex-1 bg-paper" />;
  }
  if (artikel === null) {
    return (
      <View className="flex-1 bg-paper px-6 pt-14">
        <EmptyState judul={`Artikel: ${id ?? ''}`} isi={EDUKASI_ARTIKEL_TAK_DITEMUKAN} />
      </View>
    );
  }
  return <PembacaArtikel artikel={artikel} pengguna={pengguna} />;
}
