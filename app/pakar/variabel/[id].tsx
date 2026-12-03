// Editor variabel Mode Pakar (T-506): pertanyaan/bantuan + likelihood
// per hipotesis (0<p<1) + alasan wajib. Hanya pakar/admin.
// Untuk variabel biner, P(tidak) dicerminkan otomatis dari P(ya).
import { useEffect, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { RequireRole } from '../../../src/ui/components/RequireRole';
import { SectionTitle } from '../../../src/ui/components/SectionTitle';
import { Button } from '../../../src/ui/components/Button';
import { Chip } from '../../../src/ui/components/Chip';
import { Muatan } from '../../../src/ui/components/Muatan';
import { useSesi } from '../../../src/store/sesi';
import { BATAS_MUAT_KB_MS, denganBatasWaktu } from '../../../src/lib/batasWaktu';
import {
  detailVariabel,
  muatKb,
  ubahVariabel,
  type PerubahanLikelihood,
} from '../../../src/services/kb';
import type { BasisPengetahuan } from '../../../src/engine/types';
import type { DetailVariabel } from '../../../src/data/repositories/kb';
import {
  PAKAR_ALASAN_LABEL,
  PAKAR_BANTUAN_LABEL,
  PAKAR_BERHASIL,
  PAKAR_GAGAL_MUAT,
  PAKAR_PERTANYAAN_LABEL,
  PAKAR_SIMPAN,
  PAKAR_TIDAK_DITEMUKAN,
  GERBANG_COBA_LAGI,
  MUAT_PAKAR,
} from '../../../src/content/strings';
import { RUANG_TAB_BAWAH } from '../../../src/ui/theme';

const KE_INPUT =
  'h-12 rounded-card border-[1.5px] border-line bg-surface px-4 font-sans text-[15px] text-ink';
const KE_INPUT_BESAR =
  'rounded-card border-[1.5px] border-line bg-surface px-4 py-3 font-sans text-[15px] text-ink';

function keTeks(p: number): string {
  return String(p).replace('.', ',');
}

function dariTeks(teks: string): number {
  return Number(teks.replace(',', '.'));
}

function pUntuk(d: DetailVariabel, hipotesisId: string): Record<string, string> {
  const hasil: Record<string, string> = {};
  for (const n of d.nilai) {
    const baris = d.likelihood.find(
      (l) => l.hipotesisId === hipotesisId && l.nilaiId === n.id,
    );
    hasil[n.id] = baris ? keTeks(baris.p) : '';
  }
  return hasil;
}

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
  const [detail, setDetail] = useState<DetailVariabel | null>(null);
  const [kb, setKb] = useState<BasisPengetahuan | null>(null);
  const [pertanyaan, setPertanyaan] = useState('');
  const [bantuan, setBantuan] = useState('');
  const [hipotesisDipilih, setHipotesisDipilih] = useState('');
  // p per nilai untuk hipotesis yang dipilih: nilaiId -> teks.
  const [teksP, setTeksP] = useState<Record<string, string>>({});
  const [alasan, setAlasan] = useState('');
  const [galat, setGalat] = useState('');
  const [berhasil, setBerhasil] = useState(false);
  // B25: muat gagal/timeout atau detail tidak ada ⇒ galat + coba lagi
  // (dulu Promise.all tanpa try/catch/timeout + `if (!d || !k) return`
  // ⇒ Muatan selamanya).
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
        const [d, k] = await denganBatasWaktu(
          Promise.all([detailVariabel(id), muatKb()]),
          BATAS_MUAT_KB_MS,
        );
        if (!terpasang) return;
        if (!d || !k) {
          setPesanGalatMuat(PAKAR_TIDAK_DITEMUKAN);
          setGagalMuat(true);
          return;
        }
        setDetail(d);
        setKb(k);
        setPertanyaan(d.pertanyaan);
        setBantuan(d.bantuan ?? '');
        const pertama = k.hipotesis[0]?.id ?? '';
        setHipotesisDipilih(pertama);
        setTeksP(pUntuk(d, pertama));
        console.log('[pakar] muat variabel', `${Date.now() - mulai}ms`);
      } catch (e) {
        console.warn(
          '[pakar] muat variabel gagal',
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

  if (!detail || !kb) {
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

  const pilihHipotesis = (hipotesisId: string) => {
    setHipotesisDipilih(hipotesisId);
    setTeksP(pUntuk(detail, hipotesisId));
  };

  const simpan = async () => {
    if (!pengguna) return;
    setGalat('');
    setBerhasil(false);
    const likelihood: PerubahanLikelihood[] = Object.entries(teksP).map(
      ([nilaiId, teks]) => ({
        hipotesisId: hipotesisDipilih,
        nilaiId,
        p: dariTeks(teks),
      }),
    );
    try {
      await ubahVariabel(
        pengguna.role,
        id ?? '',
        { pertanyaan: pertanyaan.trim(), bantuan: bantuan.trim() || null, likelihood },
        alasan,
        pengguna.id,
      );
      setBerhasil(true);
    } catch (e) {
      setGalat(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <ScrollView className="flex-1 bg-paper px-6 pt-14" contentContainerStyle={{ paddingBottom: RUANG_TAB_BAWAH }}>
      <Text className="font-display text-[28px] text-ink">{detail.pertanyaan}</Text>

      <View className="mt-6 gap-4">
        <View>
          <SectionTitle judul={PAKAR_PERTANYAAN_LABEL} />
          <TextInput
            testID="pakar-pertanyaan"
            value={pertanyaan}
            onChangeText={setPertanyaan}
            multiline
            className={KE_INPUT_BESAR}
          />
        </View>
        <View>
          <SectionTitle judul={PAKAR_BANTUAN_LABEL} />
          <TextInput
            testID="pakar-bantuan"
            value={bantuan}
            onChangeText={setBantuan}
            multiline
            className={KE_INPUT_BESAR}
          />
        </View>
        <View>
          <SectionTitle judul="Hipotesis" />
          <View className="flex-row flex-wrap gap-2">
            {kb.hipotesis.map((h) => (
              <Chip
                key={h.id}
                label={h.nama}
                aktif={hipotesisDipilih === h.id}
                onPress={() => pilihHipotesis(h.id)}
              />
            ))}
          </View>
        </View>
        <View>
          <SectionTitle judul="Peluang (0 < p < 1)" />
          {detail.nilai.map((n) => (
            <View key={n.id} className="mb-2">
              <Text className="mb-1 font-sans text-[15px] text-ink">{n.label}</Text>
              <TextInput
                testID={`pakar-p-${n.id}`}
                value={teksP[n.id] ?? ''}
                onChangeText={(t) => setTeksP((s) => ({ ...s, [n.id]: t }))}
                keyboardType="decimal-pad"
                className={KE_INPUT}
              />
            </View>
          ))}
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
