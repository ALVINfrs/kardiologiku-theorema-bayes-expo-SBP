// Layar Edukasi (T-502): 4 segmen — Belajar, Artikel, Kuis, Referensi
// (PRD §14.1, DESIGN §18). Artikel dibaca dari ArtikelRepository dan
// difilter lokal (cari + topik); Kuis (T-513) ⇒ pemilih mode.
// Ketuk baris artikel ⇒ pembaca (T-511: artikel seed kini ada di DB).
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  EDUKASI_ARTIKEL_KOSONG,
  EDUKASI_CARI,
  EDUKASI_JUDUL,
  EDUKASI_KUIS_HARI_INI,
  EDUKASI_KUIS_HARI_INI_MULAI,
  EDUKASI_SEGMENT_ARTIKEL,
  EDUKASI_SEGMENT_BELAJAR,
  EDUKASI_SEGMENT_KUIS,
  EDUKASI_SEGMENT_REFERENSI,
  EDUKASI_SEMUA,
  KUIS_JUDUL,
  KUIS_MODE_HARIAN_DESKRIPSI,
  MUAT_EDUKASI,
} from '../../src/content/strings';
import type { ArtikelRingkasan, Topik } from '../../src/data/repositories/belajar';
import { bacaArtikelRingkasan, bacaTopik } from '../../src/services/cacheAwal';
import { useSesi } from '../../src/store/sesi';
import { HubBelajar } from '../../src/ui/belajar/HubBelajar';
import { SegmenReferensi } from '../../src/ui/belajar/SegmenReferensi';
import { IKON_MODE } from '../../src/ui/belajar/ikonKuis';
import { MODE_KUIS } from '../../src/ui/belajar/modeKuis';
import { useTema } from '../../src/ui/useTema';
import { Button } from '../../src/ui/components/Button';
import { Card } from '../../src/ui/components/Card';
import { Chip } from '../../src/ui/components/Chip';
import { EmptyState } from '../../src/ui/components/EmptyState';
import { RUANG_TAB_BAWAH } from '../../src/ui/theme';
import { BatasGalat } from '../../src/ui/components/BatasGalat';
import { Muatan } from '../../src/ui/components/Muatan';
import { ARTIKEL } from '../../src/content/artikel';
import { Ilustrasi } from '../../src/ui/belajar/ilustrasi';
import { ilustrasiPertama } from '../../src/ui/belajar/ilustrasiPertama';
import { artikelSeedKeArtikel } from '../../src/data/seed';
import { BATAS_MUAT_MS, denganBatasWaktu } from '../../src/lib/batasWaktu';

type Segmen = 'belajar' | 'artikel' | 'kuis' | 'referensi';

const SEGMEN: { id: Segmen; label: string }[] = [
  { id: 'belajar', label: EDUKASI_SEGMENT_BELAJAR },
  { id: 'artikel', label: EDUKASI_SEGMENT_ARTIKEL },
  { id: 'kuis', label: EDUKASI_SEGMENT_KUIS },
  { id: 'referensi', label: EDUKASI_SEGMENT_REFERENSI },
];

export default function Layar() {
  const pengguna = useSesi((s) => s.pengguna);
  const router = useRouter();
  const warna = useTema();
  const IkonHarian = IKON_MODE.harian;
  const [segmen, setSegmen] = useState<Segmen>('belajar');
  const [artikel, setArtikel] = useState<ArtikelRingkasan[] | null>(null);
  const [topik, setTopik] = useState<Topik[]>([]);
  const [kueri, setKueri] = useState('');
  const [topikTerpilih, setTopikTerpilih] = useState<string | null>(null);
  // B4: tahap muat yang terukur (topik 33% → artikel 66%); undefined =
  // belum ada tahap terukur ⇒ Muatan tanpa persen.
  const [tahap, setTahap] = useState<number | undefined>(undefined);

  useEffect(() => {
    let terpasang = true;
    (async () => {
      // R3-3: baca dari cache (Gerbang sudah memuat) — fallback DB
      // di pembaca bila cache kosong; tetap dibatasi + fallback modul.
      let daftarTopik: Topik[] = [];
      try {
        daftarTopik = await denganBatasWaktu(bacaTopik(), BATAS_MUAT_MS);
      } catch {
        console.warn('[db-lambat] topik DB lambat/gagal — lanjut tanpa topik');
      }
      if (terpasang) setTahap(33);
      const mulaiArtikel = Date.now();
      let daftarArtikel: ArtikelRingkasan[] = [];
      try {
        daftarArtikel = await denganBatasWaktu(
          bacaArtikelRingkasan(),
          BATAS_MUAT_MS,
        );
      } catch {
        console.warn(
          '[db-lambat] daftar artikel DB lambat/gagal — fallback ke modul ARTIKEL',
        );
        daftarArtikel = ARTIKEL.map(artikelSeedKeArtikel);
      }
      console.log(
        '[edukasi] artikel',
        daftarArtikel.length,
        `${Date.now() - mulaiArtikel}ms`,
      );
      if (terpasang) setTahap(66);
      if (terpasang) {
        if (daftarArtikel.length === 0) {
          // B1: seed belum jalan (DB kosong) — hub tetap menampilkan modul kode.
          console.warn(
            '[seed-kosong] daftar artikel DB kosong — fallback ke modul ARTIKEL',
          );
          setArtikel(ARTIKEL.map(artikelSeedKeArtikel));
        } else {
          setArtikel(daftarArtikel);
        }
        setTopik(daftarTopik);
      }
    })();
    return () => {
      terpasang = false;
    };
  }, []);

  const tersaring = (artikel ?? []).filter(
    (a) =>
      (!topikTerpilih || a.topikId === topikTerpilih) &&
      (kueri.trim() === '' || a.judul.toLowerCase().includes(kueri.trim().toLowerCase())),
  );

  return (
    <ScrollView className="flex-1 bg-paper px-6 pt-14" contentContainerStyle={{ paddingBottom: RUANG_TAB_BAWAH }}>
      <Text className="font-display text-[28px] leading-[34px] text-ink">{EDUKASI_JUDUL}</Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-4" contentContainerStyle={{ paddingBottom: RUANG_TAB_BAWAH }}>
        <View className="flex-row gap-2">
          {SEGMEN.map((s) => (
            <Chip
              key={s.id}
              label={s.label}
              aktif={segmen === s.id}
              accessibilityLabel={`segmen-${s.id}`}
              onPress={() => setSegmen(s.id)}
            />
          ))}
        </View>
      </ScrollView>

      <View className="mt-4">
        {segmen === 'belajar' ? (
          <BatasGalat>
            <HubBelajar pengguna={pengguna} />
          </BatasGalat>
        ) : segmen === 'artikel' ? (
          <View className="gap-3">
            <TextInput
              placeholder={EDUKASI_CARI}
              value={kueri}
              onChangeText={setKueri}
              className="h-12 rounded-card border-[1.5px] border-line bg-surface px-4 font-sans text-[15px] text-ink"
            />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingBottom: RUANG_TAB_BAWAH }}>
              <View className="flex-row gap-2">
                <Chip
                  label={EDUKASI_SEMUA}
                  aktif={topikTerpilih === null}
                  onPress={() => setTopikTerpilih(null)}
                />
                {topik.map((t) => (
                  <Chip
                    key={t.id}
                    label={t.nama}
                    aktif={topikTerpilih === t.id}
                    onPress={() => setTopikTerpilih(topikTerpilih === t.id ? null : t.id)}
                  />
                ))}
              </View>
            </ScrollView>
            {artikel === null ? (
              <Muatan label={MUAT_EDUKASI} persen={tahap} />
            ) : tersaring.length === 0 ? (
              <EmptyState judul={EDUKASI_SEGMENT_ARTIKEL} isi={EDUKASI_ARTIKEL_KOSONG} />
            ) : (
              <View className="gap-3">
                {tersaring.map((a) => (
                  <Pressable
                    key={a.id}
                    testID={`artikel-${a.id}`}
                    accessibilityLabel={`buka-artikel-${a.id}`}
                    onPress={() => router.push(`/edukasi/artikel/${a.id}`)}
                  >
                    <Card>
                      <View className="flex-row gap-3">
                        <View
                          testID={`artikel-gambar-${a.id}`}
                          className="h-16 w-16 overflow-hidden rounded-card bg-paper"
                        >
                          <Ilustrasi id={ilustrasiPertama(a.blokJson)} mini />
                        </View>
                        <View className="flex-1">
                          <Text className="font-sans-bold text-[17px] leading-[24px] text-ink">
                            {a.judul}
                          </Text>
                          {a.ringkasan ? (
                            <Text className="mt-1 font-sans text-[15px] leading-[22px] text-ink-muted">
                              {a.ringkasan}
                            </Text>
                          ) : null}
                        </View>
                      </View>
                    </Card>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        ) : segmen === 'kuis' ? (
          <View className="gap-4">
            <Pressable
              testID="kuis-harian"
              accessibilityLabel="kuis-harian"
              onPress={() =>
                router.push({ pathname: '/kuis/[mode]', params: { mode: 'harian' } })
              }
            >
              <Card>
                <View className="flex-row items-center gap-3">
                  <View testID="kuis-harian-ikon">
                    <IkonHarian size={28} strokeWidth={1.75} color={warna.ink} />
                  </View>
                  <View className="flex-1">
                    <Text className="font-sans-bold text-[17px] leading-[24px] text-ink">
                      {EDUKASI_KUIS_HARI_INI}
                    </Text>
                    <Text className="font-sans text-[14px] leading-[20px] text-ink-muted">
                      {KUIS_MODE_HARIAN_DESKRIPSI}
                    </Text>
                    <Text className="font-sans-bold text-[14px] leading-[20px] text-ink">
                      {EDUKASI_KUIS_HARI_INI_MULAI}
                    </Text>
                  </View>
                </View>
              </Card>
            </Pressable>
            {MODE_KUIS.map((m) => {
              const Ikon = IKON_MODE[m.id];
              return (
                <Pressable
                  key={m.id}
                  testID={`kuis-mode-${m.id}`}
                  accessibilityLabel={`mode-${m.id}`}
                  onPress={() =>
                    router.push({ pathname: '/kuis/[mode]', params: { mode: m.id } })
                  }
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
            <Button label={KUIS_JUDUL} onPress={() => router.push('/kuis')} />
          </View>
        ) : (
          <SegmenReferensi />
        )}
      </View>
    </ScrollView>
  );
}
