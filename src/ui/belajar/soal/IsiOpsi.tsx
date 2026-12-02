// Isi opsi soal (B10): bila teks opsi menyebut irama, tampilkan
// thumbnail strip EKG kecil di samping teks; bila tidak, teks saja.
import { Text, View } from 'react-native';
import { hipotesisDariTeks } from '../../../lib/hipotesisDariTeks';
import { StripStatis } from '../ilustrasi/StripStatis';

export function IsiOpsi({ teks, testID }: { teks: string; testID?: string }) {
  const id = hipotesisDariTeks(teks);
  if (!id) {
    return (
      <Text className="font-sans text-[15px] leading-[22px] text-ink">{teks}</Text>
    );
  }
  return (
    <View className="flex-row items-center gap-3">
      <View
        testID={testID}
        className="h-11 w-32 overflow-hidden rounded-chip"
      >
        <StripStatis iramaId={id} lebar={128} tinggi={44} />
      </View>
      <Text className="flex-1 font-sans text-[15px] leading-[22px] text-ink">
        {teks}
      </Text>
    </View>
  );
}
