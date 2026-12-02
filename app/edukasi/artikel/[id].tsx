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
import { ARTIKEL } from '../../../src/content/artikel';
import { artikelSeedKeArtikel } from '../../../src/data/seed';

function dariModul(id: string): Artikel | null {
  const seed = ARTIKEL.find((a) => a.id === id);
  return seed ? artikelSeedKeArtikel(seed) : null;
}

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
      // B1: seed belum jalan (DB kosong) — baca dari modul kode.
      if (terpasang) setArtikel(baris ?? dariModul(id));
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
