// Segmen Belajar hub Edukasi (T-502, PRD §14.1, DESIGN §18.4): sapaan,
// kartu XP/level/rangkaian (T-514), rekomendasi (T-512, B21), lanjutkan
// membaca (B18), kuis hari ini, Peta Belajar (T-514). Segmen yang datanya
// belum ada tampil EmptyState, bukan mock.
import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { useIsFocused, useRouter } from 'expo-router';
import { Flame } from 'lucide-react-native';
import {
  AUTH_MASUK_TOMBOL,
  BERANDA_HALO,
  EDUKASI_HARI,
  EDUKASI_KUIS_HARI_INI,
  EDUKASI_KUIS_HARI_INI_MULAI,
  EDUKASI_LANJUTKAN_JUDUL,
  EDUKASI_LANJUTKAN_KOSONG,
  EDUKASI_LANJUTKAN_PERSEN,
  EDUKASI_LANJUTKAN_TOMBOL,
  EDUKASI_LIHAT_LENCANA,
  EDUKASI_MASUK_SIMPAN,
  EDUKASI_RANGKAIAN,
  EDUKASI_REKOMENDASI_JUDUL,
  EDUKASI_REKOMENDASI_KOSONG,
  EDUKASI_SAPA_TAMU,
  EDUKASI_XP,
  EDUKASI_XP_KOSONG,
  GAMIFIKASI_LEVEL,
  MUAT_EDUKASI,
} from '../../content/strings';
import type { Gamifikasi } from '../../data/repositories/belajar';
import type { Pengguna } from '../../data/repositories/user';
import { level, xpUntukLevel } from '../../engine/gamifikasi';
import { BATAS_MUAT_MS, denganBatasWaktu } from '../../lib/batasWaktu';
import { formatPersen } from '../../lib/format';
import {
  bacaArtikelRingkasan,
  bacaGamifikasi,
  bacaProgresBelumSelesai,
  bacaRiwayatTerbaru,
} from '../../services/cacheAwal';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { Muatan } from '../components/Muatan';
import { useTema } from '../useTema';
import { KartuRekomendasi, type BarisHasil } from './KartuRekomendasi';
import { PetaBelajar } from './PetaBelajar';

/** Satu kartu lanjutkan membaca (B18): artikel + persen terakhir. */
interface KartuLanjutkan {
  id: string;
  judul: string;
  persen: number;
}

export function HubBelajar({ pengguna }: { pengguna: Pengguna | null }) {
  const router = useRouter();
  const fokus = useIsFocused();
  const warna = useTema();
  const [gamifikasi, setGamifikasi] = useState<Gamifikasi | null>(null);
  const [dimuat, setDimuat] = useState(false);
  // R3-23: cermin per rantai untuk closure efek — bila muat-ulang saat
  // fokus gagal, angka/kartu lama DIPERTAHANKAN (bukan dihapus jadi
  // kosong). Hanya muat PERTAMA tiap rantai yang boleh menampilkan
  // keadaan kosong. Satu ref bersama SALAH: rantai-rantai ini berjalan
  // serentak dan selesai berurutan — gamifikasi yang selesai duluan
  // tidak boleh menandai progres/riwayat sebagai "sudah dimuat"
  // (temuan review R3-23: tes B18/B21 menggantung jadi timeout).
  const dimuatRef = useRef(false);
  const progresDimuatRef = useRef(false);
  const riwayatDimuatRef = useRef(false);
  // R3-25: stempel ketuk lencana terakhir (single-flight — ketuk
  // berkali-kali saat lag hanya menghasilkan satu navigasi).
  const terakhirKetukLencana = useRef(0);
  // B18: null = belum dimuat; [] = tidak ada yang sedang dibaca.
  const [lanjutkan, setLanjutkan] = useState<KartuLanjutkan[] | null>(null);
  // B21: null = belum dimuat; [] = belum ada deteksi. E2E-4: daftar kosong
  // BUKAN berarti tanpa rekomendasi — KartuRekomendasi menyusun top-3
  // berbasis mastery saja bila daftar kosong (susun: 0,15·(1−pL)).
  // EmptyState hanya bila kartu gagal dimuat (tampilkanKosong).
  const [daftarRekomendasi, setDaftarRekomendasi] = useState<BarisHasil[] | null>(
    null,
  );

  // R3-22: muat ulang tiap kali tab kembali fokus (pulang dari kuis /
  // deteksi) — tanpa mereset `dimuat`, jadi angka lama tetap tampil
  // selama muat-ulang berjalan (tidak berkedip jadi 0). Muat-ulang ini
  // murah bila cache hangat (tulis-terus gamifikasi + progres R3-18).
  useEffect(() => {
    if (!pengguna || !fokus) return;
    let terpasang = true;
    (async () => {
      // B18: progres baca — gagal/timeout ⇒ EmptyState, bukan Muatan selamanya.
      // R3-3: judul dari cache artikel ringkas (tanpa N× detail()).
      try {
        const daftar = await denganBatasWaktu(
          (async () => {
            const belum = await bacaProgresBelumSelesai(pengguna.id);
            const artikel = await bacaArtikelRingkasan();
            const judul = new Map(artikel.map((a) => [a.id, a.judul]));
            return belum
              .map((p) => {
                const j = judul.get(p.artikelId);
                return j
                  ? { id: p.artikelId, judul: j, persen: p.persen }
                  : null;
              })
              .filter((k): k is KartuLanjutkan => k !== null);
          })(),
          BATAS_MUAT_MS,
        );
        if (terpasang) setLanjutkan(daftar);
        progresDimuatRef.current = true;
      } catch (e) {
        // R3-20: sertakan penyebabnya (dulu cuma "gagal" — log restart42
        // sesi 18:49 tidak bisa membedakan timeout antrean vs galat lain).
        console.warn('[edukasi] progres baca gagal dimuat — lanjutkan kosong', e);
        // R3-23: muat-ulang gagal ⇒ pertahankan kartu lama; hanya muat
        // pertama rantai INI yang boleh mengosongkan.
        if (terpasang && !progresDimuatRef.current) setLanjutkan([]);
        progresDimuatRef.current = true;
      }
    })();
    (async () => {
      // R3-3: gamifikasi TANPA timeout + try/catch dulu ⇒ kartu XP 0
      // selamanya bila load gantung (log HP Alvin 14:04: 0 XP padahal
      // 57 XP). Kini dibatasi + gagal ⇒ teks XP kosong (bukan 0).
      try {
        const baris = await denganBatasWaktu(
          bacaGamifikasi(pengguna.id),
          BATAS_MUAT_MS,
        );
        if (terpasang) {
          setGamifikasi(baris);
          setDimuat(true);
          dimuatRef.current = true;
        }
      } catch (e) {
        console.warn('[edukasi] gamifikasi gagal dimuat — tampilkan XP kosong', e);
        if (terpasang) {
          // R3-23: muat-ulang gagal ⇒ pertahankan XP lama; hanya muat
          // pertama yang boleh menampilkan teks kosong.
          if (!dimuatRef.current) setGamifikasi(null);
          setDimuat(true);
          dimuatRef.current = true;
        }
      }
    })();
    (async () => {
      // B21: deteksi terakhir — gagal/timeout ⇒ EmptyState, bukan Muatan
      // selamanya. R3-3: terbaru() (LIMIT 1), bukan daftar() semua baris.
      try {
        const terbaru = await denganBatasWaktu(
          bacaRiwayatTerbaru(pengguna.id),
          BATAS_MUAT_MS,
        );
        if (terpasang) {
          setDaftarRekomendasi(
            terbaru
              ? terbaru.hasil.daftar.map((d) => ({
                  id: d.id,
                  nama: d.nama,
                  posterior: d.posterior,
                }))
              : [],
          );
        }
        riwayatDimuatRef.current = true;
      } catch (e) {
        console.warn('[edukasi] riwayat gagal dimuat — rekomendasi kosong', e);
        // R3-23: muat-ulang gagal ⇒ pertahankan rekomendasi lama; hanya
        // muat pertama rantai INI yang boleh mengosongkan.
        if (terpasang && !riwayatDimuatRef.current) setDaftarRekomendasi([]);
        riwayatDimuatRef.current = true;
      }
    })();
    return () => {
      terpasang = false;
    };
  }, [pengguna, fokus]);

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
          {!dimuat ? (
            // R3-22: selama muat pertama, tampilkan Muatan — bukan angka
            // 0 (dulu: "Level 1 / 0 XP" berkedip tiap muat-ulang,
            // laporan Alvin 3 Des 19:18 WIB).
            <Muatan label={MUAT_EDUKASI} />
          ) : (
            <>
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
              {!gamifikasi ? (
                <Text className="mt-2 font-sans text-[15px] leading-[22px] text-ink-muted">
                  {EDUKASI_XP_KOSONG}
                </Text>
              ) : null}
            </>
          )}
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

      {!pengguna ? (
        <EmptyState judul={EDUKASI_REKOMENDASI_JUDUL} isi={EDUKASI_REKOMENDASI_KOSONG} />
      ) : daftarRekomendasi === null ? (
        <Muatan label={MUAT_EDUKASI} />
      ) : (
        <KartuRekomendasi daftar={daftarRekomendasi} tampilkanKosong />
      )}

      {!pengguna ? (
        <EmptyState judul={EDUKASI_LANJUTKAN_JUDUL} isi={EDUKASI_LANJUTKAN_KOSONG} />
      ) : lanjutkan === null ? (
        <Muatan label={MUAT_EDUKASI} />
      ) : lanjutkan.length === 0 ? (
        <EmptyState judul={EDUKASI_LANJUTKAN_JUDUL} isi={EDUKASI_LANJUTKAN_KOSONG} />
      ) : (
        <View className="gap-4">
          <Text className="font-sans-bold text-[17px] leading-[24px] text-ink">
            {EDUKASI_LANJUTKAN_JUDUL}
          </Text>
          {lanjutkan.map((item) => (
            <Card key={item.id}>
              <View testID={`lanjutkan-${item.id}`} className="gap-2">
                <Text className="font-sans-bold text-[15px] leading-[22px] text-ink">
                  {item.judul}
                </Text>
                <Text className="font-sans text-[13px] leading-[18px] text-ink-muted">
                  {EDUKASI_LANJUTKAN_PERSEN.replace(
                    '{persen}',
                    formatPersen(item.persen),
                  )}
                </Text>
                <Button
                  label={EDUKASI_LANJUTKAN_TOMBOL}
                  varian="secondary"
                  onPress={() => router.push(`/edukasi/artikel/${item.id}`)}
                />
              </View>
            </Card>
          ))}
        </View>
      )}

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
          onPress={() => {
            const kini = Date.now();
            // R3-25: single-flight — ketuk kedua dalam 1 detik diabaikan
            // (log restart42: 7× muat lencana dari ketuk berkali-kali).
            if (kini - terakhirKetukLencana.current < 1000) return;
            terakhirKetukLencana.current = kini;
            router.push('/edukasi/lencana');
          }}
        />
      </View>
    </View>
  );
}
