// Widget ekg-slider (T-509, §14.2): pilih irama + geser BPM ⇒
// EkgStrip hidup (jadwal dibuat ulang dari spec irama + BPM pilihan).
import { useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { buatJadwal } from '../../../sim/beatSchedule';
import { IRAMA } from '../../../sim/rhythms';
import { KB } from '../../../knowledge/seed';
import { formatBpm } from '../../../lib/format';
import {
  EDUKASI_EKG_BPM,
  EDUKASI_EKG_IRAMA,
  EDUKASI_WIDGET_EKG,
  WIDGET_TIDAK_VALID,
} from '../../../content/strings';
import { EkgStrip } from '../../sim/EkgStrip';
import { Chip } from '../../components/Chip';
import { Penggeser } from './Penggeser';

const DURASI_MS = 10000;

function namaIrama(id: string): string {
  return KB.hipotesis.find((h) => h.id === id)?.nama ?? id;
}

export function EkgSlider() {
  const [iramaId, setIramaId] = useState('normal');
  const [bpm, setBpm] = useState<number | null>(null);
  // B4: cari spesifikasi tanpa melempar — irama tak dikenal ⇒ fallback teks.
  const spec = IRAMA.find((s) => s.id === iramaId) ?? null;
  const bpmEfektif = bpm ?? spec?.bpm ?? 60;
  const schedule = useMemo(
    () => (spec ? buatJadwal({ ...spec, bpm: bpmEfektif }, DURASI_MS, 1) : null),
    [spec, bpmEfektif],
  );
  const [mulai] = useState(() => Date.now());
  const getTime = () => (Date.now() - mulai) / 1000;

  if (!spec) {
    return (
      <View className="gap-3">
        <Text className="font-sans-bold text-[17px] leading-[24px] text-ink">
          {EDUKASI_WIDGET_EKG}
        </Text>
        <Text className="font-sans text-[15px] leading-[22px] text-ink-muted">
          {WIDGET_TIDAK_VALID}
        </Text>
      </View>
    );
  }

  return (
    <View className="gap-3">
      <Text className="font-sans-bold text-[17px] leading-[24px] text-ink">
        {EDUKASI_WIDGET_EKG}
      </Text>
      <Text className="font-sans-bold text-[15px] leading-[22px] text-ink">
        {EDUKASI_EKG_IRAMA}
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View className="flex-row gap-2">
          {IRAMA.map((s) => (
            <Chip
              key={s.id}
              label={namaIrama(s.id)}
              aktif={iramaId === s.id}
              accessibilityLabel={`ekg-irama-${s.id}`}
              onPress={() => {
                setIramaId(s.id);
                setBpm(null);
              }}
            />
          ))}
        </View>
      </ScrollView>
      <Penggeser
        label={EDUKASI_EKG_BPM}
        nilai={bpmEfektif}
        min={30}
        maks={200}
        langkah={5}
        formatNilai={formatBpm}
        onUbah={setBpm}
        testID="ekg-bpm"
      />
      {schedule ? (
        <EkgStrip schedule={schedule} getTime={getTime} testID="ekg-slider-strip" />
      ) : null}
    </View>
  );
}
