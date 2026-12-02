// Glosarium (T-501, PRD §14): ke-22 istilah yang wajib ada.
// Definisi 1–2 kalimat Bahasa Indonesia, dari KB/PRD §20 + sumber
// tercatat (sumberId opsional; istilah Bayes tanpa sumber luar).
export interface IstilahGlosarium {
  id: string;
  istilah: string;
  definisi: string;
  sumberId?: string;
}

export const GLOSARIUM: IstilahGlosarium[] = [
  {
    id: 'p',
    istilah: 'Gelombang P',
    definisi:
      'Gelombang kecil di EKG yang menandai depolarisasi atrium, yaitu saat serambi jantung berkontraksi setelah impuls dari nodus SA.',
    sumberId: 'cleveland_aritmia',
  },
  {
    id: 'qrs',
    istilah: 'Kompleks QRS',
    definisi:
      'Gelombang tajam di EKG yang menandai depolarisasi ventrikel, yaitu saat bilik jantung berkontraksi dan memompa darah ke tubuh.',
    sumberId: 'cleveland_aritmia',
  },
  {
    id: 't',
    istilah: 'Gelombang T',
    definisi:
      'Gelombang di EKG yang menandai repolarisasi ventrikel, yaitu saat bilik jantung pulih dan bersiap untuk detak berikutnya.',
    sumberId: 'cleveland_aritmia',
  },
  {
    id: 'pr',
    istilah: 'Interval PR',
    definisi:
      'Jarak waktu dari awal gelombang P sampai awal kompleks QRS; mengukur waktu impuls berjalan dari atrium ke ventrikel melalui nodus AV.',
    sumberId: 'cleveland_aritmia',
  },
  {
    id: 'qt',
    istilah: 'Interval QT / QTc',
    definisi:
      'Jarak waktu dari awal kompleks QRS sampai akhir gelombang T; QTc adalah QT yang dikoreksi terhadap laju jantung.',
    sumberId: 'cleveland_aritmia',
  },
  {
    id: 'rr',
    istilah: 'Interval RR',
    definisi:
      'Jarak waktu antara dua puncak R berturut-turut; dipakai untuk menghitung laju denyut jantung.',
    sumberId: 'cleveland_aritmia',
  },
  {
    id: 'bpm',
    istilah: 'BPM (denyut per menit)',
    definisi:
      'Satuan laju denyut jantung: jumlah detak dalam satu menit. Denyut istirahat normal dewasa 60–100 bpm.',
    sumberId: 'mayo_aritmia',
  },
  {
    id: 'nodus-sa',
    istilah: 'Nodus SA',
    definisi:
      'Sekelompok sel di atrium kanan yang menjadi pemacu alami jantung; di sinilah tiap detak dimulai.',
    sumberId: 'nhlbi_aritmia',
  },
  {
    id: 'nodus-av',
    istilah: 'Nodus AV',
    definisi:
      'Gerbang listrik antara atrium dan ventrikel; menahan impuls sebentar supaya atrium selesai berkontraksi sebelum ventrikel berkontraksi.',
    sumberId: 'nhlbi_aritmia',
  },
  {
    id: 'his',
    istilah: 'Berkas His',
    definisi:
      'Jalur listrik dari nodus AV yang membawa impuls ke cabang berkas dan serabut Purkinje.',
    sumberId: 'nhlbi_aritmia',
  },
  {
    id: 'purkinje',
    istilah: 'Serabut Purkinje',
    definisi:
      'Jaringan serabut halus di dinding ventrikel yang menyebarkan impuls dengan cepat supaya kedua bilik berkontraksi bersamaan.',
    sumberId: 'nhlbi_aritmia',
  },
  {
    id: 'depolarisasi',
    istilah: 'Depolarisasi',
    definisi:
      'Perubahan muatan listrik sel otot jantung yang memicu kontraksi; di EKG tampak sebagai gelombang P dan kompleks QRS.',
    sumberId: 'nhlbi_aritmia',
  },
  {
    id: 'repolarisasi',
    istilah: 'Repolarisasi',
    definisi:
      'Pemulihan muatan listrik sel otot jantung setelah berkontraksi; di EKG tampak sebagai gelombang T.',
    sumberId: 'nhlbi_aritmia',
  },
  {
    id: 'atrium',
    istilah: 'Atrium (serambi)',
    definisi:
      'Dua bilik atas jantung yang menerima darah lalu memompanya ke ventrikel.',
    sumberId: 'nhlbi_aritmia',
  },
  {
    id: 'ventrikel',
    istilah: 'Ventrikel (bilik)',
    definisi:
      'Dua bilik bawah jantung yang memompa darah ke paru-paru (kanan) dan ke seluruh tubuh (kiri).',
    sumberId: 'nhlbi_aritmia',
  },
  {
    id: 'takikardia',
    istilah: 'Takikardia',
    definisi:
      'Denyut jantung istirahat lebih dari 100 kali per menit.',
    sumberId: 'mayo_aritmia',
  },
  {
    id: 'bradikardia',
    istilah: 'Bradikardia',
    definisi:
      'Denyut jantung istirahat kurang dari 60 kali per menit.',
    sumberId: 'mayo_aritmia',
  },
  {
    id: 'aritimia',
    istilah: 'Aritmia',
    definisi:
      'Gangguan irama jantung: detak bisa terlalu cepat, terlalu lambat, atau tidak beraturan karena sinyal listrik jantung tidak bekerja sebagaimana mestinya.',
    sumberId: 'mayo_aritmia',
  },
  {
    id: 'ekg',
    istilah: 'EKG',
    definisi:
      'Rekaman aktivitas listrik jantung yang digambarkan sebagai gelombang; dipakai untuk melihat irama dan mendeteksi gangguan.',
    sumberId: 'nhlbi_aritmia',
  },
  {
    id: 'prior',
    istilah: 'Prior',
    definisi:
      'Peluang awal suatu hipotesis sebelum ada bukti; dalam Teorema Bayes, prior dikalikan likelihood lalu dinormalisasi menjadi posterior.',
  },
  {
    id: 'likelihood',
    istilah: 'Likelihood',
    definisi:
      'Peluang munculnya suatu bukti bila hipotesis benar; ditulis P(bukti | hipotesis).',
  },
  {
    id: 'posterior',
    istilah: 'Posterior',
    definisi:
      'Peluang hipotesis setelah bukti diperhitungkan; hasil akhir Teorema Bayes.',
  },
];
