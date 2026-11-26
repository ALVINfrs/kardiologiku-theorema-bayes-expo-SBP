// T-406: pemutar simulasi (§12.6) — HeartView + EkgStrip sinkron satu jam.
// Jam = SharedValue lokal (ms); store hanya menyimpan irama/berjalan/kecepatan.
// T-412: badan pemutar diekstrak dari app/simulasi/[irama].tsx agar dipakai
// dua pintu masuk — tab Simulasi (3D-first ala mockup) dan route deep link.
// Pemilih irama (dropdown ala `rhythmSelect` mockup) pertama di Card kontrol.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StatusBar, Text, useWindowDimensions, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { ChevronDown } from 'lucide-react-native';
import { useSharedValue } from 'react-native-reanimated';
import { KB } from '../../knowledge/seed';
import { buatJadwal, type BeatKind, type BeatSchedule } from '../../sim/beatSchedule';
import { faseDariJalur, posisiImpuls } from '../../sim/konduksi';
import { iramaDariId, modeDariIrama } from '../../sim/rhythms';
import { infoDariIdBagian } from '../../content/infoBagian';
import { CIRI_IRAMA } from '../../content/ciriIrama';
import { MEKANISME_IRAMA } from '../../content/mekanismeIrama';
import {
  SIMULASI_APA_TERJADI,
  SIMULASI_BAGIAN_TUTUP,
  SIMULASI_DENYUT,
  SIMULASI_DETAK_BERIKUT,
  SIMULASI_FASE,
  SIMULASI_HAPTIC,
  SIMULASI_IKUTI_IMPULS,
  SIMULASI_JALUR,
  SIMULASI_JEDA,
  SIMULASI_KALIPER,
  SIMULASI_KALIPER_NILAI,
  SIMULASI_KECEPATAN,
  SIMULASI_KETUK_INFO,
  SIMULASI_KONDUKSI,
  SIMULASI_LABEL_P,
  SIMULASI_LABEL_PR,
  SIMULASI_LABEL_QRS,
  SIMULASI_LABEL_QT,
  SIMULASI_LABEL_T,
  SIMULASI_LEGENDA_ART,
  SIMULASI_LEGENDA_EKTOPIK,
  SIMULASI_LEGENDA_IMPULS,
  SIMULASI_LEGENDA_KATUP,
  SIMULASI_LEGENDA_KENT,
  SIMULASI_LEGENDA_KORONER,
  SIMULASI_LEGENDA_OTOT,
  SIMULASI_LEGENDA_PILIH,
  SIMULASI_LEGENDA_VEN,
  SIMULASI_MEKA_ANGKA,
  SIMULASI_MEKA_EKG,
  SIMULASI_MEKA_JALUR,
  SIMULASI_MODE_KATUP_JELAS,
  SIMULASI_MODE_KONDUKSI_JELAS,
  SIMULASI_MODE_REALISTIS_JELAS,
  SIMULASI_NOTE,
  SIMULASI_PEMBULUH,
  SIMULASI_PILIH_IRAMA,
  SIMULASI_POTONGAN,
  SIMULASI_PR,
  SIMULASI_PUTAR,
  SIMULASI_QRS,
  SIMULASI_QTC,
  SIMULASI_REALISTIS,
  SIMULASI_RESET_KAMERA,
  SIMULASI_TUR_MULAI,
} from '../../content/strings';
import { useSimulasi, type KecepatanSimulasi } from '../../store/simulasi';
import type { LabelStrip } from './EkgStrip';
import { EkgStrip } from './EkgStrip';
import { HeartView } from './HeartView';
import { TurSimulasi } from './TurSimulasi';
import { warnaSimulasi } from '../theme';
import { useReduceMotion } from '../useReduceMotion';
import { useTema } from '../useTema';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Chip } from '../components/Chip';
import { SectionTitle } from '../components/SectionTitle';

const DURASI_MS = 30000;
const INTERVAL_MS = 16;
const KECEPATAN: KecepatanSimulasi[] = [0.25, 0.5, 1];
// T-411: legenda warna (mockup `.legend`, dipangkas ke yang dirender app).
const LEGENDA: { label: string; warna: string }[] = [
  { label: SIMULASI_LEGENDA_OTOT, warna: warnaSimulasi.heartRest },
  { label: SIMULASI_LEGENDA_KORONER, warna: warnaSimulasi.vesselCor },
  { label: SIMULASI_LEGENDA_ART, warna: warnaSimulasi.vesselArt },
  { label: SIMULASI_LEGENDA_VEN, warna: warnaSimulasi.vesselVen },
  { label: SIMULASI_LEGENDA_KATUP, warna: warnaSimulasi.heartRest },
  { label: SIMULASI_LEGENDA_PILIH, warna: warnaSimulasi.impulse },
  { label: SIMULASI_LEGENDA_IMPULS, warna: warnaSimulasi.impulse },
  { label: SIMULASI_LEGENDA_KENT, warna: warnaSimulasi.accessory },
  { label: SIMULASI_LEGENDA_EKTOPIK, warna: warnaSimulasi.ectopic },
];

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

// T-417: keterangan fungsi tiap mode tampilan (dari perilaku setView
// mockup — bukan klaim klinis).
const KETERANGAN_MODE: Record<'realistis' | 'konduksi' | 'katup', string> = {
  realistis: SIMULASI_MODE_REALISTIS_JELAS,
  konduksi: SIMULASI_MODE_KONDUKSI_JELAS,
  katup: SIMULASI_MODE_KATUP_JELAS,
};

export function PemutarSimulasi({
  iramaId,
  onPilihIrama,
}: {
  iramaId: string;
  onPilihIrama: (id: string) => void;
}) {
  const hipotesis = KB.hipotesis.find((h) => h.id === iramaId);
  const berjalan = useSimulasi((s) => s.berjalan);
  const kecepatan = useSimulasi((s) => s.kecepatan);
  const haptic = useSimulasi((s) => s.haptic);
  const setBerjalan = useSimulasi((s) => s.setBerjalan);
  const setKecepatan = useSimulasi((s) => s.setKecepatan);
  const setHaptic = useSimulasi((s) => s.setHaptic);
  const reduceMotion = useReduceMotion();
  const { width } = useWindowDimensions();
  const warna = useTema();
  const lebarStrip = Math.min(320, width - 48);

  const waktu = useSharedValue(0);
  const jadwal = useMemo(
    () => buatJadwal(iramaDariId(hipotesis?.id ?? 'normal'), DURASI_MS, 1),
    [hipotesis?.id],
  );
  const mode = useMemo(() => modeDariIrama(hipotesis?.id ?? 'normal'), [hipotesis?.id]);
  // T-411: spesifikasi irama untuk readouts (Denyut/PR/QRS/QTc).
  const spec = useMemo(() => iramaDariId(hipotesis?.id ?? 'normal'), [hipotesis?.id]);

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

  // T-411: fase impuls readout — diperbarui di interval jam, paling cepat
  // tiap 500 ms (bukan per frame). Didefinisikan sebelum effect jam.
  const terakhirFaseRef = useRef(0);
  const [faseKini, setFaseKini] = useState(() =>
    faseDariJalur(posisiImpuls(jadwal, 0)?.jalurId ?? null),
  );

  const [tampilkanJalur, setTampilkanJalur] = useState(true);
  const [tampilkanPembuluh, setTampilkanPembuluh] = useState(true);
  // T-417: satu mode tampilan eksklusif ala mockup (btnViewReal/Cond/Valve
  // + setView tunggal) — default Realistis (mockup setView('realistis')).
  // tembusPandang/potongan diturunkan dari mode dan diteruskan ke
  // HeartView seperti sebelumnya (props HeartView tidak berubah).
  const [modeTampilan, setModeTampilan] = useState<'realistis' | 'konduksi' | 'katup'>(
    'realistis',
  );
  const tembusPandang = modeTampilan === 'konduksi';
  const potongan = modeTampilan === 'katup';
  const [ikutiImpuls, setIkutiImpuls] = useState(false);
  const [label, setLabel] = useState<LabelStrip>({ p: false, qrs: false, t: false, pr: false, qt: false });
  const [caliper, setCaliper] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const [bagianDipilih, setBagianDipilih] = useState<string | null>(null);
  // T-412: pemilih irama (dropdown ala `rhythmSelect` mockup).
  const [pemilihTerbuka, setPemilihTerbuka] = useState(false);

  // T-410: tur terpandu — pemutar pemilik state tur; TurSimulasi hanya
  // mengatur jam/sorotan lewat callback. Ditulis sebelum useEffect (aturan
  // immutability T-406: pindahKe mengubah waktu.value).
  const [turAktif, setTurAktif] = useState(false);
  const [sorotanTur, setSorotanTur] = useState<BeatKind | undefined>(undefined);
  const berjalanSebelumTur = useRef(false);
  const mulaiTur = (): void => {
    berjalanSebelumTur.current = berjalan;
    setBerjalan(false);
    setTurAktif(true);
  };
  const tutupTur = (): void => {
    setTurAktif(false);
    setSorotanTur(undefined);
    if (berjalanSebelumTur.current) {
      setBerjalan(true);
    }
  };
  const pindahKe = (tMs: number): void => {
    waktu.value = tMs;
    setLangkah((n) => n + 1);
  };

  // Ganti irama → jam kembali ke 0 (mockup: simTime = 0), tetapi
  // BERJALAN tetap apa adanya — mockup setRhythm tidak menyentuh
  // `playing` (Ruling R2: menyimpang dari PRD §12.6 "ganti irama → Siap"
  // demi paritas mockup). Kecuali reduceMotion: sim diam.
  // waktu sengaja tidak masuk deps: SharedValue adalah ref stabil di
  // produksi; mock Jest membuat proxy baru tiap render, jadi memasukkannya
  // akan me-reset pemutar tiap render.
  /* eslint-disable react-hooks/exhaustive-deps */
  useEffect(() => {
    waktu.value = 0;
    if (reduceMotion) setBerjalan(false);
  }, [iramaId, setBerjalan, reduceMotion]);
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
      // T-411: fase impuls diperbarui paling cepat tiap 500 ms; 500 ms
      // pertama loop selalu diperbarui (jam mulai dari 0 / putaran ulang).
      if (baru < 500 || baru - terakhirFaseRef.current >= 500) {
        terakhirFaseRef.current = baru;
        setFaseKini(faseDariJalur(posisiImpuls(jadwal, baru)?.jalurId ?? null));
      }
      waktu.value = baru;
    }, INTERVAL_MS);
    return () => clearInterval(timer);
  }, [berjalan, kecepatan, reduceMotion, haptic]);
  /* eslint-enable react-hooks/exhaustive-deps */

  if (!hipotesis) return null;

  // T-411: kartu detail bagian yang diketuk (bila id-nya dikenal).
  const infoBagian = bagianDipilih ? infoDariIdBagian(bagianDipilih) : undefined;
  // Saat jeda, fase dihitung langsung dari jam (bukan state) — akurat
  // setelah ganti irama / lompat detak tanpa render interval.
  const faseTampil = berjalan
    ? faseKini
    : faseDariJalur(posisiImpuls(jadwal, getTime() * 1000)?.jalurId ?? null);

  const ubahLabel = (kunci: keyof LabelStrip) => (): void => {
    setLabel((s) => ({ ...s, [kunci]: !s[kunci] }));
  };

  // T-414: padding atas = 16 + tinggi status bar (Android, layar penuh)
  // supaya judul tidak tertutup jam/status bar.
  return (
    <ScrollView
      testID="pemutar-simulasi"
      contentContainerStyle={{
        padding: 16,
        gap: 16,
        paddingTop: 16 + (StatusBar.currentHeight ?? 0),
      }}
    >
      <Text className="font-serif text-[22px] leading-[28px] text-ink">{hipotesis.nama}</Text>
      <Text className="text-center font-sans text-[13px] leading-[18px] text-ink-muted">
        {SIMULASI_KETUK_INFO}
      </Text>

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
          bagianDipilih={bagianDipilih}
          sorotan={turAktif ? sorotanTur : undefined}
          // T-415: tombol zoom/reset mengakhiri ikuti-impuls (endFollow mockup).
          onAkhiriIkuti={() => setIkutiImpuls(false)}
          onPilihBagian={(idBagian) => setBagianDipilih(idBagian)}
        />
      </View>
      {turAktif ? (
        <TurSimulasi
          iramaId={hipotesis.id}
          schedule={jadwal}
          onPindahKe={pindahKe}
          onJeda={() => setBerjalan(false)}
          onSorotan={setSorotanTur}
          onKeluar={tutupTur}
        />
      ) : null}
      {infoBagian ? (
        <Card>
          <Text className="font-serif text-[18px] leading-[24px] text-ink">{infoBagian.nama}</Text>
          <Text className="mt-1 font-sans text-[15px] leading-[22px] text-ink">
            {infoBagian.desk}
          </Text>
          <Text className="mt-1 font-sans text-[14px] leading-[20px] text-ink-muted">
            {`Peran: ${infoBagian.peran}`}
          </Text>
          <View className="mt-3">
            <Button
              label={SIMULASI_BAGIAN_TUTUP}
              varian="secondary"
              onPress={() => setBagianDipilih(null)}
            />
          </View>
        </Card>
      ) : null}

      <Card>
        <View className="gap-3">
          {/* T-412: pemilih irama — pertama di kontrol, seperti
          `rhythmSelect` di `.sim-controls` mockup. */}
          <Button
            label={hipotesis.nama}
            varian="secondary"
            ikon={<ChevronDown size={18} strokeWidth={1.75} color={warna.trace} />}
            accessibilityLabel={SIMULASI_PILIH_IRAMA}
            onPress={() => setPemilihTerbuka((b) => !b)}
          />
          {pemilihTerbuka ? (
            <View>
              {KB.hipotesis.map((h) => (
                <Pressable
                  key={h.id}
                  testID={`pemilih-irama-opsi-${h.id}`}
                  accessibilityLabel={h.nama}
                  accessibilityRole="button"
                  onPress={() => {
                    onPilihIrama(h.id);
                    setPemilihTerbuka(false);
                  }}
                  className="h-12 flex-row items-center px-3"
                >
                  <Text
                    className={
                      h.id === hipotesis.id
                        ? 'font-sans-medium text-[15px] leading-[22px] text-trace'
                        : 'font-sans text-[15px] leading-[22px] text-ink'
                    }
                  >
                    {h.nama}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : null}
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
          {turAktif ? null : (
            <Button label={SIMULASI_TUR_MULAI} varian="secondary" onPress={mulaiTur} />
          )}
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
            <Chip
              label={SIMULASI_POTONGAN}
              aktif={modeTampilan === 'katup'}
              onPress={() => setModeTampilan('katup')}
            />
            <Chip label={SIMULASI_IKUTI_IMPULS} aktif={ikutiImpuls} onPress={() => setIkutiImpuls(!ikutiImpuls)} />
            <Chip
              label={SIMULASI_REALISTIS}
              aktif={modeTampilan === 'realistis'}
              onPress={() => setModeTampilan('realistis')}
            />
            <Chip
              label={SIMULASI_KONDUKSI}
              aktif={modeTampilan === 'konduksi'}
              onPress={() => setModeTampilan('konduksi')}
            />
          </View>
          {/* T-417: keterangan fungsi mode aktif (Alvin: "fungsinya apa"). */}
          <Text className="mt-2 font-sans text-[13px] leading-[18px] text-ink-muted">
            {KETERANGAN_MODE[modeTampilan]}
          </Text>
        </View>
      </Card>

      <EkgStrip schedule={jadwal} getTime={getTime} lebar={lebarStrip} label={label} caliper={caliper} testID="ekg-strip-simulasi" />
      <Text className="text-center font-sans text-[13px] leading-[18px] text-ink-muted">{SIMULASI_NOTE}</Text>
      {caliper ? (
        <Text className="text-center font-sans-medium text-[13px] leading-[18px] text-ink">
          {SIMULASI_KALIPER_NILAI}
        </Text>
      ) : null}

      {/* Readouts (T-411, ala mockup `.readouts`): nilai statis dari spec + */}
      {/* fase impuls live. Nilai adalah satu-satunya child Text-nya. */}
      <View className="flex-row flex-wrap gap-3">
        <View>
          <Text className="font-sans text-[11px] leading-[16px] text-ink-muted">{SIMULASI_DENYUT}</Text>
          <Text testID="bacaan-denyut" className="font-mono-bold text-[15px] leading-[20px] text-ink">
            {`${spec.bpm} bpm`}
          </Text>
        </View>
        <View>
          <Text className="font-sans text-[11px] leading-[16px] text-ink-muted">{SIMULASI_PR}</Text>
          <Text testID="bacaan-pr" className="font-mono-bold text-[15px] leading-[20px] text-ink">
            {spec.pr === null ? '—' : `${spec.pr} ms`}
          </Text>
        </View>
        <View>
          <Text className="font-sans text-[11px] leading-[16px] text-ink-muted">{SIMULASI_QRS}</Text>
          <Text testID="bacaan-qrs" className="font-mono-bold text-[15px] leading-[20px] text-ink">
            {`${spec.qrs} ms`}
          </Text>
        </View>
        <View>
          <Text className="font-sans text-[11px] leading-[16px] text-ink-muted">{SIMULASI_QTC}</Text>
          <Text testID="bacaan-qtc" className="font-mono-bold text-[15px] leading-[20px] text-ink">
            {spec.qtc === null ? '—' : `${spec.qtc} ms`}
          </Text>
        </View>
        <View>
          <Text className="font-sans text-[11px] leading-[16px] text-ink-muted">{SIMULASI_FASE}</Text>
          <Text testID="bacaan-fase" className="font-mono-bold text-[15px] leading-[20px] text-ink">
            {faseTampil}
          </Text>
        </View>
      </View>

      {/* Legenda warna (T-411, ala mockup `.legend`). */}
      <View className="flex-row flex-wrap gap-2">
        {LEGENDA.map((l) => (
          <View key={l.label} className="flex-row items-center gap-1">
            <View style={{ width: 12, height: 12, backgroundColor: l.warna }} />
            <Text className="font-sans text-[12px] leading-[16px] text-ink-muted">{l.label}</Text>
          </View>
        ))}
      </View>

      <Card>
        <SectionTitle judul={SIMULASI_APA_TERJADI} />
        <Text className="font-sans text-[15px] leading-[22px] text-ink">{hipotesis.deskripsi}</Text>
        <Text className="mt-2 font-sans text-[15px] leading-[22px] text-ink-muted">{CIRI_IRAMA[hipotesis.id]}</Text>
        {/* T-419: penjelasan mekanisme super detail (seed + PRD §12). */}
        <Text className="mt-4 font-sans-medium text-[15px] leading-[22px] text-ink">
          {SIMULASI_MEKA_JALUR}
        </Text>
        <Text className="mt-1 font-sans text-[15px] leading-[22px] text-ink-muted">
          {MEKANISME_IRAMA[hipotesis.id].jalur}
        </Text>
        <Text className="mt-4 font-sans-medium text-[15px] leading-[22px] text-ink">
          {SIMULASI_MEKA_EKG}
        </Text>
        <Text className="mt-1 font-sans text-[15px] leading-[22px] text-ink-muted">
          {MEKANISME_IRAMA[hipotesis.id].ekg}
        </Text>
        <Text className="mt-4 font-sans-medium text-[15px] leading-[22px] text-ink">
          {SIMULASI_MEKA_ANGKA}
        </Text>
        <Text className="mt-1 font-sans text-[15px] leading-[22px] text-ink-muted">
          {MEKANISME_IRAMA[hipotesis.id].angka}
        </Text>
        <Text className="mt-2 font-sans text-[13px] leading-[18px] text-ink-muted">{SIMULASI_NOTE}</Text>
      </Card>
    </ScrollView>
  );
}
