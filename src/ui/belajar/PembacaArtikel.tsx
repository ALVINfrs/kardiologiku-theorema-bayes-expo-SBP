// Pembaca artikel (T-509, §14.2): bilah progres baca, perkiraan menit,
// glosarium inline [[istilah:...]] ⇒ bottom sheet, gambar
// berketerangan, callout, widget interaktif, cek-paham inline, blok
// video (DEC-64/65), "Tandai selesai" + "Kuis topik ini". Blok tak
// dikenal ⇒ notice, bukan crash. Tamu: progres hanya di memori sesi
// (§14.5) — tanpa tulis DB. "Tandai selesai" memberi XP + lencana
// (T-514, PRD §11.11) bila gulir ≥ 90% dan waktu baca cukup.
import { useEffect, useRef, useState } from 'react';
import { Linking, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Award, Check, Play } from 'lucide-react-native';
import { uraiBlok, type BlokArtikel } from '../../content/artikelSchema';
import { GLOSARIUM, type IstilahGlosarium } from '../../content/glosarium';
import {
  EDUKASI_BLOK_TAK_DIKENAL,
  EDUKASI_CALLOUT_INFO,
  EDUKASI_CALLOUT_PERINGATAN,
  EDUKASI_CALLOUT_TIPS,
  EDUKASI_DIVALIDASI,
  EDUKASI_DRAF_BELUM_DIVALIDASI,
  EDUKASI_GIF_GAGAL,
  EDUKASI_KUIS_TOPIK_INI,
  EDUKASI_MENIT_BACA,
  EDUKASI_PROGRES_BACA,
  EDUKASI_SUMBER_JUDUL,
  EDUKASI_TANDA_SELESAI,
  EDUKASI_TUTUP,
  PEMBACA_SUDAH_DIBACA,
  EDUKASI_VIDEO_GAGAL,
  EDUKASI_VIDEO_BUTUH_INTERNET,
  EDUKASI_VIDEO_EKSTERNAL,
  EDUKASI_VIDEO_OFFLINE,
  MUAT_VIDEO,
  EDUKASI_VIDEO_TONTON,
  GAMIFIKASI_LENCANA_BARU,
  XP_TAMBAH,
} from '../../content/strings';
import type {
  ArtikelRingkasan,
  ProgresBacaRepository,
} from '../../data/repositories/belajar';
import type { Pengguna } from '../../data/repositories/user';
import { namaLencana } from '../../engine/gamifikasi';
import * as layananBelajar from '../../services/belajar';
import { bacaProgresArtikel, bacaTopik } from '../../services/cacheAwal';
import { tandaiProgresLokal } from '../../services/cacheBelajar';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ProbBar } from '../components/ProbBar';
import { useReduceMotion } from '../useReduceMotion';
import { useTema } from '../useTema';
import { CekPaham } from './CekPaham';
import { EkgSlider } from './widget/EkgSlider';
import { KonduksiWidget } from './widget/KonduksiWidget';
import { BayesSlider } from './widget/BayesSlider';
import { NadiHitung } from './widget/NadiHitung';
import { BandingkanEkg } from './widget/BandingkanEkg';
import { ILUSTRASI, Ilustrasi } from './ilustrasi';
import { ilustrasiPertama } from './ilustrasiPertama';
import { RUANG_TAB_BAWAH } from '../theme';
import { BatasGalat } from '../components/BatasGalat';
import { Muatan } from '../components/Muatan';
import { BATAS_MUAT_MS, denganBatasWaktu } from '../../lib/batasWaktu';
import { catatKetuk, mulaiKetuk } from '../../lib/ketuk';
import { idVideoYoutube, miniaturYoutube } from '../../lib/youtube';
import { muatModul } from '../../lib/modulNative';
import { useEvent } from 'expo';
import { GambarAman } from '../components/GambarAman';
import { asetVideo } from './videoAset';
import { asetGif } from '../../content/gif';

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

// Pemutar inline video bundel (B7, DEC-68/DEC-72): expo-video VideoView +
// nativeControls; spinner saat memuat, teks galat bila gagal / assetId
// tidak dikenal. Dibungkus BatasGalat oleh BlokVideo.
// B22: expo-video dimuat malas — bila modul native ExpoVideo hilang
// di Expo Go HP, pemutar menampilkan teks galat (bukan redbox saat
// startup seperti ExpoCrypto). Hook useVideoPlayer hanya boleh
// dipanggil setelah modulnya ada ⇒ komponen dalam terpisah.
function PemutarVideoBundel({ assetId }: { assetId: string }) {
  const [pustaka, setPustaka] = useState<typeof import('expo-video') | null>(
    null,
  );
  const [gagal, setGagal] = useState(false);
  useEffect(() => {
    let hidup = true;
    (async () => {
      const m = await muatModul('expo-video', () => import('expo-video'));
      if (!hidup) return;
      if (m) setPustaka(m);
      else setGagal(true);
    })();
    return () => {
      hidup = false;
    };
  }, []);
  if (gagal) {
    return (
      <Text className="mt-2 font-sans text-[15px] leading-[22px] text-ink-muted">
        {EDUKASI_VIDEO_GAGAL}
      </Text>
    );
  }
  if (!pustaka) return <Muatan label={MUAT_VIDEO} />;
  return <PemutarVideoDalam pustaka={pustaka} assetId={assetId} />;
}

function PemutarVideoDalam({
  pustaka,
  assetId,
}: {
  pustaka: typeof import('expo-video');
  assetId: string;
}) {
  const sumber = asetVideo(assetId);
  const player = pustaka.useVideoPlayer(sumber);
  const { status } = useEvent(player, 'statusChange', {
    status: player.status,
  });
  if (sumber === null) {
    return (
      <Text className="mt-2 font-sans text-[15px] leading-[22px] text-ink-muted">
        {EDUKASI_VIDEO_GAGAL}
      </Text>
    );
  }
  return (
    <View
      testID={`video-pemutar-${assetId}`}
      className="mt-3 overflow-hidden rounded-card bg-paper"
    >
      <pustaka.VideoView
        player={player}
        style={{ width: '100%', aspectRatio: 16 / 9 }}
        nativeControls
        contentFit="contain"
      />
      {status === 'loading' || status === 'idle' ? (
        <Muatan label={MUAT_VIDEO} />
      ) : null}
      {status === 'error' ? (
        <Text className="mt-2 font-sans text-[15px] leading-[22px] text-ink-muted">
          {EDUKASI_VIDEO_GAGAL}
        </Text>
      ) : null}
    </View>
  );
}

// Kartu video eksternal YouTube (B7, DEC-70/DEC-79): terpisah jelas dari
// video bundel — label eksternal + thumbnail + tombol buka di YouTube.
// Thumbnail remote (i.ytimg.com) — bila gagal dimuat, tampil fallback
// (kotak + ikon Play), bukan blank. testID di pembungkus (pola B5:
// Image di-stub null di Jest).
function VideoEksternal({ url }: { url: string }) {
  const warna = useTema();
  const [gagal, setGagal] = useState(false);
  const videoId = idVideoYoutube(url);
  const miniatur = miniaturYoutube(url);
  return (
    <View
      testID={`video-eksternal-${videoId ?? 'tak-dikenal'}`}
      className="mt-3 gap-2"
    >
      <Text className="font-sans-bold text-[15px] leading-[22px] text-ink">
        {EDUKASI_VIDEO_EKSTERNAL}
      </Text>
      {miniatur && !gagal ? (
        <GambarAman
          source={{ uri: miniatur }}
          style={{ width: '100%', aspectRatio: 16 / 9 }}
          contentFit="cover"
          accessibilityLabel={EDUKASI_VIDEO_EKSTERNAL}
          onError={() => setGagal(true)}
        />
      ) : (
        <View
          className="w-full items-center justify-center rounded-card bg-grid-small"
          style={{ aspectRatio: 16 / 9 }}
        >
          <Play size={32} color={warna.inkMuted} />
        </View>
      )}
      <Text className="font-sans text-[15px] leading-[22px] text-ink-muted">
        {EDUKASI_VIDEO_BUTUH_INTERNET}
      </Text>
      <Button
        label={EDUKASI_VIDEO_TONTON}
        onPress={() => {
          if (url) void Linking.openURL(url);
        }}
      />
    </View>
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
        <VideoEksternal url={blok.url ?? ''} />
      ) : (
        <BatasGalat>
          <PemutarVideoBundel assetId={blok.assetId ?? ''} />
        </BatasGalat>
      )}
    </Card>
  );
}

// Blok GIF (B5, DEC-78): expo-image, aset bundel offline (tanpa cek
// offline — GIF tidak butuh internet). testID di pembungkus (pola
// PemutarVideoBundel B7: Image di-stub null di Jest).
function BlokGif({ blok }: { blok: Extract<BlokArtikel, { tipe: 'gif' }> }) {
  const sumber = asetGif(blok.asetId);
  if (sumber === null) {
    return (
      <Text className="mt-2 font-sans text-[15px] leading-[22px] text-ink-muted">
        {EDUKASI_GIF_GAGAL}
      </Text>
    );
  }
  return (
    <View
      testID={`gif-${blok.asetId}`}
      className="mt-3 overflow-hidden rounded-card bg-paper"
    >
      <GambarAman
        source={sumber}
        style={{ width: '100%', aspectRatio: 16 / 9 }}
        contentFit="contain"
        accessibilityLabel={blok.keterangan}
      />
      {blok.keterangan ? (
        <Text className="mt-2 font-sans text-[15px] leading-[22px] text-ink-muted">
          {blok.keterangan}
        </Text>
      ) : null}
    </View>
  );
}

export function PembacaArtikel({
  artikel,
  pengguna,
  offline = false,
}: {
  artikel: ArtikelRingkasan;
  pengguna: Pengguna | null;
  offline?: boolean;
}) {
  const router = useRouter();
  const reduceMotion = useReduceMotion();
  const warna = useTema();
  const [progres, setProgres] = useState(0);
  const [selesai, setSelesai] = useState(false);
  const [istilahTerbuka, setIstilahTerbuka] = useState<IstilahGlosarium | null>(null);
  const [waktuMulai] = useState(() => Date.now());
  const [xpDidapat, setXpDidapat] = useState(0);
  const [lencanaBaru, setLencanaBaru] = useState<string[]>([]);
  const [namaTopik, setNamaTopik] = useState<Record<string, string>>({});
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
      // R3-8: progres dari cache (bukan repo.muat langsung — muat tanpa
      // timeout/batas-waktu bisa menggantung selamanya sehingga selesai
      // tetap false walau sudah tersimpan di DB).
      const tersimpan = await denganBatasWaktu(
        bacaProgresArtikel(penggunaSaatIni.id, artikel.id),
        BATAS_MUAT_MS,
      ).catch(() => null);
      if (terpasang && tersimpan) {
        // R3-14: jangan pernah turunkan — bacaan basi (cache sebelum
        // ketuk / antrean lambat) tidak boleh mematikan lencana yang
        // sudah tampil optimistis sesudah ketuk, atau memundurkan
        // persen baca yang sudah dicapai lewat gulir.
        if (tersimpan.persen > progresRef.current) {
          setProgres(tersimpan.persen);
          progresRef.current = tersimpan.persen;
        }
        if (tersimpan.selesai === 1) setSelesai(true);
      }
    })();
    return () => {
      terpasang = false;
    };
  }, [pengguna, artikel.id]);

  const simpanProgres = (persen: number, sudahSelesai: boolean) => {
    if (!pengguna || !repoRef.current) return;
    // E2E-2: dulu fire-and-forget tanpa tangkapan — DB gagal jadi
    // unhandled rejection. Sekarang warn + lanjut (gulir tetap jalan).
    void repoRef.current
      .simpan(pengguna.id, artikel.id, persen, sudahSelesai ? 1 : 0)
      .catch((e: unknown) => console.warn('[pembaca] simpan progres gagal', e));
  };

  const tandaiSelesai = () => {
    const mulai = mulaiKetuk();
    setSelesai(true);
    setProgres(100);
    progresRef.current = 100;
    catatKetuk('tandai-selesai', mulai);
    if (!pengguna) return;
    // R3-18: tulis lokal dulu — cache progres jadi selesai=1 SEKETIKA
    // (sinkron), jadi buka-ulang artikel di sesi yang sama membaca
    // lencana walau tulis SQLite-nya masih dalam antrean. Tanpa ini,
    // efek mount baca-ulang dari cache/DB basi dan tombol muncul lagi.
    tandaiProgresLokal(pengguna.id, artikel.id);
    // E2E-2: simpan DULU lewat jalur minimal (repo progres + baca-balik),
    // SEBELUM muat topik/XP/lencana — di HP, muat topik saja timeout
    // (`[db-lambat] topik`) sehingga selesaikanArtikel tidak pernah jalan
    // dan progres tidak tersimpan. Hadiah (XP/lencana) best-effort
    // sesudahnya: boleh gagal tanpa membatalkan simpan. Umpan balik
    // (tombol jadi secondary) sudah tampil di atas.
    void (async () => {
      let sudahSebelumnya = false;
      let repoP: ProgresBacaRepository | null = null;
      try {
        repoP = repoRef.current ?? (await layananBelajar.buatProgresBacaRepository());
        repoRef.current = repoP;
        // R3-14: simpan dengan coba-ulang di latar (maks 5×, tiap
        // percobaan anggarannya sendiri) — JANGAN dibungkus satu
        // denganBatasWaktu: satu percobaan yang timeout bukan berarti
        // tulisnya gagal, antrean akhirnya kosong dan tulisnya
        // mendarat (bukti: XP 57 → 91). Lencana sudah tampil di atas;
        // yang dikejar di sini adalah DB-nya.
        const tandai = await layananBelajar.tandaiArtikelSelesaiDenganCobaUlang({
          pengguna,
          artikelId: artikel.id,
          repoProgres: repoP,
        });
        sudahSebelumnya = tandai.sudahSelesaiSebelumnya;
        if (!tandai.tersimpan) {
          // R3-14: simpan tidak terkonfirmasi sesudah 5 percobaan —
          // hadiah tetap jalan seperti dulu (best-effort); lencana
          // sudah tampil optimistis di atas. Putaran coba-ulang sudah
          // lewat, jadi tidak ada lagi yang bisa ditunggu di sini.
          console.warn('[pembaca] tandai-selesai gagal sesudah coba-ulang');
        }
      } catch (e) {
        console.warn('[pembaca] simpan tandai-selesai gagal', e);
        return;
      }
      try {
        // R3-8: daftar topik dari cache (bukan repo Topik — satu query
        // lebih sedikit di antrean sesudah simpan).
        const [daftarTopik, repoG, repoM, repoJ, repoS, repoL] =
          await denganBatasWaktu(
            Promise.all([
              bacaTopik(),
              layananBelajar.buatGamifikasiRepository(),
              layananBelajar.buatMasteryRepository(),
              layananBelajar.buatKuisJawabanRepository(),
              layananBelajar.buatKuisSkorRepository(),
              layananBelajar.buatLencanaRepository(),
            ]),
            BATAS_MUAT_MS,
          );
        setNamaTopik(Object.fromEntries(daftarTopik.map((t) => [t.id, t.nama])));
        if (sudahSebelumnya || !repoP) return;
        const hasil = await denganBatasWaktu(
          layananBelajar.beriHadiahArtikelSelesai({
            pengguna,
            progres: progresRef.current,
            waktuBacaMs: Date.now() - waktuMulai,
            menitBaca: artikel.menitBaca,
            topikIds: daftarTopik.map((t) => t.id),
            repoGamifikasi: repoG,
            repoMastery: repoM,
            repoProgres: repoP,
            repoJawaban: repoJ,
            repoSkor: repoS,
            repoLencana: repoL,
          }),
          BATAS_MUAT_MS,
        );
        setXpDidapat(hasil.xp);
        setLencanaBaru(hasil.lencanaBaru);
      } catch (e) {
        console.warn('[pembaca] hadiah tandai-selesai gagal', e);
      }
      // R3-18: tahap hadiah (beriXp/tandaiHariAktif/periksaLencana)
      // membatalkan cache pengguna — tulis lokal lagi supaya lencana
      // tetap selesai=1 di sesi ini walau tulis DB belum terkonfirmasi.
      tandaiProgresLokal(pengguna.id, artikel.id);
    })();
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
      className="flex-1 bg-paper px-6 pt-14"
      contentContainerStyle={{ paddingBottom: RUANG_TAB_BAWAH }}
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
      <View className="flex-row gap-3">
        <View
          testID={`artikel-gambar-${artikel.id}`}
          className="h-16 w-16 overflow-hidden rounded-card bg-paper"
        >
          <Ilustrasi id={ilustrasiPertama(artikel.blokJson)} mini />
        </View>
        <View className="flex-1">
          <Text className="font-display text-[28px] leading-[34px] text-ink">
            {artikel.judul}
          </Text>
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
        </View>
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
                  <BatasGalat key={`blok-${i}`}>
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
                  </BatasGalat>
                );
              case 'cek-paham':
                return <CekPaham key={`blok-${i}`} soalId={blok.soalId} pengguna={pengguna} />;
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
              case 'gif':
                return <BlokGif key={`blok-${i}`} blok={blok} />;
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
        {selesai ? (
          // R3-8: artikel yang sudah dibaca tampil sebagai lencana, bukan
          // tombol "Tandai selesai" lagi (Alvin: buka ulang artikel yang
          // sudah dibaca masih menampilkan tombol tandai).
          <View
            testID="pembaca-sudah-dibaca"
            accessibilityLabel={PEMBACA_SUDAH_DIBACA}
            className="flex-row items-center gap-3 rounded-chip border border-trace bg-trace-soft px-4 py-3"
          >
            <Check size={18} strokeWidth={2} color={warna.trace} />
            <Text className="flex-1 font-sans-bold text-[15px] leading-[22px] text-ink">
              {PEMBACA_SUDAH_DIBACA}
            </Text>
          </View>
        ) : (
          <Button
            label={EDUKASI_TANDA_SELESAI}
            onPress={tandaiSelesai}
            varian="primary"
          />
        )}
        <Button
          label={EDUKASI_KUIS_TOPIK_INI}
          varian="secondary"
          onPress={() =>
            router.push({ pathname: '/kuis', params: { topik: artikel.topikId } })
          }
        />
      </View>

      {xpDidapat > 0 || lencanaBaru.length > 0 ? (
        <View className="mt-4 gap-2" testID="pembaca-xp">
          {xpDidapat > 0 ? (
            <Text className="font-sans-bold text-[15px] leading-[22px] text-trace">
              {XP_TAMBAH.replace('{n}', String(xpDidapat))}
            </Text>
          ) : null}
          {lencanaBaru.map((id) => (
            <View key={id} className="flex-row items-center gap-3" testID={`pembaca-lencana-${id}`}>
              <Award size={18} strokeWidth={1.75} color={warna.trace} />
              <Text className="flex-1 font-sans-bold text-[15px] leading-[22px] text-ink">
                {`${GAMIFIKASI_LENCANA_BARU}: ${namaLencana(id, namaTopik)}`}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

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
