// Gerbang awal (T-111/T-201, PRD §7.1): users kosong ⇒ Setup Admin;
// selain itu sesi aktif ⇒ tab utama; tanpa sesi ⇒ onboarding (belum
// selesai) atau login (sudah selesai). Urutan ini WAJIB — Setup Admin
// tidak bisa dilewati selama belum ada pengguna.
// Inisialisasi DB (migrasi + seed) jalan di dalam buatAuthService();
// bila gagal (mis. bug FK 2 Des 2026), tangkap: tampilkan pesan + tombol
// coba lagi, jangan biarkan promise menolak tanpa tangkapan (uncaught).
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Redirect } from 'expo-router';
import { buatAuthService } from '../src/services/auth';
import { bacaSetelan } from '../src/services/setelan';
import { muatCacheAwal } from '../src/services/cacheAwal';
import { Button } from '../src/ui/components/Button';
import { Muatan } from '../src/ui/components/Muatan';
import {
  GERBANG_COBA_LAGI,
  GERBANG_DB_GAGAL_ISI,
  GERBANG_DB_GAGAL_JUDUL,
  MUAT_GERBANG,
} from '../src/content/strings';

type Tujuan =
  | '/(setup)/setup-admin'
  | '/(tabs)'
  | '/(auth)/login'
  | '/(onboarding)';

export default function Gerbang() {
  const [tujuan, setTujuan] = useState<Tujuan | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [coba, setCoba] = useState(0);

  useEffect(() => {
    let terpasang = true;
    void (async () => {
      try {
        const auth = await buatAuthService();
        let t: Tujuan;
        if ((await auth.hitungPengguna()) === 0) {
          t = '/(setup)/setup-admin';
        } else {
          const pengguna = await auth.sesiAktif();
          // R3-2: muat cache belajar sekali (antrean DB masih kosong) —
          // layar sesudahnya baca dari memori, bukan dari DB per layar.
          // Gagal total tidak boleh menghentikan app (fallback DB di layar).
          try {
            await muatCacheAwal(pengguna?.id ?? null);
          } catch {
            console.warn('[cache] muat-awal gagal — layar fallback ke DB');
          }
          if (pengguna) {
            t = '/(tabs)';
          } else {
            const s = await bacaSetelan();
            t = s.onboardingSelesai ? '/(auth)/login' : '/(onboarding)';
          }
        }
        if (terpasang) setTujuan(t);
      } catch (e) {
        // Log sampai ke Metro supaya langkah yang gagal ketahuan
        // (pelajaran DEC-58/DEC-59 untuk galat yang tidak terlihat).
        console.error('[gerbang] inisialisasi DB gagal', e);
        if (terpasang) setGalat(GERBANG_DB_GAGAL_ISI);
      }
    })();
    return () => {
      terpasang = false;
    };
  }, [coba]);

  if (galat !== null) {
    return (
      <View className="flex-1 items-center justify-center gap-4 bg-paper px-6">
        <Text className="text-center font-sans text-lg text-ink">{GERBANG_DB_GAGAL_JUDUL}</Text>
        <Text className="text-center font-sans text-[15px] text-ink-muted">{galat}</Text>
        <Button
          label={GERBANG_COBA_LAGI}
          onPress={() => {
            setGalat(null);
            setCoba((n) => n + 1);
          }}
        />
      </View>
    );
  }

  if (tujuan === null) {
    return (
      <View className="flex-1 items-center justify-center bg-paper px-6">
        <Muatan label={MUAT_GERBANG} />
      </View>
    );
  }
  return <Redirect href={tujuan} />;
}
