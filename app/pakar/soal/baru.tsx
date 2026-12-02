// Tambah soal Mode Pakar (T-506, perluasan): soal baru masuk sebagai
// 'draf' bawaan 0 + alasan wajib + log + versi naik. Hanya pakar/admin.
// Format opsi/kunci mengikuti soal.ts (pg/ekg/kasus: daftar + teks benar;
// bs: benar/salah; urut: dua daftar; cocok: kiri/kanan + pasangan;
// hitung: angka + toleransi).
import { useEffect, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { RequireRole } from '../../../src/ui/components/RequireRole';
import { SectionTitle } from '../../../src/ui/components/SectionTitle';
import { Button } from '../../../src/ui/components/Button';
import { Chip } from '../../../src/ui/components/Chip';
import { useSesi } from '../../../src/store/sesi';
import { tambahSoal, type SoalPakarBaru } from '../../../src/services/kb';
import { buatTopikRepository } from '../../../src/services/belajar';
import type { Topik } from '../../../src/data/repositories/belajar';
import {
  PAKAR_ALASAN_LABEL,
  PAKAR_BERHASIL,
  PAKAR_SIMPAN,
  PAKAR_SOAL_BARU_JUDUL,
} from '../../../src/content/strings';
import { RUANG_TAB_BAWAH } from '../../../src/ui/theme';

type TipeSoal = SoalPakarBaru['tipe'];
const TIPE: TipeSoal[] = ['pg', 'bs', 'urut', 'cocok', 'ekg', 'hitung', 'kasus'];
const TINGKAT: (1 | 2 | 3)[] = [1, 2, 3];

const KE_INPUT =
  'h-12 rounded-card border-[1.5px] border-line bg-surface px-4 font-sans text-[15px] text-ink';
const KE_INPUT_BESAR =
  'rounded-card border-[1.5px] border-line bg-surface px-4 py-3 font-sans text-[15px] text-ink';

function baris(teks: string): string[] {
  return teks
    .split('\n')
    .map((b) => b.trim())
    .filter((b) => b !== '');
}

export default function Layar() {
  return (
    <RequireRole peran={['pakar', 'admin']}>
      <LayarDalam />
    </RequireRole>
  );
}

function LayarDalam() {
  const pengguna = useSesi((s) => s.pengguna);
  const [topik, setTopik] = useState<Topik[]>([]);
  const [topikId, setTopikId] = useState('');
  const [tipe, setTipe] = useState<TipeSoal>('pg');
  const [tingkat, setTingkat] = useState<1 | 2 | 3>(1);
  const [pertanyaan, setPertanyaan] = useState('');
  const [penjelasan, setPenjelasan] = useState('');
  const [sumberId, setSumberId] = useState('');
  const [opsi, setOpsi] = useState('');
  const [kunci, setKunci] = useState('');
  const [kiri, setKiri] = useState('');
  const [kanan, setKanan] = useState('');
  const [pasangan, setPasangan] = useState('');
  const [kunciBenar, setKunciBenar] = useState(true);
  const [toleransi, setToleransi] = useState('');
  const [alasan, setAlasan] = useState('');
  const [galat, setGalat] = useState('');
  const [berhasil, setBerhasil] = useState(false);

  useEffect(() => {
    void (async () => {
      const repo = await buatTopikRepository();
      const daftar = await repo.daftar();
      setTopik(daftar);
      setTopikId(daftar[0]?.id ?? '');
    })();
  }, []);

  const simpan = async () => {
    if (!pengguna) return;
    setGalat('');
    setBerhasil(false);
    let opsiJson: string | null;
    let kunciJson: string;
    let toleransiNilai: number | null = null;
    if (tipe === 'bs') {
      opsiJson = null;
      kunciJson = JSON.stringify(kunciBenar);
    } else if (tipe === 'hitung') {
      opsiJson = null;
      kunciJson = JSON.stringify(Number(kunci.replace(',', '.')));
      toleransiNilai = toleransi.trim() === '' ? null : Number(toleransi.replace(',', '.'));
    } else if (tipe === 'urut') {
      opsiJson = JSON.stringify(baris(opsi));
      kunciJson = JSON.stringify(baris(kunci));
    } else if (tipe === 'cocok') {
      const kiriBaris = baris(kiri);
      const kananBaris = baris(kanan);
      const peta: Record<string, string> = {};
      for (const b of baris(pasangan)) {
        const [k, v] = b.split('=').map((s) => s.trim());
        if (k && v) peta[k] = v;
      }
      opsiJson = JSON.stringify({ kiri: kiriBaris, kanan: kananBaris });
      kunciJson = JSON.stringify(peta);
    } else {
      opsiJson = JSON.stringify(baris(opsi));
      kunciJson = JSON.stringify(kunci.trim());
    }
    const soal: SoalPakarBaru = {
      topikId,
      tipe,
      tingkat,
      pertanyaan: pertanyaan.trim(),
      ilustrasiId: null,
      opsiJson,
      kunciJson,
      toleransi: toleransiNilai,
      penjelasan: penjelasan.trim(),
      sumberId: sumberId.trim(),
    };
    try {
      await tambahSoal(pengguna.role, soal, alasan, pengguna.id);
      setBerhasil(true);
    } catch (e) {
      setGalat(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <ScrollView className="flex-1 bg-paper px-6 pt-14" contentContainerStyle={{ paddingBottom: RUANG_TAB_BAWAH }}>
      <Text className="font-display text-[28px] text-ink">{PAKAR_SOAL_BARU_JUDUL}</Text>

      <View className="mt-6 gap-4">
        <View>
          <SectionTitle judul="Topik" />
          <View className="flex-row flex-wrap gap-2">
            {topik.map((t) => (
              <Chip
                key={t.id}
                label={t.nama}
                aktif={topikId === t.id}
                onPress={() => setTopikId(t.id)}
              />
            ))}
          </View>
        </View>
        <View>
          <SectionTitle judul="Tipe soal" />
          <View className="flex-row flex-wrap gap-2">
            {TIPE.map((t) => (
              <Chip key={t} label={t} aktif={tipe === t} onPress={() => setTipe(t)} />
            ))}
          </View>
        </View>
        <View>
          <SectionTitle judul="Tingkat" />
          <View className="flex-row flex-wrap gap-2">
            {TINGKAT.map((t) => (
              <Chip
                key={t}
                label={`Tingkat ${t}`}
                aktif={tingkat === t}
                onPress={() => setTingkat(t)}
              />
            ))}
          </View>
        </View>
        <View>
          <SectionTitle judul="Pertanyaan" />
          <TextInput
            testID="pakar-soal-pertanyaan"
            value={pertanyaan}
            onChangeText={setPertanyaan}
            multiline
            className={KE_INPUT_BESAR}
          />
        </View>
        {(tipe === 'pg' || tipe === 'ekg' || tipe === 'kasus') && (
          <>
            <View>
              <SectionTitle judul="Pilihan jawaban (satu per baris)" />
              <TextInput
                testID="pakar-soal-opsi"
                value={opsi}
                onChangeText={setOpsi}
                multiline
                className={KE_INPUT_BESAR}
              />
            </View>
            <View>
              <SectionTitle judul="Jawaban benar (tulis persis seperti pilihan)" />
              <TextInput
                testID="pakar-soal-kunci"
                value={kunci}
                onChangeText={setKunci}
                className={KE_INPUT}
              />
            </View>
          </>
        )}
        {tipe === 'bs' && (
          <View>
            <SectionTitle judul="Jawaban benar" />
            <View className="flex-row flex-wrap gap-2">
              <Chip
                label="Benar"
                aktif={kunciBenar}
                onPress={() => setKunciBenar(true)}
              />
              <Chip
                label="Salah"
                aktif={!kunciBenar}
                onPress={() => setKunciBenar(false)}
              />
            </View>
          </View>
        )}
        {tipe === 'urut' && (
          <>
            <View>
              <SectionTitle judul="Butir acak (satu per baris)" />
              <TextInput
                testID="pakar-soal-opsi"
                value={opsi}
                onChangeText={setOpsi}
                multiline
                className={KE_INPUT_BESAR}
              />
            </View>
            <View>
              <SectionTitle judul="Urutan benar (satu per baris)" />
              <TextInput
                testID="pakar-soal-kunci"
                value={kunci}
                onChangeText={setKunci}
                multiline
                className={KE_INPUT_BESAR}
              />
            </View>
          </>
        )}
        {tipe === 'cocok' && (
          <>
            <View>
              <SectionTitle judul="Kolom kiri (satu per baris)" />
              <TextInput
                testID="pakar-soal-kiri"
                value={kiri}
                onChangeText={setKiri}
                multiline
                className={KE_INPUT_BESAR}
              />
            </View>
            <View>
              <SectionTitle judul="Kolom kanan (satu per baris)" />
              <TextInput
                testID="pakar-soal-kanan"
                value={kanan}
                onChangeText={setKanan}
                multiline
                className={KE_INPUT_BESAR}
              />
            </View>
            <View>
              <SectionTitle judul="Pasangan (satu per baris, format: kiri = kanan)" />
              <TextInput
                testID="pakar-soal-pasangan"
                value={pasangan}
                onChangeText={setPasangan}
                multiline
                className={KE_INPUT_BESAR}
              />
            </View>
          </>
        )}
        {tipe === 'hitung' && (
          <>
            <View>
              <SectionTitle judul="Jawaban (angka)" />
              <TextInput
                testID="pakar-soal-kunci"
                value={kunci}
                onChangeText={setKunci}
                keyboardType="decimal-pad"
                className={KE_INPUT}
              />
            </View>
            <View>
              <SectionTitle judul="Toleransi (boleh kosong)" />
              <TextInput
                testID="pakar-soal-toleransi"
                value={toleransi}
                onChangeText={setToleransi}
                keyboardType="decimal-pad"
                className={KE_INPUT}
              />
            </View>
          </>
        )}
        <View>
          <SectionTitle judul="Penjelasan" />
          <TextInput
            testID="pakar-soal-penjelasan"
            value={penjelasan}
            onChangeText={setPenjelasan}
            multiline
            className={KE_INPUT_BESAR}
          />
        </View>
        <View>
          <SectionTitle judul="ID sumber (mis. wiki_bayes)" />
          <TextInput
            testID="pakar-soal-sumber"
            value={sumberId}
            onChangeText={setSumberId}
            className={KE_INPUT}
          />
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
