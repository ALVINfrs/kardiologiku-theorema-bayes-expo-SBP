// Sumber tambahan terverifikasi (T-501, PRD §14).
// Dipakai mitos & fakta (dan nanti artikel/soal). URL hanya yang
// terverifikasi lewat pencarian (2 Des 2026); guideline tanpa URL
// dicatat judul + jurnal + tahun, jangan ditebak tautannya.
export interface SumberBaru {
  id: string;
  jenis: 'guideline' | 'jurnal' | 'buku' | 'lainnya';
  judul: string;
  penulis?: string;
  tahun?: number;
  url?: string;
}

export const SUMBER_TAMBAHAN: SumberBaru[] = [
  {
    id: 'esc_af_2020',
    jenis: 'guideline',
    judul:
      '2020 ESC Guidelines for the diagnosis and management of atrial fibrillation developed in collaboration with the European Association for Cardio-Thoracic Surgery (EACTS)',
    penulis: 'Hindricks G, Potpara T, Dagres N, et al.',
    tahun: 2021,
  },
  {
    id: 'aha_af_2019',
    jenis: 'guideline',
    judul:
      '2019 AHA/ACC/HRS Focused Update of the 2014 AHA/ACC/HRS Guideline for the Management of Patients With Atrial Fibrillation',
    penulis: 'January CT, Wann LS, Calkins H, et al.',
    tahun: 2019,
  },
  {
    id: 'mayo_aritmia',
    jenis: 'lainnya',
    judul: 'Heart arrhythmia — Symptoms and causes',
    penulis: 'Mayo Clinic',
    url: 'http://www.mayoclinic.org/diseases-conditions/heart-arrhythmia/symptoms-causes/syc-20350668',
  },
  {
    id: 'cleveland_aritmia',
    jenis: 'lainnya',
    judul: 'Arrhythmia: Types, Symptoms & Treatment',
    penulis: 'Cleveland Clinic',
    url: 'https://my.clevelandclinic.org/departments/heart/patient-education/hvti-resources/arrhythmias',
  },
  {
    id: 'nhlbi_aritmia',
    jenis: 'lainnya',
    judul: 'Arrhythmias — What Is an Arrhythmia?',
    penulis: 'National Heart, Lung, and Blood Institute (NHLBI), NIH',
    url: 'https://www.nhlbi.nih.gov/health/arrhythmias',
  },
  {
    id: 'wiki_bayes',
    jenis: 'lainnya',
    judul: "Bayes' theorem",
    url: 'https://en.wikipedia.org/wiki/Bayes%27s_theorem',
  },
];
