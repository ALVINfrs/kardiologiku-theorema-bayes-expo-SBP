// Cek-paham inline di pembaca artikel (T-513, PRD §14.2): soal
// pg/bs/hitung dijawab langsung di sini (mastery diperbarui lewat
// jawabSoal — E2E gerbang 2); tipe lain ⇒ tombol "Jawab di Kuis".
// Soal dibaca dari bank konten (SOAL), bukan DB — pembaca tetap
// bebas DB untuk cek-paham.
import { useState } from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SOAL } from '../../content/soal';
import { KUIS_CEK, KUIS_JAWAB_DI_KUIS } from '../../content/strings';
import type { Pengguna } from '../../data/repositories/user';
import type { JawabanSoal } from '../../engine/penilaian';
import * as layananBelajar from '../../services/belajar';
import { jawabSoal } from '../../services/belajar';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { SoalBs } from './soal/SoalBs';
import { SoalHitung } from './soal/SoalHitung';
import { SoalPg } from './soal/SoalPg';

export function CekPaham({
  soalId,
  pengguna,
}: {
  soalId: string;
  pengguna: Pengguna | null;
}) {
  const { push } = useRouter();
  const [jawaban, setJawaban] = useState<JawabanSoal | null>(null);
  const [terkunci, setTerkunci] = useState(false);
  const soal = SOAL.find((s) => s.id === soalId) ?? null;
  if (!soal) return null;
  if (soal.tipe !== 'pg' && soal.tipe !== 'bs' && soal.tipe !== 'hitung') {
    return (
      <Card>
        <Text className="mb-2 font-sans text-[15px] leading-[22px] text-ink-muted">
          {soal.pertanyaan}
        </Text>
        <Button label={KUIS_JAWAB_DI_KUIS} onPress={() => push('/kuis')} />
      </Card>
    );
  }
  const cek = async () => {
    if (jawaban === null) return;
    const repoMastery = pengguna
      ? await layananBelajar.buatMasteryRepository()
      : undefined;
    const repoJawaban = pengguna
      ? await layananBelajar.buatKuisJawabanRepository()
      : undefined;
    await jawabSoal({
      pengguna,
      soal,
      jawaban,
      mode: 'cek-paham',
      repoMastery,
      repoJawaban,
    });
    setTerkunci(true);
  };
  return (
    <Card>
      {soal.tipe === 'pg' ? (
        <SoalPg
          soal={soal}
          jawaban={jawaban}
          onUbahJawaban={setJawaban}
          terkunci={terkunci}
        />
      ) : soal.tipe === 'bs' ? (
        <SoalBs
          soal={soal}
          jawaban={jawaban}
          onUbahJawaban={setJawaban}
          terkunci={terkunci}
        />
      ) : (
        <SoalHitung
          soal={soal}
          jawaban={jawaban}
          onUbahJawaban={setJawaban}
          terkunci={terkunci}
        />
      )}
      {!terkunci ? (
        <View className="mt-3">
          <Button
            label={KUIS_CEK}
            onPress={() => void cek()}
            varian={jawaban === null ? 'netral' : 'primary'}
          />
        </View>
      ) : null}
    </Card>
  );
}
