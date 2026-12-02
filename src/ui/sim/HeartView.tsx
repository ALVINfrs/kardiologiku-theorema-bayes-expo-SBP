// HeartView (T-405): pemilih 3D/2D — 3D bila USE_3D dan fps oke, selain itu 2D.
// fps < 15 selama 3 detik (diukur di useFrame 3D) → alihkan ke 2D + panggil
// onFpsRendah. T-436: ambang 30 → 15 (perintah Alvin 2 Des 2026 —
// 17–20 fps di HP-nya tetap 3D). T-408: setelan pengguna simulasi_3d (store tampilan3d) juga
// memaksa 2D bila false. T-411: alih karena fps menampilkan keterangan
// (tidak silent) dan pulih saat pengguna mematikan–menghidupkan lagi
// tampilan 3D di Pengaturan (transisi false→true mereset fpsRendah).
// T-423: GL tak tersedia (boundary BatasGalatGl menangkap throw Canvas)
// → 2D + banner SIMULASI_2D_GL; pulih dengan cara yang sama (toggle).
// T-432: Debug Remote JS aktif → GLView tidak pernah di-mount (throw
// "GL is currently not available" terjadi di callback event _onSurfaceCreate,
// bukan saat render, jadi boundary tidak menangkapnya — redbox) → 2D +
// banner SIMULASI_DEBUG_JARAK_JAUH.
import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { usePengaturanGerak } from '../../store/pengaturan';
import { HeartView2D } from './HeartView2D';
import { HeartView3D } from './HeartView3D';
import { BatasGalatGl } from './BatasGalatGl';
import { debugJarakJauhAktif, type GlobalMesinJs } from '../../lib/debugJarakJauh';
import type { HeartView3DProps } from './HeartView3D';
import {
  SIMULASI_2D_GAGAL_SUB,
  SIMULASI_2D_GL,
  SIMULASI_2D_OTOMATIS,
  SIMULASI_DEBUG_JARAK_JAUH,
  SIMULASI_DEBUG_JARAK_JAUH_SUB,
} from '../../content/strings';

export const USE_3D = true;

export function HeartView({
  pakai3d = USE_3D,
  ...props
}: HeartView3DProps & { pakai3d?: boolean }) {
  const [fpsRendah, setFpsRendah] = useState(false);
  // T-423: GL tak tersedia (Canvas throw) — 2D + banner, bukan layar kosong.
  const [glGagal, setGlGagal] = useState(false);
  const tampilan3d = usePengaturanGerak((s) => s.tampilan3d);
  // T-411: pulih dari fallback fps hanya pada transisi false→true —
  // effect polos `if (tampilan3d && fpsRendah) setFpsRendah(false)` akan
  // langsung membatalkan fallback begitu pemicunya menyala.
  // T-423: glGagal pulih dengan transisi yang sama (toggle coba lagi 3D).
  const tampilan3dSebelum = useRef(tampilan3d);
  useEffect(() => {
    if (tampilan3dSebelum.current === false && tampilan3d) {
      setFpsRendah(false);
      setGlGagal(false);
    }
    tampilan3dSebelum.current = tampilan3d;
  }, [tampilan3d]);

  // T-432: dihitung tiap render (bukan state) — mesin JS tidak berubah
  // selama app jalan; mematikan Debug Remote JS me-reload app, jadi
  // nilai ini pulih sendiri ke false pada load berikutnya.
  const debugJarakJauh = debugJarakJauhAktif(
    globalThis as unknown as GlobalMesinJs,
    __DEV__,
  );

  if (!pakai3d || !tampilan3d || fpsRendah || glGagal || debugJarakJauh) {
    return (
      <View testID="heart-view-2d" style={{ flex: 1 }}>
        {fpsRendah ? <Text>{SIMULASI_2D_OTOMATIS}</Text> : null}
        {glGagal ? (
          <View testID="banner-2d-gl">
            <Text>{SIMULASI_2D_GL}</Text>
            <Text>{SIMULASI_2D_GAGAL_SUB}</Text>
          </View>
        ) : null}
        {debugJarakJauh ? (
          <View testID="banner-debug-jarak-jauh">
            <Text>{SIMULASI_DEBUG_JARAK_JAUH}</Text>
            <Text>{SIMULASI_DEBUG_JARAK_JAUH_SUB}</Text>
          </View>
        ) : null}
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
    <BatasGalatGl onGalat={() => setGlGagal(true)}>
      <HeartView3D
        {...props}
        onFpsRendah={() => {
          setFpsRendah(true);
          props.onFpsRendah?.();
        }}
      />
    </BatasGalatGl>
  );
}
