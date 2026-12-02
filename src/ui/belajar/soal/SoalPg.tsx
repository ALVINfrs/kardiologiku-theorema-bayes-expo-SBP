// Soal pilihan ganda (T-513, PRD §14.4).
import { Pressable, Text, View } from 'react-native';
import { benarUntuk, opsiPilihan, type PropsSoalDasar } from './jawaban';
import { IsiOpsi } from './IsiOpsi';
import { LabelBenarSalah } from './LabelBenarSalah';

export function SoalPg({ soal, jawaban, onUbahJawaban, terkunci }: PropsSoalDasar) {
  const opsi = opsiPilihan(soal);
  const kunci = JSON.parse(soal.kunciJson) as string;
  const dipilih = typeof jawaban === 'string' ? jawaban : null;
  const benar = dipilih !== null && benarUntuk(soal, dipilih);
  return (
    <View className="gap-2">
      <Text className="font-sans-bold text-[17px] leading-[24px] text-ink">
        {soal.pertanyaan}
      </Text>
      {opsi.map((teks, i) => {
        const aktif = dipilih === teks;
        const benarOpsi = terkunci && teks === kunci;
        const salahOpsi = terkunci && aktif && teks !== kunci;
        return (
          <Pressable
            key={teks}
            testID={`pg-opsi-${i}`}
            accessibilityRole="radio"
            accessibilityState={{ selected: aktif, disabled: terkunci }}
            disabled={terkunci}
            onPress={() => onUbahJawaban(teks)}
            className={`min-h-12 justify-center rounded-card border-[1.5px] p-3 ${
              benarOpsi
                ? 'border-ok bg-ok-bg'
                : salahOpsi
                  ? 'border-warn bg-warn-bg'
                  : aktif
                    ? 'border-ink bg-surface'
                    : 'border-line bg-surface'
            }`}
          >
            <IsiOpsi teks={teks} testID={`opsi-gambar-${i}`} />
          </Pressable>
        );
      })}
      {terkunci && dipilih !== null ? <LabelBenarSalah benar={benar} /> : null}
    </View>
  );
}
