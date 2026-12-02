// Pembaca artikel (T-509, §14.2): bilah progres baca, perkiraan menit,
// glosarium inline [[istilah:...]] ⇒ bottom sheet, gambar
// berketerangan, callout, widget interaktif, cek-paham inline, blok
// video (DEC-64/65), "Tandai selesai" + "Kuis topik ini". Blok tak
// dikenal ⇒ notice, bukan crash. Tamu: progres hanya di memori sesi
// (§14.5) — tanpa tulis DB.
import { useEffect, useRef, useState } from 'react';
import { Linking, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { uraiBlok, type BlokArtikel } from '../../content/artikelSchema';
import { GLOSARIUM, type IstilahGlosarium } from '../../content/glosarium';
import {
  EDUKASI_BLOK_TAK_DIKENAL,
  EDUKASI_CALLOUT_INFO,
  EDUKASI_CALLOUT_PERINGATAN,
  EDUKASI_CALLOUT_TIPS,
  EDUKASI_CEK_PAHAM_SEGERA,
  EDUKASI_DIVALIDASI,
  EDUKASI_DRAF_BELUM_DIVALIDASI,
  EDUKASI_KUIS_TOPIK_INI,
  EDUKASI_MENIT_BACA,
  EDUKASI_PROGRES_BACA,
  EDUKASI_SUMBER_JUDUL,
  EDUKASI_TANDA_SELESAI,
  EDUKASI_TUTUP,
  EDUKASI_VIDEO_BUNDEL_SEGERA,
  EDUKASI_VIDEO_BUTUH_INTERNET,
  EDUKASI_VIDEO_OFFLINE,
  EDUKASI_VIDEO_TONTON,
} from '../../content/strings';
import type { Artikel, ProgresBacaRepository } from '../../data/repositories/belajar';
import type { Pengguna } from '../../data/repositories/user';
import * as layananBelajar from '../../services/belajar';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ProbBar } from '../components/ProbBar';
import { useReduceMotion } from '../useReduceMotion';
import { EkgSlider } from './widget/EkgSlider';
import { KonduksiWidget } from './widget/KonduksiWidget';
import { BayesSlider } from './widget/BayesSlider';
import { NadiHitung } from './widget/NadiHitung';
import { BandingkanEkg } from './widget/BandingkanEkg';
import { ILUSTRASI, Ilustrasi } from './ilustrasi';

const GAYA_CALLOUT: Record<string, string> = {
  info: EDUKASI_CALLOUT_INFO,
  peringatan: EDUKASI_CALLOUT_PERINGATAN,
  tips: EDUKASI_CALLOUT_TIPS,
};

function cariIstilah(id: string): IstilahGlosarium | undefined {
  return GLOSARIUM.find((g) => g.id === id);
}

/** Paragraf dengan tautan glosarium [[istilah:id]] (ketuk ⇒ bottom sheet). */
function ParagrafIstilah({
  teks,
  onIstilah,
}: {
  teks: string;
  onIstilah: (id: string) => void;
}) {
  const bagian = teks.split(/\[\[istilah:([a-z0-9_-]+)\]\]/g);
  return (
    <Text className="font-sans text-[16px] leading-[26px] text-ink">
      {bagian.map((b, i) => {
        if (i % 2 === 1) {
          const istilah = cariIstilah(b);
          return (
            <Pressable
              key={`${b}-${i}`}
              testID={`istilah-${b}`}
              onPress={() => onIstilah(b)}
              accessibilityRole="button"
              accessibilityLabel={istilah?.istilah ?? b}
            >
              <Text className="font-sans-bold text-[16px] leading-[26px] text-trace underline">
                {istilah?.istilah ?? b}
              </Text>
            </Pressable>
          );
        }
        return <Text key={`teks-${i}`}>{b}</Text>;
      })}
    </Text>
  );
}

function BlokVideo({ blok, offline }: { blok: Extract<BlokArtikel, { tipe: 'video' }>; offline: boolean }) {
  return (
    <Card>
      <Text className="font-sans-bold text-[17px] leading-[24px] text-ink">{blok.judul}</Text>
      {blok.durasi ? (
        <Text className="mt-1 font-sans text-[15px] leading-[22px] text-ink-muted">
          {blok.durasi}
        </Text>
      ) : null}
      {offline ? (
        <Text className="mt-2 font-sans text-[15px] leading-[22px] text-ink-muted">
          {EDUKASI_VIDEO_OFFLINE}
        </Text>
      ) : blok.sumber === 'youtube' ? (
        <View className="mt-3 gap-2">
          <Text className="font-sans text-[15px] leading-[22px] text-ink-muted">
            {EDUKASI_VIDEO_BUTUH_INTERNET}
          </Text>
          <Button
            label={EDUKASI_VIDEO_TONTON}
            onPress={() => {
              if (blok.url) void Linking.openURL(blok.url);
            }}
          />
        </View>
      ) : (
        <Text className="mt-2 font-sans text-[15px] leading-[22px] text-ink-muted">
          {EDUKASI_VIDEO_BUNDEL_SEGERA}
        </Text>
      )}
    </Card>
  );
}

export function PembacaArtikel({
  artikel,
  pengguna,
  offline = false,
}: {
  artikel: Artikel;
  pengguna: Pengguna | null;
  offline?: boolean;
}) {
  const router = useRouter();
  const reduceMotion = useReduceMotion();
  const [progres, setProgres] = useState(0);
  const [selesai, setSelesai] = useState(false);
  const [istilahTerbuka, setIstilahTerbuka] = useState<IstilahGlosarium | null>(null);
  const repoRef = useRef<ProgresBacaRepository | null>(null);
  const progresRef = useRef(0);

  useEffect(() => {
    if (!pengguna) return;
    const penggunaSaatIni = pengguna;
    let terpasang = true;
    (async () => {
      const repo = await layananBelajar.buatProgresBacaRepository();
      if (!terpasang) return;
      repoRef.current = repo;
      const tersimpan = await repo.muat(penggunaSaatIni.id, artikel.id);
      if (terpasang && tersimpan) {
        setProgres(tersimpan.persen);
        progresRef.current = tersimpan.persen;
        setSelesai(tersimpan.selesai === 1);
      }
    })();
    return () => {
      terpasang = false;
    };
  }, [pengguna, artikel.id]);

  const simpanProgres = (persen: number, sudahSelesai: boolean) => {
    if (!pengguna || !repoRef.current) return;
    void repoRef.current.simpan(pengguna.id, artikel.id, persen, sudahSelesai ? 1 : 0);
  };

  const tandaiSelesai = () => {
    setSelesai(true);
    setProgres(100);
    progresRef.current = 100;
    simpanProgres(100, true);
  };

  let blokJson: unknown[];
  try {
    const terurai = JSON.parse(artikel.blokJson ?? '[]') as unknown;
    blokJson = Array.isArray(terurai) ? terurai : [];
  } catch {
    blokJson = [];
  }

  return (
    <ScrollView
      testID="pembaca-gulir"
      className="flex-1 bg-paper px-6 pb-8 pt-14"
      onScroll={(e) => {
        const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
        const total = contentSize.height - layoutMeasurement.height;
        const persen =
          total > 0
            ? Math.min(100, Math.max(0, Math.round((contentOffset.y / total) * 100)))
            : 100;
        setProgres(persen);
        progresRef.current = persen;
      }}
      onScrollEndDrag={() => simpanProgres(progresRef.current, selesai)}
      onMomentumScrollEnd={() => simpanProgres(progresRef.current, selesai)}
      scrollEventThrottle={100}
    >
      <Text className="font-display text-[28px] leading-[34px] text-ink">{artikel.judul}</Text>
      <View className="mt-2 flex-row flex-wrap gap-2">
        <Text className="font-sans text-[15px] leading-[22px] text-ink-muted">
          {`${artikel.menitBaca} ${EDUKASI_MENIT_BACA}`}
        </Text>
        {artikel.divalidasi === 1 ? (
          <Text className="font-sans-bold text-[15px] leading-[22px] text-ink">
            {EDUKASI_DIVALIDASI}
          </Text>
        ) : null}
        {artikel.status === 'draf' ? (
          <Text className="font-sans-bold text-[15px] leading-[22px] text-ink">
            {EDUKASI_DRAF_BELUM_DIVALIDASI}
          </Text>
        ) : null}
      </View>

      <View className="mt-4">
        <ProbBar nama={EDUKASI_PROGRES_BACA} persen={progres} keparahan="rendah" />
      </View>

      <View className="mt-4 gap-4">
        {blokJson.length === 0 ? (
          <Text className="font-sans text-[15px] leading-[22px] text-ink-muted">
            {EDUKASI_BLOK_TAK_DIKENAL}
          </Text>
        ) : (
          blokJson.map((mentah, i) => {
            const blok = uraiBlok(mentah);
            if (!blok) {
              return (
                <Text
                  key={`tak-dikenal-${i}`}
                  className="font-sans text-[15px] leading-[22px] text-ink-muted"
                >
                  {EDUKASI_BLOK_TAK_DIKENAL}
                </Text>
              );
            }
            switch (blok.tipe) {
              case 'judul':
                return (
                  <Text
                    key={`blok-${i}`}
                    className={
                      blok.level === 2
                        ? 'font-display text-[24px] leading-[30px] text-ink'
                        : 'font-display text-[20px] leading-[26px] text-ink'
                    }
                  >
                    {blok.teks}
                  </Text>
                );
              case 'paragraf':
                return (
                  <ParagrafIstilah
                    key={`blok-${i}`}
                    teks={blok.teks}
                    onIstilah={(id) => {
                      const istilah = cariIstilah(id);
                      if (istilah) setIstilahTerbuka(istilah);
                    }}
                  />
                );
              case 'gambar':
                return (
                  <Card key={`blok-${i}`}>
                    {blok.ilustrasiId && ILUSTRASI[blok.ilustrasiId] ? (
                      <Ilustrasi id={blok.ilustrasiId} />
                    ) : (
                      <Text className="font-sans text-[15px] leading-[22px] text-ink-muted">
                        {blok.alt}
                      </Text>
                    )}
                    {blok.keterangan ? (
                      <Text className="mt-1 font-sans text-[15px] leading-[22px] text-ink">
                        {blok.keterangan}
                      </Text>
                    ) : null}
                  </Card>
                );
              case 'callout':
                return (
                  <Card key={`blok-${i}`}>
                    <Text className="font-sans-bold text-[15px] leading-[22px] text-ink">
                      {GAYA_CALLOUT[blok.gaya] ?? blok.gaya}
                    </Text>
                    <Text className="mt-1 font-sans text-[15px] leading-[22px] text-ink">
                      {blok.teks}
                    </Text>
                  </Card>
                );
              case 'daftar':
                return (
                  <View key={`blok-${i}`} className="gap-1">
                    {blok.butir.map((b, j) => (
                      <Text
                        key={`butir-${j}`}
                        className="font-sans text-[16px] leading-[26px] text-ink"
                      >
                        {blok.berurut ? `${j + 1}. ${b}` : `• ${b}`}
                      </Text>
                    ))}
                  </View>
                );
              case 'interaktif':
                return (
                  <View key={`blok-${i}`}>
                    {blok.widget === 'ekg-slider' ? (
                      <EkgSlider />
                    ) : blok.widget === 'konduksi' ? (
                      <KonduksiWidget />
                    ) : blok.widget === 'bayes-slider' ? (
                      <BayesSlider {...(blok.props as object)} />
                    ) : blok.widget === 'nadi-hitung' ? (
                      <NadiHitung />
                    ) : (
                      <BandingkanEkg />
                    )}
                  </View>
                );
              case 'cek-paham':
                return (
                  <Card key={`blok-${i}`}>
                    <Text className="font-sans text-[15px] leading-[22px] text-ink-muted">
                      {EDUKASI_CEK_PAHAM_SEGERA}
                    </Text>
                  </Card>
                );
              case 'sumber':
                return (
                  <View key={`blok-${i}`} className="gap-1">
                    <Text className="font-sans-bold text-[15px] leading-[22px] text-ink">
                      {EDUKASI_SUMBER_JUDUL}
                    </Text>
                    {blok.sumberIds.map((s) => (
                      <Text
                        key={s}
                        className="font-sans text-[15px] leading-[22px] text-ink-muted"
                      >
                        {s}
                      </Text>
                    ))}
                  </View>
                );
              case 'video':
                return <BlokVideo key={`blok-${i}`} blok={blok} offline={offline} />;
              default:
                return (
                  <Text
                    key={`blok-${i}`}
                    className="font-sans text-[15px] leading-[22px] text-ink-muted"
                  >
                    {EDUKASI_BLOK_TAK_DIKENAL}
                  </Text>
                );
            }
          })
        )}
      </View>

      <View className="mt-6 gap-3">
        <Button
          label={EDUKASI_TANDA_SELESAI}
          onPress={tandaiSelesai}
          varian={selesai ? 'secondary' : 'primary'}
        />
        <Button
          label={EDUKASI_KUIS_TOPIK_INI}
          varian="secondary"
          onPress={() =>
            router.push({ pathname: '/kuis', params: { topik: artikel.topikId } })
          }
        />
      </View>

      <Modal
        visible={istilahTerbuka !== null}
        transparent
        animationType={reduceMotion ? 'none' : 'slide'}
        onRequestClose={() => setIstilahTerbuka(null)}
      >
        <View className="flex-1 justify-end bg-black/40">
          <View testID="lembar-glosarium" className="rounded-t-card bg-surface p-6">
            <Text className="font-sans-bold text-[20px] leading-[26px] text-ink">
              {istilahTerbuka?.istilah ?? ''}
            </Text>
            <Text className="mt-2 font-sans text-[16px] leading-[26px] text-ink">
              {istilahTerbuka?.definisi ?? ''}
            </Text>
            <View className="mt-4">
              <Button label={EDUKASI_TUTUP} onPress={() => setIstilahTerbuka(null)} />
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}
