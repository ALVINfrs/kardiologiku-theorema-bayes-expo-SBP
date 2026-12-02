// Hub Mode Pakar (T-506): daftar hipotesis/variabel/artikel/soal +
// riwayat perubahan KB. Hanya pakar/admin (RequireRole).
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { RequireRole } from '../../src/ui/components/RequireRole';
import { SectionTitle } from '../../src/ui/components/SectionTitle';
import { Card } from '../../src/ui/components/Card';
import { Button } from '../../src/ui/components/Button';
import {
  daftarLog,
  muatKb,
  versiKb,
  type EntriLog,
} from '../../src/services/kb';
import {
  buatArtikelRepository,
  buatSoalRepository,
} from '../../src/services/belajar';
import type { BasisPengetahuan } from '../../src/engine/types';
import type { Artikel, Soal } from '../../src/data/repositories/belajar';
import {
  PAKAR_ARTIKEL,
  PAKAR_HIPOTESIS,
  PAKAR_JUDUL,
  PAKAR_RIWAYAT,
  PAKAR_SOAL,
  PAKAR_TAMBAH_SOAL,
  PAKAR_VARIABEL,
  PAKAR_VERSI,
} from '../../src/content/strings';

function Baris({
  testID,
  judul,
  sub,
  onPress,
}: {
  testID: string;
  judul: string;
  sub: string;
  onPress: () => void;
}) {
  return (
    <Pressable testID={testID} onPress={onPress} accessibilityLabel={judul}>
      <Card>
        <Text className="font-sans text-[15px] text-ink">{judul}</Text>
        <Text className="font-sans text-[13px] text-ink-muted">{sub}</Text>
      </Card>
    </Pressable>
  );
}

export default function Layar() {
  return (
    <RequireRole peran={['pakar', 'admin']}>
      <LayarDalam />
    </RequireRole>
  );
}

function LayarDalam() {
  const { push } = useRouter();
  const [kb, setKb] = useState<BasisPengetahuan | null>(null);
  const [versi, setVersi] = useState('');
  const [artikel, setArtikel] = useState<Artikel[]>([]);
  const [soal, setSoal] = useState<Soal[]>([]);
  const [log, setLog] = useState<EntriLog[]>([]);
  const [cariSoal, setCariSoal] = useState('');

  useEffect(() => {
    void (async () => {
      const [kbBaru, versiBaru, daftarArtikel, daftarSoal, logBaru] =
        await Promise.all([
          muatKb(),
          versiKb(),
          buatArtikelRepository().then((r) => r.daftar()),
          buatSoalRepository().then((r) => r.daftar()),
          daftarLog(),
        ]);
      setKb(kbBaru);
      setVersi(versiBaru);
      setArtikel(daftarArtikel);
      setSoal(daftarSoal);
      setLog(logBaru.slice(0, 10));
    })();
  }, []);

  const soalTersaring = soal.filter((s) =>
    s.pertanyaan.toLowerCase().includes(cariSoal.toLowerCase()),
  );

  return (
    <ScrollView className="flex-1 bg-paper px-6 pb-8 pt-14">
      <Text className="font-display text-[28px] text-ink">{PAKAR_JUDUL}</Text>
      <Text className="mt-1 font-sans text-[15px] text-ink-muted">
        {PAKAR_VERSI}: {versi}
      </Text>

      <View className="mt-6 gap-2">
        <SectionTitle judul={PAKAR_HIPOTESIS} />
        {kb?.hipotesis.map((h) => (
          <Baris
            key={h.id}
            testID={`pakar-hipotesis-${h.id}`}
            judul={h.nama}
            sub={`Prior ${String(h.prior).replace('.', ',')} · ${h.keparahan}`}
            onPress={() => push(`/pakar/hipotesis/${h.id}`)}
          />
        ))}
      </View>

      <View className="mt-6 gap-2">
        <SectionTitle judul={PAKAR_VARIABEL} />
        {kb?.variabel.map((v) => (
          <Baris
            key={v.id}
            testID={`pakar-variabel-${v.id}`}
            judul={v.pertanyaan}
            sub={`${v.kelompok} · ${v.tipe}`}
            onPress={() => push(`/pakar/variabel/${v.id}`)}
          />
        ))}
      </View>

      <View className="mt-6 gap-2">
        <SectionTitle judul={PAKAR_ARTIKEL} />
        {artikel.map((a) => (
          <Baris
            key={a.id}
            testID={`pakar-artikel-${a.id}`}
            judul={a.judul}
            sub={`${a.status}${a.divalidasi ? ' · tervalidasi' : ''}`}
            onPress={() => push(`/pakar/artikel/${a.id}`)}
          />
        ))}
      </View>

      <View className="mt-6 gap-2">
        <SectionTitle judul={PAKAR_SOAL} />
        <Button label={PAKAR_TAMBAH_SOAL} onPress={() => push('/pakar/soal/baru')} />
        <TextInput
          testID="pakar-cari-soal"
          value={cariSoal}
          onChangeText={setCariSoal}
          placeholder="Cari soal…"
          className="h-12 rounded-card border-[1.5px] border-line bg-surface px-4 font-sans text-[15px] text-ink"
        />
        {soalTersaring.map((s) => (
          <Baris
            key={s.id}
            testID={`pakar-soal-${s.id}`}
            judul={s.pertanyaan}
            sub={`${s.tipe} · tingkat ${s.tingkat} · ${s.status}`}
            onPress={() => push(`/pakar/soal/${s.id}`)}
          />
        ))}
      </View>

      <View className="mt-6 gap-2">
        <SectionTitle judul={PAKAR_RIWAYAT} />
        {log.map((l) => (
          <Card key={l.id}>
            <Text className="font-sans text-[15px] text-ink">
              {l.entitas} {l.entitasRef}
            </Text>
            <Text className="font-sans text-[13px] text-ink-muted">
              {l.alasan ?? ''} · {l.waktu.slice(0, 10)}
            </Text>
          </Card>
        ))}
      </View>
    </ScrollView>
  );
}
