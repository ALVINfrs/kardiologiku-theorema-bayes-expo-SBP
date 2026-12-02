// Strip statis per irama (T-510, Lampiran F.5: il_ekg_<irama> × 12).
import { Text, View } from 'react-native';
import { StripStatis } from './StripStatis';
import { KB } from '../../../knowledge/seed';

export function buatIlEkg(iramaId: string) {
  const nama = KB.hipotesis.find((h) => h.id === iramaId)?.nama ?? iramaId;
  function IlEkg() {
    return (
      <View testID={`ilustrasi-il_ekg_${iramaId}`} className="gap-2">
        <StripStatis iramaId={iramaId} />
        <Text className="font-sans text-[15px] leading-[22px] text-ink-muted">{nama}</Text>
      </View>
    );
  }
  return IlEkg;
}
