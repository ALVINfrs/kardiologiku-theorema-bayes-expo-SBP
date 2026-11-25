# GERBANG FASE 3: Deteksi pintar — 2026-11-25

Template PRD §17.1. Cabang: `fase-3-deteksi-pintar`. Setelah laporan ini,
**BERHENTI** dan menunggu persetujuan pemilik (merge ke `main` + tag
`fase-3-selesai` hanya setelah disetujui).

## Commit

`git log --oneline main..HEAD` — **16 commit**: 13 commit satu per task,
semua berawalan `T-xxx:`, ditambah 3 commit follow-up T-305 (DEC-57 +
DEC-58 + DEC-59, perbaikan ekspor PDF di Expo Go — bukan task baru):

- `ab4553d` T-201: teks loading jujur saat hash (follow-up DEC-53, Task 0)
- `3569860` T-301: pertanyaan adaptif (information gain)
- `5007e54` T-302: bagaimana kalau (what-if)
- `e8864f5` T-303: Tap Nadi
- `d033f4d` T-304: tren riwayat
- `ea2648a` T-305: ekspor PDF
- `14bdf42` T-306: wizard deteksi visual
- `4a9ffcb` T-307: saran tindakan di Hasil
- `e56d2b6` T-308: Tap Nadi visual + cerita penilaian (ekstensi, DEC-56)
- `24d8c26` T-309: wizard interaktif maksimal (ekstensi, DEC-56)
- `e13487f` T-310: Hasil visual interaktif (ekstensi, DEC-56)
- `ff0617b` T-311: Kenapa cerita lengkap (ekstensi, DEC-56)
- `59d3f20` T-312: what-if diperdetail (ekstensi, DEC-56)
- `d0a09cb` T-305: perbaiki ekspor PDF di Expo Go (follow-up, DEC-57)
- `fff8cc1` T-305: perbaiki ekspor PDF di Expo Go (follow-up, DEC-58)
- `1cbdd44` T-305: perbaiki ekspor PDF di Expo Go (follow-up, DEC-59)

Tidak ada task tanpa commit, tidak ada commit tanpa ID task.

## Perintah

Semua hijau, dijalankan ulang untuk gerbang ini (25 Nov 2026, setelah ekstensi):

- typecheck ✓ (`tsc --noEmit`)
- lint ✓ (`expo lint`, 0 error, 0 warning)
- cek:kelas ✓ (tidak ada kelas terlarang)
- test ✓ — **351 tes lulus** (vitest 161: engine/knowledge/sim/data/services/
  store/content/lib; jest 190: komponen, 32 suite), termasuk **12 kasus emas hijau**
  (T-104)
- `expo export --platform android` ✓ (bundle sukses, `dist/`)

## E2E (butir Fase 3, PRD §17.1)

**Tunnel Expo Go HIDUP** — `exp://tldwk5s-anonymous-8082.exp.direct:80`
(Metro 8082, `packager-status:running`, diverifikasi 25 Nov ~18:55 WIB;
server yang sama sejak restart ~17:09 WIB — link sama seperti yang dipakai
pemilik untuk tes Fase 1–2). Tapi E2E Fase 3 butuh pemilik sendiri di
HP-nya — belum dijalankan. Semua butir = **TIDAK DIJALANKAN**. Bukti
parsial dari tes unit dicatat di bawah sebagai bukti parsial — bukan
"lulus".

Catatan penomoran: plan Fase 3 menulis butir gerbang sebagai "(4) adaptif,
(5) what-if, (6) Tap Nadi, (7) tren, (8) PDF, (9) visual wizard, (11)
saran tindakan" — nomor itu **tidak cocok** dengan checklist E2E PRD §17
(di PRD, (4) = G01→AF, (5) = banner darurat, (6) = Kenapa, (7) =
simulasi, (8) = offline, (9) = pakar, (11) = dark mode). Yang dipakai di
bawah adalah penomoran PRD (Fase 3 wajib: **(12)** + tambahan khusus
fase); isinya sama (adaptif, what-if, Tap Nadi, tren, PDF, visual wizard,
saran tindakan).

| Butir | Hasil | Bukti |
| --- | --- | --- |
| (12) PDF terbuka dan berisi disclaimer | TIDAK DIJALANKAN | Tes unit: HTML memuat semua bagian §11.7 + `DISCLAIMER_LONG` (T-305, Vitest 7); `eksporPdf` menulis ulang base64 print ke dokumen experience lalu share dari sana + Toast bila gagal + log galat ke console (follow-up DEC-59, commit `1cbdd44`; DEC-57 gagal karena `Paths.cache` pohon cache yang sama; DEC-58 gagal karena move ditolak "Missing 'READ' permission"). PDF benar-benar dibuka di HP belum dites ulang setelah koreksi. |
| Pertanyaan adaptif memangkas jumlah pertanyaan pada G01 | TIDAK DIJALANKAN | Tes unit: G01 lanjutan ⇒ `gelombang_p` (gain 0,473); G01+`tidak_ada` ⇒ FA 95,7% (T-301, Vitest 9 + Jest 4). Jumlah pertanyaan di HP belum dihitung. |
| What-if konsisten | TIDAK DIJALANKAN | Tes unit: baris what-if = `infer` manual persis; `ritme:teratur` membalik top-1 (T-302, Vitest 6 + Jest 4); tidak menulis riwayat (spy). |
| Tap Nadi mengisi bpm/ritme | TIDAK DIJALANKAN | Tes unit: 10 ketukan 800 ms ⇒ 75 bpm + teratur, terisi ke wizard (T-303, Vitest 6 + Jest 5). Ketukan jari nyata di HP belum dites. |
| Tren riwayat tampil | TIDAK DIJALANKAN | Tes unit: 3 baris ⇒ polyline + hitungan per hipotesis + ringkasan aksesibel (T-304, Jest 3 + 1 layar). Tampilan grafik di HP belum dites. |
| Visual wizard (T-306, design doc) | TIDAK DIJALANKAN | Tes unit: ilustrasi per langkah + strip animasi + ketuk strip ritme/gelombang_p (T-306, Vitest 8 + Jest 7). Gambar + animasi Skia di HP belum dites. |
| Saran tindakan (T-307, design doc) | TIDAK DIJALANKAN | Tes unit: darurat/tinggi/sedang/rendah + tanpa nama obat (T-307, Vitest 6 + Jest 3). Kartu saran di HP belum dites. |
| Tap Nadi visual + cerita (T-308, ekstensi) | TIDAK DIJALANKAN | Tes unit: ilustrasi orang cek nadi + titik denyut + strip ketukan dari ketukan asli + kartu "Kenapa penilaiannya ini" (T-308, Vitest 6 + Jest 5). Ilustrasi + animasi denyut di HP belum dites. |
| Wizard interaktif maksimal (T-309, ekstensi) | TIDAK DIJALANKAN | Tes unit: 10 pola strip baru (bpm/qrs/pr/qtc) + 6 ilustrasi gejala + VisualLangkah di mode adaptif (T-309, Vitest 4 + Jest 4). Kartu strip + ilustrasi gejala di HP belum dites. |
| Hasil visual interaktif (T-310, ekstensi) | TIDAK DIJALANKAN | Tes unit: 12 pola strip irama + strip hero + top-3 bisa diketuk (T-310, Vitest 11 + Jest 5). Strip irama + baris yang bisa dibuka di HP belum dites. |
| Kenapa cerita lengkap (T-311, ekstensi) | TIDAK DIJALANKAN | Tes unit: judul + pendorong/pelemah berkalimat + tentang 12 irama + hidup sehat, tanpa nama obat (T-311, Vitest 5 + Jest 2). Seksi cerita di HP belum dibaca. |
| What-if diperdetail (T-312, ekstensi) | TIDAK DIJALANKAN | Tes unit: narasi per baris + `palingBerpengaruh` + strip mini + perbandingan sebelum/sesudah + ringkasan (T-312, Vitest 4 + Jest 3). Narasi + baris yang bisa dibuka di HP belum dites. |

## Matriks DoD

DoD khusus PRD §11.3–§11.7 + design doc T-306/T-307 (✓ = dibuktikan tes
otomatis; E2E HP tetap TIDAK DIJALANKAN di atas):

| Task | Butir DoD | Hasil |
| --- | --- | --- |
| T-301 | gain ≥ 0 | ✓ (Vitest: gain ≥ 0 per variabel) |
| T-301 | Memilih variabel paling informatif pada kasus uji | ✓ (G01 ⇒ gelombang_p, gain 0,473) |
| T-301 | Kondisi berhenti benar | ✓ (top ≥ 0,90; gain < 0,01; tak ada variabel tersisa — ketiganya dites) |
| T-301 | < 100 ms | ✓ (benchmark dengan warmup) |
| T-302 | Hasil = `infer` manual | ✓ (top-3 + selisih sama persis) |
| T-302 | Tidak menulis riwayat | ✓ (spy `simpan` tidak dipanggil; UI juga) |
| T-303 | Tes deret sintetis (teratur, loncat, kacau, ketukan salah) | ✓ (Vitest 6: keempat pola + < 8 ketukan + semua terbuang) |
| T-303 | Catatan tampil | ✓ (`TAP_NADI_NOTE` diuji tampil) |
| T-304 | State kosong ditangani | ✓ (baris kosong ⇒ state kosong, bukan crash) |
| T-304 | Ringkasan teks untuk pembaca layar tersedia | ✓ (`accessibilityRole="text"` + `accessibilityLabel` berisi ringkasan) |
| T-305 | PDF memuat semua bagian §11.7 + disclaimer | ✓ (Vitest: judul, tanggal, nama, mode, tabel jawaban, top 3, flag, saran, status+versi KB, `DISCLAIMER_LONG`, referensi) |
| T-305 | Bisa dibagikan | ✓ (`eksporPdf`: print (base64) → tulis ulang ke dokumen experience via expo-file-system → share, dialogTitle = nama file PRD; galat ditangkap + Toast `PDF_GAGAL` + log `[ekspor-pdf] galat:` di LayarHasil — follow-up DEC-59, commit `1cbdd44`) |
| T-305 | Hanya role User+ | ✓ (tombol hanya `can(peran, 'eksporPdf')`; tamu tidak melihat) |
| T-306 | Ilustrasi per langkah + strip animasi di langkah EKG | ✓ (Jest: ilustrasi denyut/gejala/risiko; `strip-animasi` di EKG) |
| T-306 | Ketuk-jawab hanya ritme + gelombang_p | ✓ (Jest: tekan strip memilih nilai; pertanyaan lain tetap kontrol lama) |
| T-306 | Tiap opsi strip berlabel teks + target ≥ 48dp | ✓ (label seed tampil; kartu `min-h-[48px]` + strip 64) |
| T-306 | Jawaban memetakan persis ke nilai kb-seed | ✓ (id nilai = id pola; 24 variabel + Bayes tak disentuh) |
| T-307 | Ringkas kenapa = 1–2 pendorong dari `pendorong()` | ✓ (Vitest: sama persis dengan 2 teratas `pendorong()`) |
| T-307 | Saran deterministik dari keparahan + red flag | ✓ (darurat/tinggi/sedang/rendah, 4 kasus) |
| T-307 | Peringatan menonjol (teks kanonik DESIGN §12) | ✓ (DISCLAIMER_SHORT di kotak peringatan dalam kartu saran) |
| T-307 | Tanpa nama/jenis obat spesifik | ✓ (tes memindai 21 nama obat di semua output — tidak ada) |
| Task 0 | Teks loading jujur saat hash (follow-up DEC-53) | ✓ (Jest: "Menghitung kunci keamanan… (10–15 detik…)" tampil saat memuat) |
| T-308 | Ilustrasi Tap Nadi + titik denyut beranimasi + strip ketukan dari ketukan asli | ✓ (Vitest: 10 ketukan ⇒ 10 puncak; Jest: ilustrasi + strip tampil; denyut dipinkan kehadirannya — animasi Reanimated tidak teramati di mock, hanya di HP) |
| T-308 | Kartu cerita penilaian dari `analisisKetukan` (tanpa karangan) | ✓ (Vitest: < 8 ketukan ⇒ hanya BELUM_CUKUP, tanpa angka bpm; ketukan terbuang dihitung) |
| T-309 | Semua 6 variabel kategori memakai kartu strip (16 pola) | ✓ (Vitest: 4 sifat pembeda pola baru; Jest: bpm/qrs/pr menekan strip memilih nilai) |
| T-309 | 6 ilustrasi gejala sebagai header pertanyaan biner; TriToggle tetap | ✓ (Jest: ilustrasi sesak tampil + TriToggle Ya/Tidak ada) |
| T-309 | Mode adaptif menampilkan visual pertanyaan yang disarankan | ✓ (Jest: saran qrs ⇒ VisualLangkah EKG + kartu strip tampil) |
| T-310 | 12 pola strip irama (sifat pembeda per pola) + `polaIrama` | ✓ (Vitest 11: puncak, lebar QRS, P/T, delta, ST, blok AV + pemetaan 12 id) |
| T-310 | Hero top-1 memakai strip irama + label ilustrasi pola | ✓ (Jest: `strip-animasi` + "Ilustrasi pola, bukan EKG pasien." di hasil segar dan detail riwayat) |
| T-310 | Top-3 bisa diketuk: strip + saran seed + tombol ke Kenapa | ✓ (Jest: top-1 terbuka default; ketuk flutter membuka strip + sarannya) |
| T-311 | Cerita dari pendorong + saran seed + acuan seed (tanpa karangan) | ✓ (Vitest: judul G01 + pendorong ritme + pelemah; `tentang.acuan` = seed persis untuk 12 hipotesis) |
| T-311 | Seksi cerita di atas 5 seksi hitungan; hitungan tidak berubah | ✓ (Jest: urutan DOM cerita sebelum rumus; 3 tes T-110 lama tetap hijau) |
| T-311 | Tanpa nama obat spesifik | ✓ (tes memindai 21 nama obat di output G01/G07/kosong — tidak ada) |
| T-312 | Narasi per baris dari angka infer (berubah/sama) | ✓ (Vitest: ritme:teratur menyebut top-1 baru + lama + pp; bpm:kurang_60 memakai template SAMA) |
| T-312 | `palingBerpengaruh` = |selisihPp| terbesar | ✓ (Vitest: G01/ritme ⇒ teratur; kosong ⇒ null) |
| T-312 | Baris bisa dibuka: strip mini (bila berpola) + banding sebelum/sesudah + ringkasan | ✓ (Jest: strip-mini-teratur tampil, biner tanpa strip, dua kolom Sebelum/Sesudah, ringkasan menyebut pertanyaan + label paling berpengaruh) |

DoD global §16.0:

| Butir | Hasil |
| --- | --- |
| `typecheck`, `lint`, `test` hijau | ✓ (351 tes) |
| Tidak ada hex/magic number visual di komponen (token); teks UI dari `strings.ts` | ✓ (`cek:kelas` hijau; semua string baru di `strings.ts`: `ADAPTIF_*`, `WHATIF_*`, `TAP_NADI_*`, `TREN_*`, `PDF_*`, `WIZARD_VISUAL_*`, `SARAN_*`, `CERITA_*`) |
| Disclaimer/banner wajib muncul di layar yang disyaratkan | ✓ (banner data estimasi + disclaimer di Hasil — kini di dalam kartu saran, tetap satu kemunculan) |
| Komponen interaktif punya `accessibilityLabel` dan target ≥ 48dp | ✓ (strip card + tombol ekspor + tombol telepon saran ber-label; kartu strip `min-h-[48px]`; baris Hasil + What-if memakai Pressable ber-label) |
| 12 kasus emas tetap hijau | ✓ (T-104, dalam 161 vitest) |
| `docs/PROGRESS.md` diperbarui; keputusan baru dicatat di `docs/DECISIONS.md` | ✓ (Task 0 + T-301 s.d. T-312 dicentang; DEC-54 s.d. DEC-59) |

## Temuan/risiko

- **Tap Nadi: mock jam global merusak interval (T-303, SUDAH DIPERBAIKI,
  commit `e8864f5`)**: tes UI gagal 3 ronde. Akar: (1) `Date.now()` di
  dalam updater `setWaktu` dipanggil ganda oleh React (20 panggilan untuk
  10 ketukan); (2) `performance.now()` dipakai 2442× oleh pewaktu internal
  RNTL selama 10 ketukan — mock jam global dirusak framework-nya sendiri.
  Perbaikan: jam diinjeksikan lewat prop `jam` (default
  `performance.now`), tes memakai jam palsu lokal; `selesai` diturunkan
  dari `detik` (bukan setState di effect — aturan
  `react-hooks/set-state-in-effect`). Pelajaran: jangan pernah mock jam
  global yang dipakai framework tes.
- **Ekspor PDF: dynamic import gagal di Jest (T-305, SUDAH DIPERBAIKI,
  commit `ea2648a`)**: `await import('expo-print')` melempar "dynamic
  import callback was invoked without --experimental-vm-modules" (sama
  seperti peringatan rencana T-202). Perbaikan: impor statis +
  `vi.mock` (Vitest) / `jest.mock` (Jest), pola T-202. **Nama file PRD
  SUDAH dipakai sebagai nama berkas (DEC-57, commit `d0a09cb`)** —
  sebelumnya `namaFilePdf` hanya dipakai sebagai `dialogTitle` berbagi;
  penamaan ulang kini dilakukan dengan memindah berkas via
  `expo-file-system` (butir DEC-54 tertutup). **Titik masuk satu**:
  tombol hanya di LayarHasil alur segar; detail riwayat belum ada tombol
  (bukti tersimpan belum dialirkan ke LayarHasil).
- **Ekspor PDF gagal total di Expo Go (DEC-57 GAGAL di HP, DIKOREKSI
  DEC-58, commit `fff8cc1`)**: pemilik 25 Nov ~19:00 WIB melaporkan
  ekspor PDF error semua. Log Metro (restart5.log) membuktikan 3×
  `ExpoSharing.shareAsync` ditolak — "Not allowed to read file under
  given URL." (`SharingModule.kt:101`); `printToFileAsync` tidak pernah
  galat (PDF berhasil dibuat, gagal di langkah share). Akar: expo-print
  menulis ke `cacheDir/Print` (cache mentah aplikasi) yang tidak
  diizinkan FilePermissionService Expo Go untuk dibaca expo-sharing.
  Perbaikan DEC-57 (`d0a09cb`): `expo-file-system` ~58.0.14 diinstal
  (atas perintah pemilik 25 Nov 19:06 WIB — di luar PRD §6.3);
  `eksporPdf` memindah PDF ke `Paths.cache` dengan nama file PRD
  (`overwrite: true`) lalu share dari sana; LayarHasil menangkap galat
  dan menampilkan Toast `PDF_GAGAL` (sebelumnya `void eksporPdf(...)`
  tanpa tangkapan → redbox uncaught). **DEC-57 ternyata GAGAL di HP
  pemilik (25 Nov ~19:31 WIB, Toast `PDF_GAGAL` tetap muncul)** —
  dibuktikan dari sumber terpasang: `Paths.cache` adalah
  `ExpoFileSystem.cacheDirectory`, pohon cache mentah yang sama dengan
  `cacheDir/Print`, BUKAN direktori experience. **Koreksi DEC-58
  (`fff8cc1`): PDF dipindah ke `Paths.document`
  (`appContext.persistentFilesDirectory` — di Expo Go itulah direktori
  dokumen experience yang diizinkan FilePermissionService); LayarHasil
  kini mencatat pesan galat asli ke console (`[ekspor-pdf] galat:`)
  agar langkah yang gagal ketahuan bila masih gagal. **DEC-58 ternyata
  JUGA gagal di HP pemilik (25 Nov ~19:44 WIB, Toast `PDF_GAGAL` tetap
  muncul)** — dan diagnostik DEC-58 membuktikan langkahnya: log Metro
  (restart7.log) menunjukkan `[ekspor-pdf] galat: Call to function
  'FileSystemFile.move' has been rejected. → Caused by: Missing 'READ'
  permission for accessing the file.` Akar (dari `FileSystemFile.kt`
  terpasang): setiap operasi FileSystemFile memanggil
  `validatePermission` (baca ⇒ READ, tulis ⇒ WRITE) via
  FilePermissionService — membaca sumber di `cacheDir/Print` di luar
  lingkup experience, jadi move/copy apa pun atas berkas print pasti
  ditolak. **Koreksi DEC-59 (`1cbdd44`): `eksporPdf` meminta
  `base64: true` dari `printToFileAsync` (base64 dikembalikan lewat
  bridge JS tanpa pemeriksaan izin berkas), lalu menulis ulang base64
  itu ke `Paths.document` dan membagikannya dari sana.** Tes: Vitest
  7/7 + Jest 4/4. **Butir E2E PDF tetap TIDAK DIJALANKAN** sampai
  pemilik mengetes ulang di HP. Catatan: soal izin penyimpanan yang
  ditanyakan pemilik — di Android modern berbagi lewat share sheet
  tidak butuh izin penyimpanan (akses diberikan lewat FileProvider);
  yang memblokir adalah pembatasan internal Expo Go, bukan izin yang
  belum diminta.
- **Skia di Jest: mock resmi terlalu berat; `jest.mock` gagal 2× (T-306,
  SUDAH DIPERBAIKI, commit `14bdf42`)**: setup resmi Skia butuh CanvasKit
  WASM + `testEnvironment` khusus. Percobaan `jest.mock` di `jest.setup.js`
  gagal karena plugin babel css-interop menulis ulang
  `require('react-native')` di dalam factory menjadi rujukan
  `_ReactNativeCSSInterop` yang tidak ada di sana. Perbaikan: manual mock
  `__mocks__/@shopify/react-native-skia.js` (otomatis untuk modul
  node_modules, tanpa factory) yang meneruskan prop path/start/end.
  Komponen Skia `Path`/`Line` **tidak menerima `testID`** (tipe Skia) —
  tes memakai testID fallback mock (`skia-path`/`skia-line`). Mock ini
  dipakai ulang Fase 4 (T-402).
- **Saran: bentuk `saranUntuk` menyimpang dari brief plan (T-307,
  dicatat sebagai ruling)**: brief menulis `saranUntuk(hasil)` satu
  param, tapi keparahan hanya ada di KB — jadi `saranUntuk(kb, deteksi)`
  (kb param pertama, konvensi `infer`/`pilihBerikutnya`); param deteksi
  bertipe struktural `{ hasil, flags }` agar engine tidak mengimpor
  services (hindari impor sirkular). Return ditambah field `kenapa`
  (2 pendorong teratas) agar tes engine bisa meminkan butir (f).
  **Red flag menaikkan tingkat**: `segera` ⇒ minimal `tinggi`;
  `waspada` tidak menaikkan.
- **Tunnel mati ~17:09 WIB (bundle gagal, status tetap 200) — SUDAH
  DIRRESTART, link sama**: diperbaiki dengan stop server + clear cache +
  restart (catatan MEMORY 25 Nov ~17:09 WIB); server saat ini hidup
  (`packager-status:running`, diverifikasi gerbang ini). EMFILE bisa
  berulang bila cache membesar (limit fd 4096, tidak bisa dinaikkan).
- **Push GitHub masih ditunda pemilik**: pemilik 25 Nov ~17:09 WIB
  bertanya 3× soal push langsung / bypass connector — jawabannya tidak
  bisa (aturan connector melarang auth terpisah); pemilik menunda bundle
  lagi ("ntar", "jangan") — **JANGAN buat bundle sampai pemilik
  memerintah**. Remote masih di commit Fase 0 (`5e0e22d`); bundle
  berikutnya membawa c62a65d + tag fase-0-selesai + fase-1-selesai +
  fase-2-selesai + semua commit Fase 3.
- **Follow-up login lambat (Task 0, SELESAI)**: teks loading jujur
  "Menghitung kunci keamanan… (10–15 detik di perangkat ini)" kini tampil
  di Setup Admin + Login saat hash; iterasi PBKDF2 tetap 100k (§6.4);
  log diagnosis DEC-46/DEC-50 **tetap dipertahankan** sebagai instrumen
  timing (per Task 0).
- **Gerbang DITAHAN untuk ekstensi (DEC-55, 25 Nov ~17:54 WIB)** — pemilik
  memerintahkan gerbang ditahan dan 5 task tambahan dikerjakan dulu
  (T-308 s.d. T-312, DEC-56, B+C condong C). Laporan ini diperbarui
  setelah ekstensi selesai; status tetap TERBUKA; merge + tag
  `fase-3-selesai` tetap ditunda sampai pemilik menyetujui + E2E HP.
- **Tap Nadi: animasi denyut tidak teramati di Jest (T-308, dicatat
  sebagai ruling)**: shared value Reanimated tidak teramati lewat mock —
  tes meminkan kehadiran titik denyut (termasuk saat reduceMotion
  dipaksa); animasi berdenyutnya sendiri hanya bisa dibuktikan di HP
  pemilik.
- **`unmount()` RNTL meracuni `screen` (T-310, SUDAH DIPERBAIKI,
  commit `e13487f`)**: tes reduceMotion gagal "Unable to find skia-path"
  setelah tes sebelumnya memanggil `unmount()` — lolos saat dijalankan
  sendiri. Perbaikan: tanpa `unmount()` (render kedua menggantikan yang
  pertama di `screen`, catatan T-107). Pelajaran: jangan pakai `unmount()`
  antar tes di file yang sama.
- **Teks ganda di layar Hasil (T-310, SUDAH DIPERBAIKI, commit
  `e13487f`)**: baris top-1 yang terbuka default menampilkan saran seed
  yang sama dengan kartu hero (`SARAN_AF` 2×) dan tombol Kenapa yang
  sama labelnya — tes hero lama dan tes tombol Kenapa diubah ke
  `getAllByText` ×2 dan `findByLabelText`. Perilaku layar tidak berubah.
- **Narasi what-if mengandung "pp" (T-312, SUDAH DIPERBAIKI, commit
  `59d3f20`)**: tes lama T-302 `getByText(/pp/)` menemukan 2 elemen
  (selisih + narasi) — diubah ke pola utuh `/^[+-]?\d[\d,]* pp$/`.
- **`POLA_NILAI` dilengkapi + di-export (T-312, dicatat sebagai
  ruling)**: peta kini 16 entri (ritme + gelombang_p ditambahkan) agar
  TabelWhatIf memakai satu peta yang sama; fallback `?? (n.id as
  PolaStrip)` di WizardDeteksi dipertahankan sebagai pengaman.
- **Param `deteksi` di `ceritaHasil` bertipe struktural (T-311, dicatat
  sebagai ruling)**: pola yang sama dengan `saranUntuk` (T-307) agar
  engine tidak mengimpor services.
- **E2E HP — SELESAI (lihat Addendum E2E HP)** — pemilik 25 Nov ~19:53 WIB menyatakan semua aman di HP (verdict umum LULUS, termasuk tes ulang ekspor PDF setelah DEC-59); baris per-butir sengaja tidak dibalik (preseden Fase 1/2).
- **Penomoran butir E2E di plan Fase 3 tidak cocok dengan PRD §17**
  (lihat catatan di atas tabel E2E) — yang dipakai laporan ini adalah
  penomoran PRD; isinya sama.

## Addendum E2E HP (25 Nov ~19:53 WIB, setelah gerbang diperbarui)

Pemilik menyatakan di chat: "Oke aman semua e2e aman" — verdict umum:
**LULUS di HP**, termasuk tes ulang ekspor PDF setelah koreksi DEC-59
(base64). Baris E2E per-butir di atas sengaja TIDAK dibalik — pemilik
tidak melaporkan hasil per-butir (preseden Fase 1/2: verdict umum
saja). Temuan/risiko: tidak ada temuan baru dari E2E ini.

## Keputusan baru

- **DEC-54** — T-305: instalasi `expo-print` + `expo-sharing` (PRD §6.3);
  nama file PRD dipakai sebagai `dialogTitle` berbagi (penamaan ulang
  butuh `expo-file-system`, di luar §6.3, belum dilakukan); titik masuk
  satu = tombol di LayarHasil alur segar; impor statis (bukan dynamic
  import); referensi PDF = acuan top-3; saran PDF = `saran` hipotesis
  teratas + pesan tiap red flag.
- **DEC-55** — Gerbang Fase 3 DITAHAN atas perintah pemilik 25 Nov
  ~17:54 WIB; status laporan tetap TERBUKA; merge + tag `fase-3-selesai`
  ditunda sampai T-308 s.d. T-312 selesai.
- **DEC-56** — Ekstensi Deteksi Super Interaktif (T-308 s.d. T-312, B+C
  condong C): gambar tidak menyesatkan (aturan B); tanpa video; 7 gambar
  baru hasil generate (1 Tap Nadi + 6 gejala); strip digambar (Skia);
  penjelasan hanya dari angka Bayes / saran seed / 10 acuan seed; artikel
  panjang 12 irama tetap Fase 5 (T-511).
- **DEC-57** — Follow-up T-305: ekspor PDF di Expo Go diperbaiki dengan
  `expo-file-system` ~58.0.14 (di luar PRD §6.3, atas perintah pemilik);
  PDF dipindah ke `Paths.cache` dengan nama file PRD sebelum dibagikan;
  galat ditangkap + Toast `PDF_GAGAL` di LayarHasil; butir nama-file
  DEC-54 tertutup. **DIKOREKSI oleh DEC-58** (Paths.cache ternyata pohon
  cache yang sama — gagal di HP pemilik 25 Nov ~19:31 WIB).
- **DEC-58** — Koreksi DEC-57: PDF dipindah ke `Paths.document`
  (direktori dokumen experience, bukan cache mentah) sebelum dibagikan;
  pesan galat asli dicatat ke console (`[ekspor-pdf] galat:`) untuk
  diagnosis bila masih gagal. **DIKOREKSI oleh DEC-59** (move ditolak
  "Missing 'READ' permission" di HP pemilik 25 Nov ~19:44 WIB).
- **DEC-59** — Koreksi DEC-58: PDF ditulis ulang dari base64 print ke
  `Paths.document` (tanpa membaca berkas print sama sekali); berkas
  print yang tertinggal di `cacheDir/Print` dibiarkan (cache).
- **DEC-60** — Gerbang Fase 3 DITUTUP 25 Nov ~19:53 WIB atas verdict E2E
  HP pemilik (umum, LULUS — termasuk tes ulang ekspor PDF DEC-59);
  merge `fase-3-deteksi-pintar` → `main` + tag `fase-3-selesai`.

## Status

**DITUTUP 2026-11-25 ~19:53 WIB (DEC-60)** — merge `fase-3-deteksi-pintar`
→ `main` + tag `fase-3-selesai` selesai. E2E HP: verdict umum pemilik
LULUS (lihat Addendum E2E HP); baris per-butir tetap TIDAK DIJALANKAN
(pemilik tidak melaporkan per-butir).
