// Layar Berita publik (T-504, PRD §14): daftar tautan kurasi
// Pakar/Admin + feed (cache setelah dibuka). Nama sumber + tanggal
// selalu tampil. Pakar/Admin melihat tombol ke layar CRUD.
import { useEffect, useState } from 'react';
import { Linking, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  EDUKASI_BERITA_BUKA,
  EDUKASI_BERITA_JUDUL,
  EDUKASI_BERITA_KOSONG,
  EDUKASI_BERITA_TAMBAH,
  MUAT_BERITA,
} from '../../src/content/strings';
import { can } from '../../src/lib/rbac';
import { BATAS_MUAT_MS, denganBatasWaktu } from '../../src/lib/batasWaktu';
import {
  bacaFeedUrl,
  muatFeed,
  type Berita,
} from '../../src/services/berita';
import { bacaBerita } from '../../src/services/cacheAwal';
import { useSesi } from '../../src/store/sesi';
import { Button } from '../../src/ui/components/Button';
import { Card } from '../../src/ui/components/Card';
import { EmptyState } from '../../src/ui/components/EmptyState';
import { Muatan } from '../../src/ui/components/Muatan';
import { RUANG_TAB_BAWAH } from '../../src/ui/theme';

export default function LayarBerita() {
  const { push } = useRouter();
  const pengguna = useSesi((s) => s.pengguna);
  const [daftar, setDaftar] = useState<Berita[] | null>(null);

  useEffect(() => {
    let terpasang = true;
    void (async () => {
      try {
        // Feed (bila diatur): muat lalu tampilkan cache; gagal/timeout
        // (offline) ⇒ abaikan, daftar dari DB tetap tampil.
        const urlFeed = await denganBatasWaktu(
          bacaFeedUrl(),
          BATAS_MUAT_MS,
        ).catch(() => null);
        if (urlFeed) {
          await denganBatasWaktu(muatFeed(urlFeed), BATAS_MUAT_MS).catch(
            () => undefined,
          );
        }
        // R3-3: daftar dari cache (Gerbang sudah memuat) — urutan
        // feed-dulu tetap, penataan ulang ke lokal-dulu ada di R3-4.
        const rows = await denganBatasWaktu(bacaBerita(), BATAS_MUAT_MS);
        if (terpasang) setDaftar(rows);
      } catch {
        // B15: DB lambat/gagal ⇒ daftar kosong, bukan Muatan selamanya.
        console.warn('[db-lambat] berita DB lambat/gagal — tampilkan daftar kosong');
        if (terpasang) setDaftar([]);
      }
    })();
    return () => {
      terpasang = false;
    };
  }, []);

  const bolehKelola = can(pengguna ? pengguna.role : 'tamu', 'validasiKonten');

  return (
    <ScrollView className="flex-1 bg-paper px-6 pt-14" contentContainerStyle={{ paddingBottom: RUANG_TAB_BAWAH }}>
      <Text className="mb-4 font-display text-[24px] leading-[30px] text-ink">
        {EDUKASI_BERITA_JUDUL}
      </Text>
      {bolehKelola ? (
        <View className="mb-4">
          <Button label={EDUKASI_BERITA_TAMBAH} onPress={() => push('/pakar/berita')} />
        </View>
      ) : null}
      {daftar === null ? <Muatan label={MUAT_BERITA} /> : daftar.length === 0 ? (
        <EmptyState judul={EDUKASI_BERITA_JUDUL} isi={EDUKASI_BERITA_KOSONG} />
      ) : (
        <View className="gap-3">
          {daftar.map((b) => (
            <Card key={b.id}>
              <Text className="mb-1 font-sans-bold text-[15px] leading-[22px] text-ink">
                {b.judul}
              </Text>
              {b.ringkasan ? (
                <Text className="mb-2 font-sans text-[15px] leading-[22px] text-ink-muted">
                  {b.ringkasan}
                </Text>
              ) : null}
              <Text className="mb-3 font-sans text-[14px] leading-[20px] text-ink-muted">
                {[b.sumberNama, b.tanggal].filter((x) => x !== null && x !== '').join(' · ')}
              </Text>
              <Button
                label={EDUKASI_BERITA_BUKA}
                varian="secondary"
                onPress={() => void Linking.openURL(b.url)}
              />
            </Card>
          ))}
        </View>
      )}
    </ScrollView>
  );
}
