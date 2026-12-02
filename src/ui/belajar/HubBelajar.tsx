// Segmen Belajar hub Edukasi (T-502, PRD §14.1, DESIGN §18.4): sapaan,
// kartu XP/level/rangkaian (T-514), rekomendasi, lanjutkan membaca,
// kuis hari ini, Peta Belajar (T-514). Rekomendasi (T-512) dan
// "Lanjutkan membaca" belum ada datanya: tampil EmptyState, bukan mock.
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Flame } from 'lucide-react-native';
import {
  AUTH_MASUK_TOMBOL,
  BERANDA_HALO,
  EDUKASI_HARI,
  EDUKASI_KUIS_HARI_INI,
  EDUKASI_KUIS_HARI_INI_MULAI,
  EDUKASI_LANJUTKAN_JUDUL,
  EDUKASI_LANJUTKAN_KOSONG,
  EDUKASI_LIHAT_LENCANA,
  EDUKASI_MASUK_SIMPAN,
  EDUKASI_RANGKAIAN,
  EDUKASI_REKOMENDASI_JUDUL,
  EDUKASI_REKOMENDASI_KOSONG,
  EDUKASI_SAPA_TAMU,
  EDUKASI_XP,
  EDUKASI_XP_KOSONG,
  GAMIFIKASI_LEVEL,
} from '../../content/strings';
import type { Gamifikasi } from '../../data/repositories/belajar';
import type { Pengguna } from '../../data/repositories/user';
import { level, xpUntukLevel } from '../../engine/gamifikasi';
import * as layananBelajar from '../../services/belajar';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { useTema } from '../useTema';
import { PetaBelajar } from './PetaBelajar';

export function HubBelajar({ pengguna }: { pengguna: Pengguna | null }) {
  const router = useRouter();
  const warna = useTema();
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
  const lvl = level(xp);
  const xpAwal = xpUntukLevel(lvl);
  const xpAkhir = xpUntukLevel(lvl + 1);
  const persenLevel = Math.min(100, Math.max(0, ((xp - xpAwal) / (xpAkhir - xpAwal)) * 100));
  const jumlahTanda = Math.max(1, Math.floor((xpAkhir - xpAwal) / 10));

  return (
    <View className="gap-4">
      <Text className="font-display text-[24px] leading-[30px] text-ink">
        {pengguna ? `${BERANDA_HALO}, ${pengguna.nama}` : EDUKASI_SAPA_TAMU}
      </Text>

      {pengguna ? (
        <Card>
          <View className="flex-row items-end gap-3">
            <Text className="font-mono-bold text-[40px] leading-[44px] text-ink">{lvl}</Text>
            <Text className="mb-1 font-display text-[18px] leading-[22px] text-ink">
              {GAMIFIKASI_LEVEL}
            </Text>
            <Text className="mb-1 flex-1 text-right font-sans-bold text-[20px] leading-[26px] text-ink">
              {`${xp} ${EDUKASI_XP}`}
            </Text>
          </View>
          <View className="mt-2 h-2 overflow-hidden rounded-bar bg-grid-small">
            <View className="h-2 bg-trace" style={{ width: `${persenLevel}%` }} />
          </View>
          <View className="mt-1 flex-row justify-between" testID="xp-tanda">
            {Array.from({ length: jumlahTanda }, (_, i) => (
              <View key={i} className="h-2 w-[2px] bg-line" />
            ))}
          </View>
          <Text className="mt-1 font-sans text-[13px] leading-[18px] text-ink-muted">
            {`${xp} / ${xpAkhir} ${EDUKASI_XP}`}
          </Text>
          <View className="mt-2 flex-row items-center gap-2">
            <Flame size={18} strokeWidth={1.75} color={warna.trace} />
            <Text className="font-sans text-[15px] leading-[22px] text-ink-muted">
              {`${EDUKASI_RANGKAIAN} ${streak} ${EDUKASI_HARI}`}
            </Text>
          </View>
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

      <Card>
        <Text className="font-sans-bold text-[17px] leading-[24px] text-ink">
          {EDUKASI_KUIS_HARI_INI}
        </Text>
        <View className="mt-3">
          <Button
            label={EDUKASI_KUIS_HARI_INI_MULAI}
            onPress={() => router.push('/kuis/harian')}
          />
        </View>
      </Card>

      <PetaBelajar pengguna={pengguna} />

      <View>
        <Button
          label={EDUKASI_LIHAT_LENCANA}
          varian="secondary"
          onPress={() => router.push('/edukasi/lencana')}
        />
      </View>
    </View>
  );
}
