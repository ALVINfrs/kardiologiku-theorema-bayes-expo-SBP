// Tabel what-if (T-302, PRD §11.4): tiap baris = satu nilai alternatif
// (termasuk "Tidak tahu" = hapus bukti): top 3 + selisih (pp) posterior
// hipotesis top-1 awal + penanda bila peringkat 1 berubah.
import { Text, View } from 'react-native';
import { KB } from '../../knowledge/seed';
import { formatPersen, formatPersenAngka } from '../../lib/format';
import type { BarisWhatIf } from '../../engine/whatif';
import { WHATIF_PERINGKAT_BERUBAH, WHATIF_SAAT_INI } from '../../content/strings';
import { Card } from './Card';

/** Selisih pp bertanda: positif = top-1 awal kehilangan peluang. */
function formatSelisih(pp: number): string {
  if (pp === 0) return '0 pp';
  const tanda = pp > 0 ? '+' : '-';
  return `${tanda}${formatPersenAngka(Math.abs(pp))} pp`;
}

export function TabelWhatIf({
  baris,
  nilaiSaatIni,
}: {
  baris: BarisWhatIf[];
  nilaiSaatIni: string | boolean | null;
}) {
  return (
    <View className="gap-3">
      {baris.map((b) => {
        const saatIni = b.nilai === nilaiSaatIni;
        const kunci = b.nilai === null ? 'tidak-tahu' : String(b.nilai);
        return (
          <Card key={kunci}>
            <View accessibilityLabel={`whatif-baris:${kunci}`} className="gap-2">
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
            </View>
          </Card>
        );
      })}
    </View>
  );
}
