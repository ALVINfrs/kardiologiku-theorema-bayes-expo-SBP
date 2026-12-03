// Widget konduksi (T-509, §14.2): HeartView2D, toggle normal/WPW.
import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { buatJadwal } from '../../../sim/beatSchedule';
import { IRAMA } from '../../../sim/rhythms';
import {
  EDUKASI_KONDUKSI_NORMAL,
  EDUKASI_KONDUKSI_WPW,
  EDUKASI_NORMAL,
  EDUKASI_WIDGET_KONDUKSI,
  EDUKASI_WPW,
  WIDGET_TIDAK_VALID,
} from '../../../content/strings';
import { HeartView2D } from '../../sim/HeartView2D';
import { Chip } from '../../components/Chip';

const DURASI_MS = 10000;

export function KonduksiWidget() {
  const [wpw, setWpw] = useState(false);
  const iramaId = wpw ? 'wpw' : 'normal';
  // B4: cari spesifikasi tanpa melempar — irama tak dikenal ⇒ fallback teks.
  const spec = IRAMA.find((s) => s.id === iramaId) ?? null;
  const schedule = useMemo(
    () => (spec ? buatJadwal(spec, DURASI_MS, 1) : null),
    [spec],
  );
  const [mulai] = useState(() => Date.now());
  const getTime = () => (Date.now() - mulai) / 1000;

  if (!spec) {
    return (
      <View className="gap-3">
        <Text className="font-sans-bold text-[17px] leading-[24px] text-ink">
          {EDUKASI_WIDGET_KONDUKSI}
        </Text>
        <Text className="font-sans text-[15px] leading-[22px] text-ink-muted">
          {WIDGET_TIDAK_VALID}
        </Text>
      </View>
    );
  }

  return (
    <View className="gap-3">
      <Text className="font-sans-bold text-[17px] leading-[24px] text-ink">
        {EDUKASI_WIDGET_KONDUKSI}
      </Text>
      <View className="flex-row gap-2">
        <Chip
          label={EDUKASI_NORMAL}
          aktif={!wpw}
          accessibilityLabel="konduksi-normal"
          onPress={() => setWpw(false)}
        />
        <Chip
          label={EDUKASI_WPW}
          aktif={wpw}
          accessibilityLabel="konduksi-wpw"
          onPress={() => setWpw(true)}
        />
      </View>
      <Text className="font-sans text-[15px] leading-[22px] text-ink-muted">
        {wpw ? EDUKASI_KONDUKSI_WPW : EDUKASI_KONDUKSI_NORMAL}
      </Text>
      {schedule ? (
        // R3-27: HeartView2D merender Svg height="100%" — tanpa induk
        // bertinggi-pasti, Yoga di dalam ScrollView (tinggi konten tak
        // berbatas) mengembangkannya jadi kanvas raksasa kosong dan
        // mendorong cek-paham + sumber + footer artikel ke bawah
        // (laporan Alvin 20:50 WIB). aspectRatio dari viewBox
        // "-140 -180 280 320" memberi tinggi pasti (idiom yang sama
        // dipakai video 16/9 di PembacaArtikel).
        <View
          testID="konduksi-jantung"
          style={{ width: '100%', aspectRatio: 280 / 320 }}
        >
          <HeartView2D
            schedule={schedule}
            getTime={getTime}
            mode={wpw ? 'wpw' : 'normal'}
            tampilkanLabel
            tembusPandang={false}
          />
        </View>
      ) : null}
    </View>
  );
}
