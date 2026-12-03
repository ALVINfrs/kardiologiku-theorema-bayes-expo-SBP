// Layanan belajar (T-502): factory repository untuk layar Edukasi.
// Pola src/services/riwayat.ts: layar memanggil factory, bukan
// dapatkanDb langsung.
import { acakByte } from '../lib/acak';
import { BATAS_MUAT_MS, denganBatasWaktu } from '../lib/batasWaktu';
import { buatExecutor, dapatkanDb } from '../data/db';
import {
  ArtikelRepository,
  GamifikasiRepository,
  KuisJawabanRepository,
  KuisSkorRepository,
  LencanaRepository,
  MasteryRepository,
  ProgresBacaRepository,
  SoalRepository,
  TopikRepository,
  type Gamifikasi,
  type Soal,
} from '../data/repositories/belajar';
import type { Pengguna } from '../data/repositories/user';
import { PARAM_BKT, PL_AWAL, perbarui } from '../engine/bkt';
import {
  cekLencana,
  hitungXp,
  level,
  perbaruiStreak,
  type KeadaanLencana,
  type KejadianXp,
} from '../engine/gamifikasi';
import { benarUntuk, type JawabanSoal } from '../engine/penilaian';
import { aturGamifikasiLokal, aturMasteryLokal, bacaProgresLokal, batalkanLencanaLokal, batalkanProgresLokal, tambahJawabanLaluLokal, tandaiProgresLokal } from './cacheBelajar';
import { keHex } from './kataSandi';

export interface HasilJawab {
  benar: boolean;
  plSebelum: number;
  plSesudah: number;
}

/**
 * Jawab satu soal (T-513): nilai benar/salah, perbarui pL topik itu,
 * simpan mastery + kuis_jawaban bila ada pengguna login (User+);
 * tamu = hitung di memori saja, tanpa tulis DB.
 * repoMastery/repoJawaban dapat disuntik (tes + pemanggil yang sudah
 * memegang instance); bila tidak ada, dibuat lewat factory.
 */
export async function jawabSoal(args: {
  pengguna: Pengguna | null;
  soal: Soal;
  jawaban: JawabanSoal;
  mode: string;
  repoMastery?: MasteryRepository;
  repoJawaban?: KuisJawabanRepository;
}): Promise<HasilJawab> {
  const { pengguna, soal, jawaban, mode, repoMastery, repoJawaban } = args;
  const benar = benarUntuk(soal, jawaban);
  let plSebelum = PL_AWAL;
  let jumlahJawab = 0;
  // R3-26: repo mastery dibuat SEKALI dan dipakai ulang (dulu dua kali —
  // sekali untuk muat, sekali untuk simpan).
  let repoM: MasteryRepository | null = repoMastery ?? null;
  if (pengguna) {
    // B17: muat mastery best-effort — gagal/timeout ⇒ lanjut dari PL_AWAL.
    try {
      repoM ??= await denganBatasWaktu(buatMasteryRepository(), BATAS_MUAT_MS);
      const lama = await denganBatasWaktu(
        repoM.muat(pengguna.id, soal.topikId),
        BATAS_MUAT_MS,
      );
      plSebelum = lama?.pl ?? PL_AWAL;
      jumlahJawab = lama?.jumlahJawab ?? 0;
    } catch (e) {
      console.warn('[belajar] mastery gagal dimuat — lanjut tanpa riwayat', e);
    }
  }
  const plSesudah = perbarui(plSebelum, benar, PARAM_BKT[soal.tipe]);
  if (pengguna) {
    // B17: simpan best-effort — gagal/timeout ⇒ hasil tetap dikembalikan.
    try {
      repoM ??= await denganBatasWaktu(buatMasteryRepository(), BATAS_MUAT_MS);
      await denganBatasWaktu(
        repoM.simpan(pengguna.id, soal.topikId, plSesudah, jumlahJawab + 1),
        BATAS_MUAT_MS,
      );
      // R3-25: tulis-terus mastery (bukan batalkan seluruh entri) — slot
      // lencana/gamifikasi/progres tetap hangat.
      aturMasteryLokal(pengguna.id, soal.topikId, plSesudah, jumlahJawab + 1);
      const repoJ =
        repoJawaban ??
        (await denganBatasWaktu(buatKuisJawabanRepository(), BATAS_MUAT_MS));
      await denganBatasWaktu(
        repoJ.catat({
          id: keHex(acakByte(12)),
          userId: pengguna.id,
          soalId: soal.id,
          topikId: soal.topikId,
          benar: benar ? 1 : 0,
          mode,
          plSebelum,
          plSesudah,
        }),
        BATAS_MUAT_MS,
      );
      // R3-25: tulis-terus riwayat jawaban — slot tetap hangat.
      tambahJawabanLaluLokal(pengguna.id, soal.id);
    } catch (e) {
      console.warn('[belajar] simpan jawaban gagal — hasil tetap dikembalikan', e);
    }
  }
  return { benar, plSebelum, plSesudah };
}

/** Repository artikel atas DB aplikasi (dipanggil call-site, bukan impor). */
export async function buatArtikelRepository(): Promise<ArtikelRepository> {
  return new ArtikelRepository(buatExecutor(await dapatkanDb()));
}

/** Repository topik atas DB aplikasi (dipanggil call-site, bukan impor). */
export async function buatTopikRepository(): Promise<TopikRepository> {
  return new TopikRepository(buatExecutor(await dapatkanDb()));
}

/** Repository gamifikasi atas DB aplikasi (dipanggil call-site, bukan impor). */
export async function buatGamifikasiRepository(): Promise<GamifikasiRepository> {
  return new GamifikasiRepository(buatExecutor(await dapatkanDb()));
}

/** Repository progres baca atas DB aplikasi (dipanggil call-site, bukan impor). */
export async function buatProgresBacaRepository(): Promise<ProgresBacaRepository> {
  return new ProgresBacaRepository(buatExecutor(await dapatkanDb()));
}

/** Repository soal atas DB aplikasi (dipanggil call-site, bukan impor). */
export async function buatSoalRepository(): Promise<SoalRepository> {
  return new SoalRepository(buatExecutor(await dapatkanDb()));
}

/** Repository penguasaan atas DB aplikasi (dipanggil call-site, bukan impor). */
export async function buatMasteryRepository(): Promise<MasteryRepository> {
  return new MasteryRepository(buatExecutor(await dapatkanDb()));
}

/** Repository jawaban kuis atas DB aplikasi (dipanggil call-site, bukan impor). */
export async function buatKuisJawabanRepository(): Promise<KuisJawabanRepository> {
  return new KuisJawabanRepository(buatExecutor(await dapatkanDb()));
}

/** Repository skor sesi kuis atas DB aplikasi (T-514). */
export async function buatKuisSkorRepository(): Promise<KuisSkorRepository> {
  return new KuisSkorRepository(buatExecutor(await dapatkanDb()));
}

/** Repository lencana atas DB aplikasi (T-514). */
export async function buatLencanaRepository(): Promise<LencanaRepository> {
  return new LencanaRepository(buatExecutor(await dapatkanDb()));
}

// ---- Gamifikasi (T-514, PRD §11.11) ----

/** Tanggal lokal hari ini 'YYYY-MM-DD' (dipakai streak + hitungHariIni). */
export function hariIni(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Tambah XP satu kejadian (T-514). Tamu tidak memanggil ini (XP tamu
 * dihitung di memori layar via hitungXp). Mengembalikan total XP baru,
 * jumlah yang ditambah, level baru, dan apakah level naik.
 */
export async function beriXp(args: {
  pengguna: Pengguna;
  kejadian: KejadianXp;
  repoGamifikasi?: GamifikasiRepository;
}): Promise<{ xp: number; ditambah: number; level: number; naikLevel: boolean; streak: number }> {
  const { pengguna, kejadian, repoGamifikasi } = args;
  const repo = repoGamifikasi ?? (await buatGamifikasiRepository());
  const lama = await repo.muat(pengguna.id);
  const xpLama = lama?.xp ?? 0;
  const ditambah = hitungXp(kejadian);
  const xp = xpLama + ditambah;
  const levelLama = level(xpLama);
  const baris: Gamifikasi = {
    userId: pengguna.id,
    xp,
    streak: lama?.streak ?? 0,
    streakTerpanjang: lama?.streakTerpanjang ?? 0,
    hariAktifTerakhir: lama?.hariAktifTerakhir ?? null,
    pembekuanMinggu: lama?.pembekuanMinggu ?? null,
  };
  await repo.simpan(baris);
  // R3-22: tulis-terus ke cache (bukan batalkan) — hub menampilkan XP
  // terbaru tanpa muat-ulang DB.
  aturGamifikasiLokal(pengguna.id, baris);
  // R3-26: streak dikembalikan (pemanggil tidak perlu muat-ulang baris
  // yang baru saja disimpan).
  return { xp, ditambah, level: level(xp), naikLevel: level(xp) > levelLama, streak: baris.streak };
}

/**
 * Tandai hari ini aktif (T-514): perbarui streak + simpan. Aktivitas
 * pertama hari ini juga memberi bonus streak (+5 × min(streak, 5)).
 * Mengembalikan streak baru, apakah ini aktivitas pertama hari ini,
 * dan bonus XP yang sudah ditambahkan ke baris gamifikasi.
 */
export async function tandaiHariAktif(args: {
  pengguna: Pengguna;
  hari?: string;
  repoGamifikasi?: GamifikasiRepository;
}): Promise<{ streak: number; pertamaKaliHariIni: boolean; bonus: number }> {
  const { pengguna, hari = hariIni(), repoGamifikasi } = args;
  const repo = repoGamifikasi ?? (await buatGamifikasiRepository());
  const lama = await repo.muat(pengguna.id);
  const keadaan = {
    streak: lama?.streak ?? 0,
    streakTerpanjang: lama?.streakTerpanjang ?? 0,
    hariAktifTerakhir: lama?.hariAktifTerakhir ?? null,
    pembekuanMinggu: lama?.pembekuanMinggu ?? null,
  };
  const pertamaKaliHariIni = keadaan.hariAktifTerakhir !== hari;
  const baru = perbaruiStreak(keadaan, hari);
  const bonus = pertamaKaliHariIni ? hitungXp({ jenis: 'bonus_streak', streak: baru.streak }) : 0;
  const baris: Gamifikasi = {
    userId: pengguna.id,
    xp: (lama?.xp ?? 0) + bonus,
    streak: baru.streak,
    streakTerpanjang: baru.streakTerpanjang,
    hariAktifTerakhir: baru.hariAktifTerakhir,
    pembekuanMinggu: baru.pembekuanMinggu,
  };
  await repo.simpan(baris);
  // R3-22: tulis-terus ke cache (bukan batalkan) — streak/XP terbaru
  // langsung ada di cache hub.
  aturGamifikasiLokal(pengguna.id, baris);
  return { streak: baru.streak, pertamaKaliHariIni, bonus };
}

/** Rakit keadaan lencana dari repository, lalu cek + simpan yang baru diraih. */
export async function periksaLencana(args: {
  pengguna: Pengguna;
  topikIds: string[];
  repoMastery?: MasteryRepository;
  repoGamifikasi?: GamifikasiRepository;
  repoProgres?: ProgresBacaRepository;
  repoJawaban?: KuisJawabanRepository;
  repoSkor?: KuisSkorRepository;
  repoLencana?: LencanaRepository;
}): Promise<string[]> {
  const { pengguna, topikIds } = args;
  const repoM = args.repoMastery ?? (await buatMasteryRepository());
  const repoG = args.repoGamifikasi ?? (await buatGamifikasiRepository());
  const repoP = args.repoProgres ?? (await buatProgresBacaRepository());
  const repoJ = args.repoJawaban ?? (await buatKuisJawabanRepository());
  const repoS = args.repoSkor ?? (await buatKuisSkorRepository());
  const repoL = args.repoLencana ?? (await buatLencanaRepository());
  const [mastery, gamifikasi, artikelSelesai, skor, ekgBenar, kasusBenar, bayes] =
    await Promise.all([
      repoM.daftar(pengguna.id),
      repoG.muat(pengguna.id),
      repoP.hitungSelesai(pengguna.id),
      repoS.daftar(pengguna.id),
      repoJ.hitungBenarPerTipe(pengguna.id, 'ekg'),
      repoJ.hitungBenarPerTipe(pengguna.id, 'kasus'),
      repoP.muat(pengguna.id, 'art-bayes'),
    ]);
  const penguasaan: Record<string, number> = {};
  for (const m of mastery) penguasaan[m.topikId] = m.pl;
  const keadaan: KeadaanLencana = {
    artikelSelesai,
    streak: gamifikasi?.streak ?? 0,
    sesiKuis: skor.length,
    skorSempurna: skor.some((s) => s.benar === 10 && s.jumlah === 10),
    penguasaan,
    ekgBenar,
    kasusBenar,
    artikelBayesSelesai: bayes?.selesai === 1,
    topikIds,
  };
  const sudah = new Set(await repoL.daftar(pengguna.id));
  const baru = cekLencana(keadaan).filter((id) => !sudah.has(id));
  for (const id of baru) await repoL.simpan(pengguna.id, id);
  // R3-25: hanya slot lencana yang berubah — slot lain tetap hangat
  // (dulu batalkan seluruh entri ⇒ muat lencana berikut jatuh ke DB).
  if (baru.length > 0) batalkanLencanaLokal(pengguna.id);
  return baru;
}

/** Simpan skor satu sesi kuis (T-514; tamu tidak memanggil ini). */
export async function simpanSkorSesi(args: {
  pengguna: Pengguna;
  benar: number;
  jumlah: number;
  repoSkor?: KuisSkorRepository;
}): Promise<void> {
  const repo = args.repoSkor ?? (await buatKuisSkorRepository());
  await repo.simpan({
    id: keHex(acakByte(12)),
    userId: args.pengguna.id,
    benar: args.benar,
    jumlah: args.jumlah,
  });
}

/**
 * Tandai artikel selesai + baca-balik (E2E-2): tulis baris progres
 * (selesai=1) lalu baca kembali untuk memastikan benar tersimpan.
 * Dipisah dari hadiah supaya pemanggil bisa menyimpan DULU lewat jalur
 * minimal — di HP Alvin, muat topik saja timeout sehingga
 * `selesaikanArtikel` tidak pernah jalan dan progres tidak tersimpan.
 */
export async function tandaiArtikelSelesai(args: {
  pengguna: Pengguna;
  artikelId: string;
  repoProgres?: ProgresBacaRepository;
}): Promise<{ sudahSelesaiSebelumnya: boolean; tersimpan: boolean }> {
  const repoP = args.repoProgres ?? (await buatProgresBacaRepository());
  const lama = await repoP.muat(args.pengguna.id, args.artikelId);
  const sudah = lama?.selesai === 1;
  await repoP.simpan(args.pengguna.id, args.artikelId, 100, 1);
  // R3-25: hanya slot progres yang berubah.
  batalkanProgresLokal(args.pengguna.id);
  const baca = await repoP.muat(args.pengguna.id, args.artikelId);
  return { sudahSelesaiSebelumnya: sudah, tersimpan: baca?.selesai === 1 };
}

/**
 * Tandai selesai dengan coba-ulang (R3-18, menggantikan R3-14): di HP
 * Alvin satu percobaan R3-14 (4 putaran DB — muat + SELECT pengguna +
 * UPSERT + baca-balik — dalam satu anggaran 30 dtk) timeout 3× untuk
 * 1 ketuk, lalu putaran mati saat app ditutup (log restart40 sesi
 * 18:1x: 3× `[pembaca] simpan tandai-selesai gagal [Error:
 * batas-waktu]`, tanpa baris akhir). Satu percobaan kini = SATU
 * pernyataan (`repo.tandaiSelesai`, tanpa pastikanPenggunaAda dan
 * tanpa baca-balik) — pengguna login pasti ada di tabel users, dan
 * UPSERT monotonik (DEC-89) berarti tanpa throw = tersimpan. `sudah
 * selesai sebelumnya` dibaca dari cache lokal (sinkron, tanpa DB).
 * Sesudah berhasil, cache lokal ditulis selesai=1 (R3-18) supaya
 * buka-ulang di sesi yang sama membaca lencana. Coba lagi di latar
 * (maks 5×, jeda 5 dtk); pemanggil TIDAK boleh membungkus fungsi ini
 * dalam satu denganBatasWaktu.
 */
export async function tandaiArtikelSelesaiDenganCobaUlang(args: {
  pengguna: Pengguna;
  artikelId: string;
  repoProgres?: ProgresBacaRepository;
  maksPercobaan?: number;
  jedaMs?: number;
}): Promise<{
  sudahSelesaiSebelumnya: boolean;
  tersimpan: boolean;
  percobaan: number;
}> {
  const maks = args.maksPercobaan ?? 5;
  const jeda = args.jedaMs ?? 5000;
  const sudahSebelumnya =
    bacaProgresLokal(args.pengguna.id, args.artikelId)?.selesai === 1;
  const repoP = args.repoProgres ?? (await buatProgresBacaRepository());
  for (let percobaan = 1; percobaan <= maks; percobaan++) {
    try {
      await denganBatasWaktu(
        repoP.tandaiSelesai(args.pengguna.id, args.artikelId),
        BATAS_MUAT_MS,
      );
      // Tulis lokal dulu — cache jadi selesai=1 seketika.
      tandaiProgresLokal(args.pengguna.id, args.artikelId);
      if (percobaan > 1) {
        console.warn('[pembaca] tandai-selesai tersimpan sesudah coba-ulang');
      }
      return { sudahSelesaiSebelumnya: sudahSebelumnya, tersimpan: true, percobaan };
    } catch (e) {
      console.warn('[pembaca] simpan tandai-selesai gagal', e);
    }
    if (percobaan < maks) {
      await new Promise<void>((lanjut) => setTimeout(lanjut, jeda));
    }
  }
  return { sudahSelesaiSebelumnya: sudahSebelumnya, tersimpan: false, percobaan: maks };
}

/**
 * Hadiah sesudah artikel ditandai selesai (E2E-2): +20 XP bila syarat
 * terpenuhi, hari aktif + bonus streak, cek lencana. Boleh gagal tanpa
 * membatalkan simpan — pemanggil menangkapnya sebagai best-effort.
 */
export async function beriHadiahArtikelSelesai(args: {
  pengguna: Pengguna;
  progres: number;
  waktuBacaMs: number;
  menitBaca: number | null;
  topikIds: string[];
  repoGamifikasi?: GamifikasiRepository;
  repoMastery?: MasteryRepository;
  repoProgres: ProgresBacaRepository;
  repoJawaban?: KuisJawabanRepository;
  repoSkor?: KuisSkorRepository;
  repoLencana?: LencanaRepository;
}): Promise<{ xp: number; lencanaBaru: string[] }> {
  const { pengguna, progres, waktuBacaMs, menitBaca, topikIds } = args;
  const syaratXp = progres >= 90 && waktuBacaMs >= 0.5 * (menitBaca ?? 0) * 60000;
  let xp = 0;
  if (syaratXp) {
    const hasil = await beriXp({
      pengguna,
      kejadian: { jenis: 'artikel_selesai' },
      repoGamifikasi: args.repoGamifikasi,
    });
    xp += hasil.ditambah;
  }
  const aktif = await tandaiHariAktif({
    pengguna,
    repoGamifikasi: args.repoGamifikasi,
  });
  xp += aktif.bonus;
  const lencanaBaru = await periksaLencana({
    pengguna,
    topikIds,
    repoMastery: args.repoMastery,
    repoGamifikasi: args.repoGamifikasi,
    repoProgres: args.repoProgres,
    repoJawaban: args.repoJawaban,
    repoSkor: args.repoSkor,
    repoLencana: args.repoLencana,
  });
  return { xp, lencanaBaru };
}

/**
 * Selesaikan artikel (T-514): tandai selesai (sekali), lalu bila ini
 * pertama kali selesai + syarat XP terpenuhi (gulir ≥ 90% dan waktu
 * baca ≥ 50% perkiraan) ⇒ +20 XP; hari aktif + bonus streak; cek
 * lencana. Hari aktif dan lencana tetap jalan walau syarat XP tidak
 * terpenuhi (artikelnya memang selesai dibaca).
 */
export async function selesaikanArtikel(args: {
  pengguna: Pengguna;
  artikelId: string;
  progres: number;
  waktuBacaMs: number;
  menitBaca: number | null;
  topikIds: string[];
  repoProgres?: ProgresBacaRepository;
  repoGamifikasi?: GamifikasiRepository;
  repoMastery?: MasteryRepository;
  repoJawaban?: KuisJawabanRepository;
  repoSkor?: KuisSkorRepository;
  repoLencana?: LencanaRepository;
}): Promise<{ xp: number; lencanaBaru: string[]; sudahSelesaiSebelumnya: boolean }> {
  const { pengguna, artikelId, progres, waktuBacaMs, menitBaca, topikIds } = args;
  const repoP = args.repoProgres ?? (await buatProgresBacaRepository());
  const tandai = await tandaiArtikelSelesai({ pengguna, artikelId, repoProgres: repoP });
  if (tandai.sudahSelesaiSebelumnya) return { xp: 0, lencanaBaru: [], sudahSelesaiSebelumnya: true };
  const hadiah = await beriHadiahArtikelSelesai({
    pengguna,
    progres,
    waktuBacaMs,
    menitBaca,
    topikIds,
    repoGamifikasi: args.repoGamifikasi,
    repoMastery: args.repoMastery,
    repoProgres: repoP,
    repoJawaban: args.repoJawaban,
    repoSkor: args.repoSkor,
    repoLencana: args.repoLencana,
  });
  return { xp: hadiah.xp, lencanaBaru: hadiah.lencanaBaru, sudahSelesaiSebelumnya: false };
}

/**
 * XP optimis (R3-24): delta XP untuk satu jawaban, dihitung SINKRON
 * dari aturan yang sama dengan beriXp (benar pertama +10 / ulang +4 /
 * salah +2) — tapi `pernahBenar` dibaca dari riwayat yang DIKETAHUI
 * (state layar / cache), bukan dari DB. Dipakai `cek()` supaya XP
 * langsung nambah di state begitu dijawab, tanpa menunggu kaskade
 * simpan yang antre di belakang. `riwayat: null` = riwayat belum
 * dimuat (tidak diketahui) ⇒ null — pemanggil melewati bump, lebih
 * aman daripada menebak +10 yang bisa terkoreksi turun.
 */
export function xpOptimisUntukJawaban(args: {
  soal: Soal;
  jawaban: JawabanSoal;
  riwayat: { soalId: string }[] | null;
}): number | null {
  const { soal, jawaban, riwayat } = args;
  if (riwayat === null) return null;
  const benar = benarUntuk(soal, jawaban);
  const kejadian: KejadianXp = benar
    ? riwayat.some((j) => j.soalId === soal.id)
      ? { jenis: 'jawaban_benar_ulang' }
      : { jenis: 'jawaban_benar_pertama' }
    : { jenis: 'jawaban_salah' };
  return hitungXp(kejadian);
}

/**
 * Proses satu jawaban kuis lengkap (T-514): jawabSoal + XP (+10 benar
 * pertama kali / +4 ulang / +2 salah; tamu dihitung di memori) +
 * hari aktif bila hari ini sudah ≥ 5 soal dijawab + cek lencana.
 * `sudahDijawab` = id soal sesi ini (dipakai tamu; User+ memakai DB).
 * R3-20: SEMUA panggilan antre SATU jalur (antreanKuis) — di HP Alvin
 * (log restart42 sesi 18:49) 10 jawaban kuis ⇒ 10 rantai simpan latar
 * jalan BERSAMAAN (≈12 putaran DB tiap rantai) di SATU koneksi
 * expo-sqlite; tiap putaran beranggaran 30 dtk tapi denganBatasWaktu
 * TIDAK membatalkan kueri yang sudah antre — yang timeout tetap jalan
 * dan antrean tidak pernah kosong ⇒ SEMUA tulis + semua muat
 * (gamifikasi/progres/riwayat) timeout ⇒ hub tampil 0 XP. Satu jalur
 * membatasi tumpukan jadi satu rantai: tiap putaran jalan saat antrean
 * kosong/dangkal, jadi cepat; rantai berikut mulai sesudah sebelumnya
 * selesai. UI tetap fire-and-forget — antrean tidak menahan umpan
 * balik (R3-9).
 */
export async function prosesJawabanKuis(args: {
  pengguna: Pengguna | null;
  soal: Soal;
  jawaban: JawabanSoal;
  mode: string;
  hari?: string;
  sudahDijawab?: string[];
  repoMastery?: MasteryRepository;
  repoJawaban?: KuisJawabanRepository;
  repoGamifikasi?: GamifikasiRepository;
  repoProgres?: ProgresBacaRepository;
  repoSkor?: KuisSkorRepository;
  repoLencana?: LencanaRepository;
  topikIds?: string[];
}): Promise<{ hasil: HasilJawab; xp: number; lencanaBaru: string[]; streak: number }> {
  return antrekanSimpanKuis(() => prosesJawabanKuisDalam(args));
}

/**
 * Antrean simpan kuis (R3-20): satu jalur, tidak pernah rusak —
 * rantai yang gagal/timeout tetap resolve sehingga rantai berikut
 * jalan; pemanggil tetap dapat hasil/throw-nya sendiri.
 */
let antreanKuis: Promise<unknown> = Promise.resolve();

function antrekanSimpanKuis<T>(kerja: () => Promise<T>): Promise<T> {
  const jalan = antreanKuis.then(kerja, kerja);
  antreanKuis = jalan.then(
    () => undefined,
    () => undefined,
  );
  return jalan;
}

/**
 * Tunggu antrean simpan kuis kosong (R3-26): efek akhir sesi menunggu
 * ini sebelum periksaLencana, supaya pemeriksaan melihat SEMUA simpan
 * sesi (bukan keadaan DB yang masih ketinggalan kaskade terakhir).
 */
export function tungguAntreanKuis(): Promise<void> {
  return antreanKuis.then(
    () => undefined,
    () => undefined,
  );
}

async function prosesJawabanKuisDalam(args: {
  pengguna: Pengguna | null;
  soal: Soal;
  jawaban: JawabanSoal;
  mode: string;
  hari?: string;
  sudahDijawab?: string[];
  repoMastery?: MasteryRepository;
  repoJawaban?: KuisJawabanRepository;
  repoGamifikasi?: GamifikasiRepository;
  repoProgres?: ProgresBacaRepository;
  repoSkor?: KuisSkorRepository;
  repoLencana?: LencanaRepository;
  topikIds?: string[];
}): Promise<{ hasil: HasilJawab; xp: number; lencanaBaru: string[]; streak: number }> {
  const { pengguna, soal, jawaban, mode } = args;
  // Tamu tidak menyentuh DB: repo jawaban hanya dibuat bila ada pengguna.
  const repoJ = args.repoJawaban ?? undefined;
  // B17: pernahBenar best-effort — gagal/timeout ⇒ anggap belum pernah benar.
  let pernahBenarSebelumnya = false;
  if (pengguna) {
    try {
      const repo =
        repoJ ??
        (await denganBatasWaktu(buatKuisJawabanRepository(), BATAS_MUAT_MS));
      pernahBenarSebelumnya = await denganBatasWaktu(
        repo.pernahBenar(pengguna.id, soal.id),
        BATAS_MUAT_MS,
      );
    } catch (e) {
      console.warn('[belajar] pernahBenar gagal — anggap belum pernah benar', e);
      pernahBenarSebelumnya = false;
    }
  } else {
    pernahBenarSebelumnya = (args.sudahDijawab ?? []).includes(soal.id);
  }
  const hasil = await jawabSoal({
    pengguna,
    soal,
    jawaban,
    mode,
    repoMastery: args.repoMastery,
    repoJawaban: repoJ,
  });
  const kejadian: KejadianXp = hasil.benar
    ? pernahBenarSebelumnya
      ? { jenis: 'jawaban_benar_ulang' }
      : { jenis: 'jawaban_benar_pertama' }
    : { jenis: 'jawaban_salah' };
  if (!pengguna) {
    return { hasil, xp: hitungXp(kejadian), lencanaBaru: [], streak: 0 };
  }
  // B17: blok XP/streak/lencana best-effort — tidak pernah throw karena DB.
  try {
    const repoG =
      args.repoGamifikasi ??
      (await denganBatasWaktu(buatGamifikasiRepository(), BATAS_MUAT_MS));
    const tambah = await denganBatasWaktu(
      beriXp({
        pengguna,
        kejadian,
        repoGamifikasi: repoG,
      }),
      BATAS_MUAT_MS,
    );
    let xp = tambah.ditambah;
    // R3-26: streak dari beriXp (hapus muat-ulang — barisnya baru disimpan).
    let streak = tambah.streak;
    const hari = args.hari ?? hariIni();
    const repoJawaban =
      repoJ ??
      (await denganBatasWaktu(buatKuisJawabanRepository(), BATAS_MUAT_MS));
    if (
      (await denganBatasWaktu(
        repoJawaban.hitungHariIni(pengguna.id, hari),
        BATAS_MUAT_MS,
      )) >= 5
    ) {
      const aktif = await denganBatasWaktu(
        tandaiHariAktif({
          pengguna,
          hari,
          repoGamifikasi: repoG,
        }),
        BATAS_MUAT_MS,
      );
      xp += aktif.bonus;
      streak = aktif.streak;
    }
    // R3-26: periksaLencana KELUAR dari kaskade per jawaban (7+ putaran
    // tiap jawaban — separuh kaskade) — efek akhir sesi sudah
    // memeriksanya sekali per sesi (sesudah menunggu antrean kosong).
    return { hasil, xp, lencanaBaru: [], streak };
  } catch (e) {
    console.warn(
      '[belajar] XP/lencana gagal disimpan — hasil tetap dikembalikan',
      e,
    );
    return { hasil, xp: 0, lencanaBaru: [], streak: 0 };
  }
}
