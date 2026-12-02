// Soal susun urutan (T-513, PRD §14.4).
// Geser diganti tombol naik/turun (aksesibel, tanpa library drag);
// urutan jawaban dikendalikan lewat prop `jawaban` (bila null: opsiJson).
import { Pressable, Text, View } from 'react-native';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { KUIS_URUT_PETUNJUK } from '../../../content/strings';
import { benarUntuk, opsiPilihan, type PropsSoalDasar } from './jawaban';
import { LabelBenarSalah } from './LabelBenarSalah';

export function SoalUrut({ soal, jawaban, onUbahJawaban, terkunci }: PropsSoalDasar) {
  const opsi = opsiPilihan(soal);
  const urutan = Array.isArray(jawaban) ? jawaban : opsi;
  const benar = jawaban !== null && benarUntuk(soal, jawaban);
  const kunci = JSON.parse(soal.kunciJson) as string[];
  const geser = (dari: number, ke: number) => {
    if (terkunci || ke < 0 || ke >= urutan.length) return;
    const baru = [...urutan];
    const [item] = baru.splice(dari, 1);
    baru.splice(ke, 0, item);
    onUbahJawaban(baru);
  };
  return (
    <View className="gap-2">
      <Text className="font-sans-bold text-[17px] leading-[24px] text-ink">
        {soal.pertanyaan}
      </Text>
      <Text className="font-sans text-[13px] leading-[18px] text-ink-muted">
        {KUIS_URUT_PETUNJUK}
      </Text>
      {urutan.map((teks, i) => {
        const posisiBenar = terkunci && kunci[i] === teks;
        return (
          <View
            key={`${i}-${teks}`}
            className={`flex-row items-center gap-2 rounded-card border-[1.5px] p-2 ${
              posisiBenar ? 'border-ok bg-ok-bg' : 'border-line bg-surface'
            }`}
          >
            <Text className="flex-1 font-sans text-[15px] leading-[22px] text-ink">
              {`${i + 1}. ${teks}`}
            </Text>
            <Pressable
              testID={`urut-naik-${i}`}
              accessibilityLabel={`Naikkan ${teks}`}
              disabled={terkunci || i === 0}
              onPress={() => geser(i, i - 1)}
              className="h-12 w-12 items-center justify-center"
            >
              <ChevronUp size={20} strokeWidth={1.75} />
            </Pressable>
            <Pressable
              testID={`urut-turun-${i}`}
              accessibilityLabel={`Turunkan ${teks}`}
              disabled={terkunci || i === urutan.length - 1}
              onPress={() => geser(i, i + 1)}
              className="h-12 w-12 items-center justify-center"
            >
              <ChevronDown size={20} strokeWidth={1.75} />
            </Pressable>
          </View>
        );
      })}
      {terkunci && jawaban !== null ? <LabelBenarSalah benar={benar} /> : null}
    </View>
  );
}
