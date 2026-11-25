// Penjelasan singkat per irama (T-311) — "Tentang {irama}" di layar Kenapa.
// `apa` ≤ 2 kalimat, diringkas dari acuan yang dikutip; `acuan` HARUS sama
// persis dengan `KB.hipotesis[].acuan` (dipinkan tes cerita.test.ts).
// `normal` tidak punya acuan — `apa`-nya hanya parafrasa `saran` seed,
// tanpa klaim guideline.
export interface PenjelasanIrama {
  apa: string;
  acuan: string[];
}

export const PENJELASAN_IRAMA: Record<string, PenjelasanIrama> = {
  normal: {
    apa: 'Irama sinus normal adalah hasil yang paling mungkin saat ini. Jaga pola hidup sehat, dan periksakan ke dokter jika keluhan sering berulang.',
    acuan: [],
  },
  sinus_takikardia: {
    apa: 'Denyut jantung lebih cepat dari 100 per menit, tetapi iramanya tetap berasal dari nodus sinus. Sering dipicu hal sementara — atasi pemicunya dengan istirahat, cukup cairan, dan kurangi kafein.',
    acuan: ['acc_svt_2015'],
  },
  sinus_bradikardia: {
    apa: 'Denyut jantung lebih lambat dari 60 per menit. Periksakan ke dokter bila ada pusing, mudah lelah, atau pingsan.',
    acuan: ['acc_brady_2018'],
  },
  fibrilasi_atrium: {
    apa: 'Serambi jantung berdenyut tidak teratur dan sangat cepat, sehingga denyut yang terasa pun tidak beraturan. Kondisi ini perlu dinilai dokter, antara lain karena berkaitan dengan risiko stroke.',
    acuan: ['esc_af_2020', 'martis_2013'],
  },
  atrial_flutter: {
    apa: 'Serambi jantung berdenyut sangat cepat dengan pola teratur, sering digambarkan seperti gigi gergaji pada EKG. Periksakan ke dokter untuk EKG dan evaluasi risiko stroke.',
    acuan: ['esc_svt_2019', 'acc_svt_2015'],
  },
  svt: {
    apa: 'Denyut sangat cepat yang berasal dari atas bilik jantung dan biasanya datang mendadak. Bila disertai nyeri dada, sesak berat, atau pingsan, segera ke IGD.',
    acuan: ['esc_svt_2019', 'acc_svt_2015'],
  },
  pvc: {
    apa: 'Bilik jantung berdenyut lebih awal dari waktunya, sehingga terasa seperti denyut yang "loncat" atau berdebar sesekali. Kurangi kafein dan stres, dan periksakan ke dokter bila sering atau disertai pusing dan sesak.',
    acuan: ['aha_va_2017', 'esc_va_2022', 'samadova_2022'],
  },
  vt: {
    apa: 'Bilik jantung berdenyut sangat cepat secara terus-menerus, sehingga jantung tidak sempat mengisi darah dengan baik. Kondisi darurat — segera ke IGD atau hubungi 119/112.',
    acuan: ['aha_va_2017', 'esc_va_2022', 'samadova_2022'],
  },
  wpw: {
    apa: 'Ada jalur listrik tambahan di jantung yang membuat denyut bisa menjadi sangat cepat secara mendadak. Periksakan ke dokter spesialis jantung untuk evaluasi dan tata laksana.',
    acuan: ['esc_svt_2019', 'acc_svt_2015'],
  },
  long_qt: {
    apa: 'Interval QT pada EKG memanjang, yang berarti jantung butuh waktu lebih lama untuk "mengisi ulang" listriknya antar denyut. Periksakan ke dokter spesialis jantung, dan hindari obat pemicu sesuai arahan dokter.',
    acuan: ['hrs_inherited_2013', 'esc_va_2022'],
  },
  brugada: {
    apa: 'Pola EKG khas pada sindrom Brugada menunjukkan gangguan listrik jantung yang bisa diturunkan dalam keluarga. Periksakan ke dokter spesialis jantung sesegera mungkin, terutama bila ada pingsan atau riwayat keluarga meninggal mendadak.',
    acuan: ['hrs_inherited_2013', 'esc_va_2022'],
  },
  blok_av: {
    apa: 'Sinyal listrik dari serambi ke bilik jantung terhambat atau terputus, sehingga sebagian denyut tidak diteruskan. Periksakan ke dokter, terutama bila ada pusing atau pingsan.',
    acuan: ['acc_brady_2018'],
  },
};
