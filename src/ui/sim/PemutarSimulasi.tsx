// T-406: pemutar simulasi (§12.6) — HeartView + EkgStrip sinkron satu jam.
// Jam = SharedValue lokal (ms); store hanya menyimpan irama/berjalan/kecepatan.
// T-412: badan pemutar diekstrak dari app/simulasi/[irama].tsx agar dipakai
// dua pintu masuk — tab Simulasi (3D-first ala mockup) dan route deep link.
// Pemilih irama (dropdown ala `rhythmSelect` mockup) pertama di Card kontrol.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { Pressable, ScrollView, StatusBar, Text, useWindowDimensions, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { ChevronDown } from 'lucide-react-native';
import { useSharedValue } from 'react-native-reanimated';
import { KB } from '../../knowledge/seed';
import { buatJadwal, type BeatKind, type BeatSchedule } from '../../sim/beatSchedule';
import { infoKetuk, penandaDetak, type GelombangKetuk, type InfoKetuk } from '../../sim/ekgInteraktif';
import { detakKini, teksFaseImpuls } from '../../sim/konduksi';
import { targetGulirKartu } from '../../sim/gulirKartu';
import { iramaDariId, modeDariIrama } from '../../sim/rhythms';
import { infoDariIdBagian, kunciDariIdBagian, type ModeTampilan } from '../../content/infoBagian';
import { kaitanIrama } from '../../content/kaitanIrama';
import { CIRI_IRAMA } from '../../content/ciriIrama';
import { MEKANISME_IRAMA } from '../../content/mekanismeIrama';
import {
  SIMULASI_APA_TERJADI,
  SIMULASI_BAGIAN_IRAMA,
  SIMULASI_BAGIAN_MODE,
  SIMULASI_BAGIAN_TUTUP,
  SIMULASI_BAGIAN_APA_ITU,
  SIMULASI_BAGIAN_FUNGSI,
  SIMULASI_BAGIAN_KAITAN,
  SIMULASI_DENYUT,
  SIMULASI_DETAK_BERIKUT,
  SIMULASI_FASE,
  SIMULASI_GLB_GAGAL,
  SIMULASI_HAPTIC,
  SIMULASI_IKUTI_AKTIF,
  SIMULASI_IKUTI_IMPULS,
  SIMULASI_JALUR_MATI,
  SIMULASI_JALUR_NYALA,
  SIMULASI_JEDA,
  SIMULASI_KALIPER,
  SIMULASI_KALIPER_NILAI,
  SIMULASI_KECEPATAN,
  SIMULASI_KETUK_INFO,
  SIMULASI_KETUK_LAIN,
  SIMULASI_KETUK_LAIN_MAKNA,
  SIMULASI_KETUK_P,
  SIMULASI_KETUK_P_MAKNA,
  SIMULASI_KETUK_QRS,
  SIMULASI_KETUK_QRS_MAKNA,
  SIMULASI_KETUK_T,
  SIMULASI_KETUK_T_MAKNA,
  SIMULASI_KETUK_TUTUP,
  SIMULASI_KONDUKSI,
  SIMULASI_LABEL_MATI,
  SIMULASI_LABEL_NYALA,
  SIMULASI_LABEL_P,
  SIMULASI_LABEL_PR,
  SIMULASI_LABEL_QRS,
  SIMULASI_LABEL_QT,
  SIMULASI_LABEL_T,
  SIMULASI_LEDAKAN,
  SIMULASI_LEDAKAN_TUTUP,
  SIMULASI_LEGENDA_ART,
  SIMULASI_LEGENDA_EKTOPIK,
  SIMULASI_LEGENDA_IMPULS,
  SIMULASI_LEGENDA_KATUP,
  SIMULASI_LEGENDA_KENT,
  SIMULASI_LEGENDA_KORONER,
  SIMULASI_LEGENDA_LEMAK,
  SIMULASI_LEGENDA_OTOT,
  SIMULASI_LEGENDA_PILIH,
  SIMULASI_LEGENDA_VEN,
  SIMULASI_MEKA_ANGKA,
  SIMULASI_MEKA_EKG,
  SIMULASI_MEKA_JALUR,
  SIMULASI_MEKA_PETUNJUK,
  SIMULASI_MODE_KATUP_JELAS,
  SIMULASI_MODE_KONDUKSI_JELAS,
  SIMULASI_MODE_REALISTIS_JELAS,
  SIMULASI_NOTE,
  SIMULASI_PEMBULUH_MATI,
  SIMULASI_PEMBULUH_NYALA,
  SIMULASI_PILIH_IRAMA,
  SIMULASI_POTONGAN,
  SIMULASI_PR,
  SIMULASI_PUTAR,
  SIMULASI_QRS,
  SIMULASI_QTC,
  SIMULASI_REALISTIS,
  SIMULASI_RESET_KAMERA,
  SIMULASI_SUMBER_GLB,
  SIMULASI_SUMBER_PAHATAN,
  SIMULASI_TUR_MULAI,
} from '../../content/strings';
import type { SumberJantung } from '../../sim/pahatan';
import { useSimulasi, type KecepatanSimulasi } from '../../store/simulasi';
import type { LabelStrip } from './EkgStrip';
import { EkgStrip } from './EkgStrip';
import { HeartView } from './HeartView';
import { TurSimulasi } from './TurSimulasi';
import { RUANG_TAB_BAWAH, warnaSimulasi } from '../theme';
import { useReduceMotion } from '../useReduceMotion';
import { useTema } from '../useTema';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Chip } from '../components/Chip';
import { SectionTitle } from '../components/SectionTitle';

const DURASI_MS = 30000;
const INTERVAL_MS = 16;
const KECEPATAN: KecepatanSimulasi[] = [0.25, 0.5, 1];
// T-411: legenda warna — warna mockup `.legend` (verbatim, T-420).
const LEGENDA: { label: string; warna: string }[] = [
  { label: SIMULASI_LEGENDA_OTOT, warna: warnaSimulasi.miokardium },
  { label: SIMULASI_LEGENDA_KORONER, warna: warnaSimulasi.koroner },
  { label: SIMULASI_LEGENDA_LEMAK, warna: warnaSimulasi.lemak },
  { label: SIMULASI_LEGENDA_ART, warna: warnaSimulasi.vesselArt },
  { label: SIMULASI_LEGENDA_VEN, warna: warnaSimulasi.vesselVen },
  { label: SIMULASI_LEGENDA_KATUP, warna: warnaSimulasi.katup },
  { label: SIMULASI_LEGENDA_PILIH, warna: warnaSimulasi.terpilih },
  { label: SIMULASI_LEGENDA_IMPULS, warna: warnaSimulasi.impulse },
  { label: SIMULASI_LEGENDA_KENT, warna: warnaSimulasi.accessory },
  { label: SIMULASI_LEGENDA_EKTOPIK, warna: warnaSimulasi.ectopic },
];

function formatKecepatan(k: KecepatanSimulasi): string {
  return `${String(k).replace('.', ',')}×`;
}

// T-424: judul + makna 1 kalimat kartu info titik ketuk, per gelombang.
const JUDUL_KETUK: Record<GelombangKetuk, string> = {
  P: SIMULASI_KETUK_P,
  QRS: SIMULASI_KETUK_QRS,
  T: SIMULASI_KETUK_T,
  lain: SIMULASI_KETUK_LAIN,
};
const MAKNA_KETUK: Record<GelombangKetuk, string> = {
  P: SIMULASI_KETUK_P_MAKNA,
  QRS: SIMULASI_KETUK_QRS_MAKNA,
  T: SIMULASI_KETUK_T_MAKNA,
  lain: SIMULASI_KETUK_LAIN_MAKNA,
};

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
const KETERANGAN_MODE: Record<ModeTampilan, string> = {
  realistis: SIMULASI_MODE_REALISTIS_JELAS,
  konduksi: SIMULASI_MODE_KONDUKSI_JELAS,
  katup: SIMULASI_MODE_KATUP_JELAS,
};

// T-420: tombol mode besar ala mockup (`.ctl-btn` view: min-height 54,
// font 15,5 bold, border 2, flex 1) — style POLOS supaya `minHeight:
// 54` dapat ditegaskan di tes (kelas NativeWind tidak bisa dibaca
// dari props.style di Jest).
function TombolBesar({
  label,
  aktif,
  onPress,
}: {
  label: string;
  aktif: boolean;
  onPress: () => void;
}) {
  const warna = useTema();
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ selected: aktif }}
      style={{
        minHeight: 54,
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: aktif ? warna.trace : warna.line,
        borderRadius: 9,
        backgroundColor: aktif ? warna.trace : warna.surface,
        paddingHorizontal: 14,
        paddingVertical: 13,
      }}
    >
      <Text
        style={{
          fontSize: 15.5,
          fontWeight: '700',
          color: aktif ? warna.surface : warna.ink,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function labelMode(mode: ModeTampilan): string {
  return mode === 'realistis'
    ? SIMULASI_REALISTIS
    : mode === 'konduksi'
      ? SIMULASI_KONDUKSI
      : SIMULASI_POTONGAN;
}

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
  // T-427: strip mentok ke tepi layar — lebar penuh (sebelumnya
  // min(320, width−48) sehingga kertas menyisakan jarak di kiri-kanan).
  const lebarStrip = width;

  const waktu = useSharedValue(0);
  // E2E-1: cermin waktu sebagai ref biasa. getTime() dipakai EkgStrip +
  // HeartView3D SAAT RENDER — membaca shared value di render memicu
  // peringatan Reanimated tiap tick (4964x di log Metro) + membebani thread
  // JS (tiap peringatan diserialisasi ke Metro). Ref tidak memicu render
  // dan tidak diperingatkan; nilainya dijaga sama dengan `waktu` di tiap
  // tempat yang menulisnya (langkahDetak, pindahKe, reset, jam).
  const waktuRef = useRef(0);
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
  const getTime = () => waktuRef.current / 1000;
  const langkahDetak = (): void => {
    const tMs = waktu.value;
    const berikut = jadwal.events.find((e) => e.kind === 'VENT_START' && e.tMs > tMs);
    waktu.value = berikut ? berikut.tMs : 0;
    waktuRef.current = waktu.value;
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
  const [faseKini, setFaseKini] = useState(() => teksFaseImpuls(jadwal, 0));

  const [tampilkanJalur, setTampilkanJalur] = useState(true);
  const [tampilkanPembuluh, setTampilkanPembuluh] = useState(true);
  // T-417: satu mode tampilan eksklusif ala mockup (btnViewReal/Cond/Valve
  // + setView tunggal) — default Realistis (mockup setView('realistis')).
  // tembusPandang/potongan diturunkan dari mode dan diteruskan ke
  // HeartView seperti sebelumnya (props HeartView tidak berubah).
  const [modeTampilan, setModeTampilan] = useState<ModeTampilan>('realistis');
  const tembusPandang = modeTampilan === 'konduksi';
  const potongan = modeTampilan === 'katup';
  const [ikutiImpuls, setIkutiImpuls] = useState(false);
  // T-420: label + ledakkan kini state (sebelumnya tampilkanLabel
  // hardcode true; ledakkan tidak ada) — dikendalikan tombol mockup.
  const [tampilkanLabel, setTampilkanLabel] = useState(true);
  const [ledakkan, setLedakkan] = useState(false);
  // T-421: sumber 3D (mockup btnSrcGlb/btnSrcProc) — default GLB; bila
  // GLB gagal dimuat, tombol GLB nonaktif + status cadangan tampil.
  const [sumber, setSumber] = useState<SumberJantung>('glb');
  const [glbGagal, setGlbGagal] = useState(false);
  const [label, setLabel] = useState<LabelStrip>({ p: false, qrs: false, t: false, pr: false, qt: false });
  const [caliper, setCaliper] = useState(false);
  // T-424: info titik ketuk strip + marker gelombang yang disorot emas.
  const [ketukan, setKetukan] = useState<InfoKetuk | null>(null);
  const [sorotGelombang, setSorotGelombang] = useState<'P' | 'QRS' | 'T' | null>(null);
  const [resetSignal, setResetSignal] = useState(0);
  const [bagianDipilih, setBagianDipilih] = useState<string | null>(null);
  // T-427: kartu detail digulir ke layar + berkedip saat dibuka (mockup:
  // scrollIntoView + flash) — sebelumnya kartu berubah jauh di bawah
  // panggung tanpa pernah digulir, jadi buat pengguna "tidak terjadi
  // apa-apa" (pelajaran yang sama sudah ditulis di mockup makeLabelEl).
  const gulirRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const kartuY = useRef<number | null>(null);
  const [kilauKartu, setKilauKartu] = useState(false);
  useEffect(() => {
    if (!bagianDipilih) return;
    // Kilau dinyalakan di handler yang membuka kartu (setState di efek
    // dilarang aturan lint); efek ini hanya menggulir + mematikan kilau.
    const t = setTimeout(() => setKilauKartu(false), 1200);
    if (kartuY.current !== null) {
      gulirRef.current?.scrollTo({
        // T-434: sisakan 128 px panggung di atas kartu (targetGulirKartu)
        // — dulu kartuY - 8 membuat panggung hilang dari layar sehingga
        // kontrol 3D tak bisa dipencet abis mencet label.
        y: targetGulirKartu(kartuY.current),
        animated: !reduceMotion,
      });
    }
    return () => clearTimeout(t);
  }, [bagianDipilih, reduceMotion]);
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
    waktuRef.current = tMs;
    setLangkah((n) => n + 1);
  };

  // T-424: ketuk strip → lompat ke titik itu + JEDA supaya bisa diperiksa
  // + kartu info gelombang di titik itu; sorot seksi dibersihkan.
  const tanganiKetukStrip = (tMs: number): void => {
    pindahKe(tMs);
    setBerjalan(false);
    setSorotGelombang(null);
    setKetukan(infoKetuk(jadwal, tMs));
  };

  // T-424: seksi mekanisme bisa diketuk (brief: 3 seksi interaktif).
  // 'Jalur impuls' → awal detak kini (nodus SA menembak) + kartu nodus SA
  // + jeda; 'Kenapa EKG-nya begitu' → marker P/QRS/T menyala di strip;
  // 'Kenapa angkanya begitu' → QRS (PR/QRS/QT diukur di sekitarnya) +
  // marker QRS disorot emas + kartu info QRS. Seret/scrub TIDAK dibuat
  // (brief: ketuk saja + catat) — tiap gerak seret akan me-render ulang
  // seluruh pemutar, terlalu berat untuk nilai tambahnya.
  const ketukMekaJalur = (): void => {
    const mulai = detakKini(jadwal, waktu.value).mulaiMs;
    pindahKe(mulai);
    setBerjalan(false);
    // Id label jalur ('nodus-sa', kebab) — dipetakan ke INFO_BAGIAN via
    // PEMETA_BAGIAN_APP (T-424) + label jalurnya berbingkai emas.
    setBagianDipilih('nodus-sa');
    setKilauKartu(true);
  };
  const ketukMekaEkg = (): void => {
    setLabel((l) => ({ ...l, p: true, qrs: true, t: true }));
    setSorotGelombang(null);
  };
  const ketukMekaAngka = (): void => {
    const penanda = penandaDetak(jadwal, waktu.value);
    if (!penanda) return;
    pindahKe(penanda.qrs);
    setBerjalan(false);
    setLabel((l) => ({ ...l, qrs: true }));
    setSorotGelombang('QRS');
    setKetukan(infoKetuk(jadwal, penanda.qrs));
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
    waktuRef.current = 0;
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
        setFaseKini(teksFaseImpuls(jadwal, baru));
      }
      waktu.value = baru;
      waktuRef.current = baru;
    }, INTERVAL_MS);
    return () => clearInterval(timer);
  }, [berjalan, kecepatan, reduceMotion, haptic]);
  /* eslint-enable react-hooks/exhaustive-deps */

  if (!hipotesis) return null;

  // T-411: kartu detail bagian yang diketuk (bila id-nya dikenal).
  const infoBagian = bagianDipilih ? infoDariIdBagian(bagianDipilih) : undefined;
  // Saat jeda, fase dihitung langsung dari jam (bukan state) — akurat
  // setelah ganti irama / lompat detak tanpa render interval.
  // eslint-disable-next-line react-hooks/refs -- fase jeda dibaca dari cermin jam (ref) saat render; nilainya selalu terkini karena ditulis di tiap kemajuan jam (E2E-1: baca shared value di render memicu peringatan Reanimated).
  const faseTampil = berjalan ? faseKini : teksFaseImpuls(jadwal, getTime() * 1000);

  const ubahLabel = (kunci: keyof LabelStrip) => (): void => {
    setLabel((s) => ({ ...s, [kunci]: !s[kunci] }));
  };

  // T-414: padding atas = 16 + tinggi status bar (Android, layar penuh)
  // supaya judul tidak tertutup jam/status bar.
  return (
    <ScrollView
      ref={gulirRef}
      testID="pemutar-simulasi"
      contentContainerStyle={{
        padding: 16,
        gap: 16,
        paddingTop: 16 + (StatusBar.currentHeight ?? 0),
        paddingBottom: RUANG_TAB_BAWAH,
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
          tampilkanLabel={tampilkanLabel}
          tembusPandang={tembusPandang}
          tampilkanJalur={tampilkanJalur}
          tampilkanPembuluh={tampilkanPembuluh}
          potongan={potongan}
          ikutiImpuls={ikutiImpuls}
          berjalan={berjalan}
          resetSignal={resetSignal}
          bagianDipilih={bagianDipilih}
          ledakkan={ledakkan}
          sorotan={turAktif ? sorotanTur : undefined}
          // T-415: tombol zoom/reset mengakhiri ikuti-impuls (endFollow mockup).
          onAkhiriIkuti={() => setIkutiImpuls(false)}
          onPilihBagian={(idBagian) => {
            setBagianDipilih(idBagian);
            setKilauKartu(true);
          }}
          // T-421: sumber 3D + GLB gagal → pahatan (mockup glbFail).
          sumber={sumber}
          onGlbGagal={() => setGlbGagal(true)}
        />
      </View>
      {glbGagal ? (
        <Text className="text-center font-sans-medium text-[13px] leading-[18px] text-ink">
          {SIMULASI_GLB_GAGAL}
        </Text>
      ) : null}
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
        <View
          testID="detail-bagian"
          onLayout={(e) => {
            kartuY.current = e.nativeEvent.layout.y;
            // Kartu baru muncul (atau pindah) — gulir ke layar bila
            // sedang dibuka (efek di atas menangani ganti bagian saat
            // kartu sudah ada).
            if (bagianDipilih) {
              gulirRef.current?.scrollTo({
                // T-434: sama seperti efek di atas — panggung tetap terlihat.
                y: targetGulirKartu(e.nativeEvent.layout.y),
                animated: !reduceMotion,
              });
            }
          }}
          style={
            kilauKartu
              ? {
                  borderWidth: 2,
                  borderColor: warnaSimulasi.jalurAktif,
                  borderRadius: 12,
                }
              : undefined
          }
        >
          <Card>
            <Text className="font-serif text-[18px] leading-[24px] text-ink">{infoBagian.nama}</Text>
          {/* T-425: 1 kalimat awam pembuka (ringkas) + 3 seksi eksplisit.
              Seksi kaitan dihitung dari irama kini — ganti irama saat kartu
              terbuka ikut mengubah teksnya. */}
          <Text className="mt-1 font-sans-medium text-[15px] leading-[22px] text-ink">
            {infoBagian.ringkas}
          </Text>
          <Text className="mt-3 font-sans-medium text-[14px] leading-[20px] text-ink">
            {SIMULASI_BAGIAN_APA_ITU}
          </Text>
          <Text className="mt-1 font-sans text-[15px] leading-[22px] text-ink">
            {infoBagian.desk}
          </Text>
          <Text className="mt-3 font-sans-medium text-[14px] leading-[20px] text-ink">
            {SIMULASI_BAGIAN_FUNGSI}
          </Text>
          <Text className="mt-1 font-sans text-[15px] leading-[22px] text-ink">
            {infoBagian.peran}
          </Text>
          <Text className="mt-3 font-sans-medium text-[14px] leading-[20px] text-ink">
            {`${SIMULASI_BAGIAN_KAITAN}${hipotesis.nama}`}
          </Text>
          <Text className="mt-1 font-sans text-[15px] leading-[22px] text-ink">
            {kaitanIrama(
              kunciDariIdBagian(bagianDipilih ?? '') ?? '',
              hipotesis.id,
              hipotesis.nama,
            )}
          </Text>
          {/* T-420: aksi kartu detail (port mockup partDetail). */}
          <View className="mt-3 gap-2">
            <Button
              label={`${SIMULASI_BAGIAN_IRAMA}${KB.hipotesis.find((h) => h.id === infoBagian.rhythm)?.nama ?? ''}`}
              onPress={() => {
                onPilihIrama(infoBagian.rhythm);
                setModeTampilan(infoBagian.view);
                setBerjalan(true);
              }}
            />
            {infoBagian.view !== modeTampilan ? (
              <Button
                label={`${SIMULASI_BAGIAN_MODE}${labelMode(infoBagian.view)}`}
                varian="secondary"
                onPress={() => setModeTampilan(infoBagian.view)}
              />
            ) : null}
            <Button
              label={SIMULASI_BAGIAN_TUTUP}
              varian="secondary"
              onPress={() => setBagianDipilih(null)}
            />
          </View>
          </Card>
        </View>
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
          {/* T-420: urutan kontrol = urutan `.sim-controls` mockup:
          pemilih → Putar/Jeda → Ikuti → kecepatan → sumber → mode besar →
          Jalur/Pembuluh/Ledakkan/Label → Reset kamera. Kontrol PRD
          (Detak berikut, Tur, strip-label, kaliper, Haptic) tetap ada,
          diletakkan SETELAH blok mockup. */}
          <Button
            label={berjalan ? SIMULASI_JEDA : SIMULASI_PUTAR}
            varian={berjalan ? 'primary' : 'netral'}
            onPress={() => {
              if (reduceMotion) {
                langkahManual();
              } else {
                setBerjalan(!berjalan);
              }
            }}
          />
          <Button
            label={ikutiImpuls ? SIMULASI_IKUTI_AKTIF : SIMULASI_IKUTI_IMPULS}
            varian={ikutiImpuls ? 'primary' : 'netral'}
            onPress={() => {
              if (ikutiImpuls) {
                setIkutiImpuls(false);
              } else {
                // Mockup btnFollow: mulai mengikuti = mulai memutar.
                setBerjalan(true);
                setIkutiImpuls(true);
              }
            }}
          />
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
          {/* T-421: toggle sumber (mockup btnSrcGlb/btnSrcProc) — setelah
          kecepatan, sebelum mode. GLB nonaktif bila gagal dimuat. */}
          <View className="flex-row flex-wrap gap-2">
            <Chip
              solid
              label={SIMULASI_SUMBER_GLB}
              aktif={sumber === 'glb'}
              disabled={glbGagal}
              onPress={() => setSumber('glb')}
            />
            <Chip
              solid
              label={SIMULASI_SUMBER_PAHATAN}
              aktif={sumber === 'pahatan'}
              onPress={() => setSumber('pahatan')}
            />
          </View>
          <View className="flex-row gap-2">
            <TombolBesar
              label={SIMULASI_REALISTIS}
              aktif={modeTampilan === 'realistis'}
              onPress={() => setModeTampilan('realistis')}
            />
            <TombolBesar
              label={SIMULASI_KONDUKSI}
              aktif={modeTampilan === 'konduksi'}
              onPress={() => setModeTampilan('konduksi')}
            />
            <TombolBesar
              label={SIMULASI_POTONGAN}
              aktif={modeTampilan === 'katup'}
              onPress={() => setModeTampilan('katup')}
            />
          </View>
          {/* T-417: keterangan fungsi mode aktif (Alvin: "fungsinya apa"). */}
          <Text className="mt-2 font-sans text-[13px] leading-[18px] text-ink-muted">
            {KETERANGAN_MODE[modeTampilan]}
          </Text>
          <View className="flex-row flex-wrap gap-2">
            <Chip
              solid
              label={tampilkanJalur ? SIMULASI_JALUR_NYALA : SIMULASI_JALUR_MATI}
              aktif={tampilkanJalur}
              onPress={() => setTampilkanJalur(!tampilkanJalur)}
            />
            <Chip
              solid
              label={tampilkanPembuluh ? SIMULASI_PEMBULUH_NYALA : SIMULASI_PEMBULUH_MATI}
              aktif={tampilkanPembuluh}
              onPress={() => setTampilkanPembuluh(!tampilkanPembuluh)}
            />
            {/* T-421: ledakkan hanya untuk GLB (mockup: btnExplode
            disembunyikan bila sumber Pahatan). */}
            {sumber === 'glb' ? (
              <Chip
                solid
                label={ledakkan ? SIMULASI_LEDAKAN_TUTUP : SIMULASI_LEDAKAN}
                aktif={ledakkan}
                onPress={() => setLedakkan(!ledakkan)}
              />
            ) : null}
            <Chip
              solid
              label={tampilkanLabel ? SIMULASI_LABEL_NYALA : SIMULASI_LABEL_MATI}
              aktif={tampilkanLabel}
              onPress={() => setTampilkanLabel(!tampilkanLabel)}
            />
          </View>
          <Button
            label={SIMULASI_RESET_KAMERA}
            varian="secondary"
            onPress={() => {
              // Mockup btnCam: endFollow + reset kamera.
              setResetSignal((n) => n + 1);
              setIkutiImpuls(false);
            }}
          />
          <Button label={SIMULASI_DETAK_BERIKUT} varian="secondary" onPress={langkahManual} />
          {turAktif ? null : (
            <Button label={SIMULASI_TUR_MULAI} varian="secondary" onPress={mulaiTur} />
          )}
          <View className="flex-row flex-wrap gap-2">
            <Chip label={SIMULASI_LABEL_P} aktif={label.p} onPress={ubahLabel('p')} />
            <Chip label={SIMULASI_LABEL_QRS} aktif={label.qrs} onPress={ubahLabel('qrs')} />
            <Chip label={SIMULASI_LABEL_T} aktif={label.t} onPress={ubahLabel('t')} />
            <Chip label={SIMULASI_LABEL_PR} aktif={label.pr} onPress={ubahLabel('pr')} />
            <Chip label={SIMULASI_LABEL_QT} aktif={label.qt} onPress={ubahLabel('qt')} />
            <Chip label={SIMULASI_KALIPER} aktif={caliper} onPress={() => setCaliper(!caliper)} />
          </View>
          <View className="flex-row flex-wrap gap-2">
            <Chip label={SIMULASI_HAPTIC} aktif={haptic} onPress={() => setHaptic(!haptic)} />
          </View>
        </View>
      </Card>

      {/* T-427: strip mentok ke tepi — margin negatif menembus padding
          root 16 (kertas selebar layar penuh). */}
      <View testID="strip-penuh" style={{ marginHorizontal: -16 }}>
        <EkgStrip
          schedule={jadwal}
          getTime={getTime}
          lebar={lebarStrip}
          label={label}
          caliper={caliper}
          testID="ekg-strip-simulasi"
          onKetuk={tanganiKetukStrip}
          sorot={sorotGelombang}
        />
      </View>
      {/* T-424: kartu info titik ketuk strip (atau lompatan seksi Angka). */}
      {ketukan ? (
        <Card>
          <View testID="info-ketuk">
            <Text className="font-serif text-[18px] leading-[24px] text-ink">
              {JUDUL_KETUK[ketukan.gelombang]}
            </Text>
            <Text className="mt-1 font-mono text-[15px] leading-[22px] text-ink">
              {`${ketukan.mV >= 0 ? '+' : ''}${ketukan.mV.toFixed(2)} mV · ${(ketukan.tMs / 1000).toFixed(1)} dtk`}
            </Text>
            <Text className="mt-1 font-sans text-[15px] leading-[22px] text-ink-muted">
              {MAKNA_KETUK[ketukan.gelombang]}
            </Text>
            <View className="mt-3">
              <Button
                label={SIMULASI_KETUK_TUTUP}
                varian="secondary"
                onPress={() => setKetukan(null)}
              />
            </View>
          </View>
        </Card>
      ) : null}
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
        {/* T-419: penjelasan mekanisme super detail (seed + PRD §12).
            T-424: ketiga seksi bisa diketuk (lihat ketukMeka* di atas). */}
        <Text className="mt-2 font-sans text-[13px] leading-[18px] text-ink-muted">
          {SIMULASI_MEKA_PETUNJUK}
        </Text>
        <Pressable
          testID="meka-jalur"
          accessibilityLabel={SIMULASI_MEKA_JALUR}
          accessibilityRole="button"
          onPress={ketukMekaJalur}
        >
          <Text className="mt-4 font-sans-medium text-[15px] leading-[22px] text-ink">
            {SIMULASI_MEKA_JALUR}
          </Text>
          <Text className="mt-1 font-sans text-[15px] leading-[22px] text-ink-muted">
            {MEKANISME_IRAMA[hipotesis.id].jalur}
          </Text>
        </Pressable>
        <Pressable
          testID="meka-ekg"
          accessibilityLabel={SIMULASI_MEKA_EKG}
          accessibilityRole="button"
          onPress={ketukMekaEkg}
        >
          <Text className="mt-4 font-sans-medium text-[15px] leading-[22px] text-ink">
            {SIMULASI_MEKA_EKG}
          </Text>
          <Text className="mt-1 font-sans text-[15px] leading-[22px] text-ink-muted">
            {MEKANISME_IRAMA[hipotesis.id].ekg}
          </Text>
        </Pressable>
        <Pressable
          testID="meka-angka"
          accessibilityLabel={SIMULASI_MEKA_ANGKA}
          accessibilityRole="button"
          onPress={ketukMekaAngka}
        >
          <Text className="mt-4 font-sans-medium text-[15px] leading-[22px] text-ink">
            {SIMULASI_MEKA_ANGKA}
          </Text>
          <Text className="mt-1 font-sans text-[15px] leading-[22px] text-ink-muted">
            {MEKANISME_IRAMA[hipotesis.id].angka}
          </Text>
        </Pressable>
        <Text className="mt-2 font-sans text-[13px] leading-[18px] text-ink-muted">{SIMULASI_NOTE}</Text>
      </Card>
    </ScrollView>
  );
}
