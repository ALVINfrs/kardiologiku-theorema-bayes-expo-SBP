// Soal baca EKG (T-513, PRD §14.4): strip dibangkitkan dari IramaSpec
// irama kunci (seed dari id soal — stabil per soal); opsi pengecoh
// dari bank soal. Gambar strip bisa diketuk untuk memperbesar.
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { hipotesisDariTeks } from '../../../lib/hipotesisDariTeks';
import { buatJadwal } from '../../../sim/beatSchedule';
import { IRAMA, iramaDariId } from '../../../sim/rhythms';
import { EkgStrip } from '../../sim/EkgStrip';
import {
  KUIS_GAMBAR_KECIL,
  KUIS_GAMBAR_PERBESAR,
} from '../../../content/strings';
import { benarUntuk, opsiPilihan, type PropsSoalDasar } from './jawaban';
import { LabelBenarSalah } from './LabelBenarSalah';

function hashSoal(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h;
}

export function SoalEkg({ soal, jawaban, onUbahJawaban, terkunci }: PropsSoalDasar) {
  const opsi = opsiPilihan(soal);
  const kunci = JSON.parse(soal.kunciJson) as string;
  const dipilih = typeof jawaban === 'string' ? jawaban : null;
  const benar = dipilih !== null && benarUntuk(soal, dipilih);
  // B10: kunci bank soal bentuk singkat ('Fibrilasi atrium', 'SVT') —
  // pencocokan nama KB persis gagal, strip selalu normal. Urutan:
  // ilustrasiId soal (il_ekg_<id>, divalidasi) ⇒ helper(kunci) ⇒ normal.
  const idDariIlustrasi = soal.ilustrasiId?.startsWith('il_ekg_')
    ? soal.ilustrasiId.slice('il_ekg_'.length)
    : null;
  const idIrama =
    (idDariIlustrasi && IRAMA.some((r) => r.id === idDariIlustrasi)
      ? idDariIlustrasi
      : null) ??
    hipotesisDariTeks(kunci) ??
    'normal';
  const spec = iramaDariId(idIrama);
  const [mulai] = useState(() => Date.now());
  const [diperbesar, setDiperbesar] = useState(false);
  const jadwal = useMemo(
    () => buatJadwal(spec, 10000, hashSoal(soal.id)),
    [spec, soal.id],
  );
  // B24: getTime EkgStrip dalam DETIK (kontrak EkgStrip: tDetik) —
  // dulu milidetik mentah, strip kuis datar ~10 ms sesudah mount.
  const getTime = () => (Date.now() - mulai) / 1000;
  return (
    <View className="gap-2">
      <Text className="font-sans-bold text-[17px] leading-[24px] text-ink">
        {soal.pertanyaan}
      </Text>
      <Pressable
        testID="ekg-gambar"
        accessibilityLabel={diperbesar ? KUIS_GAMBAR_KECIL : KUIS_GAMBAR_PERBESAR}
        onPress={() => setDiperbesar(!diperbesar)}
      >
        <View testID={diperbesar ? 'ekg-gambar-besar' : undefined}>
          <EkgStrip
            schedule={jadwal}
            getTime={getTime}
            lebar={diperbesar ? 360 : 320}
            tinggi={diperbesar ? 200 : 140}
            testID="ekg-soal-strip"
          />
        </View>
      </Pressable>
      {opsi.map((teks, i) => {
        const aktif = dipilih === teks;
        const benarOpsi = terkunci && teks === kunci;
        const salahOpsi = terkunci && aktif && teks !== kunci;
        return (
          <Pressable
            key={teks}
            testID={`ekg-opsi-${i}`}
            accessibilityRole="radio"
            accessibilityState={{ selected: aktif, disabled: terkunci }}
            disabled={terkunci}
            onPress={() => onUbahJawaban(teks)}
            className={`min-h-12 justify-center rounded-card border-[1.5px] p-3 ${
              benarOpsi
                ? 'border-ok bg-ok-bg'
                : salahOpsi
                  ? 'border-warn bg-warn-bg'
                  : aktif
                    ? 'border-ink bg-surface'
                    : 'border-line bg-surface'
            }`}
          >
            <Text className="font-sans text-[15px] leading-[22px] text-ink">{teks}</Text>
          </Pressable>
        );
      })}
      {terkunci && dipilih !== null ? <LabelBenarSalah benar={benar} /> : null}
    </View>
  );
}
