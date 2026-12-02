// Widget konduksi (T-509, §14.2): HeartView2D, toggle normal/WPW.
import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { buatJadwal } from '../../../sim/beatSchedule';
import { iramaDariId } from '../../../sim/rhythms';
import {
  EDUKASI_KONDUKSI_NORMAL,
  EDUKASI_KONDUKSI_WPW,
  EDUKASI_NORMAL,
  EDUKASI_WIDGET_KONDUKSI,
  EDUKASI_WPW,
} from '../../../content/strings';
import { HeartView2D } from '../../sim/HeartView2D';
import { Chip } from '../../components/Chip';

const DURASI_MS = 10000;

export function KonduksiWidget() {
  const [wpw, setWpw] = useState(false);
  const iramaId = wpw ? 'wpw' : 'normal';
  const schedule = useMemo(
    () => buatJadwal(iramaDariId(iramaId), DURASI_MS, 1),
    [iramaId],
  );
  const [mulai] = useState(() => Date.now());
  const getTime = () => (Date.now() - mulai) / 1000;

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
      <HeartView2D
        schedule={schedule}
        getTime={getTime}
        mode={wpw ? 'wpw' : 'normal'}
        tampilkanLabel
        tembusPandang={false}
      />
    </View>
  );
}
