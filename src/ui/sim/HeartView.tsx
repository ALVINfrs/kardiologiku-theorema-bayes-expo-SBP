// HeartView (T-405): pemilih 3D/2D — 3D bila USE_3D dan fps oke, selain itu 2D.
// fps < 30 selama 3 detik (diukur di useFrame 3D) → alihkan ke 2D + panggil
// onFpsRendah. T-408: setelan pengguna simulasi_3d (store tampilan3d) juga
// memaksa 2D bila false.
import { useState } from 'react';
import { View } from 'react-native';
import { usePengaturanGerak } from '../../store/pengaturan';
import { HeartView2D } from './HeartView2D';
import { HeartView3D } from './HeartView3D';
import type { HeartView3DProps } from './HeartView3D';

export const USE_3D = true;

export function HeartView({
  pakai3d = USE_3D,
  ...props
}: HeartView3DProps & { pakai3d?: boolean }) {
  const [fpsRendah, setFpsRendah] = useState(false);
  const tampilan3d = usePengaturanGerak((s) => s.tampilan3d);

  if (!pakai3d || !tampilan3d || fpsRendah) {
    return (
      <View testID="heart-view-2d" style={{ flex: 1 }}>
        <HeartView2D
          schedule={props.schedule}
          getTime={props.getTime}
          mode={props.mode}
          tampilkanLabel={props.tampilkanLabel}
          tembusPandang={props.tembusPandang}
        />
      </View>
    );
  }

  return (
    <HeartView3D
      {...props}
      onFpsRendah={() => {
        setFpsRendah(true);
        props.onFpsRendah?.();
      }}
    />
  );
}
