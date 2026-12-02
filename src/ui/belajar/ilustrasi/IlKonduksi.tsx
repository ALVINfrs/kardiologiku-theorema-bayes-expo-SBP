// il_konduksi (T-510, Lampiran F.5): jalur konduksi + label
// (SA → AV → His → Purkinje). Nama dari glosarium (T-501).
import { Text, View } from 'react-native';
import { GLOSARIUM, type IstilahGlosarium } from '../../../content/glosarium';

const JALUR = ['nodus-sa', 'nodus-av', 'his', 'purkinje'];

export function IlKonduksi() {
  const simpul = JALUR.map((id) => GLOSARIUM.find((g) => g.id === id)).filter(
    (g): g is IstilahGlosarium => !!g,
  );
  return (
    <View testID="ilustrasi-il_konduksi" className="gap-0">
      {simpul.map((s, i) => (
        <View key={s.id}>
          <View className="flex-row items-center gap-3">
            <View className="h-3 w-3 rounded-chip bg-trace" />
            <Text className="font-sans-bold text-[16px] leading-[24px] text-ink">
              {s.istilah}
            </Text>
          </View>
          {i < simpul.length - 1 ? <View className="ml-[5px] h-6 w-[2px] bg-line" /> : null}
        </View>
      ))}
    </View>
  );
}
