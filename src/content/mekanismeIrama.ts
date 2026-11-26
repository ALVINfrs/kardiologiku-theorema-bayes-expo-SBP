// Penjelasan mekanisme super detail per irama (T-419) — panel "Apa yang
// terjadi?" di pemutar Simulasi, di bawah deskripsi seed + ciri (T-413).
// Tiga seksi per irama:
// - jalur: ke mana impuls pergi / apa yang rusak di jalur konduksi.
// - ekg: kenapa strip EKG tampak begitu.
// - angka: kenapa angka Denyut/PR/QRS/QTc (readout pemutar) begitu.
//
// Sumber — HANYA ini (tanpa angka/klaim klinis baru, tanpa nama obat):
// seed deskripsi/saran/keparahan (docs/kb-seed.v0.1.json, status estimasi)
// + PRD §12.2 (graf konduksi), §12.3 (spec IRAMA: bpm/PR/QRS/QTc),
// §12.4 (sintesis Gauss: P di ATRIA_START+40 ms, QRS di VENT_START,
// T di REPOL_PEAK), §12.5 (mode khusus) + docs/SIM-VALIDASI.md +
// src/content/ciriIrama.ts (ciri mockup). Angka di seksi `angka` =
// nilai spec §12.3 (readout memakai spec yang sama); "—" = pr/qtc null
// di spec. Jejak sumber per irama ada di komentar tiap entri.
export const MEKANISME_IRAMA: Record<string, { jalur: string; ekg: string; angka: string }> = {
  // normal: [seed 60-100/menit][§12.2][§12.3 75/160/90/400][§12.4]
  normal: {
    jalur:
      'Impuls lahir di nodus SA, menyebar ke kedua atrium, tertahan sebentar di nodus AV, lalu turun lewat berkas His dan cabang berkas ke serabut Purkinje, dan mengaktifkan ventrikel.',
    ekg: 'Karena aktivasi berurutan itu, strip menunjukkan gelombang P (atrium) lalu QRS (ventrikel) lalu gelombang T (pemulihan ventrikel) — ketiganya teratur dan berulang sama setiap detak.',
    angka:
      'Denyut 75 per menit berada dalam rentang normal 60–100 per menit; PR 160 ms, QRS 90 ms, dan QTc 400 ms adalah nilai spesifikasi irama sinus normal.',
  },
  // sinus_takikardia: [seed >100, asal SA, pemicu][§12.3 130/140/85/400][ciri]
  sinus_takikardia: {
    jalur:
      'Jalurnya sama seperti normal — impuls tetap lahir di nodus SA dan lewat nodus AV — hanya detaknya lebih cepat.',
    ekg: 'Strip tampak seperti irama normal yang dipercepat: gelombang P, QRS, dan T tetap berurutan, hanya jarak antardetak lebih rapat dan QT ikut memendek.',
    angka:
      'Denyut 130 per menit — di atas 100, jadi disebut takikardia — tetapi teratur dan berasal dari nodus SA, sesuai respons tubuh terhadap demam, cemas, nyeri, kafein, olahraga, dehidrasi, atau anemia. PR 140 ms dan QRS 85 ms sedikit lebih pendek dari normal; QTc 400 ms tetap normal.',
  },
  // sinus_bradikardia: [seed <60, atlet/tidur][§12.3 48/170/90/400][ciri]
  sinus_bradikardia: {
    jalur:
      'Jalurnya normal — impuls lahir di nodus SA dan lewat nodus AV seperti biasa — hanya detaknya lambat.',
    ekg: 'Strip sama seperti normal, hanya jarak antardetak jauh lebih lebar karena detaknya lambat; gelombang P, QRS, dan T tetap berurutan.',
    angka:
      'Denyut 48 per menit — di bawah 60, jadi disebut bradikardia. Bisa normal pada atlet atau saat tidur; PR 170 ms, QRS 90 ms, dan QTc 400 ms tetap dalam pola normal.',
  },
  // fibrilasi_atrium: [seed wavelet, P tidak jelas][§12.4 f-wave][§12.5 AF][§12.3 110/90/400, pr null]
  fibrilasi_atrium: {
    jalur:
      'Atrium tidak lagi berdenyut teratur — aktivitas listriknya kacau oleh banyak wavelet acak — dan nodus AV meneruskan impuls ke ventrikel secara tidak beraturan.',
    ekg: 'Karena tidak ada aktivasi atrium yang teratur, gelombang P hilang dan garis dasar bergelombang halus (f-wave); jarak antar-QRS kacau karena ventrikel dipicu tak beraturan.',
    angka:
      'Denyut rata-rata 110 per menit tetapi tidak beraturan (interval RR berubah-ubah); PR tidak ditampilkan karena tidak ada gelombang P yang jelas untuk diukur; QRS 90 ms tetap sempit karena ventrikel sendiri teraktivasi normal; QTc 400 ms.',
  },
  // atrial_flutter: [seed sirkuit, gergaji, 2:1][§12.5 flutter][§12.3 150/90/400, atrium 300]
  atrial_flutter: {
    jalur:
      'Satu sirkuit listrik berputar terus di atrium kanan (makro-reentri) 300 kali per menit; nodus AV hanya meneruskan sebagian impuls ke ventrikel.',
    ekg: 'Putaran atrium yang cepat itu tampak sebagai gelombang bergerigi seperti gergaji; karena hanya separuh impuls diteruskan (blok 2:1), QRS muncul teratur.',
    angka:
      'Atrium berputar 300 kali per menit, tetapi ventrikel hanya 150 per menit — separuhnya, karena rasio 2:1. PR tidak ditampilkan karena gelombang P digantikan pola gergaji; QRS 90 ms tetap sempit; QTc 400 ms.',
  },
  // svt: [seed ~150-250, QRS sempit, mulai/berhenti tiba-tiba][§12.5 AVRT 330 ms][§12.3 180/85/400, P tersembunyi]
  svt: {
    jalur:
      'Impuls berputar dalam loop re-entri: turun lewat nodus AV, berkas His, dan ventrikel, lalu naik kembali lewat jalur tambahan ke atrium — berputar terus sekitar 330 ms sekali.',
    ekg: 'Karena putarannya sangat cepat dan teratur, strip menunjukkan QRS sempit yang berulang cepat; gelombang P tersembunyi di dalam atau di belakang QRS.',
    angka:
      'Denyut 180 per menit — satu putaran loop sekitar 330 ms. PR tidak ditampilkan karena gelombang P tersembunyi; QRS 85 ms tetap sempit karena impuls berasal dari atas ventrikel; QTc 400 ms.',
  },
  // pvc: [seed fokus ventrikel, QRS lebar, jeda][§12.5 PVC][§12.4 PVC T terbalik][§12.3 75/160/90/400, QRS ektopik 140]
  pvc: {
    jalur:
      'Sesekali muncul fokus ektopik di ventrikel kiri: satu detak tambahan lahir langsung dari ventrikel, bukan dari nodus SA.',
    ekg: 'Detak prematur itu tidak didahului gelombang P, QRS-nya lebar, dan gelombang T-nya terbalik — lalu diikuti jeda sebelum detak normal berikutnya.',
    angka:
      'Denyut dasar 75 per menit; detak ektopiknya ber-QRS lebar 140 ms, sedangkan detak normalnya PR 160 ms dan QRS 90 ms; QTc 400 ms.',
  },
  // vt: [seed dari ventrikel, QRS lebar, darurat][§12.5 VT][§12.4 VT][§12.3 170/160, pr null, qtc null]
  vt: {
    jalur:
      'Fokus ektopik di ventrikel mengambil alih terus-menerus: ventrikel berdenyut sendiri tanpa menunggu impuls dari atrium.',
    ekg: 'Strip menunjukkan QRS lebar yang berulang cepat tanpa aktivasi atrium — tidak ada gelombang P yang mendahului QRS.',
    angka:
      'Denyut 170 per menit dari ventrikel; QRS 160 ms — lebar karena impuls menyebar dari satu fokus ventrikel, bukan lewat jalur Purkinje. PR dan QTc tidak ditampilkan pada irama ini.',
  },
  // wpw: [seed jalur Kent, PR pendek, delta][§12.2 Kent][§12.5 WPW][§12.4 delta][§12.3 75/100/130/400]
  wpw: {
    jalur:
      'Impuls dari nodus SA pecah dua: satu lewat nodus AV (tertahan) dan satu lewat jalur tambahan berkas Kent (tanpa tahanan) — ventrikel terangsang lebih awal dari satu titik.',
    ekg: 'Aktivasi dini dari satu titik itu membentuk gelombang delta di awal QRS; karena dua jalur bertemu, QRS melebar dan PR memendek.',
    angka:
      'Denyut 75 per menit; PR 100 ms — pendek karena jalur Kent melewati nodus AV; QRS 130 ms — lebar karena ventrikel teraktivasi sebagian lewat Kent; QTc 400 ms.',
  },
  // long_qt: [seed repolarisasi memanjang, QTc, torsades][§12.3 70/160/90/520][ciri]
  long_qt: {
    jalur:
      'Aktivasi jantungnya normal — impuls lewat nodus SA, AV, berkas His, dan Purkinje seperti biasa — tetapi fase pemulihan listrik ventrikel memanjang. Penyebabnya bisa bawaan atau dipicu obat dan gangguan elektrolit.',
    ekg: 'Pemulihan yang memanjang itu tampak sebagai gelombang T yang lebar dan jauh dari QRS; jarak dari awal QRS sampai akhir gelombang T lebih panjang dari normal.',
    angka:
      'Denyut 70 per menit; PR 160 ms dan QRS 90 ms normal. Yang memanjang adalah QTc: 520 ms — itulah ciri irama ini, dan pemanjangan itu berisiko memicu torsades de pointes.',
  },
  // brugada: [seed kanal natrium, ST coved V1-V2, demam/tidur][§12.3 75/170/100/410][ciri]
  brugada: {
    jalur:
      'Kelainan kanal natrium mengubah aliran listrik di ventrikel, tetapi denyutnya tetap teratur dari nodus SA. Sering dipicu demam atau muncul saat tidur.',
    ekg: 'Pola khasnya tampak di sadapan V1–V2: elevasi ST melengkung (coved) diikuti gelombang T negatif. Strip ini satu sadapan representatif, jadi polanya ditampilkan apa adanya.',
    angka:
      'Denyut 75 per menit; PR 170 ms, QRS 100 ms, dan QTc 410 ms — hampir normal. Kelainannya tampak pada bentuk ST di V1–V2, bukan pada Denyut, PR, QRS, atau QTc.',
  },
  // blok_av: [seed terhambat di AV, P tanpa QRS][§12.5 blok 2:1][§12.3 45/220/90/400, atrium 90]
  blok_av: {
    jalur:
      'Impuls dari atrium terhambat saat melewati nodus AV — setiap impuls kedua berhenti di sana dan tidak diteruskan ke ventrikel.',
    ekg: 'Karena itu gelombang P muncul tetapi tidak selalu diikuti QRS: setiap gelombang P kedua berdiri sendiri tanpa QRS sesudahnya.',
    angka:
      'Atrium berdenyut 90 kali per menit, tetapi ventrikel hanya 45 — separuhnya, karena blok 2:1. PR 220 ms memanjang karena tahanan di nodus AV; QRS 90 ms tetap sempit; QTc 400 ms.',
  },
};
