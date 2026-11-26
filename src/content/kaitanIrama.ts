// Hubungan bagian jantung dengan irama yang sedang disimulasikan (T-425) —
// seksi ketiga kartu detail bagian ("Hubungannya dengan {nama irama}").
//
// Sumber — HANYA ini (restatement, tanpa klaim/angka klinis baru, tanpa nama
// obat): seed deskripsi/saran/keparahan (docs/kb-seed.v0.1.json, estimasi)
// + PRD §12.2 (graf konduksi), §12.3 (spec IRAMA), §12.5 (mode khusus)
// + src/content/mekanismeIrama.ts (jalur/ekg/angka per irama)
// + src/content/infoBagian.ts (desk/peran tiap bagian). Angka di bawah =
// nilai spec §12.3 yang sama dengan mekanismeIrama.
//
// Aturan: pasangan bagian↔irama yang TERLIBAT LANGSUNG ditulis eksplisit di
// KAITAN_IRAMA; sisanya memakai fallback per kelompok ("bukan sumber
// gangguannya — sumbernya di {tempat}") + kalimat kelompok yang selalu
// benar. Tiga bagian hanya "ada" pada iramanya sendiri (Kent, fokus
// ektopik, sirkuit flutter) memakai fallback khusus. Irama normal
// diperlakukan khusus: tidak ada gangguan.
import { INFO_BAGIAN, type KelompokBagian } from './infoBagian';

// Tempat sumber gangguan tiap irama (dari mekanismeIrama.ts §12.5).
// 'normal' tidak ada di sini — ditangani khusus di kaitanIrama.
export const SUMBER_IRAMA: Record<string, string> = {
  sinus_takikardia: 'nodus SA',
  sinus_bradikardia: 'nodus SA',
  fibrilasi_atrium: 'atrium',
  atrial_flutter: 'sirkuit di atrium kanan',
  svt: 'loop re-entri antara nodus AV dan jalur Kent',
  pvc: 'fokus ektopik di ventrikel kiri',
  vt: 'fokus ektopik di ventrikel',
  wpw: 'jalur Kent',
  long_qt: 'pemulihan listrik ventrikel yang memanjang',
  brugada: 'kanal natrium di ventrikel',
  blok_av: 'nodus AV',
};

// Kalimat kedua fallback — selalu benar untuk kelompoknya.
const KALIMAT_KELOMPOK: Record<KelompokBagian, string> = {
  serambi: 'Serambi ini tetap menampung darah dan meneruskannya ke bilik.',
  bilik: 'Bilik ini tetap memompa darah keluar.',
  katup: 'Katup ini tetap membuka dan menutup sebagai pintu satu arah.',
  pembuluh: 'Pembuluh ini tetap mengalirkan darah.',
  simpul: 'Bagian ini tetap menjadi bagian dari sistem konduksi jantung.',
  jalur: 'Jalur ini tetap menjadi bagian dari sistem konduksi jantung.',
  otot: 'Bagian ini tetap menjalankan tugasnya menahan katup.',
  dinding: 'Dinding ini tetap menjadi bagian dari ruang jantung.',
  lain: 'Lapisan ini tetap membungkus permukaan jantung.',
};

// Fallback khusus: bagian yang hanya "ada" pada iramanya sendiri.
const JATUH_KHUSUS: Record<string, (namaIrama: string) => string> = {
  kent: (namaIrama) =>
    `Pada irama ${namaIrama}, jalur Kent tidak berperan — jalur tambahan ini hanya ada pada sindrom WPW; tanpa WPW, jantung tidak memilikinya.`,
  fokus_ektopik: (namaIrama) =>
    `Pada irama ${namaIrama}, tidak ada fokus ektopik yang menembak — detak ventrikel berasal dari jalur konduksi normal.`,
  sirkuit_flutter: (namaIrama) =>
    `Pada irama ${namaIrama}, tidak ada sirkuit yang berputar — irama ini tidak memakai makro-reentri.`,
};

// Cabang kanan, cabang kiri, dan entri gabungan cabang_berkas berbagi teks
// yang sama (T-425).
const KAITAN_CABANG: Record<string, string> = {
  normal:
    'Cabang berkas membawa impuls cepat ke kedua bilik sehingga ventrikel teraktivasi serentak — hasilnya QRS sempit 90 ms.',
  svt: 'Impuls loop turun lewat cabang berkas menuju ventrikel, lalu naik kembali lewat jalur Kent.',
  wpw: 'Sebagian ventrikel teraktivasi lewat cabang berkas seperti biasa, sebagian lagi lebih awal lewat jalur Kent — gabungan inilah yang melebarkan QRS jadi 130 ms.',
  vt: 'Pada VT, ventrikel tidak diaktifkan lewat cabang berkas — impuls menyebar dari satu fokus ventrikel — karena itu QRS melebar jadi 160 ms.',
  pvc: 'Detak prematur PVC tidak lewat cabang berkas — ia lahir langsung dari otot ventrikel — karena itu QRS-nya lebar 140 ms.',
};

export const KAITAN_IRAMA: Record<string, Partial<Record<string, string>>> = {
  nodus_sa: {
    normal:
      'Pada irama ini, nodus SA adalah sumbernya: ia menembak 75 kali per menit dan menentukan irama sinus normal.',
    sinus_takikardia:
      'Nodus SA tetap sumbernya — hanya menembak lebih cepat, 130 kali per menit, seperti saat olahraga, demam, atau cemas.',
    sinus_bradikardia:
      'Nodus SA tetap sumbernya — hanya menembak lebih lambat, 48 kali per menit, seperti pada atlet atau saat tidur.',
    long_qt:
      'Aktivasi jantungnya tetap berawal dari nodus SA seperti biasa; yang memanjang hanya fase pemulihan listrik ventrikel.',
    brugada:
      'Denyutnya tetap teratur dari nodus SA; kelainannya ada di kanal natrium ventrikel, bukan di alat pacu ini.',
  },
  nodus_av: {
    normal:
      'Nodus AV menahan impuls 80–120 ms — tahanan inilah yang membuat interval PR 160 ms dan memberi waktu atrium selesai memompa.',
    sinus_takikardia:
      'Jalurnya sama seperti normal — impuls tetap lewat nodus AV — hanya detaknya lebih cepat.',
    sinus_bradikardia:
      'Jalurnya sama seperti normal — impuls tetap lewat nodus AV — hanya detaknya lebih lambat.',
    fibrilasi_atrium:
      'Nodus AV menjadi penjaga di irama ini: ia meneruskan impuls dari atrium yang kacau ke ventrikel secara tidak beraturan — karena itu jarak antar-QRS menjadi kacau.',
    atrial_flutter:
      'Nodus AV hanya meneruskan sebagian impuls dari sirkuit flutter — rasio 2:1 — sehingga ventrikel berdenyut 150 kali per menit, separuh dari putaran atrium 300 kali per menit.',
    svt: 'Nodus AV adalah salah satu lengan loop-nya: impuls turun lewat nodus AV lalu naik kembali lewat jalur Kent, berputar terus sekitar 330 ms sekali.',
    wpw: 'Pada irama ini impuls lewat dua jalan: nodus AV menahan seperti biasa, tetapi jalur Kent sudah sampai duluan — karena itu PR memendek jadi 100 ms.',
    pvc: 'Detak prematur PVC tidak lewat nodus AV sama sekali — ia lahir langsung dari ventrikel — sedangkan detak normal di sekitarnya tetap lewat sini.',
    vt: 'Pada VT, ventrikel berdenyut sendiri tanpa menunggu impuls dari nodus AV — nodus AV tidak lagi mengendalikan detak.',
    long_qt:
      'Aktivasi lewat nodus AV tetap normal; yang memanjang hanya pemulihan listrik ventrikel.',
    brugada:
      'Denyutnya tetap teratur lewat nodus AV; kelainannya ada di kanal natrium ventrikel.',
    blok_av:
      'Di sinilah letak gangguannya: nodus AV menghambat impuls — setiap impuls kedua berhenti di sini dan tidak diteruskan, sehingga ventrikel hanya berdenyut 45 kali per menit dari atrium yang 90.',
  },
  his: {
    normal:
      'Impuls yang ditahan nodus AV masuk ke berkas His — satu-satunya jembatan listrik menuju bilik — lalu ke cabang berkas.',
    svt: 'Berkas His adalah bagian dari loop-nya: impuls turun lewat sini menuju ventrikel, lalu naik kembali lewat jalur Kent.',
    wpw: 'Impuls juga lewat berkas His seperti biasa, tetapi jalur Kent sudah sampai duluan ke ventrikel — karena itu sebagian ventrikel terangsang lebih awal.',
    blok_av:
      'Bloknya terjadi di nodus AV, tepat sebelum berkas His — impuls yang berhasil lolos tetap lewat sini menuju bilik.',
  },
  cabang_kanan: KAITAN_CABANG,
  cabang_kiri: KAITAN_CABANG,
  cabang_berkas: KAITAN_CABANG,
  purkinje: {
    normal:
      'Serabut Purkinje menyebarkan impuls ke seluruh dinding bilik hampir serentak — tahap akhir yang membuat kontraksi ventrikel sinkron dan QRS sempit.',
    svt: 'Impuls loop turun sampai ke serabut Purkinje lalu naik kembali lewat jalur Kent.',
    wpw: 'Sebagian ventrikel teraktivasi lewat Purkinje seperti biasa, sebagian lagi lebih awal lewat Kent.',
    vt: 'Pada VT, aktivasi tidak lewat Purkinje — impuls menyebar lambat dari satu fokus — karena itu QRS melebar.',
    pvc: 'Detak prematur PVC tidak lewat Purkinje — karena itu QRS-nya lebar.',
  },
  jalur_internodal: {
    normal:
      'Impuls dari nodus SA berjalan lewat jalur ini menuju nodus AV — bagian dari perjalanan yang menghasilkan gelombang P.',
    fibrilasi_atrium:
      'Pada FA, atrium tidak lagi mengirim impuls teratur lewat jalur ini — aktivitasnya kacau oleh banyak wavelet.',
    atrial_flutter:
      'Pada flutter, atrium dikuasai sirkuit yang berputar — bukan lagi impuls teratur dari nodus SA lewat jalur ini.',
  },
  bachmann: {
    normal:
      'Berkas ini membawa impuls ke atrium kiri sehingga kedua serambi berkontraksi hampir bersamaan — gelombang P yang utuh adalah hasil keduanya.',
    fibrilasi_atrium:
      'Pada FA, tidak ada lagi aktivasi serambi yang teratur untuk disinkronkan — atrium bergetar oleh banyak wavelet.',
    atrial_flutter:
      'Pada flutter, atrium kiri ikut dikuasai putaran sirkuit, bukan lagi aktivasi teratur dari berkas ini.',
  },
  kent: {
    wpw: 'Di sinilah letak gangguannya: jalur tambahan ini membawa impuls dari serambi langsung ke bilik tanpa tahanan — ventrikel terangsang lebih awal, PR memendek jadi 100 ms, dan muncul gelombang delta.',
    svt: 'Jalur ini adalah lengan naik loop-nya: impuls turun lewat nodus AV lalu naik kembali lewat Kent ke serambi — berputar terus sekitar 330 ms sekali.',
  },
  fokus_ektopik: {
    pvc: 'Di sinilah sumbernya: satu tembakan dari titik ini menghasilkan detak prematur — QRS lebar 140 ms tanpa gelombang P sebelumnya, lalu jeda.',
    vt: 'Di sinilah sumbernya: titik ini menembak beruntun dan mengambil alih irama — ventrikel berdenyut 170 kali per menit dengan QRS lebar 160 ms.',
  },
  sirkuit_flutter: {
    atrial_flutter:
      'Di sinilah sumbernya: sirkuit ini berputar terus mengelilingi cincin katup trikuspid 300 kali per menit — putarannya tampak sebagai gelombang gergaji di EKG.',
  },
  atrium_kanan: {
    normal:
      'Serambi kanan menerima darah dari vena kava lalu meneruskannya ke bilik kanan; nodus SA di dindingnya menentukan irama.',
    fibrilasi_atrium:
      'Di sinilah letak gangguannya: serambi kanan bergetar kacau oleh banyak wavelet — tidak ada lagi kontraksi serambi yang teratur, dan gelombang P menghilang.',
    atrial_flutter:
      'Sirkuit flutter berputar di serambi kanan ini, mengelilingi cincin katup trikuspid 300 kali per menit.',
    blok_av:
      'Serambi kanan tetap berdenyut 90 kali per menit — hanya separuh impulsnya yang diteruskan nodus AV ke bilik.',
  },
  atrium_kiri: {
    normal:
      'Serambi kiri menerima darah beroksigen dari paru-paru lalu meneruskannya ke bilik kiri.',
    fibrilasi_atrium:
      'Serambi kiri ikut bergetar kacau oleh banyak wavelet — tidak ada lagi kontraksi serambi yang teratur.',
    atrial_flutter:
      'Serambi kiri ikut dikuasai putaran sirkuit di serambi kanan — aktivasi serambinya tidak lagi teratur.',
    blok_av:
      'Serambi kiri tetap berdenyut mengikuti irama serambi 90 kali per menit, sementara bilik hanya 45.',
  },
  ventrikel_kanan: {
    normal: 'Bilik kanan memompa darah ke paru-paru pada tekanan rendah.',
    fibrilasi_atrium:
      'Bilik kanan dipicu tak beraturan oleh nodus AV — karena itu jarak antar-detaknya kacau, meski QRS-nya tetap sempit 90 ms.',
    atrial_flutter:
      'Bilik kanan berdenyut 150 kali per menit — separuh putaran serambi — karena nodus AV hanya meneruskan separuh impuls (2:1).',
    blok_av:
      'Bilik kanan hanya berdenyut 45 kali per menit — separuh dari serambi — karena setiap impuls kedua tertahan di nodus AV.',
    vt: 'Pada VT, bilik kanan ikut berdenyut cepat mengikuti fokus ektopik di bilik — QRS melebar karena aktivasi tidak lewat jalur Purkinje.',
  },
  ventrikel_kiri: {
    normal:
      'Bilik kiri adalah pompa utama: dindingnya paling tebal karena mendorong darah ke seluruh tubuh.',
    fibrilasi_atrium:
      'Bilik kiri dipicu tak beraturan oleh nodus AV — jarak antar-detaknya kacau, meski QRS-nya tetap sempit.',
    blok_av:
      'Bilik kiri hanya berdenyut 45 kali per menit — separuh dari serambi.',
    pvc: 'Fokus ektopiknya ada di bilik kiri ini: satu tembakan menghasilkan detak prematur ber-QRS lebar 140 ms.',
    vt: 'Fokus ektopik di bilik kiri ini mengambil alih irama: bilik berdenyut 170 kali per menit dengan QRS lebar 160 ms.',
    wpw: 'Sebagian bilik kiri ini terangsang lebih awal lewat jalur Kent — karena itu QRS melebar jadi 130 ms dan muncul gelombang delta.',
    long_qt:
      'Pemulihan listrik bilik kiri ini memanjang — itulah yang membuat QTc 520 ms dan gelombang T tampak lebar.',
    brugada:
      'Kelainan kanal natrium mengubah aliran listrik di bilik ini, tetapi denyutnya tetap teratur dari nodus SA.',
  },
  koroner_rca: {
    blok_av:
      'Arteri ini memasok darah ke nodus SA dan nodus AV pada kebanyakan orang — gangguannya dapat memicu blok AV.',
  },
  katup_trikuspid: {
    atrial_flutter:
      'Cincin katup ini menjadi poros putaran sirkuit flutter — sirkuit berputar mengelilinginya 300 kali per menit.',
  },
  dinding_lv: {
    long_qt:
      'Pemulihan listrik dinding bilik kiri ini memanjang — itulah yang membuat QTc 520 ms.',
    brugada:
      'Kelainan kanal natrium mengubah aliran listrik di dinding bilik ini.',
  },
  dinding_rv: {
    brugada: 'Kelainan kanal natrium juga menyangkut dinding bilik kanan ini.',
  },
  dinding_atrium: {
    fibrilasi_atrium:
      'Dinding serambi ini bergetar kacau oleh banyak wavelet — bukan berkontraksi teratur.',
    atrial_flutter:
      'Dinding serambi ini dikuasai putaran sirkuit 300 kali per menit.',
  },
};

/**
 * Satu paragraf hubungan bagian ↔ irama kini. Selalu non-kosong untuk
 * pasangan bagian × irama yang dikenal (12 irama KB). `namaIrama` dipakai
 * di kalimat fallback agar kartu menyebut nama irama yang sedang berjalan.
 */
export function kaitanIrama(kunci: string, iramaId: string, namaIrama: string): string {
  const teks = KAITAN_IRAMA[kunci]?.[iramaId];
  if (teks) return teks;
  const khusus = JATUH_KHUSUS[kunci];
  if (khusus) return khusus(namaIrama);
  const info = INFO_BAGIAN[kunci];
  const nama = info?.nama ?? kunci;
  const kalimat = info
    ? KALIMAT_KELOMPOK[info.kelompok]
    : 'Bagian ini tetap menjalankan fungsinya.';
  if (iramaId === 'normal') {
    return `Pada irama ${namaIrama}, jantung bekerja normal — tidak ada gangguan. ${kalimat}`;
  }
  const tempat = SUMBER_IRAMA[iramaId] ?? 'sistem konduksi jantung';
  return `Pada irama ${namaIrama}, ${nama} bukan sumber gangguannya — sumbernya di ${tempat}. ${kalimat}`;
}
