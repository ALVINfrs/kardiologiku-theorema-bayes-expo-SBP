// Layar sesi kuis (T-513, PRD §14.4): 5 mode, alur tampil ⇒ pilih ⇒
// Cek ⇒ umpan balik (penjelasan, sumber, tautan artikel, perubahan
// pL) ⇒ lanjut, lalu RingkasanSesi. Latihan adaptif = 10 soal/sesi;
// ujian = 10; baca EKG = 10 (dibangkitkan); kasus = 10 (dibangkitkan);
// harian = 5 dari rekomendasi. Tamu: progres di memori sesi saja.
import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { KB } from '../../src/knowledge/seed';
import { IRAMA } from '../../src/sim/rhythms';
import { SOAL } from '../../src/content/soal';
import {
  KUIS_BACA_ARTIKEL,
  KUIS_CEK,
  KUIS_JUDUL,
  KUIS_KOSONG,
  KUIS_LANJUT,
  KUIS_MODE_EKG,
  KUIS_MODE_HARIAN,
  KUIS_MODE_KASUS,
  KUIS_MODE_LATIHAN,
  KUIS_MODE_UJIAN,
  KUIS_PENJELASAN,
  KUIS_PL_NAIK,
  KUIS_PL_TETAP,
  KUIS_PL_TURUN,
  KUIS_SOAL_KE,
  KUIS_SUMBER,
  KUIS_TAMU_CATATAN,
} from '../../src/content/strings';
import type { Soal, KuisJawabanRepository, MasteryRepository } from '../../src/data/repositories/belajar';
import { statusPenguasaan } from '../../src/engine/bkt';
import { buatKasus, type KasusPasien } from '../../src/engine/kuis';
import { pilihBerikutnya } from '../../src/engine/pemilihSoal';
import type { JawabanSoal } from '../../src/engine/penilaian';
import { susun, type Rekomendasi } from '../../src/engine/rekomendasi';
import { formatPersen } from '../../src/lib/format';
import { mulberry32 } from '../../src/lib/rng';
import * as layananBelajar from '../../src/services/belajar';
import { jawabSoal, type HasilJawab } from '../../src/services/belajar';
import { useSesi } from '../../src/store/sesi';
import { Button } from '../../src/ui/components/Button';
import { Card } from '../../src/ui/components/Card';
import { EmptyState } from '../../src/ui/components/EmptyState';
import { ProbBar } from '../../src/ui/components/ProbBar';
import { RingkasanSesi, type PerubahanPl } from '../../src/ui/belajar/RingkasanSesi';
import { SoalBs } from '../../src/ui/belajar/soal/SoalBs';
import { SoalCocok } from '../../src/ui/belajar/soal/SoalCocok';
import { SoalEkg } from '../../src/ui/belajar/soal/SoalEkg';
import { SoalHitung } from '../../src/ui/belajar/soal/SoalHitung';
import { SoalKasus } from '../../src/ui/belajar/soal/SoalKasus';
import { SoalPg } from '../../src/ui/belajar/soal/SoalPg';
import { SoalUrut } from '../../src/ui/belajar/soal/SoalUrut';

type ModeKuis = 'latihan' | 'ujian' | 'ekg' | 'kasus' | 'harian';

const NAMA_MODE: Record<ModeKuis, string> = {
  latihan: KUIS_MODE_LATIHAN,
  ujian: KUIS_MODE_UJIAN,
  ekg: KUIS_MODE_EKG,
  kasus: KUIS_MODE_KASUS,
  harian: KUIS_MODE_HARIAN,
};

const JUMLAH_SESI: Record<ModeKuis, number> = {
  latihan: 10,
  ujian: 10,
  ekg: 10,
  kasus: 10,
  harian: 5,
};

function topikDariHipotesis(
  hipotesisId: string,
  peta: Record<string, string[]>,
): string {
  for (const [topikId, hips] of Object.entries(peta)) {
    if (hips.includes(hipotesisId)) return topikId;
  }
  return 'sinus';
}

function namaHipotesis(id: string): string {
  return KB.hipotesis.find((h) => h.id === id)?.nama ?? id;
}

/** Soal ekg dibangkitkan dari IramaSpec (PRD §14.4): pasokan tak terbatas. */
function buatSoalEkg(rng: () => number, nomor: number, peta: Record<string, string[]>): Soal {
  const spec = IRAMA[Math.floor(rng() * IRAMA.length)];
  const hip = KB.hipotesis.find((h) => h.id === spec.id) as (typeof KB.hipotesis)[number];
  const lainnya = IRAMA.filter((r) => r.id !== spec.id);
  const pengecoh = [...lainnya].sort(() => rng() - 0.5).slice(0, 3);
  const opsi = [hip.nama, ...pengecoh.map((p) => namaHipotesis(p.id))];
  const opsiAcak = [...opsi].sort(() => rng() - 0.5);
  return {
    id: `ekg-gen-${nomor}`,
    topikId: topikDariHipotesis(spec.id, peta),
    tipe: 'ekg',
    tingkat: 2,
    pertanyaan: 'Irama apa pada strip EKG ini?',
    ilustrasiId: `il_ekg_${spec.id}`,
    opsiJson: JSON.stringify(opsiAcak),
    kunciJson: JSON.stringify(hip.nama),
    toleransi: null,
    penjelasan: hip.ringkas,
    sumberId: hip.acuan[0] ?? 'cleveland_aritmia',
    status: 'estimasi',
    bawaan: 0,
  };
}

function labelNilai(varId: string, nilai: string | boolean): string {
  const v = KB.variabel.find((x) => x.id === varId);
  if (!v) return String(nilai);
  if (typeof nilai === 'boolean') return nilai ? 'Ya' : 'Tidak';
  if (v.tipe === 'kategori') {
    return v.nilai.find((n) => n.id === nilai)?.label ?? nilai;
  }
  return String(nilai);
}

/** Soal kasus dari pasien virtual (T-505). */
function soalDariKasus(kasus: KasusPasien, nomor: number, peta: Record<string, string[]>): Soal {
  const vignette = Object.entries(kasus.bukti)
    .map(([varId, nilai]) => {
      const v = KB.variabel.find((x) => x.id === varId);
      return `${v?.pertanyaan ?? varId} ${labelNilai(varId, nilai)}`;
    })
    .join('\n');
  const kunci = KB.hipotesis.find((h) => h.id === kasus.kunci) as (typeof KB.hipotesis)[number];
  const pembanding = namaHipotesis(kasus.pembanding);
  return {
    id: `kasus-gen-${nomor}`,
    topikId: topikDariHipotesis(kasus.kunci, peta),
    tipe: 'kasus',
    tingkat: 3,
    pertanyaan: `Pasien datang dengan keluhan berikut:\n${vignette}\nIrama apa yang paling mungkin?`,
    ilustrasiId: null,
    opsiJson: JSON.stringify(kasus.opsi.map((id) => namaHipotesis(id))),
    kunciJson: JSON.stringify(kunci.nama),
    toleransi: null,
    penjelasan: kasus.ambigu
      ? `Kasus ambigu: bukti belum cukup membedakan. Hasil Bayes mengarah ke ${pembanding}.`
      : `Hasil Bayes mengarah ke ${pembanding}, sama dengan kunci.`,
    sumberId: kunci.acuan[0] ?? 'cleveland_aritmia',
    status: 'estimasi',
    bawaan: 0,
  };
}

interface MasteryRingkas {
  topikId: string;
  pL: number;
}

export default function LayarKuisMode() {
  const params = useLocalSearchParams<{ mode?: string; topik?: string }>();
  const mode = (params.mode ?? 'latihan') as ModeKuis;
  const topikParam = params.topik;
  const pengguna = useSesi((s) => s.pengguna);
  const { push } = useRouter();
  const [benih] = useState(() => Date.now() % 2147483647);

  const [bank, setBank] = useState<Soal[] | null>(null);
  const [mastery, setMastery] = useState<MasteryRingkas[]>([]);
  const [repoMastery, setRepoMastery] = useState<MasteryRepository | null>(null);
  const [repoJawaban, setRepoJawaban] = useState<KuisJawabanRepository | null>(null);
  const [jawabanLalu, setJawabanLalu] = useState<{ soalId: string; dijawabPada: string }[]>([]);
  const [topik, setTopik] = useState<{ id: string; nama: string }[]>([]);
  const [peta, setPeta] = useState<Record<string, string[]>>({});
  const [soal, setSoal] = useState<Soal | null>(null);
  const [jawaban, setJawaban] = useState<JawabanSoal | null>(null);
  const [fase, setFase] = useState<'jawab' | 'umpan'>('jawab');
  const [hasil, setHasil] = useState<HasilJawab | null>(null);
  const [sudah, setSudah] = useState<string[]>([]);
  const [duaTerakhir, setDuaTerakhir] = useState<string[]>([]);
  const [benarHitung, setBenarHitung] = useState(0);
  const [perubahan, setPerubahan] = useState<Record<string, PerubahanPl>>({});
  const [selesai, setSelesai] = useState(false);

  useEffect(() => {
    let terpasang = true;
    void (async () => {
      const repoTopik = await layananBelajar.buatTopikRepository();
      const [daftarTopik, petaHip] = await Promise.all([
        repoTopik.daftar(),
        repoTopik.petaHipotesis(),
      ]);
      let bankMuatan: Soal[];
      let masteryMuatan: MasteryRingkas[] = [];
      let laluMuatan: { soalId: string; dijawabPada: string }[] = [];
      let repoM: MasteryRepository | null = null;
      let repoJ: KuisJawabanRepository | null = null;
      if (pengguna) {
        bankMuatan = await (await layananBelajar.buatSoalRepository()).daftar();
        repoM = await layananBelajar.buatMasteryRepository();
        repoJ = await layananBelajar.buatKuisJawabanRepository();
        masteryMuatan = (await repoM.daftar(pengguna.id)).map((m) => ({
          topikId: m.topikId,
          pL: m.pl,
        }));
        laluMuatan = (await repoJ.daftar(pengguna.id)).map((j) => ({
          soalId: j.soalId,
          dijawabPada: j.dibuatPada,
        }));
      } else {
        bankMuatan = SOAL;
      }
      if (!terpasang) return;
      setTopik(daftarTopik);
      setPeta(petaHip);
      setBank(bankMuatan);
      setMastery(masteryMuatan);
      setJawabanLalu(laluMuatan);
      setRepoMastery(repoM);
      setRepoJawaban(repoJ);
    })();
    return () => {
      terpasang = false;
    };
  }, [pengguna]);

  const daftarStatis: Soal[] | null = (() => {
    if (bank === null) return null;
    if (mode === 'ujian') {
      return bank.filter((s) => s.topikId === topikParam).slice(0, 10);
    }
    if (mode === 'ekg') {
      const rng = mulberry32(benih);
      return Array.from({ length: 10 }, (_, i) => buatSoalEkg(rng, i, peta));
    }
    if (mode === 'kasus') {
      const rng = mulberry32(benih + 1);
      return Array.from({ length: 10 }, (_, i) =>
        soalDariKasus(buatKasus(KB, rng, 'lanjutan'), i, peta),
      );
    }
    return null;
  })();

  const pilihSoalBerikutnya = (
    sudahJawab: string[],
    masterySaat: MasteryRingkas[],
    laluSaat: { soalId: string; dijawabPada: string }[],
    duaSaat: string[],
  ): Soal | null => {
    if (bank === null) return null;
    if (mode === 'latihan') {
      if (sudahJawab.length >= JUMLAH_SESI.latihan) return null;
      const layak = bank.filter((s) => !sudahJawab.includes(s.id));
      if (layak.length === 0) return null;
      return pilihBerikutnya(masterySaat, layak, {}, laluSaat, duaSaat);
    }
    if (mode === 'harian') {
      if (sudahJawab.length >= JUMLAH_SESI.harian) return null;
      const top3 = susun(null, masterySaat, topik.map((t) => t.id), peta).map(
        (r) => r.topikId,
      );
      const layak = bank.filter(
        (s) => !sudahJawab.includes(s.id) && top3.includes(s.topikId),
      );
      if (layak.length === 0) return null;
      return pilihBerikutnya(masterySaat, layak, {}, laluSaat, duaSaat);
    }
    if (daftarStatis === null) return null;
    return sudahJawab.length < daftarStatis.length
      ? daftarStatis[sudahJawab.length]
      : null;
  };

  useEffect(() => {
    if (bank === null || soal !== null || selesai) return;
    const pertama = pilihSoalBerikutnya([], mastery, jawabanLalu, []);
    if (pertama) setSoal(pertama);
    else setSelesai(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bank]);

  const cek = async () => {
    if (!soal || jawaban === null) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const h = await jawabSoal({
      pengguna,
      soal,
      jawaban,
      mode,
      repoMastery: repoMastery ?? undefined,
      repoJawaban: repoJawaban ?? undefined,
    });
    const masteryBaru = mastery.some((m) => m.topikId === soal.topikId)
      ? mastery.map((m) => (m.topikId === soal.topikId ? { ...m, pL: h.plSesudah } : m))
      : [...mastery, { topikId: soal.topikId, pL: h.plSesudah }];
    setMastery(masteryBaru);
    setJawabanLalu((lalu) => [
      ...lalu,
      { soalId: soal.id, dijawabPada: new Date().toISOString() },
    ]);
    setDuaTerakhir((dua) => [...dua, soal.topikId].slice(-2));
    setSudah((s) => [...s, soal.id]);
    setPerubahan((p) => {
      const lama = p[soal.topikId];
      return {
        ...p,
        [soal.topikId]: {
          topikId: soal.topikId,
          nama: topik.find((t) => t.id === soal.topikId)?.nama ?? soal.topikId,
          plSebelum: lama?.plSebelum ?? h.plSebelum,
          plSesudah: h.plSesudah,
        },
      };
    });
    if (h.benar) setBenarHitung((b) => b + 1);
    setHasil(h);
    setFase('umpan');
  };

  const lanjut = () => {
    const berikutnya = pilihSoalBerikutnya(sudah, mastery, jawabanLalu, duaTerakhir);
    if (berikutnya) {
      setSoal(berikutnya);
      setJawaban(null);
      setHasil(null);
      setFase('jawab');
    } else {
      setSelesai(true);
    }
  };

  const bacaArtikel = async () => {
    if (!soal) return;
    const repo = await layananBelajar.buatArtikelRepository();
    const artikel = await repo.daftar(soal.topikId);
    if (artikel.length > 0) push(`/edukasi/artikel/${artikel[0].id}`);
    else push('/(tabs)/edukasi');
  };

  const namaTopik: Record<string, string> = Object.fromEntries(
    topik.map((t) => [t.id, t.nama]),
  );
  const rekomendasiAkhir: Rekomendasi[] = selesai
    ? susun(null, mastery, topik.map((t) => t.id), peta)
    : [];
  const totalSoal = mode === 'ujian' || mode === 'ekg' || mode === 'kasus'
    ? (daftarStatis?.length ?? JUMLAH_SESI[mode])
    : JUMLAH_SESI[mode];

  return (
    <ScrollView className="flex-1 bg-paper px-6 pb-8 pt-14">
      <View className="gap-4">
        <Text className="font-display text-[24px] leading-[30px] text-ink">
          {KUIS_JUDUL}
        </Text>
        <Text className="font-sans text-[14px] leading-[20px] text-ink-muted">
          {NAMA_MODE[mode]}
        </Text>
        {!pengguna ? (
          <Text className="font-sans text-[13px] leading-[18px] text-ink-muted">
            {KUIS_TAMU_CATATAN}
          </Text>
        ) : null}
        {selesai ? (
          <RingkasanSesi
            benar={benarHitung}
            total={sudah.length}
            perubahan={Object.values(perubahan)}
            rekomendasi={rekomendasiAkhir}
            namaTopik={namaTopik}
            onMainLagi={() => {
              setSudah([]);
              setDuaTerakhir([]);
              setBenarHitung(0);
              setPerubahan({});
              setSelesai(false);
              setSoal(null);
              setJawaban(null);
              setHasil(null);
              setFase('jawab');
            }}
          />
        ) : soal === null ? (
          <EmptyState judul={KUIS_JUDUL} isi={KUIS_KOSONG} />
        ) : (
          <View className="gap-4">
            <Text className="font-sans text-[13px] leading-[18px] text-ink-muted">
              {KUIS_SOAL_KE.replace('{n}', String(sudah.length + 1)).replace(
                '{total}',
                String(totalSoal),
              )}
            </Text>
            <Card>
              {soal.tipe === 'pg' ? (
                <SoalPg
                  key={soal.id}
                  soal={soal}
                  jawaban={jawaban}
                  onUbahJawaban={setJawaban}
                  terkunci={fase === 'umpan'}
                />
              ) : soal.tipe === 'bs' ? (
                <SoalBs
                  key={soal.id}
                  soal={soal}
                  jawaban={jawaban}
                  onUbahJawaban={setJawaban}
                  terkunci={fase === 'umpan'}
                />
              ) : soal.tipe === 'urut' ? (
                <SoalUrut
                  key={soal.id}
                  soal={soal}
                  jawaban={jawaban}
                  onUbahJawaban={setJawaban}
                  terkunci={fase === 'umpan'}
                />
              ) : soal.tipe === 'cocok' ? (
                <SoalCocok
                  key={soal.id}
                  soal={soal}
                  jawaban={jawaban}
                  onUbahJawaban={setJawaban}
                  terkunci={fase === 'umpan'}
                />
              ) : soal.tipe === 'ekg' ? (
                <SoalEkg
                  key={soal.id}
                  soal={soal}
                  jawaban={jawaban}
                  onUbahJawaban={setJawaban}
                  terkunci={fase === 'umpan'}
                />
              ) : soal.tipe === 'hitung' ? (
                <SoalHitung
                  key={soal.id}
                  soal={soal}
                  jawaban={jawaban}
                  onUbahJawaban={setJawaban}
                  terkunci={fase === 'umpan'}
                />
              ) : (
                <SoalKasus
                  key={soal.id}
                  soal={soal}
                  jawaban={jawaban}
                  onUbahJawaban={setJawaban}
                  terkunci={fase === 'umpan'}
                />
              )}
            </Card>
            {fase === 'jawab' ? (
              <Button
                label={KUIS_CEK}
                onPress={() => void cek()}
                varian={jawaban === null ? 'netral' : 'primary'}
              />
            ) : (
              <View className="gap-4">
                {hasil ? (
                  <Card>
                    <Text className="font-sans-bold text-[15px] leading-[22px] text-ink">
                      {KUIS_PENJELASAN}
                    </Text>
                    <Text className="font-sans text-[14px] leading-[20px] text-ink">
                      {soal.penjelasan}
                    </Text>
                    <Text className="mt-2 font-sans text-[13px] leading-[18px] text-ink-muted">
                      {`${KUIS_SUMBER}: ${soal.sumberId}`}
                    </Text>
                    <Text className="mt-2 font-sans text-[14px] leading-[20px] text-ink">
                      {`${hasil.plSesudah > hasil.plSebelum ? KUIS_PL_NAIK : hasil.plSesudah < hasil.plSebelum ? KUIS_PL_TURUN : KUIS_PL_TETAP}: ${formatPersen(hasil.plSebelum * 100)} → ${formatPersen(hasil.plSesudah * 100)} (${statusPenguasaan(hasil.plSesudah)})`}
                    </Text>
                    <ProbBar
                      nama={topik.find((t) => t.id === soal.topikId)?.nama ?? soal.topikId}
                      persen={hasil.plSesudah * 100}
                      keparahan={
                        hasil.plSesudah >= 0.85
                          ? 'rendah'
                          : hasil.plSesudah >= 0.6
                            ? 'sedang'
                            : hasil.plSesudah >= 0.3
                              ? 'tinggi'
                              : 'darurat'
                      }
                    />
                    <View className="mt-3">
                      <Button
                        label={KUIS_BACA_ARTIKEL}
                        varian="secondary"
                        onPress={() => void bacaArtikel()}
                      />
                    </View>
                  </Card>
                ) : null}
                <Button label={KUIS_LANJUT} onPress={lanjut} />
              </View>
            )}
          </View>
        )}
      </View>
    </ScrollView>
  );
}
