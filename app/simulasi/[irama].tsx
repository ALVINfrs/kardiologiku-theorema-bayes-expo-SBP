// T-406: pemutar simulasi (§12.6) — HeartView + EkgStrip sinkron satu jam.
// Jam = SharedValue lokal (ms); store hanya menyimpan irama/berjalan/kecepatan.
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useSharedValue } from 'react-native-reanimated';
import { KB } from '../../src/knowledge/seed';
import { buatJadwal, type BeatSchedule } from '../../src/sim/beatSchedule';
import { iramaDariId, modeDariIrama } from '../../src/sim/rhythms';
import {
  NAMA_BAGIAN_JANTUNG,
  SIMULASI_APA_TERJADI,
  SIMULASI_DETAK_BERIKUT,
  SIMULASI_HAPTIC,
  SIMULASI_IKUTI_IMPULS,
  SIMULASI_JALUR,
  SIMULASI_JEDA,
  SIMULASI_KALIPER,
  SIMULASI_KALIPER_NILAI,
  SIMULASI_KECEPATAN,
  SIMULASI_KONDUKSI,
  SIMULASI_LABEL_P,
  SIMULASI_LABEL_PR,
  SIMULASI_LABEL_QRS,
  SIMULASI_LABEL_QT,
  SIMULASI_LABEL_T,
  SIMULASI_NOTE,
  SIMULASI_PEMBULUH,
  SIMULASI_POTONGAN,
  SIMULASI_PUTAR,
  SIMULASI_REALISTIS,
  SIMULASI_RESET_KAMERA,
} from '../../src/content/strings';
import { useSimulasi, type KecepatanSimulasi } from '../../src/store/simulasi';
import type { LabelStrip } from '../../src/ui/sim/EkgStrip';
import { EkgStrip } from '../../src/ui/sim/EkgStrip';
import { HeartView } from '../../src/ui/sim/HeartView';
import { useReduceMotion } from '../../src/ui/useReduceMotion';
import { Button } from '../../src/ui/components/Button';
import { Card } from '../../src/ui/components/Card';
import { Chip } from '../../src/ui/components/Chip';
import { SectionTitle } from '../../src/ui/components/SectionTitle';

const DURASI_MS = 30000;
const INTERVAL_MS = 16;
const KECEPATAN: KecepatanSimulasi[] = [0.25, 0.5, 1];

function formatKecepatan(k: KecepatanSimulasi): string {
  return `${String(k).replace('.', ',')}x`;
}

// T-408: apakah satu tick jam melewati VENT_START (detak ventrikel)?
// Langkah ≤16 ms ⇒ paling banyak satu VENT_START per tick; baru bisa
// < lama saat putaran 30 dtk (DURASI_MS).
function ventTerlewati(schedule: BeatSchedule, lama: number, baru: number): boolean {
  return schedule.events.some(
    (e) =>
      e.kind === 'VENT_START' &&
      ((baru >= lama && e.tMs > lama && e.tMs <= baru) ||
        (baru < lama && (e.tMs > lama || e.tMs <= baru))),
  );
}

export default function Layar() {
  const { irama } = useLocalSearchParams<{ irama: string }>();
  const { replace } = useRouter();
  const id = typeof irama === 'string' ? irama : 'normal';
  const hipotesis = KB.hipotesis.find((h) => h.id === id);
  const berjalan = useSimulasi((s) => s.berjalan);
  const kecepatan = useSimulasi((s) => s.kecepatan);
  const haptic = useSimulasi((s) => s.haptic);
  const setBerjalan = useSimulasi((s) => s.setBerjalan);
  const setKecepatan = useSimulasi((s) => s.setKecepatan);
  const setHaptic = useSimulasi((s) => s.setHaptic);
  const reduceMotion = useReduceMotion();
  const { width } = useWindowDimensions();
  const lebarStrip = Math.min(320, width - 48);

  const waktu = useSharedValue(0);
  const jadwal = useMemo(
    () => buatJadwal(iramaDariId(hipotesis?.id ?? 'normal'), DURASI_MS, 1),
    [hipotesis?.id],
  );
  const mode = useMemo(() => modeDariIrama(hipotesis?.id ?? 'normal'), [hipotesis?.id]);

  // getTime/langkahDetak DITULIS SEBELUM useEffect (aturan
  // react-hooks/immutability: nilai yang dipakai effect tidak boleh diubah
  // oleh kode setelah effect).
  const getTime = () => waktu.value / 1000;
  const langkahDetak = (): void => {
    const tMs = waktu.value;
    const berikut = jadwal.events.find((e) => e.kind === 'VENT_START' && e.tMs > tMs);
    waktu.value = berikut ? berikut.tMs : 0;
  };

  // T-408: langkah manual = lompat ke detak berikut + paksa render ulang.
  // Counter nilainya tidak dibaca — di bawah reduceMotion, tick 2D mati,
  // interval EkgStrip mati, frameloop 3D 'demand', jadi tanpa render ulang
  // pemutar, lompatan jam tidak terlihat di mana pun.
  const [, setLangkah] = useState(0);
  const langkahManual = (): void => {
    langkahDetak();
    setLangkah((n) => n + 1);
  };

  const [tampilkanJalur, setTampilkanJalur] = useState(true);
  const [tampilkanPembuluh, setTampilkanPembuluh] = useState(true);
  const [potongan, setPotongan] = useState(false);
  const [ikutiImpuls, setIkutiImpuls] = useState(false);
  const [tembusPandang, setTembusPandang] = useState(true);
  const [label, setLabel] = useState<LabelStrip>({ p: false, qrs: false, t: false, pr: false, qt: false });
  const [caliper, setCaliper] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const [bagianDipilih, setBagianDipilih] = useState<string | null>(null);

  // Ganti irama → Siap (§12.6): berhenti + jam kembali ke 0.
  // waktu sengaja tidak masuk deps: SharedValue adalah ref stabil di
  // produksi; mock Jest membuat proxy baru tiap render, jadi memasukkannya
  // akan me-reset pemutar tiap render.
  /* eslint-disable react-hooks/exhaustive-deps */
  useEffect(() => {
    setBerjalan(false);
    waktu.value = 0;
  }, [id, setBerjalan]);
  /* eslint-enable react-hooks/exhaustive-deps */

  // Jam pemutar: interval 16 ms; diam saat jeda atau reduceMotion (T-408).
  // Tiap tick yang melewati VENT_START memberi getar ringan bila chip
  // Haptic aktif.
  /* eslint-disable react-hooks/exhaustive-deps -- waktu SharedValue (lihat atas); interval membaca kecepatan dari deps */
  useEffect(() => {
    if (!berjalan || reduceMotion) return undefined;
    const timer = setInterval(() => {
      const lama = waktu.value;
      const baru = (lama + INTERVAL_MS * kecepatan) % DURASI_MS;
      if (haptic && ventTerlewati(jadwal, lama, baru)) {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      waktu.value = baru;
    }, INTERVAL_MS);
    return () => clearInterval(timer);
  }, [berjalan, kecepatan, reduceMotion, haptic]);
  /* eslint-enable react-hooks/exhaustive-deps */

  // Id tidak dikenal → kembali ke daftar.
  useEffect(() => {
    if (!hipotesis) replace('/(tabs)/simulasi');
  }, [hipotesis, replace]);

  if (!hipotesis) return null;

  const ubahLabel = (kunci: keyof LabelStrip) => (): void => {
    setLabel((s) => ({ ...s, [kunci]: !s[kunci] }));
  };

  return (
    <ScrollView testID="pemutar-simulasi" contentContainerStyle={{ padding: 16, gap: 16 }}>
      <Text className="font-serif text-[22px] leading-[28px] text-ink">{hipotesis.nama}</Text>

      <View style={{ height: 320 }}>
        <HeartView
          schedule={jadwal}
          getTime={getTime}
          mode={mode}
          tampilkanLabel
          tembusPandang={tembusPandang}
          tampilkanJalur={tampilkanJalur}
          tampilkanPembuluh={tampilkanPembuluh}
          potongan={potongan}
          ikutiImpuls={ikutiImpuls}
          berjalan={berjalan}
          resetSignal={resetSignal}
          onPilihBagian={(idBagian) => setBagianDipilih(idBagian)}
        />
      </View>
      {bagianDipilih ? (
        <Text className="text-center font-sans-medium text-[15px] leading-[22px] text-ink">
          {NAMA_BAGIAN_JANTUNG[bagianDipilih] ?? bagianDipilih}
        </Text>
      ) : null}

      <EkgStrip schedule={jadwal} getTime={getTime} lebar={lebarStrip} label={label} caliper={caliper} testID="ekg-strip-simulasi" />
      <Text className="text-center font-sans text-[13px] leading-[18px] text-ink-muted">{SIMULASI_NOTE}</Text>
      {caliper ? (
        <Text className="text-center font-sans-medium text-[13px] leading-[18px] text-ink">
          {SIMULASI_KALIPER_NILAI}
        </Text>
      ) : null}

      <Card>
        <View className="gap-3">
          <Button
            label={berjalan ? SIMULASI_JEDA : SIMULASI_PUTAR}
            onPress={() => {
              if (reduceMotion) {
                langkahManual();
              } else {
                setBerjalan(!berjalan);
              }
            }}
          />
          <Button label={SIMULASI_DETAK_BERIKUT} varian="secondary" onPress={langkahManual} />
          <View className="flex-row flex-wrap gap-2">
            <Text className="w-full font-sans-medium text-[14px] leading-[20px] text-ink">
              {SIMULASI_KECEPATAN}
            </Text>
            {KECEPATAN.map((k) => (
              <Chip
                key={k}
                label={formatKecepatan(k)}
                aktif={kecepatan === k}
                onPress={() => setKecepatan(k)}
              />
            ))}
          </View>
          <View className="flex-row flex-wrap gap-2">
            <Chip label={SIMULASI_LABEL_P} aktif={label.p} onPress={ubahLabel('p')} />
            <Chip label={SIMULASI_LABEL_QRS} aktif={label.qrs} onPress={ubahLabel('qrs')} />
            <Chip label={SIMULASI_LABEL_T} aktif={label.t} onPress={ubahLabel('t')} />
            <Chip label={SIMULASI_LABEL_PR} aktif={label.pr} onPress={ubahLabel('pr')} />
            <Chip label={SIMULASI_LABEL_QT} aktif={label.qt} onPress={ubahLabel('qt')} />
            <Chip label={SIMULASI_KALIPER} aktif={caliper} onPress={() => setCaliper(!caliper)} />
          </View>
          <View className="flex-row flex-wrap gap-2">
            <Button
              label={SIMULASI_RESET_KAMERA}
              varian="secondary"
              onPress={() => setResetSignal((n) => n + 1)}
            />
            <Chip label={SIMULASI_HAPTIC} aktif={haptic} onPress={() => setHaptic(!haptic)} />
          </View>
          <View className="flex-row flex-wrap gap-2">
            <Chip label={SIMULASI_JALUR} aktif={tampilkanJalur} onPress={() => setTampilkanJalur(!tampilkanJalur)} />
            <Chip
              label={SIMULASI_PEMBULUH}
              aktif={tampilkanPembuluh}
              onPress={() => setTampilkanPembuluh(!tampilkanPembuluh)}
            />
            <Chip label={SIMULASI_POTONGAN} aktif={potongan} onPress={() => setPotongan(!potongan)} />
            <Chip label={SIMULASI_IKUTI_IMPULS} aktif={ikutiImpuls} onPress={() => setIkutiImpuls(!ikutiImpuls)} />
            <Chip label={SIMULASI_REALISTIS} aktif={!tembusPandang} onPress={() => setTembusPandang(false)} />
            <Chip label={SIMULASI_KONDUKSI} aktif={tembusPandang} onPress={() => setTembusPandang(true)} />
          </View>
        </View>
      </Card>

      <Card>
        <SectionTitle judul={SIMULASI_APA_TERJADI} />
        <Text className="font-sans text-[15px] leading-[22px] text-ink">{hipotesis.deskripsi}</Text>
        <Text className="mt-2 font-sans text-[13px] leading-[18px] text-ink-muted">{SIMULASI_NOTE}</Text>
      </Card>
    </ScrollView>
  );
}
