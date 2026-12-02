// Peta Belajar (T-514, PRD §11.11, DESIGN §19.1/§19.2): grid 2 kolom
// 14 simpul topik; warna + ikon + label selalu menurut status
// penguasaan (Belum mulai / Mulai-Belajar / Hampir / Dikuasai).
// Ketuk simpul ⇒ ujian topik itu.
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { BookOpen, Circle, CircleCheck, CircleDot } from 'lucide-react-native';
import { EDUKASI_PETA_JUDUL } from '../../content/strings';
import type { Mastery, Topik } from '../../data/repositories/belajar';
import type { Pengguna } from '../../data/repositories/user';
import { statusPenguasaan, type StatusPenguasaan } from '../../engine/bkt';
import * as layananBelajar from '../../services/belajar';
import { SectionTitle } from '../components/SectionTitle';
import { useTema } from '../useTema';

const GAYA_STATUS: Record<
  StatusPenguasaan,
  { wadah: string; teks: string; Ikon: typeof Circle; warna: 'line' | 'info' | 'trace' | 'ok' }
> = {
  'Belum mulai': { wadah: 'border-line bg-surface', teks: 'text-ink-muted', Ikon: Circle, warna: 'line' },
  Mulai: { wadah: 'border-info bg-info-bg', teks: 'text-info', Ikon: BookOpen, warna: 'info' },
  Belajar: { wadah: 'border-info bg-info-bg', teks: 'text-info', Ikon: BookOpen, warna: 'info' },
  Hampir: { wadah: 'border-trace bg-trace-soft', teks: 'text-trace', Ikon: CircleDot, warna: 'trace' },
  Dikuasai: { wadah: 'border-ok bg-ok-bg', teks: 'text-ok', Ikon: CircleCheck, warna: 'ok' },
};

export function PetaBelajar({ pengguna }: { pengguna: Pengguna | null }) {
  const { push } = useRouter();
  const warna = useTema();
  const [topik, setTopik] = useState<Topik[]>([]);
  const [mastery, setMastery] = useState<Mastery[]>([]);

  useEffect(() => {
    let terpasang = true;
    void (async () => {
      // E2E-4: pabrik/muat topik gagal tidak boleh jadi unhandled
      // rejection (dulu: void IIFE tanpa tangkapan) — peta tetap tampil
      // kosong; rekomendasi ditangani KartuRekomendasi sendiri.
      try {
        const repoTopik = await layananBelajar.buatTopikRepository();
        const daftar = await repoTopik.daftar();
        let daftarMastery: Mastery[] = [];
        if (pengguna) {
          const repoM = await layananBelajar.buatMasteryRepository();
          daftarMastery = await repoM.daftar(pengguna.id);
        }
        if (terpasang) {
          setTopik(daftar);
          setMastery(daftarMastery);
        }
      } catch (e) {
        console.warn('[peta] topik gagal dimuat', e);
      }
    })();
    return () => {
      terpasang = false;
    };
  }, [pengguna]);

  const pL = (topikId: string): number | null =>
    mastery.find((m) => m.topikId === topikId)?.pl ?? null;

  return (
    <View className="gap-2" testID="peta-belajar">
      <SectionTitle judul={EDUKASI_PETA_JUDUL} />
      <View className="flex-row flex-wrap justify-between">
        {topik.map((t) => {
          const status = statusPenguasaan(pL(t.id));
          const gaya = GAYA_STATUS[status];
          const Ikon = gaya.Ikon;
          return (
            <Pressable
              key={t.id}
              testID={`peta-topik-${t.id}`}
              accessibilityLabel={`peta-topik-${t.id}`}
              onPress={() => push({ pathname: '/kuis/[mode]', params: { mode: 'ujian', topik: t.id } })}
              className={`mb-3 w-[48%] rounded-card border p-3 ${gaya.wadah}`}
            >
              <View className="flex-row items-center gap-2">
                <Ikon size={18} strokeWidth={1.75} color={warna[gaya.warna]} />
                <Text className="flex-1 font-sans-bold text-[15px] leading-[22px] text-ink">
                  {t.nama}
                </Text>
              </View>
              <Text className={`mt-1 font-sans text-[13px] leading-[18px] ${gaya.teks}`}>
                {status}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
