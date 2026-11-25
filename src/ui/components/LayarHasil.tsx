// T-109: layar Hasil — hero top-1, top 3 / semua 12, banner red flag,
// banner data estimasi, disclaimer, tombol aksi + dialog peringatan darurat.
import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  BANNER_DATA_ESTIMASI,
  BANNER_DATA_ESTIMASI_JUDUL,
  DIALOG_MENGERTI,
  DIALOG_TUTUP,
  DISCLAIMER_SHORT,
  EMERGENCY_BUTTON,
  HASIL_BAGAIMANA_KALAU,
  HASIL_EKSPOR_PDF,
  HASIL_KENAPA,
  HASIL_LIHAT_SEDIKIT,
  HASIL_LIHAT_SEMUA_12,
  HASIL_SEGERA,
  HASIL_SIMULASI,
  HASIL_ULANGI,
  LABEL_HASIL_UTAMA,
} from '../../content/strings';
import type { RedFlag } from '../../engine/types';
import { KB } from '../../knowledge/seed';
import { formatPersen } from '../../lib/format';
import { bukaDarurat } from '../../lib/tautan';
import { useDeteksi } from '../../store/deteksi';
import { Banner, type VarianBanner } from './Banner';
import { Button } from './Button';
import { Card } from './Card';
import { Dialog } from './Dialog';
import { ProbBar } from './ProbBar';
import { SeverityBadge } from './SeverityBadge';

const VARIAN_FLAG: Record<RedFlag['tingkat'], VarianBanner> = {
  darurat: 'danger',
  segera: 'warning',
  waspada: 'warning',
};

/** Tombol fitur fase berikut — tampil nonaktif berlabel "segera". */
const FITUR_SEGERA = [HASIL_BAGAIMANA_KALAU, HASIL_SIMULASI, HASIL_EKSPOR_PDF];

export function LayarHasil() {
  const { bukti, hasil, reset } = useDeteksi();
  const { push, replace } = useRouter();
  const [tampilkanSemua, setTampilkanSemua] = useState(false);
  const [dialogTutup, setDialogTutup] = useState(false);
  const kosong = Object.keys(bukti).length === 0;

  useEffect(() => {
    if (kosong) {
      replace('/(tabs)/deteksi');
    }
  }, [kosong, replace]);

  const daftar = hasil.hasil.daftar;
  const teratas = daftar[0];
  const hip = KB.hipotesis.find((h) => h.id === teratas.id);
  const flagDarurat = hasil.flags.find((f) => f.tingkat === 'darurat');
  const barisTampil = tampilkanSemua ? daftar : daftar.slice(0, 3);

  return (
    <View className="flex-1 bg-paper">
      <ScrollView className="flex-1 px-4 pt-4">
        <View className="gap-4 pb-4">
          {hasil.flags.map((flag) => (
            <Banner
              key={flag.judul}
              varian={VARIAN_FLAG[flag.tingkat]}
              judul={flag.judul}
              isi={flag.pesan}
            />
          ))}

          <Card>
            <Text className="font-sans text-[13px] leading-[18px] text-ink-muted">
              {LABEL_HASIL_UTAMA}
            </Text>
            <Text className="mt-1 font-sans-bold text-[24px] leading-[30px] text-ink">
              {teratas.nama.toUpperCase()}
            </Text>
            <Text className="mt-1 font-mono-bold text-[20px] leading-[26px] text-ink">
              {formatPersen(teratas.posterior * 100)}
            </Text>
            <View className="mt-3">
              <SeverityBadge keparahan={hip?.keparahan ?? 'rendah'} />
            </View>
            <Text className="mt-3 font-sans text-[15px] leading-[22px] text-ink-muted">
              {hip?.saran ?? ''}
            </Text>
          </Card>

          <View className="gap-3">
            {barisTampil.map((baris) => {
              const keparahan =
                KB.hipotesis.find((h) => h.id === baris.id)?.keparahan ?? 'rendah';
              return (
                <ProbBar
                  key={baris.id}
                  nama={baris.nama}
                  persen={baris.posterior * 100}
                  keparahan={keparahan}
                />
              );
            })}
            <Button
              label={tampilkanSemua ? HASIL_LIHAT_SEDIKIT : HASIL_LIHAT_SEMUA_12}
              varian="ghost"
              onPress={() => setTampilkanSemua((s) => !s)}
            />
          </View>

          {KB.status === 'estimasi' ? (
            <Banner
              varian="dataEstimasi"
              judul={BANNER_DATA_ESTIMASI_JUDUL}
              isi={BANNER_DATA_ESTIMASI}
            />
          ) : null}

          <Text className="font-sans text-[13px] leading-[18px] text-ink-muted">
            {DISCLAIMER_SHORT}
          </Text>

          <View className="gap-3">
            <Button label={HASIL_KENAPA} onPress={() => push('/kenapa')} />
            {FITUR_SEGERA.map((label) => (
              <View key={label}>
                <Button label={label} disabled onPress={() => {}} />
                <Text className="mt-1 text-center font-sans text-[12px] leading-[16px] text-ink-muted">
                  {HASIL_SEGERA}
                </Text>
              </View>
            ))}
            <Button
              label={EMERGENCY_BUTTON}
              varian="danger"
              onPress={() => {
                void bukaDarurat();
              }}
            />
            <Button
              label={HASIL_ULANGI}
              varian="ghost"
              onPress={() => {
                reset();
                replace('/(tabs)/deteksi');
              }}
            />
          </View>
        </View>
      </ScrollView>

      <Dialog
        terlihat={!!flagDarurat && !dialogTutup}
        judul={flagDarurat?.judul ?? ''}
        isi={flagDarurat?.pesan ?? ''}
        labelBatal={DIALOG_TUTUP}
        onBatal={() => setDialogTutup(true)}
        labelKonfirmasi={DIALOG_MENGERTI}
        onKonfirmasi={() => setDialogTutup(true)}
      />
    </View>
  );
}
