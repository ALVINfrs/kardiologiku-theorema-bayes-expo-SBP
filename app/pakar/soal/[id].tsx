// Editor status soal Mode Pakar (T-506, perluasan): estimasi/draf/
// tervalidasi, alasan wajib. Hanya pakar/admin.
import { useEffect, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { RequireRole } from '../../../src/ui/components/RequireRole';
import { SectionTitle } from '../../../src/ui/components/SectionTitle';
import { Button } from '../../../src/ui/components/Button';
import { Chip } from '../../../src/ui/components/Chip';
import { Muatan } from '../../../src/ui/components/Muatan';
import { useSesi } from '../../../src/store/sesi';
import { BATAS_MUAT_MS, denganBatasWaktu } from '../../../src/lib/batasWaktu';
import { ubahStatusSoal, type StatusSoal } from '../../../src/services/kb';
import { bacaSoalRingkasan } from '../../../src/services/cacheAwal';
import type { SoalRingkasan } from '../../../src/data/repositories/belajar';
import {
  PAKAR_ALASAN_LABEL,
  PAKAR_BERHASIL,
  PAKAR_GAGAL_MUAT,
  PAKAR_SIMPAN,
  PAKAR_STATUS_LABEL,
  PAKAR_TIDAK_DITEMUKAN,
  GERBANG_COBA_LAGI,
  MUAT_PAKAR,
} from '../../../src/content/strings';
import { RUANG_TAB_BAWAH } from '../../../src/ui/theme';

const STATUS: StatusSoal[] = ['estimasi', 'draf', 'tervalidasi'];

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
  const [soal, setSoal] = useState<SoalRingkasan | null>(null);
  const [status, setStatus] = useState<StatusSoal>('estimasi');
  const [alasan, setAlasan] = useState('');
  const [galat, setGalat] = useState('');
  const [berhasil, setBerhasil] = useState(false);
  // B25: muat gagal/timeout atau soal tidak ada ⇒ galat + coba lagi
  // (dulu await tanpa try/catch/timeout + `if (!s) return` ⇒ Muatan
  // selamanya).
  const [gagalMuat, setGagalMuat] = useState(false);
  const [pesanGalatMuat, setPesanGalatMuat] = useState('');
  const [muatUlang, setMuatUlang] = useState(0);

  useEffect(() => {
    if (!id) return;
    let terpasang = true;
    void (async () => {
      const mulai = Date.now();
      setGagalMuat(false);
      try {
        // R3-8: dari cache (bukan repo.detail — satu query di antrean).
        const s = await denganBatasWaktu(
          bacaSoalRingkasan().then(
            (daftar) => daftar.find((x) => x.id === id) ?? null,
          ),
          BATAS_MUAT_MS,
        );
        if (!terpasang) return;
        if (!s) {
          setPesanGalatMuat(PAKAR_TIDAK_DITEMUKAN);
          setGagalMuat(true);
          return;
        }
        setSoal(s);
        setStatus(s.status as StatusSoal);
        console.log('[pakar] muat soal', `${Date.now() - mulai}ms`);
      } catch (e) {
        console.warn(
          '[pakar] muat soal gagal',
          e instanceof Error ? e.message : String(e),
        );
        if (terpasang) {
          setPesanGalatMuat(PAKAR_GAGAL_MUAT);
          setGagalMuat(true);
        }
      }
    })();
    return () => {
      terpasang = false;
    };
  }, [id, muatUlang]);

  if (!soal) {
    if (gagalMuat) {
      return (
        <View className="flex-1 items-center justify-center gap-3 bg-paper px-6">
          <Text
            testID="pakar-galat-muat"
            className="text-center font-sans text-[15px] leading-[22px] text-ink"
          >
            {pesanGalatMuat}
          </Text>
          <Button label={GERBANG_COBA_LAGI} onPress={() => setMuatUlang((n) => n + 1)} />
        </View>
      );
    }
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
      await ubahStatusSoal(pengguna.role, id ?? '', status, alasan, pengguna.id);
      setBerhasil(true);
    } catch (e) {
      setGalat(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <ScrollView className="flex-1 bg-paper px-6 pt-14" contentContainerStyle={{ paddingBottom: RUANG_TAB_BAWAH }}>
      <Text className="font-display text-[28px] text-ink">{soal.pertanyaan}</Text>
      <Text className="mt-1 font-sans text-[15px] text-ink-muted">
        {soal.tipe} · tingkat {soal.tingkat} · status: {soal.status}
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
