// Kartu dashboard Beranda (R3-17): komponen UI interaktif di atas
// data cache/statis — tanpa loading baru. Lanjutkan membaca dari
// cache progres (R3-1/R3-3); Kuis kilat statis; Mitos & Fakta dari
// konten seed (tanpa DB, tanpa fetch).
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  BERANDA_KUIS_KILAT_ISI,
  BERANDA_KUIS_KILAT_JUDUL,
  BERANDA_KUIS_KILAT_TOMBOL,
  BERANDA_MITOS_LAINNYA,
  EDUKASI_FAKTA_LABEL,
  EDUKASI_LANJUTKAN_JUDUL,
  EDUKASI_LANJUTKAN_PERSEN,
  EDUKASI_LANJUTKAN_TOMBOL,
  EDUKASI_MITOS_JUDUL,
  EDUKASI_MITOS_LABEL,
} from '../../content/strings';
import { MITOS_FAKTA } from '../../content/mitos';
import { formatPersen } from '../../lib/format';
import { BATAS_MUAT_MS, denganBatasWaktu } from '../../lib/batasWaktu';
import {
  bacaArtikelRingkasan,
  bacaProgresBelumSelesai,
} from '../../services/cacheAwal';
import { useSesi } from '../../store/sesi';
import { Button } from './Button';
import { Card } from './Card';

/** Lanjutkan belajarmu: satu artikel belum selesai (paling atas). */
export function KartuLanjutkanBeranda() {
  const router = useRouter();
  const pengguna = useSesi((s) => s.pengguna);
  const [item, setItem] = useState<{
    id: string;
    judul: string;
    persen: number;
  } | null>(null);

  useEffect(() => {
    if (!pengguna) return;
    let terpasang = true;
    void (async () => {
      try {
        const [belum, artikel] = await denganBatasWaktu(
          (async () => {
            const b = await bacaProgresBelumSelesai(pengguna.id);
            const a = await bacaArtikelRingkasan();
            return [b, a] as const;
          })(),
          BATAS_MUAT_MS,
        );
        const pertama = belum[0];
        const judul = artikel.find((a) => a.id === pertama?.artikelId)?.judul;
        if (terpasang) {
          setItem(
            pertama && judul
              ? { id: pertama.artikelId, judul, persen: pertama.persen }
              : null,
          );
        }
      } catch {
        // Gagal/timeout ⇒ kartu tidak tampil, bukan Muatan selamanya.
        if (terpasang) setItem(null);
      }
    })();
    return () => {
      terpasang = false;
    };
  }, [pengguna]);

  if (!item) return null;
  return (
    <View className="mt-6">
      <Text className="mb-3 font-sans-bold text-[17px] leading-[24px] text-ink">
        {EDUKASI_LANJUTKAN_JUDUL}
      </Text>
      <Card>
        <View testID={`beranda-lanjutkan-${item.id}`} className="gap-2">
          <Text className="font-sans-bold text-[15px] leading-[22px] text-ink">
            {item.judul}
          </Text>
          <View className="h-2 overflow-hidden rounded-bar bg-grid-small">
            <View
              testID="beranda-lanjutkan-bar"
              className="h-2 bg-trace"
              style={{ width: `${item.persen}%` }}
            />
          </View>
          <Text className="font-sans text-[13px] leading-[18px] text-ink-muted">
            {EDUKASI_LANJUTKAN_PERSEN.replace(
              '{persen}',
              formatPersen(item.persen),
            )}
          </Text>
          <Button
            label={EDUKASI_LANJUTKAN_TOMBOL}
            varian="secondary"
            onPress={() => router.push(`/edukasi/artikel/${item.id}`)}
          />
        </View>
      </Card>
    </View>
  );
}

/** Kuis kilat: satu ketuk langsung mulai latihan (10 soal). */
export function KartuKuisKilat() {
  const router = useRouter();
  return (
    <View className="mt-6">
      <Card>
        <View testID="beranda-kuis-kilat" className="gap-2">
          <Text className="font-sans-bold text-[17px] leading-[24px] text-ink">
            {BERANDA_KUIS_KILAT_JUDUL}
          </Text>
          <Text className="font-sans text-[15px] leading-[22px] text-ink-muted">
            {BERANDA_KUIS_KILAT_ISI}
          </Text>
          <Button
            label={BERANDA_KUIS_KILAT_TOMBOL}
            onPress={() =>
              router.push({ pathname: '/kuis/[mode]', params: { mode: 'latihan' } })
            }
          />
        </View>
      </Card>
    </View>
  );
}

/** Mitos & Fakta: satu item per hari (indeks = tanggal), tanpa DB. */
export function KartuMitosFakta() {
  const [indeks, setIndeks] = useState(
    () => new Date().getDate() % MITOS_FAKTA.length,
  );
  const item = MITOS_FAKTA[indeks];
  return (
    <View className="mt-6">
      <Text className="mb-3 font-sans-bold text-[17px] leading-[24px] text-ink">
        {EDUKASI_MITOS_JUDUL}
      </Text>
      <Card>
        <View testID="beranda-mitos-fakta" className="gap-2">
          <Text className="font-sans-bold text-[15px] leading-[22px] text-ink">
            {item.pernyataan}
          </Text>
          <Text className="font-sans-bold text-[13px] leading-[18px] text-ink-muted">
            {item.benar ? EDUKASI_FAKTA_LABEL : EDUKASI_MITOS_LABEL}
          </Text>
          <Text className="font-sans text-[15px] leading-[22px] text-ink-muted">
            {item.penjelasan}
          </Text>
          <Button
            label={BERANDA_MITOS_LAINNYA}
            varian="secondary"
            onPress={() => setIndeks((i) => (i + 1) % MITOS_FAKTA.length)}
          />
        </View>
      </Card>
    </View>
  );
}
