// Segmen Belajar hub Edukasi (T-502, PRD §14.1, DESIGN §18.4): sapaan,
// kartu XP/rangkaian, rekomendasi, lanjutkan membaca, kuis hari ini,
// placeholder Peta Belajar. Rekomendasi (T-512) dan Peta Belajar (T-514)
// belum ada: bagian itu tampil EmptyState/placeholder, bukan mock.
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  AUTH_MASUK_TOMBOL,
  BERANDA_HALO,
  EDUKASI_HARI,
  EDUKASI_KUIS_HARI_INI,
  EDUKASI_KUIS_HARI_INI_KOSONG,
  EDUKASI_LANJUTKAN_JUDUL,
  EDUKASI_LANJUTKAN_KOSONG,
  EDUKASI_MASUK_SIMPAN,
  EDUKASI_PETA_JUDUL,
  EDUKASI_PETA_SEGERA,
  EDUKASI_RANGKAIAN,
  EDUKASI_REKOMENDASI_JUDUL,
  EDUKASI_REKOMENDASI_KOSONG,
  EDUKASI_SAPA_TAMU,
  EDUKASI_XP,
  EDUKASI_XP_KOSONG,
} from '../../content/strings';
import type { Gamifikasi } from '../../data/repositories/belajar';
import type { Pengguna } from '../../data/repositories/user';
import * as layananBelajar from '../../services/belajar';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { SectionTitle } from '../components/SectionTitle';

export function HubBelajar({ pengguna }: { pengguna: Pengguna | null }) {
  const router = useRouter();
  const [gamifikasi, setGamifikasi] = useState<Gamifikasi | null>(null);
  const [dimuat, setDimuat] = useState(false);

  useEffect(() => {
    if (!pengguna) return;
    let terpasang = true;
    (async () => {
      const repo = await layananBelajar.buatGamifikasiRepository();
      const baris = await repo.muat(pengguna.id);
      if (terpasang) {
        setGamifikasi(baris);
        setDimuat(true);
      }
    })();
    return () => {
      terpasang = false;
    };
  }, [pengguna]);

  const xp = gamifikasi?.xp ?? 0;
  const streak = gamifikasi?.streak ?? 0;

  return (
    <View className="gap-4">
      <Text className="font-display text-[24px] leading-[30px] text-ink">
        {pengguna ? `${BERANDA_HALO}, ${pengguna.nama}` : EDUKASI_SAPA_TAMU}
      </Text>

      {pengguna ? (
        <Card>
          <Text className="font-sans-bold text-[20px] leading-[26px] text-ink">
            {`${xp} ${EDUKASI_XP}`}
          </Text>
          <Text className="mt-1 font-sans text-[15px] leading-[22px] text-ink-muted">
            {`${EDUKASI_RANGKAIAN} ${streak} ${EDUKASI_HARI}`}
          </Text>
          {dimuat && !gamifikasi ? (
            <Text className="mt-2 font-sans text-[15px] leading-[22px] text-ink-muted">
              {EDUKASI_XP_KOSONG}
            </Text>
          ) : null}
        </Card>
      ) : (
        <Card>
          <Text className="font-sans text-[15px] leading-[22px] text-ink-muted">
            {EDUKASI_MASUK_SIMPAN}
          </Text>
          <View className="mt-3">
            <Button label={AUTH_MASUK_TOMBOL} onPress={() => router.push('/(auth)/login')} />
          </View>
        </Card>
      )}

      <EmptyState judul={EDUKASI_REKOMENDASI_JUDUL} isi={EDUKASI_REKOMENDASI_KOSONG} />

      <EmptyState judul={EDUKASI_LANJUTKAN_JUDUL} isi={EDUKASI_LANJUTKAN_KOSONG} />

      <EmptyState judul={EDUKASI_KUIS_HARI_INI} isi={EDUKASI_KUIS_HARI_INI_KOSONG} />

      <View className="gap-2">
        <SectionTitle judul={EDUKASI_PETA_JUDUL} />
        <Text className="font-sans text-[15px] leading-[22px] text-ink-muted">
          {EDUKASI_PETA_SEGERA}
        </Text>
      </View>
    </View>
  );
}
