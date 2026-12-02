// Soal pasangkan (T-513, PRD §14.4): ketuk satu butir kiri, lalu
// pasangannya di kanan. Tiap butir kanan dipakai sekali; pasangan
// dikendalikan lewat prop `jawaban` (bila null: belum ada pasangan).
// Pilihan kiri disimpan di ref juga (bukan hanya state) agar ketukan
// kanan yang menyusul langsung membaca pilihan terbaru.
import { useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { KUIS_COCOK_PETUNJUK } from '../../../content/strings';
import { benarUntuk, type PropsSoalDasar } from './jawaban';
import { LabelBenarSalah } from './LabelBenarSalah';

interface Pasangan {
  kiri: string[];
  kanan: string[];
}

function uraiPasangan(soal: { opsiJson: string | null }): Pasangan {
  const parsed = JSON.parse(soal.opsiJson ?? '{}') as Partial<Pasangan>;
  return { kiri: parsed.kiri ?? [], kanan: parsed.kanan ?? [] };
}

export function SoalCocok({ soal, jawaban, onUbahJawaban, terkunci }: PropsSoalDasar) {
  const { kiri, kanan } = uraiPasangan(soal);
  const pasangan =
    typeof jawaban === 'object' && jawaban !== null && !Array.isArray(jawaban)
      ? (jawaban as Record<string, string>)
      : {};
  const [kiriDipilih, setKiriDipilih] = useState<string | null>(null);
  const kiriDipilihRef = useRef<string | null>(null);
  const kunci = JSON.parse(soal.kunciJson) as Record<string, string>;
  const benar = jawaban !== null && benarUntuk(soal, jawaban);
  const pilihKiri = (teks: string) => {
    if (terkunci) return;
    const baru = kiriDipilihRef.current === teks ? null : teks;
    kiriDipilihRef.current = baru;
    setKiriDipilih(baru);
  };
  const pilihKanan = (teks: string) => {
    const kiri = kiriDipilihRef.current;
    if (terkunci || !kiri) return;
    const baru: Record<string, string> = { ...pasangan };
    for (const k of Object.keys(baru)) {
      if (baru[k] === teks) delete baru[k];
    }
    baru[kiri] = teks;
    onUbahJawaban(baru);
    kiriDipilihRef.current = null;
    setKiriDipilih(null);
  };
  return (
    <View className="gap-2">
      <Text className="font-sans-bold text-[17px] leading-[24px] text-ink">
        {soal.pertanyaan}
      </Text>
      <Text className="font-sans text-[13px] leading-[18px] text-ink-muted">
        {KUIS_COCOK_PETUNJUK}
      </Text>
      <View className="gap-2">
        {kiri.map((teks, i) => {
          const terpasang = pasangan[teks];
          const posisiBenar = terkunci && terpasang !== undefined && kunci[teks] === terpasang;
          const posisiSalah = terkunci && terpasang !== undefined && kunci[teks] !== terpasang;
          return (
            <View key={teks} className="gap-1">
              <Pressable
                testID={`cocok-kiri-${i}`}
                accessibilityState={{ selected: kiriDipilih === teks, disabled: terkunci }}
                disabled={terkunci}
                onPress={() => pilihKiri(teks)}
                className={`min-h-12 justify-center rounded-card border-[1.5px] p-3 ${
                  posisiBenar
                    ? 'border-ok bg-ok-bg'
                    : posisiSalah
                      ? 'border-warn bg-warn-bg'
                      : kiriDipilih === teks
                        ? 'border-ink bg-surface'
                        : 'border-line bg-surface'
                }`}
              >
                <Text className="font-sans text-[15px] leading-[22px] text-ink">{teks}</Text>
              </Pressable>
              {terpasang ? (
                <Text className="pl-3 font-sans text-[13px] leading-[18px] text-ink-muted">
                  {`→ ${terpasang}`}
                </Text>
              ) : null}
            </View>
          );
        })}
      </View>
      <View className="flex-row flex-wrap gap-2">
        {kanan.map((teks, i) => {
          const terpakai = Object.values(pasangan).includes(teks);
          return (
            <Pressable
              key={teks}
              testID={`cocok-kanan-${i}`}
              accessibilityState={{ disabled: terkunci || !kiriDipilih }}
              disabled={terkunci || !kiriDipilih}
              onPress={() => pilihKanan(teks)}
              className={`min-h-12 justify-center rounded-chip border-[1.5px] px-3 ${
                terpakai ? 'border-line bg-surface opacity-50' : 'border-ink bg-surface'
              }`}
            >
              <Text className="font-sans text-[14px] leading-[20px] text-ink">{teks}</Text>
            </Pressable>
          );
        })}
      </View>
      {terkunci && jawaban !== null ? <LabelBenarSalah benar={benar} /> : null}
    </View>
  );
}
