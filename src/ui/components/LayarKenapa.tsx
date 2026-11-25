// T-110: layar "Kenapa hasilnya begini?" — 5 bagian penjelasan Bayes:
// rumus, prior, bukti→kecocokan per langkah (top 3), kali + normalisasi,
// pendorong utama. Semua angka diambil dari HasilInferensi di store.
import { ScrollView, Text, View } from 'react-native';
import {
  KENAPA_JUDUL_BUKTI,
  KENAPA_JUDUL_KALI,
  KENAPA_JUDUL_PENDORONG,
  KENAPA_JUDUL_PRIOR,
  KENAPA_JUDUL_RUMUS,
  KENAPA_RUMUS,
} from '../../content/strings';
import { pendorong } from '../../engine/bayes';
import { KB } from '../../knowledge/seed';
import { formatPersen, formatSkor } from '../../lib/format';
import { useDeteksi } from '../../store/deteksi';
import { Card } from './Card';
import { SectionTitle } from './SectionTitle';

export function LayarKenapa() {
  const { hasil } = useDeteksi();
  const daftar = hasil.hasil.daftar;
  const tigaTeratas = daftar.slice(0, 3);
  const teratas = daftar[0];
  const kedua = daftar[1];

  // Pendorong diurutkan menurun menurut rasio (pendorong()). Tampilkan
  // 3 teratas + 2 terbawah (tanpa duplikat, urutan dipertahankan); tanda
  // mengikuti nilai rasio: ≥ 1 mendorong top-1 (+), < 1 melemahkannya (−).
  const semuaPendorong = pendorong(hasil.hasil, KB, teratas.id, kedua.id);
  const tampilPendorong = [...semuaPendorong.slice(0, 3), ...semuaPendorong.slice(-2)].filter(
    (p, i, arr) => arr.findIndex((x) => x.variabelId === p.variabelId) === i,
  );

  return (
    <View className="flex-1 bg-paper">
      <ScrollView className="flex-1 px-4 pt-4">
        <View className="gap-4 pb-4">
          <View>
            <SectionTitle judul={KENAPA_JUDUL_RUMUS} />
            <Card>
              <Text className="text-center font-mono-bold text-[16px] leading-[24px] text-ink">
                {KENAPA_RUMUS}
              </Text>
            </Card>
          </View>

          <View>
            <SectionTitle judul={KENAPA_JUDUL_PRIOR} />
            <Card>
              <View className="gap-2">
                {KB.hipotesis.map((h) => (
                  <View
                    key={h.id}
                    testID={`prior-${h.id}`}
                    className="flex-row items-baseline justify-between"
                  >
                    <Text className="font-sans text-[15px] leading-[22px] text-ink">
                      {h.nama}
                    </Text>
                    <Text className="font-mono-bold text-[13px] leading-[16px] text-ink">
                      {formatPersen(h.prior * 100)}
                    </Text>
                  </View>
                ))}
              </View>
            </Card>
          </View>

          <View>
            <SectionTitle judul={KENAPA_JUDUL_BUKTI} />
            <View className="gap-3">
              {hasil.hasil.langkah.map((langkah) => (
                <Card key={langkah.variabelId}>
                  <Text className="font-sans-bold text-[15px] leading-[22px] text-ink">
                    {langkah.pertanyaan}
                  </Text>
                  <Text className="mt-1 font-sans text-[15px] leading-[22px] text-ink-muted">
                    {langkah.nilaiLabel}
                  </Text>
                  <View className="mt-2 gap-2">
                    {tigaTeratas.map((baris) => {
                      const idx = KB.hipotesis.findIndex(
                        (h) => h.id === baris.id,
                      );
                      return (
                        <View
                          key={baris.id}
                          className="flex-row items-baseline justify-between"
                        >
                          <Text className="font-sans text-[14px] leading-[20px] text-ink">
                            {baris.nama}
                          </Text>
                          <Text className="font-mono-bold text-[13px] leading-[16px] text-ink">
                            {formatSkor(langkah.kemungkinan[idx])}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                </Card>
              ))}
            </View>
          </View>

          <View>
            <SectionTitle judul={KENAPA_JUDUL_KALI} />
            <Card>
              <View className="gap-2">
                {tigaTeratas.map((baris) => (
                  <View
                    key={baris.id}
                    className="flex-row items-baseline justify-between"
                  >
                    <Text className="font-sans text-[15px] leading-[22px] text-ink">
                      {baris.nama}
                    </Text>
                    <Text className="font-mono-bold text-[13px] leading-[16px] text-ink">
                      {formatSkor(baris.skor)}
                    </Text>
                  </View>
                ))}
                <View className="flex-row items-baseline justify-between">
                  <Text className="font-sans text-[15px] leading-[22px] text-ink">
                    Penyebut
                  </Text>
                  <Text className="font-mono-bold text-[13px] leading-[16px] text-ink">
                    {formatSkor(hasil.hasil.penyebut)}
                  </Text>
                </View>
                <View className="flex-row items-baseline justify-between">
                  <Text className="font-sans-bold text-[15px] leading-[22px] text-ink">
                    {teratas.nama}
                  </Text>
                  <Text className="font-mono-bold text-[15px] leading-[22px] text-ink">
                    {formatPersen(teratas.posterior * 100)}
                  </Text>
                </View>
              </View>
            </Card>
          </View>

          <View>
            <SectionTitle judul={KENAPA_JUDUL_PENDORONG} />
            <Card>
              <View className="gap-3">
                {tampilPendorong.map((p) => (
                  <View key={p.variabelId} testID={`pendorong-${p.variabelId}`}>
                    <View className="flex-row items-baseline gap-2">
                      <Text className="font-mono-bold text-[15px] leading-[22px] text-ink">
                        {p.rasio >= 1 ? '+' : '−'}
                      </Text>
                      <Text className="flex-1 font-sans-bold text-[15px] leading-[22px] text-ink">
                        {p.pertanyaan}
                      </Text>
                      <Text className="font-mono-bold text-[13px] leading-[16px] text-ink">
                        {formatSkor(p.rasio)}
                      </Text>
                    </View>
                    <Text className="mt-1 font-sans text-[14px] leading-[20px] text-ink-muted">
                      {p.nilaiLabel}
                    </Text>
                  </View>
                ))}
              </View>
            </Card>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
