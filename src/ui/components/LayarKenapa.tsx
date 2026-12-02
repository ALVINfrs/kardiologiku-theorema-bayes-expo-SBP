// T-110: layar "Kenapa hasilnya begini?" — 5 bagian penjelasan Bayes:
// rumus, prior, bukti→kecocokan per langkah (top 3), kali + normalisasi,
// pendorong utama. Semua angka diambil dari HasilInferensi di store.
import { ScrollView, Text, View } from 'react-native';
import {
  CERITA_ACUAN_JUDUL,
  CERITA_ARTI_JUDUL,
  CERITA_HIDUP_SEHAT_JUDUL,
  CERITA_JUDUL,
  CERITA_PELEMAH_JUDUL,
  CERITA_PENDORONG_JUDUL,
  KENAPA_JUDUL_BUKTI,
  KENAPA_JUDUL_KALI,
  KENAPA_JUDUL_PENDORONG,
  KENAPA_JUDUL_PRIOR,
  KENAPA_JUDUL_RUMUS,
  KENAPA_RUMUS,
} from '../../content/strings';
import { pendorong } from '../../engine/bayes';
import { ceritaHasil } from '../../engine/cerita';
import { KB } from '../../knowledge/seed';
import { formatPersen, formatSkor } from '../../lib/format';
import { useDeteksi } from '../../store/deteksi';
import { Card } from './Card';
import { SectionTitle } from './SectionTitle';
import { RUANG_TAB_BAWAH } from '../theme';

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
  // Cerita bahasa awam (T-311) — dibangun dari pendorong + saran seed +
  // acuan seed; 5 seksi hitungan di bawah TIDAK diubah.
  const cerita = ceritaHasil(KB, hasil);

  return (
    <View className="flex-1 bg-paper">
      <ScrollView className="flex-1 px-4 pt-4" contentContainerStyle={{ paddingBottom: RUANG_TAB_BAWAH }}>
        <View className="gap-4 pb-4">
          <View>
            <SectionTitle judul={CERITA_JUDUL} />
            <Card>
              <View className="gap-3">
                <Text
                  testID="cerita-judul-utama"
                  className="font-sans-bold text-[18px] leading-[26px] text-ink"
                >
                  {cerita.judulUtama}
                </Text>
                <View className="gap-2">
                  <Text className="font-sans-medium text-[15px] leading-[22px] text-ink">
                    {CERITA_PENDORONG_JUDUL}
                  </Text>
                  {cerita.kalimatPendorong.map((k) => (
                    <Text
                      key={k.variabelId}
                      testID={`cerita-pendorong-${k.variabelId}`}
                      className="font-sans text-[14px] leading-[20px] text-ink-muted"
                    >
                      {k.kalimat}
                    </Text>
                  ))}
                </View>
                {cerita.kalimatPelemah.length > 0 ? (
                  <View className="gap-2">
                    <Text className="font-sans-medium text-[15px] leading-[22px] text-ink">
                      {CERITA_PELEMAH_JUDUL}
                    </Text>
                    {cerita.kalimatPelemah.map((k) => (
                      <Text
                        key={k.variabelId}
                        testID={`cerita-pelemah-${k.variabelId}`}
                        className="font-sans text-[14px] leading-[20px] text-ink-muted"
                      >
                        {k.kalimat}
                      </Text>
                    ))}
                  </View>
                ) : null}
                <View className="gap-1">
                  <Text className="font-sans-medium text-[15px] leading-[22px] text-ink">
                    {CERITA_ARTI_JUDUL}
                  </Text>
                  <Text
                    testID="cerita-arti-judul"
                    className="font-sans-bold text-[15px] leading-[22px] text-ink"
                  >
                    {cerita.artiJudul}
                  </Text>
                  <Text
                    testID="cerita-arti-isi"
                    className="font-sans text-[15px] leading-[22px] text-ink"
                  >
                    {cerita.artiIsi}
                  </Text>
                </View>
                <View className="gap-2">
                  <Text
                    testID="cerita-tentang-judul"
                    className="font-sans-bold text-[15px] leading-[22px] text-ink"
                  >
                    {cerita.tentang.judul}
                  </Text>
                  <Text
                    testID="cerita-tentang-isi"
                    className="font-sans text-[15px] leading-[22px] text-ink"
                  >
                    {cerita.tentang.isi}
                  </Text>
                  {cerita.tentang.acuan.length > 0 ? (
                    <>
                      <Text className="font-sans-medium text-[13px] leading-[18px] text-ink">
                        {CERITA_ACUAN_JUDUL}
                      </Text>
                      {cerita.tentang.acuan.map((id) => (
                        <Text
                          key={id}
                          testID={`cerita-acuan-${id}`}
                          className="font-sans text-[13px] leading-[18px] text-ink-muted"
                        >
                          {KB.acuan[id] ?? id}
                        </Text>
                      ))}
                    </>
                  ) : null}
                </View>
                <View className="gap-2">
                  <Text className="font-sans-medium text-[15px] leading-[22px] text-ink">
                    {CERITA_HIDUP_SEHAT_JUDUL}
                  </Text>
                  {cerita.hidupSehat.map((h) => (
                    <Text
                      key={`${h.sumberId}:${h.teks}`}
                      className="font-sans text-[14px] leading-[20px] text-ink-muted"
                    >
                      {h.teks}
                    </Text>
                  ))}
                </View>
              </View>
            </Card>
          </View>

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
