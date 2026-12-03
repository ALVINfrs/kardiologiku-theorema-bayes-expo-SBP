// Cek-paham inline di pembaca artikel (T-513, PRD §14.2): soal
// pg/bs/hitung dijawab langsung di sini (mastery + XP diperbarui
// lewat prosesJawabanKuis — E2E gerbang 2); tipe lain ⇒ tombol
// "Jawab di Kuis". Soal dibaca dari bank konten (SOAL), bukan DB —
// pembaca tetap bebas DB untuk cek-paham.
import { useState } from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SOAL } from '../../content/soal';
import {
  KUIS_CEK,
  KUIS_JAWAB_DI_KUIS,
  KUIS_PILIH_JAWABAN_DULU,
  XP_TAMBAH,
} from '../../content/strings';
import type { Pengguna } from '../../data/repositories/user';
import type { JawabanSoal } from '../../engine/penilaian';
import { BATAS_MUAT_MS, denganBatasWaktu } from '../../lib/batasWaktu';
import { catatKetuk, mulaiKetuk } from '../../lib/ketuk';
import * as layananBelajar from '../../services/belajar';
import { prosesJawabanKuis, xpOptimisUntukJawaban } from '../../services/belajar';
import {
  bacaJawabanLaluLokal,
  tambahXpLokal,
} from '../../services/cacheBelajar';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { SoalBs } from './soal/SoalBs';
import { SoalHitung } from './soal/SoalHitung';
import { SoalPg } from './soal/SoalPg';

export function CekPaham({
  soalId,
  pengguna,
}: {
  soalId: string;
  pengguna: Pengguna | null;
}) {
  const { push } = useRouter();
  const [jawaban, setJawaban] = useState<JawabanSoal | null>(null);
  const [terkunci, setTerkunci] = useState(false);
  const [xpDidapat, setXpDidapat] = useState(0);
  const [peringatanCek, setPeringatanCek] = useState<string | null>(null);
  const soal = SOAL.find((s) => s.id === soalId) ?? null;
  if (!soal) return null;
  if (soal.tipe !== 'pg' && soal.tipe !== 'bs' && soal.tipe !== 'hitung') {
    return (
      <Card>
        <Text className="mb-2 font-sans text-[15px] leading-[22px] text-ink-muted">
          {soal.pertanyaan}
        </Text>
        <Button label={KUIS_JAWAB_DI_KUIS} onPress={() => push('/kuis')} />
      </Card>
    );
  }
  // B19: umpan balik dulu — kunci + tampilkan benar/salah SEGERA (Soal*
  // menghitungnya murni dari soal + jawaban saat terkunci), simpan
  // best-effort di belakang: gagal/timeout ⇒ XP 0, umpan balik tetap.
  // Tamu tidak menyentuh DB sama sekali. Tanpa jawaban ⇒ pesan terlihat
  // (penyempurnaan 21:48 #1, pola B17); loading di tombol Cek tidak
  // dipakai di sini — tombol hilang begitu terkunci, kunci instan itu
  // sendiri respons yang terlihat.
  const cek = () => {
    const mulai = mulaiKetuk();
    if (jawaban === null) {
      setPeringatanCek(KUIS_PILIH_JAWABAN_DULU);
      catatKetuk('cek-paham', mulai);
      return;
    }
    setPeringatanCek(null);
    setTerkunci(true);
    catatKetuk('cek-paham', mulai);
    if (!pengguna) return;
    // R3-24: XP optimis — tampil seketika; simpan latar hanya mengoreksi
    // ke nilai otoritatif (setXpDidapat di resolve). Riwayat dari cache;
    // slot belum dimuat ⇒ lewati bump.
    const deltaOptimis = xpOptimisUntukJawaban({
      soal,
      jawaban,
      riwayat: bacaJawabanLaluLokal(pengguna.id),
    });
    if (deltaOptimis !== null) {
      tambahXpLokal(pengguna.id, deltaOptimis);
      setXpDidapat(deltaOptimis);
    }
    void (async () => {
      try {
        const repos = await denganBatasWaktu(
          Promise.all([
            layananBelajar.buatMasteryRepository(),
            layananBelajar.buatKuisJawabanRepository(),
            layananBelajar.buatGamifikasiRepository(),
            layananBelajar.buatProgresBacaRepository(),
            layananBelajar.buatKuisSkorRepository(),
            layananBelajar.buatLencanaRepository(),
          ]),
          BATAS_MUAT_MS,
        );
        // R3-11: simpan latar dibatasi SATU anggaran total — tanpa ini,
        // tiap langkah di dalam prosesJawabanKuis punya anggaran sendiri
        // (30 dtk × ~8 langkah) sehingga simpan bisa menahan antrean
        // ber menit-menit; umpan balik sudah tampil, yang dibatasi di
        // sini hanyalah penantian XP-nya.
        const hasil = await denganBatasWaktu(
          prosesJawabanKuis({
            pengguna,
            soal,
            jawaban,
            mode: 'cek-paham',
            repoMastery: repos[0],
            repoJawaban: repos[1],
            repoGamifikasi: repos[2],
            repoProgres: repos[3],
            repoSkor: repos[4],
            repoLencana: repos[5],
          }),
          BATAS_MUAT_MS,
        );
        setXpDidapat(hasil.xp);
      } catch {
        console.warn('[cek-paham] simpan gagal — umpan balik tetap tampil');
      }
    })();
  };
  return (
    <Card>
      {soal.tipe === 'pg' ? (
        <SoalPg
          soal={soal}
          jawaban={jawaban}
          onUbahJawaban={setJawaban}
          terkunci={terkunci}
        />
      ) : soal.tipe === 'bs' ? (
        <SoalBs
          soal={soal}
          jawaban={jawaban}
          onUbahJawaban={setJawaban}
          terkunci={terkunci}
        />
      ) : (
        <SoalHitung
          soal={soal}
          jawaban={jawaban}
          onUbahJawaban={setJawaban}
          terkunci={terkunci}
        />
      )}
      {!terkunci ? (
        <View className="mt-3 gap-2">
          <Button
            label={KUIS_CEK}
            onPress={cek}
            varian={jawaban === null ? 'netral' : 'primary'}
          />
          {peringatanCek && jawaban === null ? (
            <Text className="font-sans text-[15px] leading-[22px] text-ink">
              {peringatanCek}
            </Text>
          ) : null}
        </View>
      ) : xpDidapat > 0 ? (
        <Text className="mt-3 font-sans-bold text-[15px] leading-[22px] text-trace">
          {XP_TAMBAH.replace('{n}', String(xpDidapat))}
        </Text>
      ) : null}
    </Card>
  );
}
