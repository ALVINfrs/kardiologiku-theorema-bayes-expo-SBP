// Label umpan balik singkat (T-513): benar (CircleCheck) / salah
// (CircleAlert + bukan merah menyala — warna warn yang lembut).
import { Text, View } from 'react-native';
import { CircleAlert, CircleCheck } from 'lucide-react-native';
import { KUIS_BENAR, KUIS_SALAH } from '../../../content/strings';
import { useTema } from '../../useTema';

export function LabelBenarSalah({ benar }: { benar: boolean }) {
  const warna = useTema();
  const Ikon = benar ? CircleCheck : CircleAlert;
  return (
    <View className="flex-row items-center gap-2">
      <Ikon size={18} strokeWidth={1.75} color={benar ? warna.ok : warna.warn} />
      <Text
        className={`font-sans-bold text-[15px] leading-[22px] ${benar ? 'text-ok' : 'text-warn'}`}
      >
        {benar ? KUIS_BENAR : KUIS_SALAH}
      </Text>
    </View>
  );
}
