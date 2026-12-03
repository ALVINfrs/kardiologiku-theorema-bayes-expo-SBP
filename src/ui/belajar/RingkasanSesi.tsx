// Ringkasan sesi kuis (T-513, PRD §14.4): skor, perubahan penguasaan
// per topik, rekomendasi bacaan. XP sesi + lencana baru (T-514).
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Award } from 'lucide-react-native';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ProbBar } from '../components/ProbBar';
import { SectionTitle } from '../components/SectionTitle';
import { statusPenguasaan } from '../../engine/bkt';
import { namaLencana } from '../../engine/gamifikasi';
import type { Rekomendasi } from '../../engine/rekomendasi';
import { formatPersen } from '../../lib/format';
import { bukaArtikelTerkait } from './artikelTerkait';
import {
  GAMIFIKASI_LENCANA_BARU,
  KUIS_BACA_ARTIKEL,
  KUIS_KEMBALI_EDUKASI,
  KUIS_MAIN_LAGI,
  KUIS_RINGKASAN_JUDUL,
  KUIS_SELESAI,
  KUIS_SKOR,
  KUIS_TOPIK,
  XP_TAMBAH,
} from '../../content/strings';
import { useTema } from '../useTema';

export interface PerubahanPl {
  topikId: string;
  nama: string;
  plSebelum: number;
  plSesudah: number;
}

interface Props {
  benar: number;
  total: number;
  perubahan: PerubahanPl[];
  rekomendasi: Rekomendasi[];
  namaTopik: Record<string, string>;
  onMainLagi: () => void;
  xp?: number;
  lencanaBaru?: string[];
}

export function RingkasanSesi({
  benar,
  total,
  perubahan,
  rekomendasi,
  namaTopik,
  onMainLagi,
  xp = 0,
  lencanaBaru = [],
}: Props) {
  const { push } = useRouter();
  const warna = useTema();
  return (
    <View className="gap-4">
      <Text className="font-display text-[22px] leading-[28px] text-ink">
        {KUIS_RINGKASAN_JUDUL}
      </Text>
      <Card>
        <Text className="font-sans text-[14px] leading-[20px] text-ink-muted">
          {KUIS_SKOR}
        </Text>
        <Text testID="ringkasan-skor" className="font-display text-[28px] leading-[34px] text-ink">
          {`${benar}/${total}`}
        </Text>
        <Text className="font-sans text-[14px] leading-[20px] text-ink-muted">
          {KUIS_SELESAI}
        </Text>
      </Card>
      {perubahan.length > 0 ? (
        <View className="gap-2">
          <SectionTitle judul={KUIS_TOPIK} />
          {perubahan.map((p) => (
            <View key={p.topikId} testID={`ringkasan-pl-${p.topikId}`} className="gap-1">
              <Text className="font-sans-bold text-[15px] leading-[22px] text-ink">
                {`${p.nama} — ${statusPenguasaan(p.plSesudah)}`}
              </Text>
              <Text className="font-sans text-[13px] leading-[18px] text-ink-muted">
                {`${formatPersen(p.plSebelum * 100)} → ${formatPersen(p.plSesudah * 100)}`}
              </Text>
              <ProbBar
                nama={p.nama}
                persen={p.plSesudah * 100}
                keparahan={
                  p.plSesudah >= 0.85
                    ? 'rendah'
                    : p.plSesudah >= 0.6
                      ? 'sedang'
                      : p.plSesudah >= 0.3
                        ? 'tinggi'
                        : 'darurat'
                }
              />
            </View>
          ))}
        </View>
      ) : null}
      {rekomendasi.length > 0 ? (
        <View className="gap-2">
          <SectionTitle judul="Rekomendasi bacaan" />
          {rekomendasi.map((r) => (
            <Card key={r.topikId}>
              <Text className="font-sans-bold text-[15px] leading-[22px] text-ink">
                {namaTopik[r.topikId] ?? r.topikId}
              </Text>
              <Text className="font-sans text-[14px] leading-[20px] text-ink-muted">
                {r.alasan}
              </Text>
              <View className="mt-2 flex-row gap-2">
                <Button
                  label={KUIS_BACA_ARTIKEL}
                  varian="secondary"
                  onPress={() => void bukaArtikelTerkait(r.topikId, push)}
                />
                <Button
                  label={KUIS_TOPIK}
                  varian="ghost"
                  onPress={() =>
                    push({
                      pathname: '/kuis/[mode]',
                      params: { mode: 'ujian', topik: r.topikId },
                    })
                  }
                />
              </View>
            </Card>
          ))}
        </View>
      ) : null}
      {xp > 0 ? (
        <Text testID="ringkasan-xp" className="font-sans-bold text-[15px] leading-[22px] text-trace">
          {XP_TAMBAH.replace('{n}', String(xp))}
        </Text>
      ) : null}
      {lencanaBaru.length > 0 ? (
        <View className="gap-2">
          <SectionTitle judul={GAMIFIKASI_LENCANA_BARU} />
          {lencanaBaru.map((id) => (
            <View
              key={id}
              testID={`ringkasan-lencana-${id}`}
              className="flex-row items-center gap-3 rounded-card border border-ink bg-surface p-3"
            >
              <Award size={22} strokeWidth={1.75} color={warna.trace} />
              <Text className="flex-1 font-sans-bold text-[15px] leading-[22px] text-ink">
                {namaLencana(id, namaTopik)}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
      <Button label={KUIS_MAIN_LAGI} onPress={onMainLagi} />
      <Button
        label={KUIS_KEMBALI_EDUKASI}
        varian="secondary"
        onPress={() => push('/(tabs)/edukasi')}
      />
    </View>
  );
}
