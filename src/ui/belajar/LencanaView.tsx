// Lencana (T-514, PRD F.4, DESIGN §19.1): 11 lencana statis + 14
// penguasa topik; diraih = lingkaran hairline navy + glyph trace,
// terkunci = outline abu + label Terkunci. Tanpa leaderboard.
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Award } from 'lucide-react-native';
import { IKON_LENCANA_STATIS, IKON_TOPIK } from './ikonKuis';
import {
  EDUKASI_MASUK_SIMPAN,
  GAMIFIKASI_LENCANA_GAGAL_MUAT,
  GAMIFIKASI_LENCANA_KOSONG,
  GAMIFIKASI_TERKUNCI,
  GERBANG_COBA_LAGI,
  MUAT_LENCANA,
} from '../../content/strings';
import type { Topik } from '../../data/repositories/belajar';
import type { Pengguna } from '../../data/repositories/user';
import { LENCANA } from '../../engine/gamifikasi';
import { BATAS_MUAT_MS, denganBatasWaktu } from '../../lib/batasWaktu';
import * as layananBelajar from '../../services/belajar';
import { useTema } from '../useTema';
import { Button } from '../components/Button';
import { Muatan } from '../components/Muatan';

export function LencanaView({ pengguna }: { pengguna: Pengguna | null }) {
  const warna = useTema();
  const [topik, setTopik] = useState<Topik[] | null>(null);
  const [diraih, setDiraih] = useState<string[] | null>(null);
  const [muatUlang, setMuatUlang] = useState(0);
  // E2E-5 (pola B25): muat topik/lencana gagal/timeout ⇒ tampil galat +
  // Coba lagi (bukan Muatan selamanya — dulu IIFE tanpa try/catch/timeout).
  const [gagalMuat, setGagalMuat] = useState(false);

  useEffect(() => {
    let terpasang = true;
    void (async () => {
      const mulai = Date.now();
      setGagalMuat(false);
      try {
        const [daftar, daftarLencana] = await denganBatasWaktu(
          (async () => {
            // R2-3: dua query independen jalan bareng — di HP Alvin tiap
            // query berdetik-detik, jadi rantai seri 2× biaya jadi ~1×.
            const janjiTopik = (async () => {
              const repoTopik = await layananBelajar.buatTopikRepository();
              return repoTopik.daftar();
            })();
            const janjiLencana = pengguna
              ? (async () => {
                  const repoL = await layananBelajar.buatLencanaRepository();
                  return repoL.daftar(pengguna.id);
                })()
              : Promise.resolve([] as string[]);
            return Promise.all([janjiTopik, janjiLencana]);
          })(),
          BATAS_MUAT_MS,
        );
        if (!terpasang) return;
        setTopik(daftar);
        setDiraih(daftarLencana);
        console.log('[lencana] muat', `${Date.now() - mulai}ms`);
      } catch (e) {
        console.warn(
          '[lencana] muat gagal',
          e instanceof Error ? e.message : String(e),
        );
        if (terpasang) setGagalMuat(true);
      }
    })();
    return () => {
      terpasang = false;
    };
  }, [pengguna, muatUlang]);

  if (gagalMuat) {
    return (
      <View className="gap-3" testID="lencana-daftar">
        <Text
          testID="lencana-galat-muat"
          className="font-sans text-[15px] leading-[22px] text-ink"
        >
          {GAMIFIKASI_LENCANA_GAGAL_MUAT}
        </Text>
        <Button
          label={GERBANG_COBA_LAGI}
          onPress={() => setMuatUlang((n) => n + 1)}
        />
      </View>
    );
  }

  if (topik === null || diraih === null) {
    return (
      <View className="gap-3" testID="lencana-daftar">
        <Muatan label={MUAT_LENCANA} />
      </View>
    );
  }

  const semua = [
    ...LENCANA.map((l) => ({
      id: l.id,
      nama: l.nama,
      syarat: l.syarat,
      ikon: IKON_LENCANA_STATIS[l.id] ?? Award,
    })),
    ...topik.map((t) => ({
      id: `penguasa_${t.id}`,
      nama: `Penguasa ${t.nama}`,
      syarat: 'Kuasai topik ini (penguasaan ≥ 85%)',
      ikon: IKON_TOPIK[t.id] ?? Award,
    })),
  ];
  const punya = new Set(diraih);

  return (
    <View className="gap-3" testID="lencana-daftar">
      {!pengguna ? (
        <Text className="font-sans text-[15px] leading-[22px] text-ink-muted">
          {EDUKASI_MASUK_SIMPAN}
        </Text>
      ) : diraih.length === 0 ? (
        <Text className="font-sans text-[15px] leading-[22px] text-ink-muted">
          {GAMIFIKASI_LENCANA_KOSONG}
        </Text>
      ) : null}
      {semua.map((l) => {
        const diraihYa = punya.has(l.id);
        const Ikon = l.ikon;
        return (
          <View
            key={l.id}
            testID={`lencana-${l.id}`}
            className={`flex-row items-center gap-3 rounded-card border p-3 ${
              diraihYa ? 'border-ink bg-surface' : 'border-line bg-surface'
            }`}
          >
            <View testID={`lencana-ikon-${l.id}`}>
              <Ikon
                size={22}
                strokeWidth={1.75}
                color={diraihYa ? warna.trace : warna.inkMuted}
              />
            </View>
            <View className="flex-1 gap-0.5">
              <Text className="font-sans-bold text-[15px] leading-[22px] text-ink">
                {l.nama}
              </Text>
              <Text className="font-sans text-[13px] leading-[18px] text-ink-muted">
                {diraihYa ? l.syarat : `${l.syarat} · ${GAMIFIKASI_TERKUNCI}`}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}
