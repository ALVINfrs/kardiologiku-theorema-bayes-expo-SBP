// Layar Bagaimana kalau? (T-302, PRD §11.4): pilih satu jawaban yang sudah
// diisi, lalu lihat bagaimana top 3 berubah bila jawabannya diganti.
// Murni menghitung ulang infer — tidak menulis riwayat.
// T-312: ringkasan perubahan paling besar + top-3 awal untuk perbandingan.
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { infer } from '../src/engine/bayes';
import { hitungWhatIf, palingBerpengaruh } from '../src/engine/whatif';
import { KB } from '../src/knowledge/seed';
import { useDeteksi } from '../src/store/deteksi';
import {
  WHATIF_JUDUL,
  WHATIF_KOSONG,
  WHATIF_PILIH,
  WHATIF_RINGKASAN,
} from '../src/content/strings';
import { Chip } from '../src/ui/components/Chip';
import { SectionTitle } from '../src/ui/components/SectionTitle';
import { TabelWhatIf } from '../src/ui/components/TabelWhatIf';
import { RUANG_TAB_BAWAH } from '../src/ui/theme';

export default function LayarWhatIf() {
  const { bukti } = useDeteksi();
  const terjawab = KB.variabel.filter((v) => bukti[v.id] !== undefined);
  const [dipilih, setDipilih] = useState<string | null>(null);
  const variabel = terjawab.find((v) => v.id === dipilih) ?? terjawab[0];

  if (!variabel) {
    return (
      <ScrollView className="flex-1 bg-paper px-4 pt-12" contentContainerStyle={{ paddingBottom: RUANG_TAB_BAWAH }}>
        <SectionTitle judul={WHATIF_JUDUL} />
        <View className="mt-4">
          <Text className="font-sans text-[15px] leading-[22px] text-ink-muted">
            {WHATIF_KOSONG}
          </Text>
        </View>
      </ScrollView>
    );
  }

  const baris = hitungWhatIf(KB, bukti, variabel.id);
  const top3Awal = infer(KB, bukti)
    .daftar.slice(0, 3)
    .map((d) => ({ id: d.id, posterior: d.posterior }));
  const berpengaruh = palingBerpengaruh(baris);
  return (
    <ScrollView className="flex-1 bg-paper px-4 pt-4" contentContainerStyle={{ paddingBottom: RUANG_TAB_BAWAH }}>
      <View className="gap-4 pb-6">
        <SectionTitle judul={WHATIF_JUDUL} />
        <Text className="font-sans text-[15px] leading-[22px] text-ink-muted">
          {WHATIF_PILIH}
        </Text>
        <View className="flex-row flex-wrap gap-2">
          {terjawab.map((v) => (
            <Chip
              key={v.id}
              label={v.pertanyaan}
              aktif={v.id === variabel.id}
              onPress={() => setDipilih(v.id)}
              accessibilityLabel={`whatif:${v.id}`}
            />
          ))}
        </View>
        {berpengaruh ? (
          <Text
            testID="whatif-ringkasan"
            className="font-sans-medium text-[15px] leading-[22px] text-ink"
          >
            {WHATIF_RINGKASAN.replace('{pertanyaan}', variabel.pertanyaan).replace(
              '{label}',
              berpengaruh.label,
            )}
          </Text>
        ) : null}
        <TabelWhatIf
          baris={baris}
          nilaiSaatIni={bukti[variabel.id] ?? null}
          variabelId={variabel.id}
          top3Awal={top3Awal}
        />
      </View>
    </ScrollView>
  );
}
