// Widget bandingkan-ekg (T-509, §14.2): dua strip EKG berdampingan
// dengan pembanding geser — strip atas (irama A) terpotong di posisi
// pembanding, strip bawah (irama B) tampil penuh.
import { useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { buatJadwal } from '../../../sim/beatSchedule';
import { IRAMA } from '../../../sim/rhythms';
import { KB } from '../../../knowledge/seed';
import {
  EDUKASI_BANDINGKAN_A,
  EDUKASI_BANDINGKAN_B,
  EDUKASI_BANDINGKAN_PEMBANDING,
  EDUKASI_WIDGET_BANDINGKAN,
  WIDGET_TIDAK_VALID,
} from '../../../content/strings';
import { EkgStrip } from '../../sim/EkgStrip';
import { Chip } from '../../components/Chip';
import { Penggeser } from './Penggeser';

const DURASI_MS = 10000;
const LEBAR_STRIP = 320;

function namaIrama(id: string): string {
  return KB.hipotesis.find((h) => h.id === id)?.nama ?? id;
}

function PilihIrama({
  label,
  terpilih,
  awalanTestId,
  onPilih,
}: {
  label: string;
  terpilih: string;
  awalanTestId: string;
  onPilih: (id: string) => void;
}) {
  return (
    <View className="gap-2">
      <Text className="font-sans-bold text-[15px] leading-[22px] text-ink">{label}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View className="flex-row gap-2">
          {IRAMA.map((s) => (
            <Chip
              key={s.id}
              label={namaIrama(s.id)}
              aktif={terpilih === s.id}
              accessibilityLabel={`${awalanTestId}-${s.id}`}
              onPress={() => onPilih(s.id)}
            />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

export function BandingkanEkg() {
  const [idA, setIdA] = useState('normal');
  const [idB, setIdB] = useState('fibrilasi_atrium');
  const [posisi, setPosisi] = useState(50);
  // B4: cari spesifikasi tanpa melempar — irama tak dikenal ⇒ fallback teks.
  const specA = IRAMA.find((s) => s.id === idA) ?? null;
  const specB = IRAMA.find((s) => s.id === idB) ?? null;
  const jadwalA = useMemo(
    () => (specA ? buatJadwal(specA, DURASI_MS, 1) : null),
    [specA],
  );
  const jadwalB = useMemo(
    () => (specB ? buatJadwal(specB, DURASI_MS, 1) : null),
    [specB],
  );
  const [mulai] = useState(() => Date.now());
  const getTime = () => (Date.now() - mulai) / 1000;

  if (!specA || !specB) {
    return (
      <View className="gap-3">
        <Text className="font-sans-bold text-[17px] leading-[24px] text-ink">
          {EDUKASI_WIDGET_BANDINGKAN}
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
        {EDUKASI_WIDGET_BANDINGKAN}
      </Text>
      <PilihIrama
        label={EDUKASI_BANDINGKAN_A}
        terpilih={idA}
        awalanTestId="bandingkan-a"
        onPilih={setIdA}
      />
      <PilihIrama
        label={EDUKASI_BANDINGKAN_B}
        terpilih={idB}
        awalanTestId="bandingkan-b"
        onPilih={setIdB}
      />
      <View style={{ width: LEBAR_STRIP }}>
        {jadwalB ? (
          <EkgStrip schedule={jadwalB} getTime={getTime} testID="bandingkan-b" />
        ) : null}
        <View
          className="absolute left-0 top-0 overflow-hidden"
          style={{ width: `${posisi}%` }}
        >
          {jadwalA ? (
            <EkgStrip schedule={jadwalA} getTime={getTime} testID="bandingkan-a" />
          ) : null}
        </View>
      </View>
      <Penggeser
        label={EDUKASI_BANDINGKAN_PEMBANDING}
        nilai={posisi}
        min={0}
        maks={100}
        langkah={10}
        formatNilai={(n) => `${n}%`}
        onUbah={setPosisi}
        testID="bandingkan-pembanding"
      />
    </View>
  );
}
