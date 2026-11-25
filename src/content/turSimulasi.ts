// T-410: naskah tur terpandu per irama (design §6).
// Kalimat HANYA dari deskripsi/saran seed + narasi jalur konduksi §12.1/§12.2
// + §12.5. Tanpa nama obat (dipindai tes, pola T-307/T-311).
import type { BeatKind, BeatSchedule } from '../sim/beatSchedule';

export interface LangkahTur {
  id: string;
  judul: string;
  isi: string;
  event: BeatKind;
}

export const TUR: Record<string, LangkahTur[]> = {
  normal: [
    {
      id: 'sa',
      judul: 'Nodus SA menyala',
      isi: 'Impuls listrik berasal dari nodus SA. Di sinilah setiap detak dimulai, dengan irama teratur 60–100 kali per menit.',
      event: 'SA_FIRE',
    },
    {
      id: 'av',
      judul: 'Nodus AV menahan impuls',
      isi: 'Impuls tiba di nodus AV. Di sini impuls ditahan sebentar sebelum diteruskan ke bawah.',
      event: 'AV_ENTER',
    },
    {
      id: 'his',
      judul: 'Berkas His',
      isi: 'Dari nodus AV, impuls berjalan lewat berkas His menuju kedua ventrikel.',
      event: 'HIS',
    },
    {
      id: 'ventrikel',
      judul: 'Ventrikel berkontraksi',
      isi: 'Impuls mencapai ventrikel dan memicu kontraksi. Gelombang QRS di strip EKG menandai momen ini.',
      event: 'VENT_START',
    },
    {
      id: 'pulih',
      judul: 'Ventrikel pulih',
      isi: 'Setelah berkontraksi, ventrikel memulihkan listriknya — fase ini tampak sebagai gelombang T.',
      event: 'REPOL_PEAK',
    },
  ],
  sinus_takikardia: [
    {
      id: 'sa',
      judul: 'Nodus SA menyala lebih cepat',
      isi: 'Impuls listrik berasal dari nodus SA, sama seperti irama normal — tetapi denyutnya di atas 100 kali per menit.',
      event: 'SA_FIRE',
    },
    {
      id: 'av',
      judul: 'Nodus AV meneruskan',
      isi: 'Impuls tetap melewati nodus AV dengan jalur yang sama, hanya lebih sering.',
      event: 'AV_ENTER',
    },
    {
      id: 'ventrikel',
      judul: 'Ventrikel berdenyut cepat',
      isi: 'Ventrikel berkontraksi lebih dari 100 kali per menit dengan irama teratur.',
      event: 'VENT_START',
    },
    {
      id: 'pulih',
      judul: 'Sering merupakan respons wajar',
      isi: 'Denyut cepat ini sering merupakan respons wajar terhadap demam, cemas, nyeri, kafein, olahraga, dehidrasi, atau anemia. Atasi pemicunya — istirahat, cukup cairan, kurangi kafein.',
      event: 'REPOL_PEAK',
    },
  ],
  sinus_bradikardia: [
    {
      id: 'sa',
      judul: 'Nodus SA menyala lebih lambat',
      isi: 'Impuls listrik berasal dari nodus SA dengan irama teratur, tetapi denyutnya di bawah 60 kali per menit.',
      event: 'SA_FIRE',
    },
    {
      id: 'av',
      judul: 'Nodus AV meneruskan',
      isi: 'Impuls tetap melewati nodus AV dengan jalur yang sama, hanya lebih jarang.',
      event: 'AV_ENTER',
    },
    {
      id: 'ventrikel',
      judul: 'Ventrikel berdenyut lambat',
      isi: 'Ventrikel berkontraksi kurang dari 60 kali per menit. Bisa normal pada atlet atau saat tidur.',
      event: 'VENT_START',
    },
    {
      id: 'pulih',
      judul: 'Perlu dievaluasi bila ada keluhan',
      isi: 'Periksakan ke dokter bila disertai pusing, lemas, atau pingsan.',
      event: 'REPOL_PEAK',
    },
  ],
  fibrilasi_atrium: [
    {
      id: 'sa',
      judul: 'Nodus SA menyala, tapi atrium tidak mengikuti',
      isi: 'Impuls listrik berasal dari nodus SA, tetapi aktivitas listrik atrium kacau sehingga atrium tidak berkontraksi teratur.',
      event: 'SA_FIRE',
    },
    {
      id: 'gelombang',
      judul: 'Atrium bergetar',
      isi: 'Atrium bergetar — banyak gelombang kecil acak, bukan satu gelombang yang rapi. Gelombang P pun tidak jelas.',
      event: 'FIB_WAVELET',
    },
    {
      id: 'av',
      judul: 'Nodus AV meneruskan tak teratur',
      isi: 'Nodus AV meneruskan impuls ke ventrikel secara tak teratur — kadang cepat, kadang lambat.',
      event: 'AV_ENTER',
    },
    {
      id: 'ventrikel',
      judul: 'Ventrikel berdenyut tak beraturan',
      isi: 'Denyut ventrikel tidak beraturan — itulah kenapa nadinya tidak teratur. Kondisi ini meningkatkan risiko pembentukan bekuan darah dan stroke, jadi segera periksakan ke dokter untuk EKG dan penilaian risiko stroke.',
      event: 'VENT_START',
    },
  ],
  atrial_flutter: [
    {
      id: 'sa',
      judul: 'Nodus SA menyala',
      isi: 'Impuls listrik berasal dari nodus SA, tetapi di atrium ada sirkuit listrik yang berputar.',
      event: 'SA_FIRE',
    },
    {
      id: 'sirkuit',
      judul: 'Sirkuit berputar di atrium',
      isi: 'Sirkuit listrik berputar di atrium dan menghasilkan gelombang bergerigi seperti gergaji.',
      event: 'FLUTTER_WAVE',
    },
    {
      id: 'av',
      judul: 'Hanya sebagian impuls diteruskan',
      isi: 'Denyut ventrikel sering teratur dan cepat karena hanya sebagian impuls yang diteruskan.',
      event: 'AV_ENTER',
    },
    {
      id: 'ventrikel',
      judul: 'Ventrikel berdenyut cepat dan teratur',
      isi: 'Denyut ventrikel sering teratur dan cepat. Periksakan ke dokter untuk EKG dan evaluasi risiko stroke.',
      event: 'VENT_START',
    },
  ],
  svt: [
    {
      id: 'cepat',
      judul: 'Sangat cepat dan teratur',
      isi: 'Irama sangat cepat (sekitar 150–250 kali per menit), teratur, dengan QRS sempit, berasal dari atas ventrikel.',
      event: 'SA_FIRE',
    },
    {
      id: 'ventrikel',
      judul: 'Ventrikel berdenyut sangat cepat',
      isi: 'Ventrikel berkontraksi sangat cepat dengan irama teratur.',
      event: 'VENT_START',
    },
    {
      id: 'balik',
      judul: 'Impuls kembali ke atrium',
      isi: 'Pada SVT, impuls berputar dan kembali ke atrium — itulah sirkuit yang membuat irama bertahan sangat cepat. Khas mulai dan berhenti tiba-tiba.',
      event: 'RETRO_ATRIA',
    },
    {
      id: 'pulih',
      judul: 'Periksakan ke dokter',
      isi: 'Periksakan ke dokter. Jika serangan disertai nyeri dada, sesak berat, atau pingsan, segera ke IGD.',
      event: 'REPOL_PEAK',
    },
  ],
  pvc: [
    {
      id: 'sa',
      judul: 'Detak normal dari nodus SA',
      isi: 'Kebanyakan detak berasal dari nodus SA dengan irama teratur.',
      event: 'SA_FIRE',
    },
    {
      id: 'ektopik',
      judul: 'Detak tambahan muncul lebih awal',
      isi: 'Tiba-tiba muncul detak tambahan yang lebih awal dari ventrikel — bukan dari nodus SA. Terasa seperti jantung loncat.',
      event: 'ECTOPIC_FIRE',
    },
    {
      id: 'ventrikel',
      judul: 'QRS lebar, lalu jeda',
      isi: 'Detak tambahan itu punya QRS lebar dan biasanya diikuti jeda sebelum detak normal berikutnya.',
      event: 'VENT_START',
    },
    {
      id: 'pulih',
      judul: 'Sering jinak, tapi perlu dievaluasi bila sering',
      isi: 'Sering jinak, tetapi perlu dievaluasi bila sangat sering. Kurangi kafein dan stres, dan periksakan ke dokter bila sering atau disertai pusing dan sesak.',
      event: 'REPOL_PEAK',
    },
  ],
  vt: [
    {
      id: 'ektopik',
      judul: 'Bukan dari nodus SA',
      isi: 'Irama cepat ini berasal dari ventrikel, bukan dari nodus SA. Tidak ada gelombang P yang mendahului — detak dimulai langsung dari fokus di ventrikel.',
      event: 'ECTOPIC_FIRE',
    },
    {
      id: 'ventrikel',
      judul: 'QRS lebar',
      isi: 'Ventrikel berkontraksi dengan QRS lebar, jauh lebih cepat dari normal.',
      event: 'VENT_START',
    },
    {
      id: 'akhir',
      judul: 'Tekanan darah bisa turun',
      isi: 'Irama cepat dari ventrikel dapat menurunkan tekanan darah, menyebabkan pingsan, dan berkembang menjadi henti jantung.',
      event: 'VENT_END',
    },
    {
      id: 'pulih',
      judul: 'Kondisi darurat',
      isi: 'Kondisi darurat. Segera ke IGD atau hubungi 119/112.',
      event: 'REPOL_PEAK',
    },
  ],
  wpw: [
    {
      id: 'sa',
      judul: 'Nodus SA menyala',
      isi: 'Impuls listrik berasal dari nodus SA seperti biasa.',
      event: 'SA_FIRE',
    },
    {
      id: 'kent',
      judul: 'Ada jalur tambahan',
      isi: 'Ada jalur tambahan (berkas Kent) antara atrium dan ventrikel yang melewati nodus AV.',
      event: 'ACCESSORY_START',
    },
    {
      id: 'awal',
      judul: 'Ventrikel terangsang lebih awal',
      isi: 'Lewat jalur tambahan itu, ventrikel terangsang lebih awal — EKG menunjukkan PR pendek dan gelombang delta.',
      event: 'ACCESSORY_END',
    },
    {
      id: 'pulih',
      judul: 'Memudahkan terjadinya SVT',
      isi: 'Kondisi ini memudahkan terjadinya SVT. Periksakan ke dokter spesialis jantung untuk evaluasi dan tata laksana.',
      event: 'REPOL_PEAK',
    },
  ],
  long_qt: [
    {
      id: 'sa',
      judul: 'Nodus SA menyala',
      isi: 'Impuls listrik berasal dari nodus SA dengan irama teratur.',
      event: 'SA_FIRE',
    },
    {
      id: 'ventrikel',
      judul: 'Ventrikel berkontraksi',
      isi: 'Ventrikel berkontraksi seperti biasa — yang memanjang bukan detaknya, melainkan pemulihan listriknya.',
      event: 'VENT_START',
    },
    {
      id: 'pulih',
      judul: 'Fase pemulihan memanjang',
      isi: 'Fase pemulihan listrik ventrikel memanjang (QTc memanjang). Bisa bawaan atau akibat obat dan gangguan elektrolit, dan berisiko memicu torsades de pointes. Periksakan ke dokter spesialis jantung, dan hindari obat pemicu sesuai arahan dokter.',
      event: 'REPOL_PEAK',
    },
  ],
  brugada: [
    {
      id: 'sa',
      judul: 'Nodus SA menyala',
      isi: 'Impuls listrik berasal dari nodus SA dengan irama teratur.',
      event: 'SA_FIRE',
    },
    {
      id: 'av',
      judul: 'Nodus AV meneruskan',
      isi: 'Impuls melewati nodus AV seperti biasa.',
      event: 'AV_ENTER',
    },
    {
      id: 'ventrikel',
      judul: 'Ventrikel berkontraksi',
      isi: 'Ventrikel berkontraksi — kelainannya ada pada kanal natrium, bukan pada asal impulsnya.',
      event: 'VENT_START',
    },
    {
      id: 'pulih',
      judul: 'Elevasi segmen ST berbentuk coved',
      isi: 'Kelainan kanal natrium yang ditandai elevasi segmen ST berbentuk coved di sadapan V1–V2. Berisiko aritmia ventrikel dan henti jantung mendadak, sering dipicu demam atau muncul saat tidur. Periksakan ke dokter spesialis jantung sesegera mungkin, terutama bila ada pingsan atau riwayat keluarga meninggal mendadak.',
      event: 'REPOL_PEAK',
    },
  ],
  blok_av: [
    {
      id: 'sa',
      judul: 'Nodus SA menyala',
      isi: 'Impuls listrik berasal dari nodus SA seperti biasa.',
      event: 'SA_FIRE',
    },
    {
      id: 'av',
      judul: 'Nodus AV meneruskan',
      isi: 'Impuls tiba di nodus AV — tetapi di sinilah perjalanannya terhambat.',
      event: 'AV_ENTER',
    },
    {
      id: 'terblokir',
      judul: 'Impuls terhambat di nodus AV',
      isi: 'Impuls dari atrium terhambat saat melewati nodus AV. EKG dapat menunjukkan PR memanjang atau gelombang P yang tidak diikuti QRS.',
      event: 'BLOCKED',
    },
    {
      id: 'ventrikel',
      judul: 'Detak berikutnya diteruskan',
      isi: 'Detak berikutnya akhirnya diteruskan ke ventrikel — dengan denyut lambat dan risiko pingsan. Periksakan ke dokter, terutama bila ada pusing atau pingsan.',
      event: 'VENT_START',
    },
  ],
};

/**
 * Waktu pertama event itu yang terjadi SETELAH setelahMs (strict >).
 * Mengambil minimum — array events tersusun per detak (fisiologis), BUKAN
 * urutan waktu global (lihat T-401), jadi pemindaian "pertama cocok" saja
 * bisa salah (mis. FIB_WAVELET acak dalam satu detak).
 */
export function cariWaktuLangkah(
  schedule: BeatSchedule,
  event: BeatKind,
  setelahMs: number,
): number | null {
  let hasil: number | null = null;
  for (const e of schedule.events) {
    if (e.kind === event && e.tMs > setelahMs && (hasil === null || e.tMs < hasil)) {
      hasil = e.tMs;
    }
  }
  return hasil;
}

/** Waktu tiap langkah tur, berurutan dari awal jadwal. */
export function linimasaTur(
  schedule: BeatSchedule,
  langkah: LangkahTur[],
): (number | null)[] {
  const waktu: (number | null)[] = [];
  let setelah = -1;
  for (const l of langkah) {
    const t = cariWaktuLangkah(schedule, l.event, setelah);
    waktu.push(t);
    if (t !== null) {
      setelah = t;
    }
  }
  return waktu;
}
