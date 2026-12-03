// Kartu "Pelajari lebih lanjut" di Hasil Deteksi (T-513, PRD §11.10):
// 3 topik rekomendasi dari deteksi terakhir + penguasaan.
// Tanpa persentase diagnosis — hanya nama topik + alasan + tombol.
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { SectionTitle } from '../components/SectionTitle';
import { EmptyState } from '../components/EmptyState';
import { susun, type Rekomendasi } from '../../engine/rekomendasi';
import { BATAS_MUAT_MS, denganBatasWaktu } from '../../lib/batasWaktu';
import * as layananBelajar from '../../services/belajar';
import { useSesi } from '../../store/sesi';
import {
  EDUKASI_REKOMENDASI_JUDUL,
  EDUKASI_REKOMENDASI_KOSONG,
  KUIS_BACA_ARTIKEL,
  KUIS_REKOMENDASI_JUDUL,
  KUIS_TOPIK,
} from '../../content/strings';

export interface BarisHasil {
  id: string;
  nama: string;
  posterior: number;
}

export function KartuRekomendasi({
  daftar,
  tampilkanKosong = false,
}: {
  daftar: BarisHasil[];
  /** E2E-4: hub (Edukasi) memakai kartu ini juga untuk rekomendasi
   * berbasis mastery (daftar kosong) — bila muat kartu gagal / tidak ada
   * topik, tampilkan EmptyState jujur di sana. Hasil Deteksi tidak
   * memakai ini (gagal ⇒ kartu hilang diam-diam, seperti dulu). */
  tampilkanKosong?: boolean;
}) {
  const pengguna = useSesi((s) => s.pengguna);
  const { push } = useRouter();
  const [rekomendasi, setRekomendasi] = useState<Rekomendasi[] | null>(null);
  const [gagal, setGagal] = useState(false);
  const [namaTopik, setNamaTopik] = useState<Record<string, string>>({});
  const kunciDaftar = daftar.map((d) => `${d.id}:${d.posterior}`).join(',');
  useEffect(() => {
    let terpasang = true;
    void (async () => {
      // B21: muat dibatasi 5 dtk + try/catch — kartu ini kini dipakai hub
      // juga; pabrik menggantung/menolak tidak boleh jadi unhandled
      // rejection (dulu: IIFE tanpa tangkapan) atau kartu hilang diam-diam.
      try {
        const [topik, peta, mastery] = await denganBatasWaktu(
          (async () => {
            // R2-3: tiga query independen jalan bareng — di HP Alvin tiap
            // query berdetik-detik, jadi rantai seri 3× biaya jadi ~1×.
            const janjiTopik = (async () => {
              const repoTopik = await layananBelajar.buatTopikRepository();
              return Promise.all([
                repoTopik.daftar(),
                repoTopik.petaHipotesis(),
              ]);
            })();
            const janjiMastery = (async () => {
              if (!pengguna) return [];
              const repo = await layananBelajar.buatMasteryRepository();
              return repo.daftar(pengguna.id);
            })();
            const [[topik, peta], mastery] = await Promise.all([
              janjiTopik,
              janjiMastery,
            ]);
            return [topik, peta, mastery] as const;
          })(),
          BATAS_MUAT_MS,
        );
        if (!terpasang) return;
        setNamaTopik(Object.fromEntries(topik.map((t) => [t.id, t.nama])));
        setGagal(false);
        setRekomendasi(
          susun(
            daftar.map((d) => ({
              hipotesisId: d.id,
              nama: d.nama,
              posterior: d.posterior,
            })),
            mastery.map((m) => ({ topikId: m.topikId, pL: m.pl })),
            topik.map((t) => t.id),
            peta,
          ),
        );
      } catch (e) {
        console.warn('[rekomendasi] rekomendasi gagal dimuat', e);
        if (terpasang) setGagal(true);
      }
    })();
    return () => {
      terpasang = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kunciDaftar, pengguna]);
  // E2E-4: gagal muat / tidak ada topik ⇒ EmptyState jujur (hanya bila
  // pemanggil memintanya — hub Edukasi). Masih memuat ⇒ null (celah
  // kosong sesaat, bukan EmptyState yang salah).
  if (gagal || (rekomendasi !== null && rekomendasi.length === 0)) {
    return tampilkanKosong ? (
      <EmptyState judul={EDUKASI_REKOMENDASI_JUDUL} isi={EDUKASI_REKOMENDASI_KOSONG} />
    ) : null;
  }
  if (!rekomendasi) return null;
  return (
    <View className="gap-2">
      <SectionTitle judul={KUIS_REKOMENDASI_JUDUL} />
      {rekomendasi.map((r) => (
        <Card key={r.topikId}>
          <Text className="font-sans-bold text-[15px] leading-[22px] text-ink">
            {namaTopik[r.topikId] ?? r.topikId}
          </Text>
          <Text className="font-sans text-[14px] leading-[20px] text-ink-muted">
            {r.alasan}
          </Text>
          <View className="mt-2 flex-row gap-2">
            <Button
              label={KUIS_BACA_ARTIKEL}
              varian="secondary"
              onPress={() => push('/(tabs)/edukasi')}
            />
            <Button
              label={KUIS_TOPIK}
              varian="ghost"
              onPress={() =>
                push({
                  pathname: '/kuis/[mode]',
                  params: { mode: 'ujian', topik: r.topikId },
                })
              }
            />
          </View>
        </Card>
      ))}
    </View>
  );
}
