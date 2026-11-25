// T-410: kartu langkah tur terpandu (design §6).
// Dijeda di tiap langkah: effect memanggil onJeda + onPindahKe (waktu event
// langkah itu, dari linimasaTur) + onSorotan (event langkah itu).
import { useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import type { BeatKind, BeatSchedule } from '../../sim/beatSchedule';
import { TUR, linimasaTur } from '../../content/turSimulasi';
import {
  SIMULASI_TUR_KELUAR,
  SIMULASI_TUR_KEMBALI,
  SIMULASI_TUR_LANJUT,
  SIMULASI_TUR_SELESAI,
  teksLangkah,
} from '../../content/strings';

interface TurSimulasiProps {
  iramaId: string;
  schedule: BeatSchedule;
  onPindahKe: (tMs: number) => void;
  onJeda: () => void;
  onSorotan: (event: BeatKind) => void;
  onKeluar: () => void;
}

export function TurSimulasi({
  iramaId,
  schedule,
  onPindahKe,
  onJeda,
  onSorotan,
  onKeluar,
}: TurSimulasiProps) {
  const langkah = TUR[iramaId] ?? TUR.normal;
  const waktuLangkah = useMemo(() => linimasaTur(schedule, langkah), [schedule, langkah]);
  const [indeks, setIndeks] = useState(0);
  const aktif = langkah[indeks];
  const terakhir = indeks === langkah.length - 1;

  useEffect(() => {
    onJeda();
    const tMs = waktuLangkah[indeks];
    if (tMs !== null) {
      onPindahKe(tMs);
    }
    onSorotan(aktif.event);
    /* eslint-disable react-hooks/exhaustive-deps -- onPindahKe/onJeda/onSorotan
       adalah arrow inline dari pemutar (identitas baru tiap render); efek ini
       hanya boleh jalan saat langkah berubah. Pemutar menaikkan counter
       render-nya di onPindahKe, jadi memasukkan callback ke deps = loop. */
  }, [indeks, waktuLangkah]);

  return (
    <Card>
      <Text className="font-sans text-[13px] leading-[18px] text-ink-muted">
        {teksLangkah(indeks + 1, langkah.length)}
      </Text>
      <Text className="mt-1 font-serif text-[18px] leading-[24px] text-ink">{aktif.judul}</Text>
      <Text className="mt-1 font-sans text-[15px] leading-[22px] text-ink">{aktif.isi}</Text>
      <View className="mt-3 flex-row gap-2">
        {indeks > 0 ? (
          <View className="flex-1">
            <Button
              label={SIMULASI_TUR_KEMBALI}
              varian="secondary"
              onPress={() => setIndeks(indeks - 1)}
            />
          </View>
        ) : null}
        <View className="flex-1">
          {terakhir ? (
            <Button label={SIMULASI_TUR_SELESAI} onPress={onKeluar} />
          ) : (
            <Button label={SIMULASI_TUR_LANJUT} onPress={() => setIndeks(indeks + 1)} />
          )}
        </View>
        <View className="flex-1">
          <Button label={SIMULASI_TUR_KELUAR} varian="secondary" onPress={onKeluar} />
        </View>
      </View>
    </Card>
  );
}
