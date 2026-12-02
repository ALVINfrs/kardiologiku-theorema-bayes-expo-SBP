// Editor status artikel Mode Pakar (T-506, perluasan): draf → siap +
// divalidasi, alasan wajib. Hanya pakar/admin.
import { useEffect, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { RequireRole } from '../../../src/ui/components/RequireRole';
import { SectionTitle } from '../../../src/ui/components/SectionTitle';
import { Button } from '../../../src/ui/components/Button';
import { Chip } from '../../../src/ui/components/Chip';
import { Muatan } from '../../../src/ui/components/Muatan';
import { useSesi } from '../../../src/store/sesi';
import { ubahStatusArtikel, type StatusArtikel } from '../../../src/services/kb';
import { buatArtikelRepository } from '../../../src/services/belajar';
import type { Artikel } from '../../../src/data/repositories/belajar';
import {
  PAKAR_ALASAN_LABEL,
  PAKAR_BERHASIL,
  PAKAR_SIMPAN,
  PAKAR_STATUS_LABEL,
  MUAT_PAKAR,
} from '../../../src/content/strings';
import { RUANG_TAB_BAWAH } from '../../../src/ui/theme';

const STATUS: StatusArtikel[] = ['draf', 'siap'];

const KE_INPUT_BESAR =
  'rounded-card border-[1.5px] border-line bg-surface px-4 py-3 font-sans text-[15px] text-ink';

export default function Layar() {
  return (
    <RequireRole peran={['pakar', 'admin']}>
      <LayarDalam />
    </RequireRole>
  );
}

function LayarDalam() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const pengguna = useSesi((s) => s.pengguna);
  const [artikel, setArtikel] = useState<Artikel | null>(null);
  const [status, setStatus] = useState<StatusArtikel>('draf');
  const [alasan, setAlasan] = useState('');
  const [galat, setGalat] = useState('');
  const [berhasil, setBerhasil] = useState(false);

  useEffect(() => {
    if (!id) return;
    void (async () => {
      const repo = await buatArtikelRepository();
      const a = await repo.detail(id);
      if (!a) return;
      setArtikel(a);
      setStatus(a.status as StatusArtikel);
    })();
  }, [id]);

  if (!artikel) {
    return (
      <View className="flex-1 items-center justify-center bg-paper px-6">
        <Muatan label={MUAT_PAKAR} />
      </View>
    );
  }

  const simpan = async () => {
    if (!pengguna) return;
    setGalat('');
    setBerhasil(false);
    try {
      await ubahStatusArtikel(pengguna.role, id ?? '', status, alasan, pengguna.id);
      setBerhasil(true);
    } catch (e) {
      setGalat(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <ScrollView className="flex-1 bg-paper px-6 pt-14" contentContainerStyle={{ paddingBottom: RUANG_TAB_BAWAH }}>
      <Text className="font-display text-[28px] text-ink">{artikel.judul}</Text>
      <Text className="mt-1 font-sans text-[15px] text-ink-muted">
        Status saat ini: {artikel.status}
        {artikel.divalidasi ? ' · tervalidasi' : ''}
      </Text>

      <View className="mt-6 gap-4">
        <View>
          <SectionTitle judul={PAKAR_STATUS_LABEL} />
          <View className="flex-row flex-wrap gap-2">
            {STATUS.map((s) => (
              <Chip key={s} label={s} aktif={status === s} onPress={() => setStatus(s)} />
            ))}
          </View>
        </View>
        <View>
          <SectionTitle judul={PAKAR_ALASAN_LABEL} />
          <TextInput
            testID="pakar-alasan"
            value={alasan}
            onChangeText={setAlasan}
            multiline
            className={KE_INPUT_BESAR}
          />
        </View>
        {galat !== '' && (
          <Text testID="pakar-galat" className="font-sans text-[15px] text-warn">
            {galat}
          </Text>
        )}
        {berhasil && (
          <Text testID="pakar-berhasil" className="font-sans text-[15px] text-ink">
            {PAKAR_BERHASIL}
          </Text>
        )}
        <Button label={PAKAR_SIMPAN} onPress={() => void simpan()} />
      </View>
    </ScrollView>
  );
}
