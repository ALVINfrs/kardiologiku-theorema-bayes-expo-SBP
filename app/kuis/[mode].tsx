// Layar sesi kuis (T-513, PRD §14.4): 5 mode, alur tampil ⇒ pilih ⇒
// Cek ⇒ umpan balik (penjelasan, sumber, tautan artikel, perubahan
// pL) ⇒ lanjut, lalu RingkasanSesi. Latihan adaptif = 10 soal/sesi;
// ujian = 10; baca EKG = 10 (dibangkitkan); kasus = 10 (dibangkitkan);
// harian = 5 dari rekomendasi. Tamu: progres di memori sesi saja.
import { useEffect, useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { KB } from '../../src/knowledge/seed';
import { IRAMA } from '../../src/sim/rhythms';
import { SOAL } from '../../src/content/soal';
import { BATAS_MUAT_MS, denganBatasWaktu } from '../../src/lib/batasWaktu';
import { catatKetuk, mulaiKetuk } from '../../src/lib/ketuk';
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
  KUIS_PILIH_JAWABAN_DULU,
  KUIS_PL_NAIK,
  KUIS_PL_TETAP,
  KUIS_PL_TURUN,
  KUIS_SEBELUMNYA,
  KUIS_SOAL_KE,
  MUAT_SOAL,
  KUIS_SUMBER,
  KUIS_TAMU_CATATAN,
} from '../../src/content/strings';
import type {
  GamifikasiRepository,
  KuisJawabanRepository,
  KuisSkorRepository,
  LencanaRepository,
  MasteryRepository,
  ProgresBacaRepository,
  Soal,
} from '../../src/data/repositories/belajar';
import { PARAM_BKT, PL_AWAL, perbarui, statusPenguasaan } from '../../src/engine/bkt';
import { hitungXp } from '../../src/engine/gamifikasi';
import { buatKasus, type KasusPasien } from '../../src/engine/kuis';
import { pilihBerikutnya } from '../../src/engine/pemilihSoal';
import { benarUntuk, type JawabanSoal } from '../../src/engine/penilaian';
import { susun, type Rekomendasi } from '../../src/engine/rekomendasi';
import { formatPersen } from '../../src/lib/format';
import { mulberry32 } from '../../src/lib/rng';
import * as layananBelajar from '../../src/services/belajar';
import {
  bacaBankSoal,
  bacaJawabanLalu,
  bacaMastery,
  bacaPetaHipotesis,
  bacaTopik,
} from '../../src/services/cacheAwal';
import {
  beriXp,
  periksaLencana,
  prosesJawabanKuis,
  simpanSkorSesi,
  tungguAntreanKuis,
  xpOptimisUntukJawaban,
  type HasilJawab,
} from '../../src/services/belajar';
import { tambahXpLokal } from '../../src/services/cacheBelajar';
import { useSesi } from '../../src/store/sesi';
import { Button } from '../../src/ui/components/Button';
import { Card } from '../../src/ui/components/Card';
import { EmptyState } from '../../src/ui/components/EmptyState';
import { ProbBar } from '../../src/ui/components/ProbBar';
import { RingkasanSesi, type PerubahanPl } from '../../src/ui/belajar/RingkasanSesi';
import { bukaArtikelTerkait } from '../../src/ui/belajar/artikelTerkait';
import { SoalBs } from '../../src/ui/belajar/soal/SoalBs';
import { SoalCocok } from '../../src/ui/belajar/soal/SoalCocok';
import { SoalEkg } from '../../src/ui/belajar/soal/SoalEkg';
import { SoalHitung } from '../../src/ui/belajar/soal/SoalHitung';
import { SoalKasus } from '../../src/ui/belajar/soal/SoalKasus';
import { SoalPg } from '../../src/ui/belajar/soal/SoalPg';
import { SoalUrut } from '../../src/ui/belajar/soal/SoalUrut';
import { RUANG_TAB_BAWAH } from '../../src/ui/theme';
import { BatasGalat } from '../../src/ui/components/BatasGalat';
import { Muatan } from '../../src/ui/components/Muatan';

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

/** Satu langkah terjawab di riwayat sesi (B23, DEC-81): soal + jawaban +
 * hasil saat dijawab — dipakai untuk menengok ke belakang tanpa
 * mengubah mastery/XP (hanya-baca). */
interface LangkahRiwayat {
  soal: Soal;
  jawaban: JawabanSoal;
  hasil: HasilJawab;
}

export default function LayarKuisMode() {
  const params = useLocalSearchParams<{ mode?: string; topik?: string }>();
  const mode = (params.mode ?? 'latihan') as ModeKuis;
  const topikParam = params.topik;
  const pengguna = useSesi((s) => s.pengguna);
  const { push } = useRouter();
  const [benih] = useState(() => Date.now() % 2147483647);

  const [bank, setBank] = useState<Soal[] | null>(null);
  // B4: tahap muat yang terukur (repo 25% → bank 50% → mastery 75%);
  // undefined = belum ada tahap terukur ⇒ Muatan tanpa persen.
  const [tahap, setTahap] = useState<number | undefined>(undefined);
  const [mastery, setMastery] = useState<MasteryRingkas[]>([]);
  const [repoMastery, setRepoMastery] = useState<MasteryRepository | null>(null);
  const [repoJawaban, setRepoJawaban] = useState<KuisJawabanRepository | null>(null);
  const [repoGamifikasi, setRepoGamifikasi] = useState<GamifikasiRepository | null>(null);
  const [repoSkor, setRepoSkor] = useState<KuisSkorRepository | null>(null);
  const [repoLencana, setRepoLencana] = useState<LencanaRepository | null>(null);
  const [repoProgres, setRepoProgres] = useState<ProgresBacaRepository | null>(null);
  const [xpSesi, setXpSesi] = useState(0);
  const [lencanaBaru, setLencanaBaru] = useState<string[]>([]);
  const skorTersimpan = useRef(false);
  const [jawabanLalu, setJawabanLalu] = useState<{ soalId: string; dijawabPada: string }[]>([]);
  // R3-24: apakah riwayat jawaban berhasil dimuat di tahap mastery —
  // bump optimis hanya jalan bila riwayat DIKETAHUI (gagal muat ⇒
  // jawabanLalu [] tidak bisa dibedakan dari "belum pernah menjawab").
  const [riwayatDimuat, setRiwayatDimuat] = useState(false);
  const [topik, setTopik] = useState<{ id: string; nama: string }[]>([]);
  const [peta, setPeta] = useState<Record<string, string[]>>({});
  const [soal, setSoal] = useState<Soal | null>(null);
  const [jawaban, setJawaban] = useState<JawabanSoal | null>(null);
  const [fase, setFase] = useState<'jawab' | 'umpan'>('jawab');
  const [hasil, setHasil] = useState<HasilJawab | null>(null);
  // B17: pesan bila Cek tanpa jawaban. (R3-9: tidak ada lagi state
  // "memeriksa" — umpan balik lokal tampil seketika, simpan di latar.)
  const [peringatanCek, setPeringatanCek] = useState<string | null>(null);
  const [sudah, setSudah] = useState<string[]>([]);
  const [duaTerakhir, setDuaTerakhir] = useState<string[]>([]);
  // B23: tumpukan riwayat sesi + posisi menengok (null = soal live).
  // Soal live yang ditinggal disimpan di ref agar Lanjut bisa kembali
  // dengan jawaban separuh + fase yang sama.
  const [riwayat, setRiwayat] = useState<LangkahRiwayat[]>([]);
  const [posisiRiwayat, setPosisiRiwayat] = useState<number | null>(null);
  const liveTersimpan = useRef<{
    soal: Soal;
    jawaban: JawabanSoal | null;
    hasil: HasilJawab | null;
    fase: 'jawab' | 'umpan';
  } | null>(null);
  const [benarHitung, setBenarHitung] = useState(0);
  const [perubahan, setPerubahan] = useState<Record<string, PerubahanPl>>({});
  const [selesai, setSelesai] = useState(false);

  useEffect(() => {
    let terpasang = true;
    void (async () => {
      // B13: muat DB dibatasi 5 detik + try/catch — layar tidak pernah beku
      // di satu persen bila DB lambat/gagal; fallback ke modul kode.
      let daftarTopik: { id: string; nama: string }[] = [];
      let petaHip: Record<string, string[]> = {};
      try {
        // R3-3: baca dari cache (Gerbang sudah memuat).
        [daftarTopik, petaHip] = await denganBatasWaktu(
          Promise.all([bacaTopik(), bacaPetaHipotesis()]),
          BATAS_MUAT_MS,
        );
      } catch (e) {
        console.warn('[db-lambat] topik DB lambat/gagal — lanjut tanpa peta', e);
      }
      if (terpasang) setTahap(25);
      let bankMuatan: Soal[] = SOAL;
      let masteryMuatan: MasteryRingkas[] = [];
      let laluMuatan: { soalId: string; dijawabPada: string }[] = [];
      // R3-24: riwayat diketahui hanya bila tahap ini berhasil.
      let riwayatOk = false;
      let repoM: MasteryRepository | null = null;
      let repoJ: KuisJawabanRepository | null = null;
      let repoG: GamifikasiRepository | null = null;
      let repoS: KuisSkorRepository | null = null;
      let repoL: LencanaRepository | null = null;
      let repoP: ProgresBacaRepository | null = null;
      if (pengguna) {
        const mulaiBank = Date.now();
        try {
          // R3-3: bank dari cache (Gerbang sudah memuat).
          bankMuatan = await denganBatasWaktu(bacaBankSoal(), BATAS_MUAT_MS);
        } catch (e) {
          console.warn(
            '[db-lambat] bank soal DB lambat/gagal — fallback ke modul SOAL',
            e,
          );
          bankMuatan = SOAL;
        }
        console.log(
          '[kuis] bank',
          bankMuatan.length,
          `${Date.now() - mulaiBank}ms`,
        );
        if (bankMuatan.length === 0) {
          // B1: seed belum jalan (DB kosong) — kuis tetap jalan dari modul kode.
          console.warn(
            '[seed-kosong] bank soal DB kosong — fallback ke modul SOAL',
          );
          bankMuatan = SOAL;
        }
        if (terpasang) setTahap(50);
        try {
          // B15: SATU anggaran waktu untuk tahap mastery/jawaban
          // (50%→75%) — timeout ⇒ catch di bawah (repo null,
          // tanpa riwayat kuis) + tahap tetap maju ke 75%.
          const hasilTahap = await denganBatasWaktu(
            (async () => {
              const rm = await layananBelajar.buatMasteryRepository();
              const rj = await layananBelajar.buatKuisJawabanRepository();
              const rg = await layananBelajar.buatGamifikasiRepository();
              const rs = await layananBelajar.buatKuisSkorRepository();
              const rl = await layananBelajar.buatLencanaRepository();
              const rp = await layananBelajar.buatProgresBacaRepository();
              // R3-3: mastery dari cache (bukan rm.daftar) — repo tetap
              // dibuat untuk tulis jawabSoal/prosesJawabanKuis.
              const mastery = (await bacaMastery(pengguna.id)).map((m) => ({
                topikId: m.topikId,
                pL: m.pl,
              }));
              // R3-9: riwayat jawaban dari cache (Gerbang sudah memuat) —
              // daftar() langsung ke DB di sini yang timeout 30 dtk di
              // log restart40 (buka kuis lama) — pemilih soal butuh
              // soalId + dijawabPada saja.
              const lalu = await bacaJawabanLalu(pengguna.id);
              return {
                repoM: rm,
                repoJ: rj,
                repoG: rg,
                repoS: rs,
                repoL: rl,
                repoP: rp,
                masteryMuatan: mastery,
                laluMuatan: lalu,
              };
            })(),
            BATAS_MUAT_MS,
          );
          repoM = hasilTahap.repoM;
          repoJ = hasilTahap.repoJ;
          repoG = hasilTahap.repoG;
          repoS = hasilTahap.repoS;
          repoL = hasilTahap.repoL;
          repoP = hasilTahap.repoP;
          masteryMuatan = hasilTahap.masteryMuatan;
          laluMuatan = hasilTahap.laluMuatan;
          riwayatOk = true;
        } catch (e) {
          console.warn(
            '[db-lambat] mastery/jawaban DB lambat/gagal — lanjut tanpa riwayat kuis',
            e,
          );
          repoM = null;
          repoJ = null;
          repoG = null;
          repoS = null;
          repoL = null;
          repoP = null;
          masteryMuatan = [];
          laluMuatan = [];
        }
        if (terpasang) setTahap(75);
      } else {
        bankMuatan = SOAL;
        // Tamu: riwayat = sesi ini saja (`sudah`) — diketahui.
        riwayatOk = true;
        if (terpasang) setTahap(50);
      }
      if (!terpasang) return;
      setTopik(daftarTopik);
      setPeta(petaHip);
      setBank(bankMuatan);
      setMastery(masteryMuatan);
      setJawabanLalu(laluMuatan);
      setRiwayatDimuat(riwayatOk);
      setRepoMastery(repoM);
      setRepoJawaban(repoJ);
      setRepoGamifikasi(repoG);
      setRepoSkor(repoS);
      setRepoLencana(repoL);
      setRepoProgres(repoP);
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
      // E2E-3: topik boleh kosong bila muat DB timeout (HP Alvin) — topik
      // diturunkan dari BANK (soal selalu ada: fallback modul SOAL), bukan
      // dari state topik saja. Bila top-3 tetap tidak memberi soal yang
      // layak, pakai seluruh bank — sesi harian selalu punya 5 soal.
      const idTopik =
        topik.length > 0
          ? topik.map((t) => t.id)
          : [...new Set(bank.map((s) => s.topikId))];
      const top3 = susun(null, masterySaat, idTopik, peta).map(
        (r) => r.topikId,
      );
      let layak = bank.filter(
        (s) => !sudahJawab.includes(s.id) && top3.includes(s.topikId),
      );
      if (layak.length === 0) {
        layak = bank.filter((s) => !sudahJawab.includes(s.id));
      }
      if (layak.length === 0) return null;
      return pilihBerikutnya(masterySaat, layak, {}, laluSaat, duaSaat);
    }
    if (daftarStatis === null) return null;
    return sudahJawab.length < daftarStatis.length
      ? daftarStatis[sudahJawab.length]
      : null;
  };

  // Soal pertama: penyesuaian state saat render (pola React untuk
  // turunan dari state yang baru dimuat) — bukan di effect, agar tidak
  // memicu render berantai (react-hooks/set-state-in-effect). Kondisi
  // berhenti sendiri: soal terisi, atau sesi selesai. "Main lagi"
  // (soal=null, selesai=false) mengambil soal pertama lagi.
  if (bank !== null && soal === null && !selesai) {
    const pertama = pilihSoalBerikutnya([], mastery, jawabanLalu, []);
    if (pertama) setSoal(pertama);
    else setSelesai(true);
  }

  const cek = async () => {
    if (!soal) return;
    const mulai = mulaiKetuk();
    // B17: Cek tanpa jawaban ⇒ pesan terlihat, bukan diam.
    if (jawaban === null) {
      setPeringatanCek(KUIS_PILIH_JAWABAN_DULU);
      catatKetuk('cek-kuis', mulai);
      return;
    }
    setPeringatanCek(null);
    catatKetuk('cek-kuis', mulai);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // R3-9: umpan balik dihitung LOKAL dan tampil seketika (fungsi murni,
    // tanpa DB) — tombol Cek tidak boleh muter menunggu simpan. Simpan
    // (mastery/XP/lencana) jalan di latar, best-effort; gagal ⇒ umpan
    // balik tetap tampil, XP sesi tetap 0 untuk soal ini.
    const plSebelum =
      mastery.find((m) => m.topikId === soal.topikId)?.pL ?? PL_AWAL;
    const benar = benarUntuk(soal, jawaban);
    const h: HasilJawab = {
      benar,
      plSebelum,
      plSesudah: perbarui(plSebelum, benar, PARAM_BKT[soal.tipe]),
    };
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
    // B23: simpan langkah ke riwayat (soal + jawaban + hasil saat dijawab).
    setRiwayat((r) => [...r, { soal, jawaban, hasil: h }]);
    // R3-24: XP optimis — langsung nambah di state + cache begitu
    // dijawab, tanpa menunggu kaskade simpan latar (yang bisa antre
    // ber menit-menit di HP Alvin). Riwayat = jawabanLalu (pramuat +
    // sesi ini) + sudah. Bila riwayat belum dimuat, lewati bump.
    const deltaOptimis = riwayatDimuat
      ? xpOptimisUntukJawaban({
          soal,
          jawaban,
          riwayat: [
            ...jawabanLalu,
            ...sudah
              .filter((id) => !jawabanLalu.some((j) => j.soalId === id))
              .map((soalId) => ({ soalId })),
          ],
        })
      : null;
    if (deltaOptimis !== null) {
      if (pengguna) tambahXpLokal(pengguna.id, deltaOptimis);
      setXpSesi((x) => x + deltaOptimis);
    }
    void (async () => {
      try {
        const r = await denganBatasWaktu(
          prosesJawabanKuis({
            pengguna,
            soal,
            jawaban,
            mode,
            sudahDijawab: sudah,
            topikIds: topik.map((t) => t.id),
            repoMastery: repoMastery ?? undefined,
            repoJawaban: repoJawaban ?? undefined,
            repoGamifikasi: repoGamifikasi ?? undefined,
            repoProgres: repoProgres ?? undefined,
            repoSkor: repoSkor ?? undefined,
            repoLencana: repoLencana ?? undefined,
          }),
          BATAS_MUAT_MS,
        );
        // R3-24: simpan mendarat ⇒ hanya SELISIH yang ditambahkan
        // (delta optimis sudah masuk xpSesi; r.xp membawa bonus streak
        // + koreksi ±6 bila tebakan pernahBenar meleset).
        setXpSesi((x) => x + (deltaOptimis === null ? r.xp : r.xp - deltaOptimis));
        if (r.lencanaBaru.length > 0) {
          setLencanaBaru((lama) => [...lama, ...r.lencanaBaru.filter((id) => !lama.includes(id))]);
        }
      } catch (e) {
        // R3-20: sertakan penyebabnya — log restart42 sesi 18:49
        // membuktikan semua simpan gagal TAPI tanpa penyebab, jadi
        // tidak bisa dibedakan timeout antrean vs galat DB lain.
        console.warn('[kuis] simpan jawaban gagal — umpan balik lokal tetap', e);
      }
    })();
  };

  /** B23: kembali ke soal yang sudah dijawab (tampilkan jawaban + umpan
   * baliknya, hanya-baca). Dari soal live fase 'umpan', soal live itu
   * sendiri adalah riwayat terakhir — jadi targetnya satu langkah
   * sebelum itu; dari fase 'jawab', targetnya riwayat terakhir. */
  const sebelumnya = () => {
    if (posisiRiwayat !== null) {
      if (posisiRiwayat === 0) return;
      const target = posisiRiwayat - 1;
      const langkah = riwayat[target];
      setPosisiRiwayat(target);
      setSoal(langkah.soal);
      setJawaban(langkah.jawaban);
      setHasil(langkah.hasil);
      setFase('umpan');
      return;
    }
    const target = fase === 'umpan' ? riwayat.length - 2 : riwayat.length - 1;
    if (target < 0 || !soal) return;
    liveTersimpan.current = { soal, jawaban, hasil, fase };
    const langkah = riwayat[target];
    setPosisiRiwayat(target);
    setSoal(langkah.soal);
    setJawaban(langkah.jawaban);
    setHasil(langkah.hasil);
    setFase('umpan');
  };

  const lanjut = () => {
    // B23: sedang menengok riwayat — maju dalam riwayat, atau kembali
    // ke soal live bila sudah di langkah terakhir.
    if (posisiRiwayat !== null) {
      if (posisiRiwayat < riwayat.length - 1) {
        const target = posisiRiwayat + 1;
        const langkah = riwayat[target];
        setPosisiRiwayat(target);
        setSoal(langkah.soal);
        setJawaban(langkah.jawaban);
        setHasil(langkah.hasil);
        setFase('umpan');
      } else {
        const live = liveTersimpan.current;
        if (live) {
          setSoal(live.soal);
          setJawaban(live.jawaban);
          setHasil(live.hasil);
          setFase(live.fase);
        }
        setPosisiRiwayat(null);
      }
      return;
    }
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

  /** B23: tombol Sebelumnya tampil bila ada langkah lebih awal — di
   * riwayat bila posisi > 0; di soal live bila sudah ada yang dijawab
   * (fase 'umpan' butuh ≥ 2 langkah karena soal live itu sendiri
   * langkah terakhir). */
  const bisaSebelumnya =
    posisiRiwayat !== null
      ? posisiRiwayat > 0
      : fase === 'umpan'
        ? riwayat.length >= 2
        : riwayat.length >= 1;
  /** Nomor soal yang tampil: langkah riwayat ke-(posisi+1), atau soal
   * live ke-(sudah+1). */
  const nomorTampil = posisiRiwayat !== null ? posisiRiwayat + 1 : sudah.length + 1;

  // Akhir sesi (T-514): simpan skor + bonus selesai (ujian/harian +15)
  // + cek lencana, sekali per sesi. Tamu: XP dihitung di memori saja.
  useEffect(() => {
    if (!selesai || skorTersimpan.current) return;
    skorTersimpan.current = true;
    void (async () => {
      const topikIds = topik.map((t) => t.id);
      let tambah = 0;
      const baru: string[] = [];
      if (pengguna) {
        await simpanSkorSesi({
          pengguna,
          benar: benarHitung,
          jumlah: sudah.length,
          repoSkor: repoSkor ?? undefined,
        });
        if (mode === 'ujian' || mode === 'harian') {
          const hasilXp = await beriXp({
            pengguna,
            kejadian: { jenis: mode === 'ujian' ? 'ujian_selesai' : 'harian_selesai' },
            repoGamifikasi: repoGamifikasi ?? undefined,
          });
          tambah += hasilXp.ditambah;
        }
        // R3-26: tunggu antrean simpan kosong dulu — pemeriksaan lencana
        // melihat SEMUA simpan sesi (bukan DB yang ketinggalan kaskade
        // terakhir). Per jawaban sudah tidak memeriksa lagi.
        await tungguAntreanKuis();
        baru.push(
          ...(await periksaLencana({
            pengguna,
            topikIds,
            repoMastery: repoMastery ?? undefined,
            repoGamifikasi: repoGamifikasi ?? undefined,
            repoProgres: repoProgres ?? undefined,
            repoJawaban: repoJawaban ?? undefined,
            repoSkor: repoSkor ?? undefined,
            repoLencana: repoLencana ?? undefined,
          })),
        );
      } else if (mode === 'ujian' || mode === 'harian') {
        tambah += hitungXp({ jenis: mode === 'ujian' ? 'ujian_selesai' : 'harian_selesai' });
      }
      if (tambah > 0) setXpSesi((x) => x + tambah);
      if (baru.length > 0) {
        setLencanaBaru((lama) => [...lama, ...baru.filter((id) => !lama.includes(id))]);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selesai]);

  const bacaArtikel = async () => {
    if (!soal) return;
    // R3-15: artikel dari cache (tanpa query DB langsung tanpa batas
    // waktu — di HP antrean macet ⇒ ketuk menggantung selamanya).
    await bukaArtikelTerkait(soal.topikId, push);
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
    <ScrollView className="flex-1 bg-paper px-6 pt-14" contentContainerStyle={{ paddingBottom: RUANG_TAB_BAWAH }}>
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
            xp={xpSesi}
            lencanaBaru={lencanaBaru}
            onMainLagi={() => {
              setSudah([]);
              setDuaTerakhir([]);
              setBenarHitung(0);
              setPerubahan({});
              setXpSesi(0);
              setLencanaBaru([]);
              skorTersimpan.current = false;
              setRiwayat([]);
              setPosisiRiwayat(null);
              liveTersimpan.current = null;
              setSelesai(false);
              setSoal(null);
              setJawaban(null);
              setHasil(null);
              setFase('jawab');
            }}
          />
        ) : bank === null ? (
          <Muatan label={MUAT_SOAL} persen={tahap} />
        ) : soal === null ? (
          <EmptyState judul={KUIS_JUDUL} isi={KUIS_KOSONG} />
        ) : (
          <BatasGalat>
            <View className="gap-4">
              <Text className="font-sans text-[13px] leading-[18px] text-ink-muted">
                {KUIS_SOAL_KE.replace('{n}', String(nomorTampil)).replace(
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
                <View className="gap-2">
                  {bisaSebelumnya ? (
                    <Button
                      label={KUIS_SEBELUMNYA}
                      varian="secondary"
                      onPress={sebelumnya}
                    />
                  ) : null}
                  <Button
                    label={KUIS_CEK}
                    onPress={() => void cek()}
                    varian={jawaban === null ? 'netral' : 'primary'}
                  />
                  {peringatanCek && jawaban === null ? (
                    <Text className="font-sans text-[13px] leading-[18px] text-ink">
                      {peringatanCek}
                    </Text>
                  ) : null}
                </View>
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
                  {bisaSebelumnya ? (
                    <Button
                      label={KUIS_SEBELUMNYA}
                      varian="secondary"
                      onPress={sebelumnya}
                    />
                  ) : null}
                  <Button label={KUIS_LANJUT} onPress={lanjut} />
                </View>
              )}
            </View>
          </BatasGalat>
        )}
      </View>
    </ScrollView>
  );
}
