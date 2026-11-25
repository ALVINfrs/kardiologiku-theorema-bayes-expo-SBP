// HeartView (T-405): pemilih 3D/2D — 3D bila USE_3D dan fps oke, selain itu 2D.
// fps < 30 selama 3 detik (diukur di useFrame 3D) → alihkan ke 2D + panggil
// onFpsRendah. T-408: setelan pengguna simulasi_3d (store tampilan3d) juga
// memaksa 2D bila false. T-411: alih karena fps menampilkan keterangan
// (tidak silent) dan pulih saat pengguna mematikan–menghidupkan lagi
// tampilan 3D di Pengaturan (transisi false→true mereset fpsRendah).
import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { usePengaturanGerak } from '../../store/pengaturan';
import { HeartView2D } from './HeartView2D';
import { HeartView3D } from './HeartView3D';
import type { HeartView3DProps } from './HeartView3D';
import { SIMULASI_2D_OTOMATIS } from '../../content/strings';

export const USE_3D = true;

export function HeartView({
  pakai3d = USE_3D,
  ...props
}: HeartView3DProps & { pakai3d?: boolean }) {
  const [fpsRendah, setFpsRendah] = useState(false);
  const tampilan3d = usePengaturanGerak((s) => s.tampilan3d);
  // T-411: pulih dari fallback fps hanya pada transisi false→true —
  // effect polos `if (tampilan3d && fpsRendah) setFpsRendah(false)` akan
  // langsung membatalkan fallback begitu pemicunya menyala.
  const tampilan3dSebelum = useRef(tampilan3d);
  useEffect(() => {
    if (tampilan3dSebelum.current === false && tampilan3d) {
      setFpsRendah(false);
    }
    tampilan3dSebelum.current = tampilan3d;
  }, [tampilan3d]);

  if (!pakai3d || !tampilan3d || fpsRendah) {
    return (
      <View testID="heart-view-2d" style={{ flex: 1 }}>
        {fpsRendah ? <Text>{SIMULASI_2D_OTOMATIS}</Text> : null}
        <HeartView2D
          schedule={props.schedule}
          getTime={props.getTime}
          mode={props.mode}
          tampilkanLabel={props.tampilkanLabel}
          tembusPandang={props.tembusPandang}
          bagianDipilih={props.bagianDipilih}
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
