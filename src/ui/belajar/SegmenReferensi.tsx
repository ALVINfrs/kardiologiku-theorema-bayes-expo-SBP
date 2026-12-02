// Segmen Referensi hub Edukasi (T-502, PRD §14.1): Jurnal (T-503)
// dan Berita (T-504); Mitos & Fakta + Glosarium tampil dari konten
// seed T-501 (kartu swipe + akordeon istilah).
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { GLOSARIUM } from '../../content/glosarium';
import { MITOS_FAKTA } from '../../content/mitos';
import {
  EDUKASI_BERITA_JUDUL,
  EDUKASI_BERITA_LIHAT,
  EDUKASI_FAKTA_LABEL,
  EDUKASI_GLOSARIUM_JUDUL,
  EDUKASI_JURNAL_JUDUL,
  EDUKASI_JURNAL_LIHAT,
  EDUKASI_MITOS_JUDUL,
  EDUKASI_MITOS_KETUK,
  EDUKASI_MITOS_LABEL,
} from '../../content/strings';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { SectionTitle } from '../components/SectionTitle';

export function SegmenReferensi() {
  const { push } = useRouter();
  const [mitosTerbuka, setMitosTerbuka] = useState<string | null>(null);
  const [istilahTerbuka, setIstilahTerbuka] = useState<string | null>(null);

  return (
    <View className="gap-4">
      <View className="gap-2">
        <SectionTitle judul={EDUKASI_JURNAL_JUDUL} />
        <Button label={EDUKASI_JURNAL_LIHAT} onPress={() => push('/edukasi/jurnal')} />
      </View>

      <View className="gap-2">
        <SectionTitle judul={EDUKASI_BERITA_JUDUL} />
        <Button label={EDUKASI_BERITA_LIHAT} onPress={() => push('/edukasi/berita')} />
      </View>

      <View className="gap-2">
        <SectionTitle judul={EDUKASI_MITOS_JUDUL} />
        <Text className="font-sans text-[15px] leading-[22px] text-ink-muted">
          {EDUKASI_MITOS_KETUK}
        </Text>
        <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}>
          {MITOS_FAKTA.map((m) => {
            const terbuka = mitosTerbuka === m.id;
            return (
              <Pressable
                key={m.id}
                testID={`mitos-${m.id}`}
                onPress={() => setMitosTerbuka(terbuka ? null : m.id)}
                accessibilityRole="button"
                className="mr-3 w-[280px]"
              >
                <Card>
                  <Text className="font-sans-bold text-[17px] leading-[24px] text-ink">
                    {m.pernyataan}
                  </Text>
                  {terbuka ? (
                    <View className="mt-2 gap-1">
                      <Text className="font-sans-bold text-[15px] leading-[22px] text-ink">
                        {m.benar ? EDUKASI_FAKTA_LABEL : EDUKASI_MITOS_LABEL}
                      </Text>
                      <Text className="font-sans text-[15px] leading-[22px] text-ink-muted">
                        {m.penjelasan}
                      </Text>
                    </View>
                  ) : null}
                </Card>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <View className="gap-2">
        <SectionTitle judul={EDUKASI_GLOSARIUM_JUDUL} />
        {GLOSARIUM.map((g) => {
          const terbuka = istilahTerbuka === g.id;
          return (
            <Pressable
              key={g.id}
              testID={`glosarium-${g.id}`}
              onPress={() => setIstilahTerbuka(terbuka ? null : g.id)}
              accessibilityRole="button"
            >
              <Card>
                <Text className="font-sans-bold text-[17px] leading-[24px] text-ink">
                  {g.istilah}
                </Text>
                {terbuka ? (
                  <Text className="mt-1 font-sans text-[15px] leading-[22px] text-ink-muted">
                    {g.definisi}
                  </Text>
                ) : null}
              </Card>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
