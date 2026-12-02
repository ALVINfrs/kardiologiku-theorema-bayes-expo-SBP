// Gamifikasi lembut (T-514, PRD §11.11 + Lampiran F.4, DESIGN §19).
// Modul murni: tanpa react/react-native/expo-*, tanggal sebagai
// string 'YYYY-MM-DD' lokal. Tanpa leaderboard/nyawa/notifikasi dorong.

/** Kejadian yang memberi XP (PRD §11.11). */
export type KejadianXp =
  | { jenis: 'artikel_selesai' }
  | { jenis: 'jawaban_benar_pertama' }
  | { jenis: 'jawaban_benar_ulang' }
  | { jenis: 'jawaban_salah' }
  | { jenis: 'ujian_selesai' }
  | { jenis: 'harian_selesai' }
  | { jenis: 'bonus_streak'; streak: number };

export function hitungXp(kejadian: KejadianXp): number {
  switch (kejadian.jenis) {
    case 'artikel_selesai':
      return 20;
    case 'jawaban_benar_pertama':
      return 10;
    case 'jawaban_benar_ulang':
      return 4;
    case 'jawaban_salah':
      return 2;
    case 'ujian_selesai':
    case 'harian_selesai':
      return 15;
    case 'bonus_streak':
      return 5 * Math.min(kejadian.streak, 5);
  }
}

/** level(xp) = floor(sqrt(xp / 50)) + 1 (L2 = 50, L3 = 200, L4 = 450, L5 = 800). */
export function level(xp: number): number {
  return Math.floor(Math.sqrt(Math.max(0, xp) / 50)) + 1;
}

/** XP minimum untuk mencapai level itu (kebalikan level). */
export function xpUntukLevel(lvl: number): number {
  if (lvl <= 1) return 0;
  return 50 * (lvl - 1) * (lvl - 1);
}

export interface KeadaanStreak {
  streak: number;
  streakTerpanjang: number;
  hariAktifTerakhir: string | null;
  pembekuanMinggu: string | null;
}

/** Selisih hari (b − a) antara dua tanggal 'YYYY-MM-DD'. */
export function selisihHari(a: string, b: string): number {
  const tA = Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10));
  const tB = Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10));
  return Math.round((tB - tA) / 86400000);
}

/** Kunci pekan ISO 'YYYY-Www' (tahun ISO: pekan berisi Kamis pertama). */
export function mingguIso(hari: string): string {
  const d = new Date(`${hari}T12:00:00Z`);
  const hariKe = (d.getUTCDay() + 6) % 7; // Senin = 0
  d.setUTCDate(d.getUTCDate() - hariKe + 3); // Kamis pekan ini
  const tahunIso = d.getUTCFullYear();
  const kamisPertama = new Date(Date.UTC(tahunIso, 0, 4));
  const hariKePertama = (kamisPertama.getUTCDay() + 6) % 7;
  kamisPertama.setUTCDate(kamisPertama.getUTCDate() - hariKePertama + 3);
  const minggu = 1 + Math.round((d.getTime() - kamisPertama.getTime()) / (7 * 86400000));
  return `${tahunIso}-W${String(minggu).padStart(2, '0')}`;
}

/**
 * Streak harian (PRD §11.11): hari yang sama tidak berubah; hari
 * berikut +1; lewat > 1 hari ⇒ reset ke 1, kecuali pembekuan otomatis
 * 1× per pekan ISO memaafkan tepat satu hari kosong (gap 2 hari).
 */
export function perbaruiStreak(keadaan: KeadaanStreak, hari: string): KeadaanStreak {
  const { streak, streakTerpanjang, hariAktifTerakhir, pembekuanMinggu } = keadaan;
  if (hariAktifTerakhir === null) {
    return { streak: 1, streakTerpanjang: Math.max(1, streakTerpanjang), hariAktifTerakhir: hari, pembekuanMinggu };
  }
  const gap = selisihHari(hariAktifTerakhir, hari);
  if (gap <= 0) return keadaan;
  if (gap === 1) {
    const baru = streak + 1;
    return {
      streak: baru,
      streakTerpanjang: Math.max(streakTerpanjang, baru),
      hariAktifTerakhir: hari,
      pembekuanMinggu,
    };
  }
  const minggu = mingguIso(hari);
  if (gap === 2 && pembekuanMinggu !== minggu) {
    const baru = streak + 1;
    return {
      streak: baru,
      streakTerpanjang: Math.max(streakTerpanjang, baru),
      hariAktifTerakhir: hari,
      pembekuanMinggu: minggu,
    };
  }
  return { streak: 1, streakTerpanjang, hariAktifTerakhir: hari, pembekuanMinggu };
}

/** Definisi lencana (PRD Lampiran F.4). penguasa_<topik> dinamis. */
export interface LencanaDef {
  id: string;
  nama: string;
  syarat: string;
}

export const LENCANA: LencanaDef[] = [
  { id: 'pembaca_pertama', nama: 'Pembaca Pertama', syarat: 'Selesai 1 artikel' },
  { id: 'kutu_buku', nama: 'Kutu Buku', syarat: 'Selesai 10 artikel' },
  { id: 'detak_7', nama: 'Detak 7 Hari', syarat: 'Rangkaian 7 hari' },
  { id: 'detak_30', nama: 'Detak 30 Hari', syarat: 'Rangkaian 30 hari' },
  { id: 'kuis_perdana', nama: 'Kuis Perdana', syarat: 'Selesai 1 sesi kuis' },
  { id: 'skor_sempurna', nama: 'Skor Sempurna', syarat: '10/10 dalam satu sesi' },
  { id: 'ahli_ekg', nama: 'Ahli EKG', syarat: '20 soal EKG benar' },
  { id: 'detektif_pasien', nama: 'Detektif Pasien', syarat: '10 kasus virtual benar' },
  { id: 'bayes_sejati', nama: 'Bayes Sejati', syarat: 'Selesai artikel Bayes dan kuasai topik Bayes' },
  { id: 'peta_lengkap', nama: 'Peta Lengkap', syarat: 'Kuasai semua 14 topik' },
  { id: 'siaga_darurat', nama: 'Siaga Darurat', syarat: 'Kuasai topik Tanda Bahaya' },
];

/** Nama tampil lencana; penguasa_<topik> butuh peta nama topik. */
export function namaLencana(id: string, namaTopik: Record<string, string> = {}): string {
  const statis = LENCANA.find((l) => l.id === id);
  if (statis) return statis.nama;
  if (id.startsWith('penguasa_')) {
    const topikId = id.slice('penguasa_'.length);
    return `Penguasa ${namaTopik[topikId] ?? topikId}`;
  }
  return id;
}

export interface KeadaanLencana {
  artikelSelesai: number;
  streak: number;
  sesiKuis: number;
  skorSempurna: boolean;
  penguasaan: Record<string, number>;
  ekgBenar: number;
  kasusBenar: number;
  artikelBayesSelesai: boolean;
  topikIds: string[];
}

/** Ambang penguasaan untuk lencana (PRD §11.8: Dikuasai ≥ 0,85). */
export const PL_LENCANA = 0.85;

/** Semua lencana yang syaratnya terpenuhi (tanpa filter sudah dimiliki). */
export function cekLencana(k: KeadaanLencana): string[] {
  const hasil: string[] = [];
  if (k.artikelSelesai >= 1) hasil.push('pembaca_pertama');
  if (k.artikelSelesai >= 10) hasil.push('kutu_buku');
  if (k.streak >= 7) hasil.push('detak_7');
  if (k.streak >= 30) hasil.push('detak_30');
  if (k.sesiKuis >= 1) hasil.push('kuis_perdana');
  if (k.skorSempurna) hasil.push('skor_sempurna');
  for (const topikId of Object.keys(k.penguasaan)) {
    if ((k.penguasaan[topikId] ?? 0) >= PL_LENCANA) hasil.push(`penguasa_${topikId}`);
  }
  if (k.ekgBenar >= 20) hasil.push('ahli_ekg');
  if (k.kasusBenar >= 10) hasil.push('detektif_pasien');
  if (k.artikelBayesSelesai && (k.penguasaan.bayes ?? 0) >= PL_LENCANA) hasil.push('bayes_sejati');
  if (
    k.topikIds.length > 0 &&
    k.topikIds.every((t) => (k.penguasaan[t] ?? 0) >= PL_LENCANA)
  ) {
    hasil.push('peta_lengkap');
  }
  if ((k.penguasaan.tanda_bahaya ?? 0) >= PL_LENCANA) hasil.push('siaga_darurat');
  return hasil;
}
