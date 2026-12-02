// B22: pembungkus Image expo-image yang dimuat malas — bila modul
// native ExpoImage hilang di Expo Go HP, tampil placeholder (bukan
// redbox saat startup seperti ExpoCrypto). Props = ImageProps
// expo-image (type-only, aman di Node/Jest). Placeholder memakai
// style yang sama supaya tata letak tidak melompat saat gambar
// akhirnya tampil / bila modul hilang.
import { useEffect, useState } from 'react';
import { View, type ViewStyle } from 'react-native';
import type { ImageProps } from 'expo-image';
import { muatModul } from '../../lib/modulNative';

export function GambarAman(props: ImageProps) {
  const [Modul, setModul] = useState<typeof import('expo-image') | null>(
    null,
  );
  const [gagal, setGagal] = useState(false);
  useEffect(() => {
    let hidup = true;
    (async () => {
      const m = await muatModul('expo-image', () => import('expo-image'));
      if (!hidup) return;
      if (m) setModul(m);
      else setGagal(true);
    })();
    return () => {
      hidup = false;
    };
  }, []);
  const { testID } = props;
  if (gagal) {
    return (
      <View
        testID={`${testID ?? 'gambar'}-gagal`}
        style={props.style as ViewStyle}
      />
    );
  }
  if (!Modul) {
    return (
      <View
        testID={`${testID ?? 'gambar'}-memuat`}
        style={props.style as ViewStyle}
      />
    );
  }
  const { Image } = Modul;
  return <Image {...props} />;
}
