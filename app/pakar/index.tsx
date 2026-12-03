// Hub Mode Pakar (T-506): daftar hipotesis/variabel/artikel/soal +
// riwayat perubahan KB. Hanya pakar/admin (RequireRole).
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { RequireRole } from '../../src/ui/components/RequireRole';
import { SectionTitle } from '../../src/ui/components/SectionTitle';
import { Card } from '../../src/ui/components/Card';
import { Button } from '../../src/ui/components/Button';
import { Dialog } from '../../src/ui/components/Dialog';
import { Muatan } from '../../src/ui/components/Muatan';
import { useSesi } from '../../src/store/sesi';
import { BATAS_MUAT_KB_MS, BATAS_MUAT_MS, denganBatasWaktu } from '../../src/lib/batasWaktu';
import {
  bagikanKb,
  daftarLog,
  eksporKb,
  imporKb,
  muatKb,
  versiKb,
  type EntriLog,
} from '../../src/services/kb';
import {
  bacaArtikelRingkasan,
  bacaSoalRingkasan,
} from '../../src/services/cacheAwal';
import type { BasisPengetahuan } from '../../src/engine/types';
import type { ArtikelRingkasan, SoalRingkasan } from '../../src/data/repositories/belajar';
import {
  PAKAR_ALASAN_LABEL,
  PAKAR_ARTIKEL,
  PAKAR_EKSPOR,
  PAKAR_EKSPOR_BERHASIL,
  PAKAR_GAGAL_MUAT,
  PAKAR_HIPOTESIS,
  PAKAR_IMPOR,
  PAKAR_IMPOR_BERHASIL,
  PAKAR_IMPOR_ISI,
  PAKAR_IMPOR_JUDUL,
  PAKAR_IMPOR_KONFIRMASI,
  PAKAR_IMPOR_TEMPEL,
  MUAT_PAKAR,
  PAKAR_JUDUL,
  PAKAR_RIWAYAT,
  PAKAR_SOAL,
  PAKAR_TAMBAH_SOAL,
  PAKAR_VARIABEL,
  PAKAR_VERSI,
  GERBANG_COBA_LAGI,
} from '../../src/content/strings';
import { RUANG_TAB_BAWAH } from '../../src/ui/theme';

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
  const pengguna = useSesi((s) => s.pengguna);
  const [kb, setKb] = useState<BasisPengetahuan | null>(null);
  const [versi, setVersi] = useState('');
  const [artikel, setArtikel] = useState<ArtikelRingkasan[]>([]);
  const [soal, setSoal] = useState<SoalRingkasan[]>([]);
  const [log, setLog] = useState<EntriLog[]>([]);
  const [cariSoal, setCariSoal] = useState('');
  const [jsonImpor, setJsonImpor] = useState('');
  const [alasanImpor, setAlasanImpor] = useState('');
  const [tanyaImpor, setTanyaImpor] = useState(false);
  const [galat, setGalat] = useState('');
  const [berhasil, setBerhasil] = useState('');
  const [muatUlang, setMuatUlang] = useState(0);
  // B25: muat KB gagal/timeout ⇒ tampil galat + coba lagi (bukan Muatan
  // selamanya — dulu Promise.all tanpa try/catch/timeout).
  const [gagalMuat, setGagalMuat] = useState(false);

  useEffect(() => {
    let terpasang = true;
    void (async () => {
      const mulai = Date.now();
      setGagalMuat(false);
      // KB wajib ada untuk tampil — gagal/timeout ⇒ galat + coba lagi.
      const kbBaru = await denganBatasWaktu(muatKb(), BATAS_MUAT_KB_MS).catch(
        (e: unknown) => {
          console.warn(
            '[pakar] muat KB gagal — hub tidak tampil',
            e instanceof Error ? e.message : String(e),
          );
          return null;
        },
      );
      if (!terpasang) return;
      if (kbBaru === null) {
        setGagalMuat(true);
        return;
      }
      // Tahap lain boleh gagal sendiri-sendiri — fallback kosong, hub
      // tetap tampil (dulu satu tahap gagal ⇒ seluruh Promise.all gagal).
      // R3-8: daftar artikel/soal dari cache (bukan repo langsung —
      // di HP kedua tahap ini ikut antre di DB sehingga hub memuat
      // 28,4 dtk walau KB sudah ada di memori — log restart38).
      const [versiBaru, daftarArtikel, daftarSoal, logBaru] = await Promise.all([
        denganBatasWaktu(versiKb(), BATAS_MUAT_MS).catch(() => ''),
        denganBatasWaktu(bacaArtikelRingkasan(), BATAS_MUAT_MS).catch(
          (e: unknown) => {
            console.warn(
              '[pakar] daftar artikel gagal — kosong',
              e instanceof Error ? e.message : String(e),
            );
            return [];
          },
        ),
        denganBatasWaktu(bacaSoalRingkasan(), BATAS_MUAT_MS).catch(
          (e: unknown) => {
            console.warn(
              '[pakar] daftar soal gagal — kosong',
              e instanceof Error ? e.message : String(e),
            );
            return [];
          },
        ),
        denganBatasWaktu(daftarLog(), BATAS_MUAT_MS).catch((e: unknown) => {
          console.warn(
            '[pakar] riwayat gagal — kosong',
            e instanceof Error ? e.message : String(e),
          );
          return [];
        }),
      ]);
      if (!terpasang) return;
      setKb(kbBaru);
      setVersi(versiBaru);
      setArtikel(daftarArtikel);
      setSoal(daftarSoal);
      setLog(logBaru.slice(0, 10));
      console.log('[pakar] muat hub', `${Date.now() - mulai}ms`);
    })();
    return () => {
      terpasang = false;
    };
  }, [muatUlang]);

  const ekspor = async () => {
    setGalat('');
    setBerhasil('');
    try {
      const json = await eksporKb();
      await bagikanKb(json, versi);
      setBerhasil(PAKAR_EKSPOR_BERHASIL);
    } catch (e) {
      setGalat(e instanceof Error ? e.message : String(e));
    }
  };

  const impor = async () => {
    if (!pengguna) return;
    setTanyaImpor(false);
    setGalat('');
    setBerhasil('');
    const hasil = await imporKb(pengguna.role, jsonImpor, alasanImpor, pengguna.id);
    if (!hasil.ok) {
      setGalat(hasil.galat);
      return;
    }
    setBerhasil(PAKAR_IMPOR_BERHASIL);
    setJsonImpor('');
    setAlasanImpor('');
    setMuatUlang((n) => n + 1);
  };

  const soalTersaring = soal.filter((s) =>
    s.pertanyaan.toLowerCase().includes(cariSoal.toLowerCase()),
  );

  if (kb === null) {
    if (gagalMuat) {
      return (
        <View className="flex-1 items-center justify-center gap-3 bg-paper px-6">
          <Text
            testID="pakar-galat-muat"
            className="text-center font-sans text-[15px] leading-[22px] text-ink"
          >
            {PAKAR_GAGAL_MUAT}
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

  return (
    <ScrollView className="flex-1 bg-paper px-6 pt-14" contentContainerStyle={{ paddingBottom: RUANG_TAB_BAWAH }}>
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
        <SectionTitle judul="Ekspor / Impor KB" />
        <Button label={PAKAR_EKSPOR} onPress={() => void ekspor()} />
        <TextInput
          testID="pakar-impor-json"
          value={jsonImpor}
          onChangeText={setJsonImpor}
          placeholder={PAKAR_IMPOR_TEMPEL}
          multiline
          className="rounded-card border-[1.5px] border-line bg-surface px-4 py-3 font-sans text-[15px] text-ink"
        />
        <TextInput
          testID="pakar-impor-alasan"
          value={alasanImpor}
          onChangeText={setAlasanImpor}
          placeholder={PAKAR_ALASAN_LABEL}
          multiline
          className="rounded-card border-[1.5px] border-line bg-surface px-4 py-3 font-sans text-[15px] text-ink"
        />
        <Button label={PAKAR_IMPOR} onPress={() => setTanyaImpor(true)} />
        {galat !== '' && (
          <Text testID="pakar-galat" className="font-sans text-[15px] text-warn">
            {galat}
          </Text>
        )}
        {berhasil !== '' && (
          <Text testID="pakar-berhasil" className="font-sans text-[15px] text-ink">
            {berhasil}
          </Text>
        )}
        <Dialog
          terlihat={tanyaImpor}
          judul={PAKAR_IMPOR_JUDUL}
          isi={PAKAR_IMPOR_ISI}
          labelKonfirmasi={PAKAR_IMPOR_KONFIRMASI}
          onBatal={() => setTanyaImpor(false)}
          onKonfirmasi={() => void impor()}
        />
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
