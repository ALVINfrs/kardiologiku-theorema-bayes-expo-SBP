// Cerita mekanisme per irama (T-413) — "Apa yang terjadi?" di pemutar
// Simulasi. Disalin verbatim dari `ciri` mockup web; tiap kalimat
// tertelusur ke seed deskripsi/saran + PRD §12.2 (graf konduksi) /
// §12.5 (mode khusus) + spec IRAMA §12.3 (angka bpm / 2:1 / QTc).
// Bukan `apa` penjelasanIrama.ts (T-311) — itu berorientasi tindakan
// ("periksakan ke dokter") untuk layar Kenapa.
export const CIRI_IRAMA: Record<string, string> = {
  normal:
    'Urutan aktivasi normal: SA → atrium → AV (tahanan) → His → Purkinje → ventrikel.',
  sinus_takikardia: 'Jalur sama seperti normal, hanya lebih cepat; QT ikut memendek.',
  sinus_bradikardia: 'Jalur normal, ritme lambat 48 bpm.',
  fibrilasi_atrium:
    'Atrium bergetar oleh banyak wavelet acak; nodus AV meneruskan impuls tak beraturan — RR kacau, gelombang P hilang, garis dasar bergelombang halus (f-wave).',
  atrial_flutter:
    'Sirkuit makro-reentri berputar di atrium kanan 300×/menit; hanya separuh impuls diteruskan (2:1) sehingga ventrikel 150 bpm. EKG berpola gergaji.',
  svt: 'Loop re-entri AVRT: impuls turun lewat AV → His → ventrikel, lalu naik kembali lewat jalur Kent ke atrium — berputar ±330 ms (≈180 bpm), QRS tetap sempit.',
  pvc: 'Sesekali muncul fokus ektopik di ventrikel kiri: detak prematur tanpa gelombang P, QRS lebar, gelombang T terbalik, lalu jeda kompensasi.',
  vt: 'Fokus ektopik ventrikel mengambil alih terus-menerus: cepat (170 bpm), QRS lebar, tanpa aktivasi atrium. Ini irama darurat.',
  wpw: 'Impuls dari SA pecah dua: lewat AV (tertahan) dan lewat jalur Kent (tanpa tahanan) — ventrikel kiri teraktivasi dini dari satu titik (gelombang delta), PR pendek, QRS lebar.',
  long_qt:
    'Aktivasi normal, tetapi repolarisasi memanjang (QTc 520 ms): gelombang T lebar dan jauh dari QRS.',
  brugada:
    'Pola khasnya di sadapan V1–V2: elevasi ST melengkung (coved) diikuti T negatif. Strip ini satu sadapan representatif.',
  blok_av:
    'Setiap impuls kedua berhenti di nodus AV (blok 2:1): gelombang P muncul tapi tidak diikuti QRS — laju ventrikel separuh laju atrium.',
};
