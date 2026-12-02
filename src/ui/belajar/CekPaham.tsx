// Cek-paham inline di pembaca artikel (T-513, PRD §14.2): soal
// pg/bs/hitung dijawab langsung di sini (mastery + XP diperbarui
// lewat prosesJawabanKuis — E2E gerbang 2); tipe lain ⇒ tombol
// "Jawab di Kuis". Soal dibaca dari bank konten (SOAL), bukan DB —
// pembaca tetap bebas DB untuk cek-paham.
import { useState } from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SOAL } from '../../content/soal';
import { KUIS_CEK, KUIS_JAWAB_DI_KUIS, XP_TAMBAH } from '../../content/strings';
import type { Pengguna } from '../../data/repositories/user';
import type { JawabanSoal } from '../../engine/penilaian';
import * as layananBelajar from '../../services/belajar';
import { prosesJawabanKuis } from '../../services/belajar';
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
  const [xpDidapat, setXpDidapat] = useState(0);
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
    const repos = pengguna
      ? await Promise.all([
          layananBelajar.buatMasteryRepository(),
          layananBelajar.buatKuisJawabanRepository(),
          layananBelajar.buatGamifikasiRepository(),
          layananBelajar.buatProgresBacaRepository(),
          layananBelajar.buatKuisSkorRepository(),
          layananBelajar.buatLencanaRepository(),
        ])
      : null;
    const hasil = await prosesJawabanKuis({
      pengguna,
      soal,
      jawaban,
      mode: 'cek-paham',
      repoMastery: repos?.[0],
      repoJawaban: repos?.[1],
      repoGamifikasi: repos?.[2],
      repoProgres: repos?.[3],
      repoSkor: repos?.[4],
      repoLencana: repos?.[5],
    });
    setXpDidapat(hasil.xp);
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
      ) : xpDidapat > 0 ? (
        <Text className="mt-3 font-sans-bold text-[15px] leading-[22px] text-trace">
          {XP_TAMBAH.replace('{n}', String(xpDidapat))}
        </Text>
      ) : null}
    </Card>
  );
}
