// T-107: wizard deteksi — PilihMode → Denyut → Gejala → Risiko → EKG (lanjutan).
// Pertanyaan dirender data-driven dari KB.variabel per kelompok (DESIGN §7).
// Biner → TriToggle; kategori → Chip per nilai + chip "Tidak tahu".
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { GambarAman } from './GambarAman';
import {
  ADAPTIF_KELUAR,
  ADAPTIF_SELESAI,
  ADAPTIF_TOMBOL,
  LABEL_KELOMPOK,
  MODE_AWAM_LABEL,
  MODE_LANJUTAN_LABEL,
  WIZARD_CUKUP,
  WIZARD_KEMBALI,
  WIZARD_LANJUT,
  WIZARD_MIN_SATU_JAWABAN,
  WIZARD_TIDAK_TAHU,
  WIZARD_VISUAL_DENYUT,
  WIZARD_VISUAL_GEJALA,
  WIZARD_VISUAL_GEJALA_BERDEBAR,
  WIZARD_VISUAL_GEJALA_LEMAS,
  WIZARD_VISUAL_GEJALA_NYERI_DADA,
  WIZARD_VISUAL_GEJALA_PINGSAN,
  WIZARD_VISUAL_GEJALA_PUSING,
  WIZARD_VISUAL_GEJALA_SESAK,
  WIZARD_VISUAL_RISIKO,
  teksLangkah,
} from '../../content/strings';
import { pilihBerikutnya } from '../../engine/adaptif';
import type { Kelompok, Variabel } from '../../engine/types';
import { KB } from '../../knowledge/seed';
import type { PolaStrip } from '../../sim/polaStrip';
import { useDeteksi } from '../../store/deteksi';
import { Button } from './Button';
import { Card } from './Card';
import { Chip } from './Chip';
import { PeluangLive } from './PeluangLive';
import { SectionTitle } from './SectionTitle';
import { Stepper } from './Stepper';
import { StripEkgAnimasi } from './StripEkgAnimasi';
import { StripEkgMini } from './StripEkgMini';
import { Toast } from './Toast';
import { TriToggle, type NilaiTriToggle } from './TriToggle';
import { RUANG_TAB_BAWAH } from '../theme';

const URUTAN_KELOMPOK: Kelompok[] = ['denyut', 'gejala', 'risiko', 'ekg'];

/** Ilustrasi per langkah kelompok (T-306) — EKG memakai strip animasi. */
const ILUSTRASI_KELOMPOK: Record<
  'denyut' | 'gejala' | 'risiko',
  { sumber: number; label: string; testID: string }
> = {
  denyut: {
    sumber: require('../../../assets/wizard/denyut.webp'),
    label: WIZARD_VISUAL_DENYUT,
    testID: 'wizard-ilustrasi-denyut',
  },
  gejala: {
    sumber: require('../../../assets/wizard/gejala.webp'),
    label: WIZARD_VISUAL_GEJALA,
    testID: 'wizard-ilustrasi-gejala',
  },
  risiko: {
    sumber: require('../../../assets/wizard/risiko.webp'),
    label: WIZARD_VISUAL_RISIKO,
    testID: 'wizard-ilustrasi-risiko',
  },
};

/** Ilustrasi per pertanyaan gejala (T-309) — header tiap kartu gejala. */
const ILUSTRASI_GEJALA: Partial<
  Record<string, { sumber: number; label: string; testID: string }>
> = {
  berdebar: {
    sumber: require('../../../assets/wizard/gejala-berdebar.webp'),
    label: WIZARD_VISUAL_GEJALA_BERDEBAR,
    testID: 'wizard-gejala-berdebar',
  },
  pusing: {
    sumber: require('../../../assets/wizard/gejala-pusing.webp'),
    label: WIZARD_VISUAL_GEJALA_PUSING,
    testID: 'wizard-gejala-pusing',
  },
  sesak: {
    sumber: require('../../../assets/wizard/gejala-sesak.webp'),
    label: WIZARD_VISUAL_GEJALA_SESAK,
    testID: 'wizard-gejala-sesak',
  },
  nyeri_dada: {
    sumber: require('../../../assets/wizard/gejala-nyeri_dada.webp'),
    label: WIZARD_VISUAL_GEJALA_NYERI_DADA,
    testID: 'wizard-gejala-nyeri_dada',
  },
  pingsan: {
    sumber: require('../../../assets/wizard/gejala-pingsan.webp'),
    label: WIZARD_VISUAL_GEJALA_PINGSAN,
    testID: 'wizard-gejala-pingsan',
  },
  lemas: {
    sumber: require('../../../assets/wizard/gejala-lemas.webp'),
    label: WIZARD_VISUAL_GEJALA_LEMAS,
    testID: 'wizard-gejala-lemas',
  },
};

/** Pola strip per nilai kategori (T-309); dipakai juga TabelWhatIf (T-312). */
export const POLA_NILAI: Record<string, PolaStrip> = {
  'bpm:kurang_60': 'bpm_lambat',
  'bpm:normal_60_100': 'bpm_normal',
  'bpm:lebih_100': 'bpm_cepat',
  'qrs:sempit': 'qrs_sempit',
  'qrs:lebar': 'qrs_lebar',
  'pr:pendek': 'pr_pendek',
  'pr:normal': 'pr_normal',
  'pr:panjang': 'pr_panjang',
  'qtc:normal': 'qtc_normal',
  'qtc:memanjang': 'qtc_memanjang',
  'ritme:teratur': 'teratur',
  'ritme:loncat': 'loncat',
  'ritme:tidak_teratur': 'tidak_teratur',
  'gelombang_p:normal': 'normal',
  'gelombang_p:tidak_ada': 'tidak_ada',
  'gelombang_p:gergaji': 'gergaji',
};

/** Visual langkah kelompok: ilustrasi (denyut/gejala/risiko) atau strip animasi (ekg). */
function VisualLangkah({ kelompok }: { kelompok: Kelompok }) {
  if (kelompok === 'ekg') {
    return <StripEkgAnimasi />;
  }
  const il = ILUSTRASI_KELOMPOK[kelompok];
  return (
    <View className="overflow-hidden rounded-card border border-line">
      <GambarAman
        testID={il.testID}
        source={il.sumber}
        style={{ width: '100%', aspectRatio: 3 / 2 }}
        contentFit="cover"
        accessibilityLabel={il.label}
      />
    </View>
  );
}

export function WizardDeteksi() {
  const router = useRouter();
  const { mode, langkah, bukti, hasil, adaptif, setMode, setLangkah, setBukti, setAdaptif } =
    useDeteksi();
  const [pesan, setPesan] = useState('');

  // Mode adaptif: satu pertanyaan paling informatif + alasan; dihitung ulang
  // tiap jawaban dari bukti/hasil saat ini (T-301, PRD §11.3).
  const saran = adaptif ? pilihBerikutnya(KB, bukti, hasil, mode) : null;

  const kelompokAktif = mode === 'awam' ? URUTAN_KELOMPOK.slice(0, 3) : URUTAN_KELOMPOK;
  const total = kelompokAktif.length;
  const langkahAktif = Math.min(langkah, total - 1);
  const kelompok = kelompokAktif[langkahAktif];
  const daftar = KB.variabel.filter((v) => v.kelompok === kelompok);

  const jawab = (id: string, nilai: string | boolean | undefined) => {
    setPesan('');
    setBukti(id, nilai);
  };

  const cukup = () => {
    if (Object.keys(bukti).length < 1) {
      setPesan(WIZARD_MIN_SATU_JAWABAN);
      return;
    }
    router.push('/hasil');
  };

  const blokPertanyaan = (v: Variabel) => {
    const nilai = bukti[v.id];
    const ilGejala = ILUSTRASI_GEJALA[v.id];
    return (
      <Card key={v.id}>
        <View accessibilityLabel={v.id} className="gap-3">
          <Text className="font-sans-medium text-[15px] leading-[22px] text-ink">
            {v.pertanyaan}
          </Text>
          {v.bantuan ? (
            <Text className="font-sans text-[13px] leading-[18px] text-ink-muted">{v.bantuan}</Text>
          ) : null}
          {v.tipe === 'biner' ? (
            <>
              {ilGejala ? (
                <View className="overflow-hidden rounded-card border border-line">
                  <GambarAman
                    testID={ilGejala.testID}
                    source={ilGejala.sumber}
                    style={{ width: '100%', aspectRatio: 3 / 2 }}
                    contentFit="cover"
                    accessibilityLabel={ilGejala.label}
                  />
                </View>
              ) : null}
              <TriToggle
                nilai={nilai === true ? 'ya' : nilai === false ? 'tidak' : 'tidak-tahu'}
                onUbah={(t: NilaiTriToggle) =>
                  jawab(v.id, t === 'ya' ? true : t === 'tidak' ? false : undefined)
                }
              />
            </>
          ) : (
            // Ketuk-jawab (T-306 + T-309): semua 6 pertanyaan kategori memakai
            // kartu strip — ritme/gelombang_p memakai id nilai langsung,
            // bpm/qrs/pr/qtc memakai POLA_NILAI. Cabang ini adalah satu-satunya
            // tipe non-biner (tipe Variabel = 'biner' | 'kategori').
            <View className="gap-2">
              {v.nilai.map((n) => {
                const aktif = nilai === n.id;
                const pola = POLA_NILAI[`${v.id}:${n.id}`] ?? (n.id as PolaStrip);
                return (
                  <Pressable
                    key={n.id}
                    accessibilityLabel={`${v.id}:${n.id}`}
                    accessibilityRole="button"
                    accessibilityState={{ selected: aktif }}
                    onPress={() => jawab(v.id, n.id)}
                    className={`min-h-[48px] rounded-card border-[1.5px] p-3 ${
                      aktif ? 'border-trace bg-trace-soft' : 'border-line bg-surface'
                    }`}
                  >
                    <StripEkgMini pola={pola} />
                    <Text className="mt-2 text-center font-sans text-[14px] leading-[20px] text-ink">
                      {n.label}
                    </Text>
                  </Pressable>
                );
              })}
              <Chip
                label={WIZARD_TIDAK_TAHU}
                aktif={nilai === undefined}
                onPress={() => jawab(v.id, undefined)}
                accessibilityLabel={`${v.id}:tidak-tahu`}
              />
            </View>
          )}
        </View>
      </Card>
    );
  };

  // Mode adaptif (T-301): satu pertanyaan + alasan; bila saran null (sudah
  // cukup yakin / tak ada variabel tersisa) tampil ADAPTIF_SELESAI.
  if (adaptif) {
    const v = saran?.variabelId
      ? KB.variabel.find((x) => x.id === saran.variabelId)
      : undefined;
    return (
      <View className="flex-1 bg-paper">
        <ScrollView className="flex-1 px-4 pt-4" contentContainerStyle={{ paddingBottom: RUANG_TAB_BAWAH }}>
          <View className="gap-4 pb-4">
            <SectionTitle judul={ADAPTIF_TOMBOL} />
            <Text className="font-sans text-[15px] leading-[22px] text-ink">
              {saran?.alasan ?? ADAPTIF_SELESAI}
            </Text>
            {v ? (
              <>
                <VisualLangkah kelompok={v.kelompok} />
                {blokPertanyaan(v)}
              </>
            ) : null}
          </View>
        </ScrollView>
        <View className="gap-2 px-4 pb-6 pt-2">
          <Button label={ADAPTIF_KELUAR} varian="ghost" onPress={() => setAdaptif(false)} />
          <Button label={WIZARD_CUKUP} onPress={cukup} />
        </View>
        <PeluangLive />
        <Toast pesan={pesan} terlihat={pesan !== ''} />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-paper">
      <ScrollView className="flex-1 px-4 pt-4" contentContainerStyle={{ paddingBottom: RUANG_TAB_BAWAH }}>
        <View className="gap-4 pb-4">
          <View className="flex-row gap-2">
            <Chip
              label={MODE_AWAM_LABEL}
              aktif={mode === 'awam'}
              onPress={() => {
                setPesan('');
                setMode('awam');
              }}
              accessibilityLabel="mode-awam"
            />
            <Chip
              label={MODE_LANJUTAN_LABEL}
              aktif={mode === 'lanjutan'}
              onPress={() => {
                setPesan('');
                setMode('lanjutan');
              }}
              accessibilityLabel="mode-lanjutan"
            />
          </View>
          <Button
            label={ADAPTIF_TOMBOL}
            varian="secondary"
            onPress={() => {
              setPesan('');
              setAdaptif(true);
            }}
          />
          <Stepper
            langkah={langkahAktif + 1}
            total={total}
            label={teksLangkah(langkahAktif + 1, total)}
          />
          <SectionTitle judul={LABEL_KELOMPOK[kelompok]} />
          <VisualLangkah kelompok={kelompok} />
          {daftar.map(blokPertanyaan)}
        </View>
      </ScrollView>
      <View className="gap-2 px-4 pb-6 pt-2">
        <View className="flex-row gap-2">
          {langkahAktif > 0 ? (
            <View className="flex-1">
              <Button
                label={WIZARD_KEMBALI}
                varian="ghost"
                onPress={() => setLangkah(langkahAktif - 1)}
              />
            </View>
          ) : null}
          {langkahAktif < total - 1 ? (
            <View className="flex-1">
              <Button
                label={WIZARD_LANJUT}
                varian="secondary"
                onPress={() => setLangkah(langkahAktif + 1)}
              />
            </View>
          ) : null}
        </View>
        <Button label={WIZARD_CUKUP} onPress={cukup} />
      </View>
      <PeluangLive />
      <Toast pesan={pesan} terlihat={pesan !== ''} />
    </View>
  );
}
