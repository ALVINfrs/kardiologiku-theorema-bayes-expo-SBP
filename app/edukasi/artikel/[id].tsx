// Layar artikel (T-509): memuat artikel dari ArtikelRepository lalu
// menampilkan PembacaArtikel; tak ditemukan ⇒ EmptyState.
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { EDUKASI_ARTIKEL_TAK_DITEMUKAN, MUAT_ARTIKEL } from '../../../src/content/strings';
import type { Artikel } from '../../../src/data/repositories/belajar';
import * as layananBelajar from '../../../src/services/belajar';
import { useSesi } from '../../../src/store/sesi';
import { PembacaArtikel } from '../../../src/ui/belajar/PembacaArtikel';
import { EmptyState } from '../../../src/ui/components/EmptyState';
import { Muatan } from '../../../src/ui/components/Muatan';
import { ARTIKEL } from '../../../src/content/artikel';
import { artikelSeedKeArtikel } from '../../../src/data/seed';
import { BATAS_MUAT_MS, denganBatasWaktu } from '../../../src/lib/batasWaktu';

function dariModul(id: string): Artikel | null {
  const seed = ARTIKEL.find((a) => a.id === id);
  return seed ? artikelSeedKeArtikel(seed) : null;
}

export default function Layar() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const pengguna = useSesi((s) => s.pengguna);
  const [artikel, setArtikel] = useState<Artikel | null | undefined>(undefined);
  // B4: tahap muat yang terukur (repo 25% → detail 50%); undefined = belum
  // ada tahap terukur ⇒ Muatan tanpa persen. Progres baca (75%) dimuat
  // PembacaArtikel di latar belakang dan tidak menahan tampilnya artikel.
  const [tahap, setTahap] = useState<number | undefined>(undefined);

  useEffect(() => {
    if (!id) return;
    let terpasang = true;
    (async () => {
      // B13: detail() dibatasi 5 detik + try/catch — pembaca tidak beku.
      if (terpasang) setTahap(25);
      let baris: Artikel | null = null;
      try {
        baris = await denganBatasWaktu(
          layananBelajar
            .buatArtikelRepository()
            .then((repo) => repo.detail(id)),
          BATAS_MUAT_MS,
        );
      } catch {
        console.warn(
          '[db-lambat] detail artikel DB lambat/gagal — fallback ke modul',
        );
      }
      if (terpasang) setTahap(50);
      // B1: seed belum jalan (DB kosong) — baca dari modul kode.
      if (terpasang) setArtikel(baris ?? dariModul(id));
    })();
    return () => {
      terpasang = false;
    };
  }, [id]);

  if (artikel === undefined) {
    return (
      <View className="flex-1 items-center justify-center bg-paper">
        <Muatan label={MUAT_ARTIKEL} persen={tahap} />
      </View>
    );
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
