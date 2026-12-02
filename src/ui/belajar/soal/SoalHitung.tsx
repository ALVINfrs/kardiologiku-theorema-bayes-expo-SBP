// Soal hitung (T-513, PRD §14.4): angka dengan toleransi.
// Koma desimal (Indonesia) diterima — diubah ke titik sebelum diurai.
// Teks mentah disimpan lokal agar koma tidak hilang saat mengetik;
// layar sesi me-remount komponen per soal (key={soal.id}).
import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { KUIS_HITUNG_MASUKKAN } from '../../../content/strings';
import { benarUntuk, type PropsSoalDasar } from './jawaban';
import { LabelBenarSalah } from './LabelBenarSalah';

export function SoalHitung({ soal, jawaban, onUbahJawaban, terkunci }: PropsSoalDasar) {
  const [teks, setTeks] = useState(
    typeof jawaban === 'number' ? String(jawaban).replace('.', ',') : '',
  );
  const benar = jawaban !== null && benarUntuk(soal, jawaban);
  return (
    <View className="gap-2">
      <Text className="font-sans-bold text-[17px] leading-[24px] text-ink">
        {soal.pertanyaan}
      </Text>
      <TextInput
        testID="hitung-input"
        accessibilityLabel={KUIS_HITUNG_MASUKKAN}
        placeholder={KUIS_HITUNG_MASUKKAN}
        keyboardType="decimal-pad"
        editable={!terkunci}
        value={teks}
        onChangeText={(baru) => {
          setTeks(baru);
          const parsed = Number.parseFloat(baru.replace(',', '.'));
          onUbahJawaban(Number.isNaN(parsed) ? null : parsed);
        }}
        className="h-12 rounded-card border-[1.5px] border-line bg-surface px-4 font-sans text-[15px] text-ink"
      />
      {terkunci && jawaban !== null ? <LabelBenarSalah benar={benar} /> : null}
    </View>
  );
}
