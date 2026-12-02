// Soal benar/salah (T-513, PRD §14.4).
import { Pressable, Text, View } from 'react-native';
import {
  KUIS_BENAR_SALAH_BENAR,
  KUIS_BENAR_SALAH_SALAH,
} from '../../../content/strings';
import { benarUntuk, type PropsSoalDasar } from './jawaban';
import { LabelBenarSalah } from './LabelBenarSalah';

export function SoalBs({ soal, jawaban, onUbahJawaban, terkunci }: PropsSoalDasar) {
  const kunci = JSON.parse(soal.kunciJson) as boolean;
  const dipilih = typeof jawaban === 'boolean' ? jawaban : null;
  const benar = dipilih !== null && benarUntuk(soal, dipilih);
  const tombol = (nilai: boolean, testID: string, label: string) => {
    const aktif = dipilih === nilai;
    const benarOpsi = terkunci && nilai === kunci;
    const salahOpsi = terkunci && aktif && nilai !== kunci;
    return (
      <Pressable
        key={label}
        testID={testID}
        accessibilityRole="radio"
        accessibilityState={{ selected: aktif, disabled: terkunci }}
        disabled={terkunci}
        onPress={() => onUbahJawaban(nilai)}
        className={`min-h-12 flex-1 items-center justify-center rounded-card border-[1.5px] p-3 ${
          benarOpsi
            ? 'border-ok bg-ok-bg'
            : salahOpsi
              ? 'border-warn bg-warn-bg'
              : aktif
                ? 'border-ink bg-surface'
                : 'border-line bg-surface'
        }`}
      >
        <Text className="font-sans-bold text-[15px] leading-[22px] text-ink">{label}</Text>
      </Pressable>
    );
  };
  return (
    <View className="gap-2">
      <Text className="font-sans-bold text-[17px] leading-[24px] text-ink">
        {soal.pertanyaan}
      </Text>
      <View className="flex-row gap-2">
        {tombol(true, 'bs-benar', KUIS_BENAR_SALAH_BENAR)}
        {tombol(false, 'bs-salah', KUIS_BENAR_SALAH_SALAH)}
      </View>
      {terkunci && dipilih !== null ? <LabelBenarSalah benar={benar} /> : null}
    </View>
  );
}
