// Tabel what-if (T-302, PRD §11.4): tiap baris = satu nilai alternatif
// (termasuk "Tidak tahu" = hapus bukti): top 3 + selisih (pp) posterior
// hipotesis top-1 awal + penanda bila peringkat 1 berubah.
// T-312: tiap baris menampilkan narasi (dari engine) dan bisa diketuk untuk
// membuka strip mini (bila nilainya berpola) + perbandingan top-3
// sebelum/sesudah.
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { KB } from '../../knowledge/seed';
import { formatPersen, formatPersenAngka } from '../../lib/format';
import type { BarisWhatIf } from '../../engine/whatif';
import {
  WHATIF_PERINGKAT_BERUBAH,
  WHATIF_SAAT_INI,
  WHATIF_SEBELUM,
  WHATIF_SESUDAH,
} from '../../content/strings';
import { POLA_NILAI } from './WizardDeteksi';
import { Card } from './Card';
import { StripEkgMini } from './StripEkgMini';

/** Selisih pp bertanda: positif = top-1 awal kehilangan peluang. */
function formatSelisih(pp: number): string {
  if (pp === 0) return '0 pp';
  const tanda = pp > 0 ? '+' : '-';
  return `${tanda}${formatPersenAngka(Math.abs(pp))} pp`;
}

/** Baris top-3 "Nama — xx%" untuk satu kolom perbandingan. */
function KolomTop3({ baris }: { baris: { id: string; posterior: number }[] }) {
  return (
    <View className="gap-1">
      {baris.map((t) => {
        const nama = KB.hipotesis.find((h) => h.id === t.id)?.nama ?? t.id;
        return (
          <Text
            key={t.id}
            className="font-sans text-[14px] leading-[20px] text-ink-muted"
          >
            {nama} — {formatPersen(t.posterior * 100)}
          </Text>
        );
      })}
    </View>
  );
}

export function TabelWhatIf({
  baris,
  nilaiSaatIni,
  variabelId,
  top3Awal,
}: {
  baris: BarisWhatIf[];
  nilaiSaatIni: string | boolean | null;
  /** Id variabel yang diubah (untuk pola strip via POLA_NILAI). */
  variabelId: string;
  /** Top-3 bukti awal (kolom "Sebelum"). */
  top3Awal: { id: string; posterior: number }[];
}) {
  const [terbuka, setTerbuka] = useState<string | null>(null);
  return (
    <View className="gap-3">
      {baris.map((b) => {
        const saatIni = b.nilai === nilaiSaatIni;
        const kunci = b.nilai === null ? 'tidak-tahu' : String(b.nilai);
        const dibuka = terbuka === kunci;
        const pola =
          b.nilai === null
            ? null
            : (POLA_NILAI[`${variabelId}:${String(b.nilai)}`] ?? null);
        return (
          <Card key={kunci}>
            <Pressable
              accessibilityLabel={`whatif-baris:${kunci}`}
              accessibilityRole="button"
              onPress={() => setTerbuka(dibuka ? null : kunci)}
            >
              <View className="gap-2">
                <View className="flex-row flex-wrap items-center gap-2">
                  <Text className="font-sans-medium text-[15px] leading-[22px] text-ink">
                    {b.label}
                  </Text>
                  {saatIni ? (
                    <Text className="font-sans text-[12px] leading-[16px] text-trace">
                      {WHATIF_SAAT_INI}
                    </Text>
                  ) : null}
                  {b.peringkatBerubah ? (
                    <Text className="font-sans text-[12px] leading-[16px] text-danger">
                      {WHATIF_PERINGKAT_BERUBAH}
                    </Text>
                  ) : null}
                </View>
                {b.top3.map((t) => {
                  const nama = KB.hipotesis.find((h) => h.id === t.id)?.nama ?? t.id;
                  return (
                    <Text
                      key={t.id}
                      className="font-sans text-[14px] leading-[20px] text-ink-muted"
                    >
                      {nama} — {formatPersen(t.posterior * 100)}
                    </Text>
                  );
                })}
                <Text className="font-sans text-[13px] leading-[18px] text-ink-muted">
                  {formatSelisih(b.selisihPp)}
                </Text>
                <Text className="font-sans text-[14px] leading-[20px] text-ink">
                  {b.narasi}
                </Text>
                {dibuka ? (
                  <View className="mt-1 gap-3">
                    {pola ? <StripEkgMini pola={pola} /> : null}
                    <View className="flex-row gap-3">
                      <View testID={`whatif-sebelum:${kunci}`} className="flex-1 gap-1">
                        <Text className="font-sans-medium text-[13px] leading-[18px] text-ink">
                          {WHATIF_SEBELUM}
                        </Text>
                        <KolomTop3 baris={top3Awal} />
                      </View>
                      <View testID={`whatif-sesudah:${kunci}`} className="flex-1 gap-1">
                        <Text className="font-sans-medium text-[13px] leading-[18px] text-ink">
                          {WHATIF_SESUDAH}
                        </Text>
                        <KolomTop3 baris={b.top3} />
                      </View>
                    </View>
                  </View>
                ) : null}
              </View>
            </Pressable>
          </Card>
        );
      })}
    </View>
  );
}
