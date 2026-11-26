// T-411: info bagian jantung — port VERBATIM `PART_INFO` mockup web
// (index.html baris 2138-2179). Isinya anatomi, bukan angka medis.
// T-420: `view`/`rhythm` mockup IKUT diport — aksi kartu detail
// (irama terkait + lihat di mode terkait). Lemak: mockup PART_INFO
// tidak menuliskan view/rhythm eksplisit; pakai realistis/normal
// (struktur permukaan, terlihat di mode Realistis).
// Pemetaan id app → kunci info: PEMETA_BAGIAN_APP (id pasti) +
// infoDariIdBagian (id pasti, lalu regex nama mesh pembuluh GLB — pola
// sama dengan kelompokPembuluh di HeartView3D).
export type ModeTampilan = 'realistis' | 'konduksi' | 'katup';
// T-425: kelompok bagian — untuk kalimat fallback kaitanIrama (bagian yang
// tidak terlibat langsung pada suatu irama).
export type KelompokBagian =
  | 'serambi'
  | 'bilik'
  | 'katup'
  | 'pembuluh'
  | 'simpul'
  | 'jalur'
  | 'otot'
  | 'dinding'
  | 'lain';
export interface InfoBagian {
  nama: string;
  desk: string;
  peran: string;
  // T-425: `ringkas` = 1 kalimat awam (pembuka kartu, restatement desk);
  // `kelompok` = kategori untuk fallback kaitanIrama.
  ringkas: string;
  kelompok: KelompokBagian;
  view: ModeTampilan;
  rhythm: string; // id irama KB (mis. 'vt', 'blok_av', 'normal')
}

export const INFO_BAGIAN: Record<string, InfoBagian> = {
  aorta: {
    nama: 'Aorta',
    desk: 'Arteri terbesar di tubuh. Darah kaya oksigen dari ventrikel kiri dipompa masuk ke lengkung aorta, lalu turun sebagai aorta desenden di belakang jantung menuju seluruh tubuh.',
    peran: 'Jalur keluar utama sisi kiri jantung; pangkalnya dijaga katup aorta.',
    ringkas: 'Pipa terbesar di tubuh: jalan keluar darah dari jantung ke seluruh badan.',
    kelompok: 'pembuluh',
    view: 'realistis',
    rhythm: 'normal',
  },
  cabang_aorta: {
    nama: 'Cabang lengkung aorta',
    desk: 'Tiga cabang di puncak lengkung aorta — trunkus brakiosefalika, arteri karotis komunis kiri, dan arteri subklavia kiri — menyalurkan darah beroksigen ke kepala, leher, dan kedua lengan.',
    peran: 'Distribusi darah ke bagian atas tubuh.',
    ringkas: 'Tiga cabang di atas lengkung aorta yang mengalirkan darah ke kepala dan lengan.',
    kelompok: 'pembuluh',
    view: 'realistis',
    rhythm: 'normal',
  },
  arteri_pulmonal: {
    nama: 'Arteri pulmonal (trunkus pulmonal)',
    desk: 'Pembuluh yang membawa darah miskin oksigen dari ventrikel kanan, lalu bercabang dua menjadi arteri pulmonal kanan dan kiri menuju kedua paru-paru.',
    peran: 'Jalur keluar sisi kanan jantung menuju paru-paru untuk mengambil oksigen; pangkalnya dijaga katup pulmonal.',
    ringkas: 'Pipa yang membawa darah dari jantung ke paru-paru untuk mengambil oksigen.',
    kelompok: 'pembuluh',
    view: 'realistis',
    rhythm: 'normal',
  },
  vena_kava_sup: {
    nama: 'Vena kava superior',
    desk: 'Vena besar yang mengumpulkan darah miskin oksigen dari kepala, leher, dan kedua lengan, lalu mengosongkannya tegak lurus ke atrium kanan.',
    peran: 'Pintu masuk utama aliran balik vena dari bagian atas tubuh.',
    ringkas: 'Pipa besar yang mengumpulkan darah dari kepala dan lengan kembali ke jantung.',
    kelompok: 'pembuluh',
    view: 'realistis',
    rhythm: 'normal',
  },
  vena_kava_inf: {
    nama: 'Vena kava inferior',
    desk: 'Vena besar yang membawa darah miskin oksigen dari perut, panggul, dan kedua tungkai naik menembus diafragma ke atrium kanan.',
    peran: 'Pintu masuk aliran balik vena dari bagian bawah tubuh.',
    ringkas: 'Pipa besar yang mengumpulkan darah dari perut dan kaki kembali ke jantung.',
    kelompok: 'pembuluh',
    view: 'realistis',
    rhythm: 'normal',
  },
  vena_pulmonal: {
    nama: 'Vena pulmonal (4 buah)',
    desk: 'Empat vena — dua dari paru kanan, dua dari paru kiri — yang membawa darah kaya oksigen dari paru-paru masuk ke dinding belakang atrium kiri. Putar jantung ke belakang untuk melihat keempatnya.',
    peran: 'Satu-satunya vena yang membawa darah beroksigen.',
    ringkas: 'Empat pipa yang membawa darah beroksigen dari paru-paru masuk ke jantung.',
    kelompok: 'pembuluh',
    view: 'realistis',
    rhythm: 'normal',
  },
  atrium_kanan: {
    nama: 'Atrium kanan',
    desk: 'Ruang kanan atas yang menerima darah miskin oksigen dari vena kava superior, vena kava inferior, dan sinus koronarius, lalu meneruskannya lewat katup trikuspid ke ventrikel kanan. Di dinding atasnya terletak nodus SA.',
    peran: 'Penampung awal sirkulasi paru dan rumah bagi alat pacu alami jantung.',
    ringkas: 'Ruang atas kanan: tempat pertama darah masuk ke jantung sebelum dipompa ke paru-paru.',
    kelompok: 'serambi',
    view: 'konduksi',
    rhythm: 'fibrilasi_atrium',
  },
  atrium_kiri: {
    nama: 'Atrium kiri',
    desk: 'Ruang kiri atas yang menerima darah kaya oksigen dari empat vena pulmonal, lalu meneruskannya lewat katup mitral ke ventrikel kiri.',
    peran: 'Penampung sisi kiri; kontraksinya memberi dorongan akhir pengisian ventrikel kiri.',
    ringkas: 'Ruang atas kiri: tempat darah beroksigen dari paru-paru masuk sebelum dipompa ke tubuh.',
    kelompok: 'serambi',
    view: 'konduksi',
    rhythm: 'fibrilasi_atrium',
  },
  ventrikel_kanan: {
    nama: 'Ventrikel kanan',
    desk: 'Ruang kanan bawah berdinding lebih tipis yang memompa darah miskin oksigen ke arteri pulmonal menuju paru-paru. Tekanannya rendah karena paru-paru dekat dan tahanannya kecil.',
    peran: 'Pompa sirkulasi kecil (ke paru-paru).',
    ringkas: 'Ruang bawah kanan: pompa kecil yang mendorong darah ke paru-paru.',
    kelompok: 'bilik',
    view: 'konduksi',
    rhythm: 'normal',
  },
  ventrikel_kiri: {
    nama: 'Ventrikel kiri',
    desk: 'Ruang kiri bawah berdinding paling tebal — pompa utama yang mendorong darah kaya oksigen ke aorta untuk seluruh tubuh, sehingga bekerja pada tekanan tertinggi.',
    peran: 'Pompa sirkulasi besar (sistemik); fokus ektopik di ototnya adalah sumber PVC dan VT.',
    ringkas: 'Ruang bawah kiri: pompa utama yang mendorong darah ke seluruh tubuh.',
    kelompok: 'bilik',
    view: 'konduksi',
    rhythm: 'vt',
  },
  apeks: {
    nama: 'Apeks (ujung jantung)',
    desk: 'Ujung bawah jantung yang meruncing, dibentuk oleh ventrikel kiri dan menyimpang ke kiri pasien. Denyutnya dapat teraba di dinding dada sebagai iktus kordis.',
    peran: 'Titik paling ujung ventrikel kiri; arteri koroner LAD berakhir di sini.',
    ringkas: 'Ujung bawah jantung yang meruncing, dibentuk oleh ventrikel kiri.',
    kelompok: 'bilik',
    view: 'realistis',
    rhythm: 'normal',
  },
  koroner_lad: {
    nama: 'Arteri koroner LAD',
    desk: 'Cabang arteri koroner kiri (left anterior descending) yang turun di alur interventrikular depan sampai ke apeks, memberi makan dinding depan ventrikel kiri dan sebagian besar septum.',
    peran: 'Pembuluh koroner terpenting bagi ventrikel kiri; cabang diagonalnya menyuplai dinding anterolateral.',
    ringkas: 'Pembuluh yang memberi makan dinding depan jantung.',
    kelompok: 'pembuluh',
    view: 'realistis',
    rhythm: 'normal',
  },
  koroner_kiri: {
    nama: 'Arteri koroner kiri (batang utama)',
    desk: 'Batang utama arteri koroner kiri yang keluar dari pangkal aorta, lalu segera bercabang dua menjadi LAD (turun di alur interventrikular depan) dan arteri sirkumfleks (melingkari alur atrioventrikular ke belakang). Mesh ini geometri asli dari model Blood Vasculature HuBMAP.',
    peran: 'Sumber pasokan darah bagi sebagian besar ventrikel kiri dan atrium kiri.',
    ringkas: 'Pipa utama yang memasok darah ke sebagian besar jantung kiri.',
    kelompok: 'pembuluh',
    view: 'realistis',
    rhythm: 'normal',
  },
  sinus_koronarius: {
    nama: 'Sinus koronarius',
    desk: 'Vena besar pendek di alur atrioventrikular bagian belakang yang mengumpulkan darah dari vena-vena kardiaka, lalu mengosongkannya ke atrium kanan. Mesh ini geometri asli dari model Blood Vasculature HuBMAP.',
    peran: 'Muara utama aliran balik vena dari otot jantung itu sendiri.',
    ringkas: 'Pipa besar yang mengumpulkan darah sisa dari otot jantung.',
    kelompok: 'pembuluh',
    view: 'realistis',
    rhythm: 'normal',
  },
  vena_kardiaka: {
    nama: 'Vena kardiaka (vena jantung)',
    desk: 'Jaringan vena di permukaan jantung — vena kardiaka magna, media, parva, vena marginal kiri, vena posterior ventrikel kiri, dan vena oblik atrium kiri — yang berjalan mengikuti jalur arteri koroner dan mengalirkan darah sisa metabolisme otot jantung menuju sinus koronarius. Mesh ini geometri asli dari model Blood Vasculature HuBMAP.',
    peran: 'Drainase vena miokardium; berjalan berdampingan dengan arteri koroner.',
    ringkas: 'Jaringan pipa kecil yang membuang darah sisa dari otot jantung.',
    kelompok: 'pembuluh',
    view: 'realistis',
    rhythm: 'normal',
  },
  koroner_rca: {
    nama: 'Arteri koroner kanan (RCA)',
    desk: 'Arteri koroner kanan berjalan di alur atrioventrikular kanan memberi makan atrium kanan dan ventrikel kanan — dan pada kebanyakan orang juga menyuplai nodus SA dan nodus AV.',
    peran: 'Pasokan darah sistem konduksi; gangguannya dapat memicu blok AV.',
    ringkas: 'Pembuluh yang memberi makan jantung kanan — dan alat pacu jantungnya.',
    kelompok: 'pembuluh',
    view: 'realistis',
    rhythm: 'blok_av',
  },
  koroner_sirkumfleks: {
    nama: 'Arteri koroner sirkumfleks',
    desk: 'Cabang arteri koroner kiri yang melingkari alur atrioventrikular ke sisi kiri dan belakang jantung, memberi makan dinding lateral dan posterior ventrikel kiri serta atrium kiri.',
    peran: 'Pasokan dinding lateral ventrikel kiri.',
    ringkas: 'Pembuluh yang memberi makan dinding samping dan belakang jantung.',
    kelompok: 'pembuluh',
    view: 'realistis',
    rhythm: 'normal',
  },
  lemak: {
    nama: 'Lemak epikardium',
    desk: 'Lapisan lemak kekuningan di permukaan jantung, menumpuk terutama di alur atrioventrikular dan alur interventrikular mengikuti jalannya pembuluh koroner.',
    peran: 'Bantalan pelindung mekanis dan cadangan energi bagi otot jantung.',
    ringkas: 'Lapisan lemak kekuningan yang membungkus permukaan jantung.',
    kelompok: 'lain',
    view: 'realistis',
    rhythm: 'normal',
  },
  dinding_luar: {
    nama: 'Dinding jantung (miokardium)',
    desk: 'Permukaan luar massa otot jantung yang dipahat prosedural. Lapisan ototnya disebut miokardium — diapit epikardium di luar dan endokardium di dalam.',
    peran: 'Klik mode Katup & Dinding untuk melihat ketebalan dinding tiap ruang dari potongannya.',
    ringkas: 'Lapisan otot luar jantung, disebut miokardium.',
    kelompok: 'dinding',
    view: 'katup',
    rhythm: 'normal',
  },
  nodus_sa: {
    nama: 'Nodus SA (sinoatrial)',
    desk: 'Alat pacu alami jantung, terletak di dinding atrium kanan dekat muara vena kava superior. Sel-selnya menembak spontan paling cepat, sehingga dialah yang menentukan irama sinus normal.',
    peran: 'Titik awal setiap impuls normal — dari sinilah gelombang P dimulai.',
    ringkas: 'Alat pacu alami jantung: sumber detak yang menentukan irama normal.',
    kelompok: 'simpul',
    view: 'konduksi',
    rhythm: 'normal',
  },
  jalur_internodal: {
    nama: 'Jalur internodal',
    desk: 'Berkas serat di atrium kanan yang menghantarkan impuls dari nodus SA menyusuri atrium menuju nodus AV.',
    peran: 'Penghubung SA menuju AV di dalam atrium kanan.',
    ringkas: 'Kabel kecil di serambi kanan yang membawa impuls dari nodus SA ke nodus AV.',
    kelompok: 'jalur',
    view: 'konduksi',
    rhythm: 'normal',
  },
  bachmann: {
    nama: 'Berkas Bachmann',
    desk: 'Jembatan serat otot yang melintasi atap kedua atrium dari nodus SA ke atrium kiri, sehingga atrium kiri ikut terdepolarisasi hampir bersamaan dengan atrium kanan.',
    peran: 'Sinkronisasi kontraksi atrium kanan dan kiri.',
    ringkas: 'Jembatan yang menyamakan ketukan kedua serambi.',
    kelompok: 'jalur',
    view: 'konduksi',
    rhythm: 'normal',
  },
  nodus_av: {
    nama: 'Nodus AV (atrioventrikular)',
    desk: 'Gerbang satu-satunya antara atrium dan ventrikel. Ia sengaja menahan impuls selama 80–120 ms agar atrium selesai memompa sebelum ventrikel mulai berkontraksi — tahanan inilah yang tampak sebagai impuls berhenti sejenak di animasi.',
    peran: 'Penghasil interval PR dan pelindung ventrikel dari irama atrium yang terlalu cepat; bila rusak, terjadilah blok AV.',
    ringkas: 'Gerbang listrik antara serambi dan bilik — menahan impuls sejenak sebelum diteruskan.',
    kelompok: 'simpul',
    view: 'konduksi',
    rhythm: 'blok_av',
  },
  his: {
    nama: 'Berkas His',
    desk: 'Berkas pendek yang menembus kerangka fibrosa jantung dari nodus AV menuju septum — satu-satunya jembatan listrik normal antara atrium dan ventrikel.',
    peran: 'Awal jalur penghantar cepat menuju cabang berkas kanan dan kiri.',
    ringkas: 'Satu-satunya jembatan listrik dari nodus AV menuju bilik.',
    kelompok: 'jalur',
    view: 'konduksi',
    rhythm: 'blok_av',
  },
  cabang_kanan: {
    nama: 'Cabang berkas kanan',
    desk: 'Cabang penghantar yang menuruni sisi kanan septum interventrikular menuju ventrikel kanan dan otot papilarisnya.',
    peran: 'Aktivasi cepat dan serentak ventrikel kanan.',
    ringkas: 'Kabel cepat yang mengaktifkan bilik kanan.',
    kelompok: 'jalur',
    view: 'konduksi',
    rhythm: 'normal',
  },
  cabang_kiri: {
    nama: 'Cabang berkas kiri',
    desk: 'Cabang penghantar yang menuruni sisi kiri septum lalu menyebar lebar ke dinding ventrikel kiri yang besar dan tebal.',
    peran: 'Aktivasi cepat dan serentak ventrikel kiri.',
    ringkas: 'Kabel cepat yang mengaktifkan bilik kiri.',
    kelompok: 'jalur',
    view: 'konduksi',
    rhythm: 'normal',
  },
  // T-425: gabungan kedua cabang — chip label jalur tunggal 'cabang-berkas'
  // (LABEL_JALUR) dan tube bb_r/bb_l memakai satu entri ini.
  cabang_berkas: {
    nama: 'Cabang berkas (kanan & kiri)',
    desk: 'Dua cabang penghantar dari berkas His yang menuruni septum — cabang kanan menuju ventrikel kanan, cabang kiri menyebar lebar ke dinding ventrikel kiri yang besar dan tebal — sehingga kedua bilik teraktivasi cepat dan serentak.',
    peran: 'Aktivasi cepat dan serentak kedua ventrikel.',
    ringkas: 'Dua kabel cepat yang membawa impuls dari berkas His ke kedua bilik.',
    kelompok: 'jalur',
    view: 'konduksi',
    rhythm: 'normal',
  },
  purkinje: {
    nama: 'Serabut Purkinje',
    desk: 'Jaringan serat penghantar tercepat di jantung, menyebar seperti jaring di dinding dalam kedua ventrikel dan membuat seluruh ventrikel terdepolarisasi hampir serentak.',
    peran: 'Tahap akhir konduksi normal — menghasilkan kompleks QRS yang sempit dan kontraksi ventrikel yang sinkron.',
    ringkas: 'Jaring kabel tercepat di bilik, membuat seluruh bilik berkontraksi serentak.',
    kelompok: 'jalur',
    view: 'konduksi',
    rhythm: 'normal',
  },
  kent: {
    nama: 'Jalur Kent (jalur aksesori)',
    desk: 'Jembatan otot tambahan yang menghubungkan atrium langsung ke ventrikel, melewati nodus AV. Normalnya tidak ada; pada sindrom WPW ia membuat sebagian ventrikel terangsang lebih awal (gelombang delta, PR pendek) dan bisa menjadi lengan sirkuit SVT tipe AVRT.',
    peran: 'Penyebab pre-eksitasi WPW. Pilih irama WPW atau SVT untuk melihatnya menyala.',
    ringkas: 'Jembatan listrik tambahan yang tidak seharusnya ada — penyebab sindrom WPW.',
    kelompok: 'jalur',
    view: 'konduksi',
    rhythm: 'wpw',
  },
  fokus_ektopik: {
    nama: 'Fokus ektopik ventrikel',
    desk: 'Titik di otot ventrikel yang menembak sendiri di luar kendali nodus SA. Satu tembakan menghasilkan detak prematur (PVC); tembakan beruntun yang cepat dan mengambil alih irama menjadi takikardia ventrikel (VT).',
    peran: 'Sumber irama ventrikel abnormal pada PVC dan VT.',
    ringkas: 'Titik di otot bilik yang menembak sendiri di luar kendali alat pacu.',
    kelompok: 'bilik',
    view: 'konduksi',
    rhythm: 'vt',
  },
  sirkuit_flutter: {
    nama: 'Sirkuit flutter atrium',
    desk: 'Sirkuit makro-reentri yang berputar terus mengelilingi cincin katup trikuspid di atrium kanan sekitar 300 kali per menit. Nodus AV hanya meneruskan sebagian impuls (misalnya 2:1) sehingga ventrikel berdenyut sekitar 150 kali per menit.',
    peran: 'Menghasilkan gelombang gergaji khas atrial flutter di EKG.',
    ringkas: 'Putaran listrik yang berputar terus di serambi kanan — sumber atrial flutter.',
    kelompok: 'serambi',
    view: 'konduksi',
    rhythm: 'atrial_flutter',
  },
  katup_mitral: {
    nama: 'Katup mitral',
    desk: 'Katup dua daun antara atrium kiri dan ventrikel kiri. Terbuka saat pengisian agar darah masuk ke ventrikel, lalu menutup rapat saat ventrikel memompa agar darah tidak bocor balik ke atrium.',
    peran: 'Katup AV sisi kiri; daunnya ditahan otot papilaris lewat korda tendinea.',
    ringkas: 'Pintu dua daun antara serambi kiri dan bilik kiri.',
    kelompok: 'katup',
    view: 'katup',
    rhythm: 'normal',
  },
  katup_trikuspid: {
    nama: 'Katup trikuspid',
    desk: 'Katup tiga daun antara atrium kanan dan ventrikel kanan — pintu satu arah bagi darah miskin oksigen yang akan dipompa ke paru-paru.',
    peran: 'Katup AV sisi kanan; cincinnya menjadi poros sirkuit atrial flutter.',
    ringkas: 'Pintu tiga daun antara serambi kanan dan bilik kanan.',
    kelompok: 'katup',
    view: 'katup',
    rhythm: 'normal',
  },
  katup_aorta: {
    nama: 'Katup aorta',
    desk: 'Katup tiga daun semilunar di pangkal aorta. Terbuka saat ventrikel kiri memompa darah keluar, dan menutup saat ventrikel rileks agar darah di aorta tidak mengalir balik.',
    peran: 'Pintu keluar sirkulasi sistemik.',
    ringkas: 'Pintu keluar dari bilik kiri menuju aorta.',
    kelompok: 'katup',
    view: 'katup',
    rhythm: 'normal',
  },
  katup_pulmonal: {
    nama: 'Katup pulmonal',
    desk: 'Katup tiga daun semilunar di pangkal trunkus pulmonal. Terbuka saat ventrikel kanan memompa, menutup saat ventrikel rileks untuk mencegah aliran balik dari arteri pulmonal.',
    peran: 'Pintu keluar sirkulasi paru.',
    ringkas: 'Pintu keluar dari bilik kanan menuju paru-paru.',
    kelompok: 'katup',
    view: 'katup',
    rhythm: 'normal',
  },
  septum: {
    nama: 'Septum interventrikular',
    desk: 'Dinding otot tebal yang memisahkan ventrikel kiri dan ventrikel kanan. Bagian atasnya dilewati berkas His dan kedua cabang berkas, sehingga septum juga merupakan jalur listrik utama.',
    peran: 'Pemisah pompa kiri dan kanan sekaligus jalan tol konduksi.',
    ringkas: 'Dinding tebal yang memisahkan bilik kiri dan kanan.',
    kelompok: 'dinding',
    view: 'katup',
    rhythm: 'normal',
  },
  dinding_lv: {
    nama: 'Dinding ventrikel kiri (potongan)',
    desk: 'Cincin potongan ini menunjukkan dinding ventrikel kiri sebagai yang paling tebal di antara semua ruang — sekitar tiga kali dinding ventrikel kanan — karena harus memompa melawan tekanan seluruh tubuh.',
    peran: 'Ketebalan dinding mengikuti beban kerja: makin tinggi tekanan yang dilawan, makin tebal dindingnya.',
    ringkas: 'Potongan dinding bilik kiri — yang paling tebal di jantung.',
    kelompok: 'dinding',
    view: 'katup',
    rhythm: 'normal',
  },
  dinding_rv: {
    nama: 'Dinding ventrikel kanan (potongan)',
    desk: 'Cincin potongan dinding ventrikel kanan jauh lebih tipis daripada ventrikel kiri, karena ia hanya memompa ke paru-paru yang tekanannya rendah dan jaraknya dekat.',
    peran: 'Perbandingan langsung kenapa pompa paru tidak perlu setebal pompa sistemik.',
    ringkas: 'Potongan dinding bilik kanan — jauh lebih tipis daripada bilik kiri.',
    kelompok: 'dinding',
    view: 'katup',
    rhythm: 'normal',
  },
  dinding_atrium: {
    nama: 'Dinding atrium (potongan)',
    desk: 'Cincin potongan dinding atrium adalah yang paling tipis, karena atrium hanya mendorong darah sejauh katup menuju ventrikel tepat di bawahnya, bukan ke seluruh tubuh.',
    peran: 'Dinding ruang penampung, bukan pompa tekanan tinggi.',
    ringkas: 'Potongan dinding serambi — yang paling tipis di jantung.',
    kelompok: 'dinding',
    view: 'katup',
    rhythm: 'fibrilasi_atrium',
  },
  otot_papilaris: {
    nama: 'Otot papilaris',
    desk: 'Tonjolan otot berbentuk kerucut di dalam ventrikel — dua di ventrikel kiri, tiga di ventrikel kanan — yang menahan daun katup AV lewat korda tendinea, seperti tali parasut, agar katup tidak terdorong masuk ke atrium saat ventrikel memompa.',
    peran: 'Penjaga katup mitral dan trikuspid dari prolaps.',
    ringkas: 'Otot kecil di dalam bilik yang menahan katup lewat tali korda.',
    kelompok: 'otot',
    view: 'katup',
    rhythm: 'normal',
  },
  korda: {
    nama: 'Korda tendinea',
    desk: 'Tali fibrosa tipis yang menghubungkan tepi daun katup AV ke otot papilaris, menahan daun katup tepat pada posisi menutup ketika tekanan ventrikel naik.',
    peran: 'Tali parasut katup mitral dan trikuspid.',
    ringkas: 'Tali tipis yang menahan daun katup tetap menutup saat bilik memompa.',
    kelompok: 'otot',
    view: 'katup',
    rhythm: 'normal',
  },
};

/** Id bagian app (bilik/katup/septum/papilaris, dari klasifikasiMesh) → kunci info. */
export const PEMETA_BAGIAN_APP: Record<string, keyof typeof INFO_BAGIAN> = {
  ventricle_l: 'ventrikel_kiri',
  ventricle_r: 'ventrikel_kanan',
  atrium_l: 'atrium_kiri',
  atrium_r: 'atrium_kanan',
  katup_mitral: 'katup_mitral',
  katup_trikuspid: 'katup_trikuspid',
  katup_aorta: 'katup_aorta',
  katup_pulmonal: 'katup_pulmonal',
  septum: 'septum',
  otot_papilaris: 'otot_papilaris',
  // T-424: label jalur 'nodus-sa' (LABEL_JALUR HeartView3D) → kartu nodus
  // SA dibuka dari seksi mekanisme 'Jalur impuls'.
  'nodus-sa': 'nodus_sa',
  // T-425: keempat label jalur lain jadi tappable (Pressable) — peta kebab
  // → kunci info. 'cabang-berkas' memakai entri gabungan cabang_berkas.
  'nodus-av': 'nodus_av',
  'berkas-his': 'his',
  'cabang-berkas': 'cabang_berkas',
  'serabut-purkinje': 'purkinje',
  // T-425: chip mode khusus (LABEL_JALUR dinamis) — id kebab → kunci info.
  'fokus-ektopik': 'fokus_ektopik',
  'sirkuit-flutter': 'sirkuit_flutter',
};

// T-421: kunci pembuluh E.2 (PEMBULUH heartGeometry.ts) → kunci info.
export const PETA_PEMBULUH_PAHATAN: Record<string, keyof typeof INFO_BAGIAN> = {
  vessel_aorta: 'aorta',
  vessel_pulmonal: 'arteri_pulmonal',
  vessel_vcs: 'vena_kava_sup',
  vessel_vci: 'vena_kava_inf',
};

/**
 * Kunci INFO_BAGIAN untuk id bagian apa pun yang dikirim onPilihBagian.
 * T-425: dipakai kartu detail (kaitanIrama butuh kunci info, bukan id mentah
 * mesh/label — mis. 'ventricle_l' → 'ventrikel_kiri').
 */
export function kunciDariIdBagian(id: string): keyof typeof INFO_BAGIAN | undefined {
  const kunci = PEMETA_BAGIAN_APP[id];
  if (kunci) return kunci;
  // T-421: kunci pembuluh E.2 (Pahatan) — nama mentah PEMBULUH.
  const kunciPahatan = PETA_PEMBULUH_PAHATAN[id];
  if (kunciPahatan) return kunciPahatan;
  // T-425: id persis = kunci INFO_BAGIAN — label Pahatan memakai kunci info
  // langsung (aorta, atrium_kanan, nodus_sa, kent, dinding_lv, ...). Tanpa
  // langkah ini ~17 label Pahatan diketuk tanpa kartu (diam).
  if (id in INFO_BAGIAN) return id as keyof typeof INFO_BAGIAN;
  if (/ascending_aorta|aortic_arch/i.test(id)) return 'aorta';
  if (/pulmonary_trunk|pulmonary_artery/i.test(id)) return 'arteri_pulmonal';
  if (/superior_vena_cava/i.test(id)) return 'vena_kava_sup';
  if (/inferior_vena_cava/i.test(id)) return 'vena_kava_inf';
  if (/pulmonary_vein/i.test(id)) return 'vena_pulmonal';
  if (/left_coronary_artery/i.test(id)) return 'koroner_kiri';
  if (/anterior_descending|diagonal_branch/i.test(id)) return 'koroner_lad';
  if (/circumflex|marginal_branch|posterior_descending|posterior_left_ventricular/i.test(id))
    return 'koroner_sirkumfleks';
  if (/right_coronary|right_marginal/i.test(id)) return 'koroner_rca';
  if (/coronary_sinus/i.test(id)) return 'sinus_koronarius';
  if (/cardiac_vein|marginal_vein|posterior_vein|oblique_vein/i.test(id))
    return 'vena_kardiaka';
  return undefined;
}

/**
 * Info untuk id bagian apa pun yang dikirim onPilihBagian: id pasti dulu,
 * lalu nama mesh pembuluh GLB (regex = kelompokPembuluh HeartView3D).
 * T-425: id persis kunci INFO_BAGIAN ikut dicoba — label Pahatan memakai
 * kunci info langsung, dan label jalur kebab terpetakan di PEMETA.
 * Entri tanpa tap target di app (apeks, lemak, dinding_luar, ...) tetap
 * ada di INFO_BAGIAN sebagai cermin mockup; kembalikan undefined untuk id
 * yang tidak dikenal.
 */
export function infoDariIdBagian(id: string): InfoBagian | undefined {
  const kunci = kunciDariIdBagian(id);
  return kunci ? INFO_BAGIAN[kunci] : undefined;
}
