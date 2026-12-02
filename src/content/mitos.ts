// Mitos & fakta (T-501, PRD §14): 12 item. `benar` = pernyataan itu
// fakta (true) atau mitos (false). Tiap item wajib `sumberId` yang
// ada di KB.acuan atau SUMBER_TAMBAHAN.
export interface MitosFakta {
  id: string;
  pernyataan: string;
  benar: boolean;
  penjelasan: string;
  sumberId: string;
}

export const MITOS_FAKTA: MitosFakta[] = [
  {
    id: 'mitos-tanpa-gejala',
    pernyataan: 'Aritmia selalu terasa gejalanya.',
    benar: false,
    penjelasan:
      'Banyak aritmia tidak menimbulkan gejala sama sekali dan baru ketahuan saat pemeriksaan kesehatan.',
    sumberId: 'mayo_aritmia',
  },
  {
    id: 'mitos-debar-olahraga',
    pernyataan: 'Jantung berdebar kencang setelah olahraga berarti aritmia.',
    benar: false,
    penjelasan:
      'Denyut yang naik saat olahraga itu normal; aritmia dinilai dari polanya, bukan dari sekali berdebar.',
    sumberId: 'mayo_aritmia',
  },
  {
    id: 'fakta-fa-stroke',
    pernyataan: 'Fibrilasi atrium meningkatkan risiko stroke.',
    benar: true,
    penjelasan:
      'Pada fibrilasi atrium, darah bisa menggenang di atrium dan membentuk gumpalan yang terbawa ke otak.',
    sumberId: 'esc_af_2020',
  },
  {
    id: 'mitos-bradikardia-bahaya',
    pernyataan: 'Denyut istirahat di bawah 60 bpm selalu berbahaya.',
    benar: false,
    penjelasan:
      'Atlet dan orang bugar bisa punya denyut istirahat rendah yang normal; yang dinilai adalah ada tidaknya gejala.',
    sumberId: 'cleveland_aritmia',
  },
  {
    id: 'fakta-kafein-alkohol',
    pernyataan: 'Kafein dan alkohol bisa memicu aritmia.',
    benar: true,
    penjelasan:
      'Terlalu banyak kafein dan alkohol tercatat sebagai pemicu irama jantung tidak beraturan.',
    sumberId: 'mayo_aritmia',
  },
  {
    id: 'mitos-semua-butuh-obat',
    pernyataan: 'Semua aritmia butuh obat atau tindakan.',
    benar: false,
    penjelasan:
      'Ada aritmia ringan yang cukup dipantau; penanganannya tergantung jenis dan keparahannya.',
    sumberId: 'cleveland_aritmia',
  },
  {
    id: 'fakta-ekg-merekam',
    pernyataan: 'EKG bisa merekam irama jantung.',
    benar: true,
    penjelasan:
      'EKG merekam aktivitas listrik jantung sebagai gelombang P, QRS, dan T, sehingga iramanya bisa dibaca.',
    sumberId: 'nhlbi_aritmia',
  },
  {
    id: 'fakta-olahraga-sehat',
    pernyataan: 'Olahraga teratur membantu menjaga kesehatan jantung.',
    benar: true,
    penjelasan:
      'Gaya hidup sehat membantu mencegah kerusakan jantung yang bisa memicu aritmia.',
    sumberId: 'nhlbi_aritmia',
  },
  {
    id: 'fakta-nyeri-dada',
    pernyataan: 'Nyeri dada saat jantung berdebar harus langsung diperiksa.',
    benar: true,
    penjelasan:
      'Nyeri dada disertai sesak atau pingsan adalah tanda bahaya; segera ke IGD.',
    sumberId: 'mayo_aritmia',
  },
  {
    id: 'mitos-hanya-lansia',
    pernyataan: 'Aritmia hanya dialami orang tua.',
    benar: false,
    penjelasan:
      'Aritmia bisa terjadi di segala usia, termasuk anak dan dewasa muda, walau risikonya naik seiring usia.',
    sumberId: 'nhlbi_aritmia',
  },
  {
    id: 'fakta-merokok',
    pernyataan: 'Merokok meningkatkan risiko aritmia.',
    benar: true,
    penjelasan:
      'Merokok termasuk faktor risiko aritmia, bersama tekanan darah tinggi, diabetes, dan penyakit jantung.',
    sumberId: 'mayo_aritmia',
  },
  {
    id: 'fakta-hitung-nadi',
    pernyataan: 'Menghitung nadi sendiri bisa membantu memantau irama.',
    benar: true,
    penjelasan:
      'Raba nadi di pergelangan tangan, hitung detak selama 30 detik lalu kali dua untuk mendapatkan denyut per menit.',
    sumberId: 'nhlbi_aritmia',
  },
];
