// Tap Nadi (T-303, PRD §11.5): ketuk mengikuti denyut selama ±15 detik,
// lalu isi bpm + ritme ke wizard (ritme hanya bila bisa ditentukan).
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { analisisKetukan } from '../../engine/tapNadi';
import { KB } from '../../knowledge/seed';
import { formatBpm } from '../../lib/format';
import { useDeteksi } from '../../store/deteksi';
import {
  TAP_NADI_BELUM_CUKUP,
  TAP_NADI_ISI,
  TAP_NADI_JUDUL,
  TAP_NADI_JUMLAH,
  TAP_NADI_KETUK,
  TAP_NADI_NOTE,
  TAP_NADI_RITME_TAK_TENTU,
  TAP_NADI_SELESAI,
  TAP_NADI_SISA,
  TAP_NADI_ULANGI,
} from '../../content/strings';
import { Button } from './Button';
import { SectionTitle } from './SectionTitle';

const TARGET_DETIK = 15;

export function TapNadi({ jam = () => performance.now() }: { jam?: () => number }) {
  const router = useRouter();
  const { setBukti } = useDeteksi();
  const [waktu, setWaktu] = useState<number[]>([]);
  const [detik, setDetik] = useState(0);
  const [selesaiManual, setSelesaiManual] = useState(false);

  // Selesai = ditekan manual, atau hitung mundur habis (diturunkan dari detik,
  // bukan setState di dalam effect — aturan react-hooks/set-state-in-effect).
  const selesai = selesaiManual || detik >= TARGET_DETIK;
  const aktif = waktu.length > 0 && !selesai;

  useEffect(() => {
    if (!aktif) return;
    const id = setInterval(() => setDetik((d) => d + 1), 1000);
    return () => clearInterval(id);
  }, [aktif]);

  const ketuk = () => {
    if (selesai) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // Tangkap waktu DI LUAR updater: updater state harus murni (React bisa
    // memanggilnya dua kali) — pemanggilan jam di dalam updater akan
    // dipanggil ganda dan merusak interval. Jam diinjeksikan lewat prop
    // (default performance.now) agar tes bisa memakai jam palsu tanpa
    // me-mock jam global yang dipakai pewaktu internal RNTL.
    const kini = jam();
    setWaktu((w) => [...w, kini]);
  };

  const ulangi = () => {
    setWaktu([]);
    setDetik(0);
    setSelesaiManual(false);
  };

  const hasil = analisisKetukan(waktu);
  const sisa = Math.max(0, TARGET_DETIK - detik);
  const variabelRitme = KB.variabel.find((v) => v.id === 'ritme');
  const labelRitme =
    hasil.ritme && variabelRitme?.tipe === 'kategori'
      ? variabelRitme.nilai.find((n) => n.id === hasil.ritme)?.label ?? hasil.ritme
      : hasil.ritme;

  const isiKeWizard = () => {
    if (hasil.bpmKategori) setBukti('bpm', hasil.bpmKategori);
    if (hasil.ritme) setBukti('ritme', hasil.ritme);
    router.push('/(tabs)/deteksi');
  };

  return (
    <ScrollView className="flex-1 bg-paper px-4 pt-4">
      <View className="gap-4 pb-6">
        <SectionTitle judul={TAP_NADI_JUDUL} />
        <Text className="font-sans text-[15px] leading-[22px] text-ink-muted">
          {TAP_NADI_NOTE}
        </Text>
        {aktif || selesai ? (
          <Text className="font-sans-medium text-[15px] leading-[22px] text-ink">
            {TAP_NADI_SISA.replace('{detik}', String(sisa))}
          </Text>
        ) : null}
        <Text className="font-sans text-[15px] leading-[22px] text-ink-muted">
          {TAP_NADI_JUMLAH.replace('{n}', String(waktu.length))}
        </Text>
        <Pressable
          onPress={ketuk}
          disabled={selesai}
          accessibilityLabel="tap-nadi-tombol"
          className="min-h-[192px] items-center justify-center rounded-card border border-line bg-surface"
        >
          <Text className="font-sans-medium text-[18px] leading-[24px] text-ink">
            {TAP_NADI_KETUK}
          </Text>
        </Pressable>
        <View className="flex-row gap-2">
          {!selesai ? (
            <View className="flex-1">
              <Button label={TAP_NADI_SELESAI} onPress={() => setSelesaiManual(true)} />
            </View>
          ) : null}
          <View className="flex-1">
            <Button label={TAP_NADI_ULANGI} varian="ghost" onPress={ulangi} />
          </View>
        </View>
        {selesai ? (
          hasil.bpm === null ? (
            <Text className="font-sans text-[15px] leading-[22px] text-ink">
              {TAP_NADI_BELUM_CUKUP}
            </Text>
          ) : (
            <View className="gap-2">
              <Text className="font-sans-medium text-[24px] leading-[30px] text-ink">
                {formatBpm(Math.round(hasil.bpm))}
              </Text>
              <Text className="font-sans text-[15px] leading-[22px] text-ink-muted">
                {labelRitme ?? TAP_NADI_RITME_TAK_TENTU}
              </Text>
              <Button label={TAP_NADI_ISI} onPress={isiKeWizard} />
            </View>
          )
        ) : null}
      </View>
    </ScrollView>
  );
}
