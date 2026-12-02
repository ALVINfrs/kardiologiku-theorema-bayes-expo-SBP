# Gerbang Fase 4 — Simulasi 3D + EKG

Tanggal laporan: 2026-11-26 ~00:30 WIB.
Branch: `fase-4-simulasi` @ `7dc45af` (main = `4abb69d`).
Status: **DITUTUP 2026-12-02 ~13:13 WIB — E2E HP lulus umum (verdict
Alvin), merge + tag `fase-4-selesai` (DEC-63, lihat §7).**

## 1. Cek commit

`git log --oneline main..HEAD` — 13 komit, semua berawalan ID task,
tanpa komit tanpa ID:

| Komit | Task |
|---|---|
| 26948c1 | T-400: spike 3D GLB (>=30fps, go) |
| 544b125 | T-401: irama dan BeatScheduler (12 irama, deterministik) |
| 877f839 | T-402: EkgSynth + EkgStrip (Skia, sinkron jadwal) |
| 995f9d3 | T-403: geometri jantung + KonduksiModel (data murni, tes volume) |
| 38c216b | T-404: HeartView 2D (fallback permanen, SVG) |
| 10e40ce | T-405: HeartView 3D (GLB + konduksi + gestur, fallback 2D) |
| a799fdf | T-406: layar Simulasi (daftar + pemutar, sinkron) |
| 8db061f | T-407: mode khusus (WPW, AVRT, AF, flutter, ektopik, blok) |
| 8b32b60 | T-408: haptic, reduceMotion, toggle 3D/2D |
| 9544e05 | T-411: perbaikan fallback 3D + paritas UI Simulasi mockup |
| e382818 | T-410: tur terpandu per irama |
| 28ea19c | T-409: revisi posisi puncak gelombang P |
| 7dc45af | T-409: validasi morfologi dan performa |

Urutan eksekusi menyimpang dari nomor plan (T-411 → T-410 → T-409)
sesuai plan yang disetujui. T-409 terdiri dari 2 komit sesuai plan
(revisi parameter = komit terpisah).

## 2. Perintah (di HEAD gerbang, 7dc45af)

| Perintah | Hasil | Bukti |
|---|---|---|
| `npm run typecheck` | 0 | /tmp/t409-gate-typecheck.txt |
| `npx eslint src/ app/` | 0 error, 0 warning | /tmp/t409-gate-lint.txt |
| `npm run cek:kelas` | OK | /tmp/t409-gate-cek.txt |
| `npm test` | vitest 232 + jest 248 = **480 tes**, semua hijau (38 suite jest) | /tmp/t409-gate-full.txt |
| `npx expo export --platform android` | OK, dist 20M | /tmp/t409-export2.txt |

Catatan: `npx expo export` tanpa `--platform` GAGAL di bundle web
(`wa-sqlite.wasm` tak ter-resolve) — masalah lama, bukan regresi
Fase 4; target web memang tidak ada (DEC-01). Rute terverifikasi
adalah `--platform android` (sama seperti T-410/T-411).

## 3. E2E HP (PRD §17.1) — status per butir

| # | Butir | Status | Bukti |
|---|---|---|---|
| 1 | Spike GLB tampil + fps ≥ 30 | **LOLOS** | Screenshot Alvin 25 Nov 20:28 WIB: "Model tampil", FPS 57 (±50 saat zoom maks.) |
| 2 | 12 irama berdetak sinkron (jantung + EKG + haptic) | BELUM DIJALANKAN | Menunggu E2E HP |
| 3 | Putar/jeda/kecepatan/langkah-per-detak | BELUM DIJALANKAN | Menunggu E2E HP |
| 4 | Ketuk bagian → kartu info | BELUM DIJALANKAN | Checklist T-411 menunggu verdict Alvin |
| 5 | Ikuti impuls + zoom + reset kamera | BELUM DIJALANKAN | Checklist T-411 menunggu verdict Alvin |
| 6 | Mode WPW/AVRT/AF/flutter/blok | BELUM DIJALANKAN | Menunggu E2E HP |
| 7 | Tur terpandu lengkap 12 irama | BELUM DIJALANKAN | Menunggu E2E HP |
| 8 | Fallback 2D (toggle + otomatis) | BELUM DIJALANKAN | Perbaikan T-411 menunggu verdict di perangkat |
| 9 | reduceMotion | BELUM DIJALANKAN | Menunggu E2E HP |
| 10 | Masuk dari Hasil membuka irama teratas | BELUM DIJALANKAN | Menunggu E2E HP |
| 11 | Strip hero Beranda | BELUM DIJALANKAN | Menunggu E2E HP |

Tidak ada butir yang ditulis "lulus" tanpa dijalankan. Checklist
T-411 (buka Simulasi, diam 10 dtk → 3D tetap 3D; tekan Putar → tetap
3D; cubit zoom jalan; ketuk ventrikel kiri → kartu detail muncul)
tercakup butir 4, 5, dan 8.

**Tunnel untuk E2E:** server restart10 mati ±23:48 WIB (tunnel
terputus 2× lalu proses hilang; tanpa EMFILE — cache 26.989 file).
Restart11 (26 Nov ±00:15 WIB) SEHAT: "Tunnel ready", Metro di 8082
(MainThread PID 5603), bundle dev 200 (20.501.423 byte) berisi penanda
T-409 (`PUNCAK_P_SETELAH_ATRIA_MS`, `atriaMs / 1000 + 0.04`) dan T-411
(`SIMULASI_2D_OTOMATIS`). Link tetap
`exp://tldwk5s-anonymous-8082.exp.direct:80`. `@expo/ngrok` global
sempat hilang dan diinstal ulang (`@expo/ngrok@4.1.3`).

## 4. Matriks DoD

### Per task (PRD §12, Lampiran E, plan Fase 4)

| Task | DoD | Status |
|---|---|---|
| T-400 | Spike: GLB tampil di Expo Go, fps ≥ 30, keputusan go/no-go tercatat | ✓ GO (57 fps; DEC-61) |
| T-401 | 12 IramaSpec §12.3 + BeatScheduler deterministik (seed) + event §12.5 | ✓ |
| T-402 | sintesisEkg §12.4 + EkgStrip Skia sinkron satu `getTime` + strip hero Beranda | ✓ (glow/kalibrasi DESIGN §10 belum — kesenjangan, §5) |
| T-403 | heartGeometry E.2/E.3 verbatim + KonduksiModel + tes volume < 1,12 | ✓ |
| T-404 | HeartView 2D fallback permanen (SVG) | ✓ |
| T-405 | HeartView 3D GLB + jalur konduksi + gestur + fallback otomatis saat gagal/fps rendah | ✓ (E.8: 3 SEBAGIAN → ditutup T-407/T-409) |
| T-406 | Daftar 12 irama + pemutar §12.6 (putar/jeda, kecepatan, langkah, label, kaliper, reset kamera, haptic) + Hasil → /simulasi/<top1> | ✓ |
| T-407 | Visual mode khusus: WPW (delta + Kent), AVRT (loop), AF (wavelet), flutter (loop), ektopik, blok (berhenti di AV) | ✓ |
| T-408 | Haptic di VENT_START + reduceMotion (langkah manual) + toggle 3D/2D di Pengaturan | ✓ |
| T-411 | Akar masalah fallback palsu diperbaiki (fpsPenjaga: clamp + ukur saat bermain + warm-up + log/keterangan + pulih via toggle) + paritas UI mockup (kartu detail, readouts, tap badge, legenda, sorotan, cubit zoom, urutan layout) | ✓ |
| T-410 | Tur terpandu 12 irama (naskah hanya dari seed + §12.1/§12.2/§12.5; seek berurutan; jeda + lanjutkan) | ✓ |
| T-409 | SIM-VALIDASI.md + revisi parameter bila perlu (1 revisi: posisi puncak P) + profil performa | ✓ |

### Global (§16.0)

| Butir | Status |
|---|---|
| typecheck/lint/test hijau | ✓ (§2) |
| Lint 0 error DAN 0 warning | ✓ (§2) |
| Tanpa hex/magic number di komponen (token saja) | ✓ (cek:kelas hijau) |
| Teks UI dari `strings.ts` | ✓ |
| Disclaimer/banner wajib (SIMULASI_NOTE, "Data estimasi") | ✓ |
| `accessibilityLabel` + target sentuh ≥ 48dp | ✓ |
| 12 kasus emas tetap hijau | ✓ (Fase 1; tidak disentuh Fase 4) |
| PROGRESS.md diperbarui | ✓ (T-400 s.d. T-411, T-410, T-409) |
| Keputusan baru di DECISIONS.md | ✓ (DEC-61 spike, DEC-62 kamera/skala; DEC-63 dicadangkan untuk penutupan gerbang ini) |

## 5. Kesenjangan yang diketahui (dibawa ke Fase 5/6 atau tindak lanjut)

1. EkgStrip: glow (BlurMask) + kotak kalibrasi + label "25 mm/s ·
   10 mm/mV" (DESIGN §10) belum diimplementasikan.
2. Label 3D adalah overlay statis — tidak mengikuti rotasi (DEC-62).
3. Keselarasan visual jalur konduksi terhadap dinding GLB yang
   anatomis — perlu dicek di perangkat (E2E §3 butir 2/5).
4. QT blok_av memakai RR atrium, bukan RR ventrikel (SIM-VALIDASI
   §4.3) — tindak lanjut beatSchedule.
5. Galat startup SQLite `db.ts:47` (temuan T-411, bukan cakupan Fase 4).

## 6. Yang belum diputuskan / menunggu Alvin

1. ~~**E2E HP 11 butir (§3)**~~ — **SELESAI 2026-12-02**: verdict umum
   Alvin "Oke amann cuii ini semua udahan" (13:08 WIB) + persetujuan
   eksplisit tutup gerbang 13:09 WIB. Baris per-butir §3 sengaja TIDAK
   dibalik (preseden Fase 1/2/3).
2. ~~**Persetujuan merge + tag `fase-4-selesai`**~~ — **SELESAI
   2026-12-02**: merge fase-4-simulasi → main + tag fase-4-selesai
   (lihat §7 Penutupan gerbang).
3. Fase 5 (Edukasi/kuis/pakar) — butuh brainstorm + plan + persetujuan
   terpisah; belum dimulai.

## Addendum — T-412 (26 Nov ~01:00 WIB, setelah laporan ini ditulis)

Perintah Alvin (main chat 25 Nov 22:23 WIB): tab Simulasi harus 3D-first
sama persis mockup. Yang dikerjakan: badan pemutar diekstrak verbatim ke
`src/ui/sim/PemutarSimulasi.tsx`; route `[irama].tsx` jadi wrapper tipis;
tab Simulasi kini merender panggung langsung (bukan daftar 12 kartu);
pemilih irama dropdown ala `rhythmSelect` mockup, pertama di Card
kontrol. Komit `T-412` (ke-14 di branch ini, di luar 13 komit §1).
Verifikasi T-412: typecheck 0, lint 0/0, cek:kelas OK, `npm test` 483
hijau (vitest 232 + jest 251), expo export --platform android OK
(dist 20M). Penyelidikan fallback dinyatakan selesai (tidak ada jalur
silent tersisa — keterangan + log + pemulihan; spinner saat GLB memuat);
verifikasi perangkat tinggal E2E butir 4/5/8.

**Dampak pada E2E:** butir §3 dijalankan pada tab BARU — buka tab
Simulasi langsung menampilkan panggung (Irama Sinus Normal) + pemilih
irama; ganti irama lewat dropdown di Card kontrol. Deep link
`/simulasi/[id]` dari Hasil/Edukasi tetap jalan. Gerbang TETAP TERBUKA;
merge + tag `fase-4-selesai` tetap menunggu E2E HP + persetujuan Alvin.

## Addendum — T-413 (26 Nov ~01:15 WIB, setelah laporan ini ditulis)

Perintah Alvin (main chat 25 Nov 22:24 WIB): strip EKG harus punya
kertas EKG beneran kayak mockup + penjelasan sedetail mockup. Yang
dikerjakan: kisi kertas penuh (kecil 3,5dp + tebal 17,5dp, dua arah)
di atas lembar putih `surface`, pulsa kalibrasi 1 mV + teks '1 mV',
label skala '25 mm/s · 10 mm/mV' (pemutar + strip hero Beranda);
panel "Apa yang terjadi?" kini menampilkan deskripsi seed + cerita
mekanisme per irama (12 kalimat mockup, terverifikasi vs seed +
§12.2/§12.5 + spec). Komit `T-413` (ke-15 di branch ini, di luar
13 komit §1 + T-412). Verifikasi T-413: typecheck 0, lint 0/0,
cek:kelas OK, `npm test` 495 hijau (vitest 241 + jest 254), expo
export --platform android OK (dist 20M). Kesenjangan yang tetap:
glow BlurMask (mock Skia tidak mengekspornya).

**Dampak pada E2E:** butir 2 (12 irama berdetak sinkron) dan 11
(strip hero Beranda) kini dinilai terhadap strip berkisi; butir 7
(tur terpandu) dan panel "Apa yang terjadi?" dinilai terhadap
penjelasan yang lebih lengkap. Gerbang TETAP TERBUKA.

## Addendum — T-414 (26 Nov ~09:15 WIB, setelah laporan ini ditulis)

Perintah Alvin (main chat 26 Nov 08:25–08:30 WIB, 7 screenshot):
panggung 3D di Expo Go jelek (model pucat, tidak ada impuls listrik)
dibanding mockup web; samakan persis. Akar masalah: jalur konduksi
berada di luar grup putar (tidak ikut putar, offset hilang), material
bilik pucat transparan di atas kertas terang, tidak ada overlay emas,
panggung transparan, label teks polos, judul tertutup status bar.
Yang dikerjakan: jalur + penanda masuk ke dalam grup putar (skala
hanya untuk mesh GLB; lookAt ikuti-impuls lewat `posisiDunia`);
material ala mockup (bilik MeshPhysicalMaterial warna asli GLB
#962D2A + clearcoat 0,5, opacity realistis 1 / konduksi 0,22 /
potongan 0,13; pembuluh art/ven Physical + koroner Standard,
berdenyut mengikuti detak); overlay emas selalu terlihat saat Jalur
Listrik ON (tube depthTest false, simpul emas, bola impuls emas +
halo); panggung gelap TokenWarna.panggung + radius 12 + border 1,5;
label chip gelap + dot emas + 5 label jalur; padding atas pemutar =
16 + tinggi status bar. Komit `T-414` (ke-16 di branch ini).
Verifikasi T-414: typecheck 0, lint 0/0, cek:kelas OK, `npm test`
510 hijau (vitest 245 + jest 265), expo export --platform android
OK (dist 20M). Kesenjangan yang tetap: label belum proyeksi/
leader-line ala mockup (DEC-62); glow BlurMask (mock Skia tidak
mengekspornya).

**Dampak pada E2E:** butir 2 (sinkron jantung + EKG + haptic), 4
(ketuk bagian → kartu info), 5 (ikuti impuls + zoom + reset +
PUTAR — jalur kini harus ikut jantung), 6 (mode khusus), dan 8
(fallback 2D) WAJIB diuji ulang terhadap panggung baru; judul
tidak lagi tertutup status bar. Gerbang TETAP TERBUKA; merge + tag
`fase-4-selesai` tetap menunggu E2E HP + persetujuan Alvin.

## Addendum — T-415 (26 Nov ~10:45 WIB, setelah laporan ini ditulis)

Perintah Alvin (main chat 26 Nov 10:15 WIB, prioritas 1): kamera di Expo
Go susah diatur — cubit zoom kadang ke arah yang salah, tombol
zoom/reset kadang tidak bisa dipencet. Akar masalah: (1) kamera hanya
diterapkan di `useFrame` sementara Canvas `frameloop='demand'` saat
jeda — pemutar mount dalam keadaan jeda, jadi zoom/putar/reset yang
mengubah ref tidak terlihat sampai ada render lain; (2) rotasi memakai
`g.dx` kumulatif sehingga satu seretan langsung mentok di batas; (3)
zoom aditif, bukan rasio seperti mockup. Yang dikerjakan: frameloop
kini SELALU 'always' (Ruling R1 — menyimpang dari huruf PRD E.5 demi
paritas mockup); rotasi delta inkremental; zoom rasio ala mockup
(cubit z×lama/baru, tombol z×0,72 / z×1,38, clamp 3,4–12); tombol
zoom/reset mengakhiri ikuti-impuls (endFollow mockup). Komit `T-415`
(ke-17 di branch ini). Verifikasi T-415: typecheck 0, lint 0/0,
cek:kelas OK, `npm test` 525 hijau (vitest 256 + jest 269), expo
export --platform android OK (dist 20M).

**Dampak pada E2E:** butir 5 (ikuti impuls + zoom + reset) dinilai
ulang terhadap kamera baru: cubit zoom harus mengikuti jari (renggang
= masuk, rapat = keluar) di semua level zoom, seret putar harus halus
tanpa meloncat, tombol +/−/reset harus langsung terasa walau simulasi
dijeda. Gerbang TETAP TERBUKA.

## Addendum — T-416 (26 Nov ~11:10 WIB, setelah laporan ini ditulis)

Perintah Alvin (main chat 26 Nov 10:15 WIB, prioritas 2): impuls listrik
di Expo Go kurang jelas geraknya — di mockup bola impuls jelas jalan dari
SA ke mana-mana. Akar masalah: (1) pemutar mount dalam keadaan jeda
(efek ganti-irama memanggil `setBerjalan(false)`) padahal mockup
`playing=true` dari awal dan `setRhythm` tidak menyentuh `playing`;
(2) hanya SATU bola emas — mockup punya dua (impBall jalur utama +
impBall2 jalur sekunder: bachmann, cabang kanan, Purkinje kanan); (3)
nodus tidak berdenyut skala — mockup 1,55 saat aktif, denyut
1+0,18·sin; plus cacat lama `nodeAktif` (AV_EXIT di masa depan tidak
dihitung sehingga nodus AV praktis tidak pernah menyala). Yang
dikerjakan: autoplay (store default `berjalan=true`; efek pemutar hanya
reset jam, ganti irama tidak stop — Ruling R2, menyimpang dari PRD §12.6
demi paritas mockup; reduceMotion tetap diam); bola emas kedua
(`posisiImpulsKedua`, mesh `impuls-emas-kedua-3d` di overlay emas);
denyut nodus (`skalaNodus` + `jendelaNodus` — memperbaiki cacat AV);
halo berdenyut (`skalaHalo`). Komit `T-416` (ke-18 di branch ini).
Verifikasi T-416: typecheck 0, lint 0/0, cek:kelas OK, `npm test` 544
hijau (vitest 270 + jest 274), expo export --platform android OK (dist
20M). E2E butir (2) "12 irama berdetak sinkron (jantung + EKG +
haptic)" kini dinilai terhadap autoplay + dua bola + nodus berdenyut;
catatan: autoplay + chip Haptic ON (default) berarti getar tiap detak
sejak tab dibuka — bisa dimatikan lewat chip. Gerbang TETAP TERBUKA;
merge + tag `fase-4-selesai` tetap menunggu E2E HP + persetujuan Alvin.

## Addendum — T-417 (26 Nov ~11:35 WIB, setelah laporan ini ditulis)

Perintah Alvin (main chat 26 Nov 10:15 WIB, prioritas 3): fungsi mode
Realistis / Katup / Konduksi itu apa — buat tiap mode jelas fungsinya
dan jalan persis kayak mockup. Akar masalah: (1) dua chip independen
(tembusPandang + potongan terpisah) memungkinkan kombinasi yang tidak
ada di mockup (mockup: 3 tombol eksklusif + setView tunggal), dan
default app adalah Konduksi padahal mockup default Realistis; (2)
fungsi tiap mode tidak dijelaskan di UI. Yang dikerjakan: satu state
`modeTampilan` ('realistis' | 'konduksi' | 'katup', default
'realistis'); 3 Chip eksklusif + keterangan fungsi mode aktif di bawah
kontrol (Realistis = jantung utuh seperti aslinya; Konduksi = dinding
tembus pandang supaya jalur listrik terlihat; Katup & dinding = potongan
memperlihatkan katup, septum, otot papilaris). Perilaku ketiga mode
sendiri sudah benar dan diverifikasi tes (jalur dalam hanya di
Konduksi, overlay emas di semua mode, opacity bilik 1 / 0,22 / 0,13).
Komit `T-417` (ke-19 di branch ini). Verifikasi T-417: typecheck 0,
lint 0/0, cek:kelas OK, `npm test` 547 hijau (vitest 270 + jest 277),
expo export --platform android OK (dist 20M). E2E butir (6) "mode
WPW/AVRT/AF/flutter/blok" kini dinilai dengan default Realistis +
keterangan mode. Gerbang TETAP TERBUKA; merge + tag `fase-4-selesai`
tetap menunggu E2E HP + persetujuan Alvin.

## Addendum — T-418 (26 Nov ~12:00 WIB, setelah laporan ini ditulis)

Perintah Alvin (main chat 26 Nov 10:15 WIB, prioritas 4): kalau jantung
3D belum ke-load, tampilkan status loading yang jelas ("Memuat 3D
jantung..."); kalau gagal load, tampilkan fallback yang jelas juga
(bukan layar kosong / diam-diam jadi 2D). Akar masalah: (1) cabang
memuat hanya ActivityIndicator + accessibilityLabel — teks tidak
dirender terlihat, jadi di koneksi lambat stage tampak kosong; mockup
punya overlay gelap + spinner + teks tebal + sub-teks; (2) cabang gagal
hanya satu Text kecil di atas 2D — mudah terlewat; mockup punya status
error jelas + fallback eksplisit. Yang dikerjakan: memuat = panggung
gelap + spinner emas + teks "Memuat jantung 3D…" + sub-teks "Model
jantung dan pembuluh sedang dimuat dari perangkat."; gagal = banner
jelas ("Model 3D gagal dimuat — menampilkan 2D." + "Tampilan 2D
menampilkan irama yang sama dan tetap bisa diketuk untuk info.") di
atas jantung 2D. Tanpa tombol coba-lagi (mockup tidak punya; aset lokal
via expo-asset). Komit `T-418` (ke-20 di branch ini). Verifikasi T-418:
typecheck 0, lint 0/0, cek:kelas OK, `npm test` 549 hijau (vitest 270 +
jest 279), expo export --platform android OK (dist 20M). E2E butir (8)
"fallback 2D (toggle + otomatis)" kini dinilai terhadap banner gagal +
status memuat yang terlihat (uji cold open: tutup app, buka Simulasi).
Gerbang TETAP TERBUKA; merge + tag `fase-4-selesai` tetap menunggu E2E
HP + persetujuan Alvin.

## Addendum — T-419 (26 Nov ~12:25 WIB, setelah laporan ini ditulis)

Perintah Alvin (main chat 26 Nov 10:15 WIB, prioritas 5): penjelasan
harus jauh lebih lengkap — kenapa ini, kenapa itu, kenapa iramanya
begini, kenapa EKG-nya begitu — yang benar-benar mencerminkan
mekanismenya, plus semua fiturnya benar-benar jalan; isi penjelasan
hanya dari seed + referensi, jangan mengarang penjelasan medis. Yang
dikerjakan: modul baru `src/content/mekanismeIrama.ts` — 12 irama × 3
seksi (Jalur impuls: ke mana impuls pergi / apa yang rusak; Kenapa
EKG-nya begitu; Kenapa angkanya begitu — Denyut/PR/QRS/QTc), tampil di
panel "Apa yang terjadi?" di bawah ciri. Isi hanya dari seed
deskripsi/saran + PRD §12.2/§12.3/§12.4/§12.5 + SIM-VALIDASI.md +
ciriIrama.ts (jejak sumber per irama di komentar modul); angka = nilai
spec §12.3; scan 21 nama obat = 0; SIMULASI_NOTE tetap. Komit `T-419`
(ke-21 di branch ini). Verifikasi T-419: typecheck 0, lint 0/0,
cek:kelas OK, `npm test` 554 hijau (vitest 274 + jest 280), expo
export --platform android OK (dist 20M). Seri T-415..T-419 selesai
(5 komit); "semua fiturnya benar-benar jalan" = T-415 kamera + T-416
impuls + T-417 mode + T-418 loading/fallback + T-419 panel, diverifikasi
suite penuh + E2E HP Alvin. Gerbang TETAP TERBUKA; merge + tag
`fase-4-selesai` tetap menunggu E2E HP + persetujuan Alvin.

## Addendum — T-420 (26 Nov ~11:45 WIB, setelah laporan ini ditulis)

Perintah Alvin (main chat 26 Nov 10:18 WIB, addendum — bagian 2 dari
satu paket): kontrol samain persis kayak mockup — cek langsung path
mockup web, samakan semua kontrolnya persis (posisi, tampilan, dan
perilaku tombol-tombolnya), jangan interpretasi sendiri. Yang
dikerjakan: urutan kontrol = `.sim-controls` mockup (pemilih →
Putar/Jeda → Ikuti → kecepatan → mode besar → Jalur/Pembuluh/Ledakkan/
Label → Reset kamera); teks tombol disalin verbatim dari mockup
(termasuk emoji); tombol mode besar 54px; chip solid ala
`.ctl-btn.on`; Ikuti kini lerp kamera 0,10 ke arah impuls + offset,
berakhir setelah satu detak RR penuh atau 7 detik lalu memulihkan
kamera; tombol zoom lingkaran 48px font 27; reset pindah dari overlay
panggung ke kontrol pemutar; tampilkanLabel + ledakkan jadi tombol
(ledakkan: bagian menjauh sepanjang arah pusatnya × 0,55, lerp 0,12);
infoBagian 40 entri kini membawa view/rhythm mockup sehingga kartu
detail punya tombol irama terkait + lihat mode; legenda 10 entri
dengan warna mockup (termasuk Lemak epikardium); PUTAR_Y_AWAL −0,35
→ −0,30. Kontrol PRD-only (Detak berikut, Tur, strip-label, kaliper,
Haptic) dipertahankan setelah blok mockup. Komit `T-420` (ke-22 di
branch ini). Verifikasi T-420: typecheck 0, lint 0/0, cek:kelas OK,
`npm test` 578 hijau (vitest 286 + jest 292; 24 tes baru), expo
export --platform android OK (dist 20M). Gerbang TETAP TERBUKA; merge
+ tag `fase-4-selesai` tetap menunggu E2E HP + persetujuan Alvin.

## Addendum — T-421 (26 Nov ~12:50 WIB, setelah laporan ini ditulis)

Perintah Alvin (main chat 26 Nov 10:18 WIB, addendum — R3 dari satu
paket): sumber prosedural = renderer E.2 di T-421; sesudah T-421
GLB-gagal → Pahatan, bukan 2D; fallback fps tetap 2D. Yang dikerjakan:
renderer 3D prosedural dari `heartGeometry.ts` (4 bilik = bola E.2
skala/posisi/rotZ + 4 pembuluh E.2 sebagai tabung; overlay konduksi
sama; material MeshPhysicalMaterial heartRest, clearcoat 0,55, opacity
bilik 1 / 0,45 katup / 0,15 konduksi ala muscleMat mockup, pembuluh
0,22 saat tembus / 1 bila tidak); toggle sumber 'Sumber: GLB asli' /
'Sumber: Pahatan' (baris chip solid setelah kecepatan, sebelum mode;
chip GLB nonaktif bila gagal); GLB-gagal → Pahatan + banner cadangan +
status persisten di bawah stage; ledakkan hanya saat sumber GLB; label
pahatan per mode verbatim LABEL_SETS mockup (realistis 9 / konduksi 10
/ katup 9); tap mesh/label pahatan → info bagian yang sama (vessel_aorta
→ aorta dst). Cutaway katup prosedural (stretch: clipping plane +
valveGroup) tidak dikerjakan — dicatat sebagai follow-up, bukan gerbang.
Komit `T-421` (ke-23 di branch ini). Verifikasi T-421: typecheck 0,
lint 0/0, cek:kelas OK, `npm test` 593 hijau (vitest 295 + jest 298;
15 tes baru), expo export --platform android OK (dist 20M). Gerbang
TETAP TERBUKA; merge + tag `fase-4-selesai` tetap menunggu E2E HP +
persetujuan Alvin.

## Addendum — T-422 (26 Nov ~13:15 WIB, setelah laporan ini ditulis)

Perintah Alvin (main chat 26 Nov 10:18 WIB, addendum — bagian 3 dari
satu paket): animasi impuls samain persis kayak mockup (kecepatan,
arah, sinkron dengan detak + strip EKG). Yang dikerjakan (audit per
cabang ditulis dulu di ledger SDD): (a) penugasan bola cabang di-swap —
bola UTAMA BbR + bola KEDUA BbL (dulu terbalik); (b) fase Purkinje bola
dihapus — kedua bola menahan di ujung cabang sampai VENT_START+50 ms
lalu hilang, aktivasi ventrikel dibawa glow ruang; (c) AF: bola di AV
bila detak ventrikel jalan, else hilang (wavelet tetap lewat dot
terpisah); flutter: bola di AV bila detak ventrikel jalan, else di
loop; blocked: bola AV berkedip sin(t·18) > −0,3; ektopik: bola di
fokus selama VENT_START+150 ms; (d) SA hold 60 ms mockup TIDAK
diimplementasikan literal — jendela atrium app hanya 60 ms (R2),
dicatat jujur di laporan akhir; (e) teks fase kini deskriptif ala
mockup ('Nodus AV menahan impuls (interval PR)', 'Berkas His → cabang
berkas → Purkinje', 'Ventrikel terdepolarisasi (QRS)', 'Repolarisasi
ventrikel (gelombang T)', + per mode khusus). Kecepatan absolut ms
TIDAK bisa sama persis dengan mockup (mockup R di 0,30 dtk vs PRD
VENT_START=PR) — yang disamakan struktur fase, penugasan bola,
jendela visibilitas relatif, aturan nodus/halo, dan cabang mode khusus;
sinkron dengan strip app sendiri yang utama. Komit `T-422` (ke-24 di
branch ini). Verifikasi T-422: typecheck 0, lint 0/0, cek:kelas OK,
`npm test` 605 hijau (vitest 304 + jest 301; 12 tes baru), expo
export --platform android OK (dist 20M). Gerbang TETAP TERBUKA; merge
+ tag `fase-4-selesai` tetap menunggu E2E HP + persetujuan Alvin.

## Addendum — T-423 (26 Nov ~13:45 WIB, setelah laporan ini ditulis)

Loading % nyata + fallback GL-tak-tersedia (addendum Alvin 26 Nov 10:18 WIB,
bagian 1). Progres unduh GLB kini BYTE NYATA 0–100 (bukan stage palsu):
modul murni `progresMuat` (jantung 0–50, pembuluh 50–100, parse 100,
total tak diketahui → tengah tahap); `useMuatGlb` mengembalikan
`{data, gagal, progres, fase}` dan mengunduh sequential via
`File.downloadFileAsync` (API baru expo-file-system 58, `onProgress`
bytesWritten/totalBytes) — brief meresepkan `createDownloadResumable`,
tapi itu API legacy yang di versi terinstal melempar saat runtime
(`legacyWarnings.d.ts`); deviasi ini dicatat jujur, intent brief (byte
nyata) tetap terpenuhi. Berkas lokal (bundled, produksi) disalin tanpa
jaringan. Overlay memuat mengikuti pola mockup line 1945: teks tebal
'Memuat jantung 3D… X% dari berkas lokal assets/heart.glb' (pembuluh:
'…assets/blood-vasculature.glb'; parse: 'Memproses model 3D…') +
status per berkas ('Jantung … · Pembuluh …' dst). Fallback GL:
error boundary baru `BatasGalatGl` membungkus Canvas — throw saat
render (log HP Alvin: 'GL is currently not available') → 2D + banner
'WebGL tidak tersedia di perangkat ini — menampilkan 2D.' (peta
fallback akhir: GLB-gagal → Pahatan T-421; GL-tak-tersedia/fps → 2D +
banner). PENTING untuk E2E: bila 'Debug Remote JS' masih ON di Expo Go,
GL tetap mati — 2D kini tampil (bukan layar kosong), tapi matikan Remote
JS dulu untuk menguji 3D. Verifikasi T-423: typecheck 0, lint 0/0,
cek:kelas OK, `npm test` 613 hijau (vitest 309 + jest 304; 9 tes baru),
expo export --platform android OK (dist 20M). Gerbang TETAP TERBUKA;
merge + tag `fase-4-selesai` tetap menunggu E2E HP + persetujuan Alvin.

## Addendum — T-424 (26 Nov ~14:15 WIB, setelah laporan ini ditulis)

EKG interaktif + penjelasan edukatif interaktif (addendum Alvin 26 Nov
10:18 WIB, bagian 4 — item terakhir seri T-420..T-424). Ketuk strip EKG
→ lompat ke titik itu + jeda + kartu info gelombang ('Gelombang P /
Kompleks QRS / Gelombang T / Di antara gelombang' + nilai mV + waktu +
1 kalimat makna dari §12.2). Ketiga seksi mekanisme bisa diketuk:
'Jalur impuls' → awal detak (nodus SA menembak) + kartu nodus SA +
label jalurnya berbingkai emas; 'Kenapa EKG-nya begitu' → marker
P/QRS/T menyala di strip; 'Kenapa angkanya begitu' → QRS + marker QRS
disorot emas + kartu info QRS. Seret/scrub tidak dibuat (brief:
ketuk saja) — tiap gerak seret akan me-render ulang seluruh pemutar.
Koreksi kebenaran sekalian: detak ektopik (PVC/VT) tidak lagi dapat
garis/label P hantu, dan FA tidak pernah dilabeli 'P' (tidak ada
gelombang P diskret). Verifikasi T-424: typecheck 0, lint 0/0,
cek:kelas OK, `npm test` 630 hijau (vitest 319 + jest 311; 17 tes
baru), expo export --platform android OK (dist 20M). Seri T-420..T-424
SELESAI di kode. Gerbang TETAP TERBUKA; merge + tag `fase-4-selesai`
tetap menunggu E2E HP + persetujuan Alvin.

Addendum T-425 — penjelasan bagian super edukatif (26 Nov, addendum 10:19 WIB):
Kartu detail bagian kini 3 seksi eksplisit (Apa itu? / Fungsinya /
Hubungannya dengan irama yang sedang berjalan) + 1 kalimat awam pembuka.
Isi hanya restatement seed + PRD §12 + mekanismeIrama (tanpa klaim/angka
klinis baru, tanpa nama obat). Semua bagian yang bisa diketuk membuka
kartu: perbaikan resolver (label Pahatan kini resolve — dulu ~17 label
diketuk tanpa kartu), 5 label jalur jadi tappable, + 3 chip mode khusus
(Kent di WPW/SVT, fokus ektopik di PVC/VT, sirkuit flutter di flutter).
Tidak diubah: onClick mesh overlay tidak ditambah (R3F memicu onClick
semua mesh di sepanjang ray — marker interior akan membajak ketuk
permukaan); jalur internodal/bachmann tetap tanpa tap target (tanpa label
di mockup); tampilan 2D tidak berubah. Verifikasi T-425: typecheck 0,
lint 0/0, cek:kelas OK, `npm test` 647 hijau (vitest 329 + jest 318;
17 tes baru), expo export --platform android OK (dist 20M). Seri
T-420..T-425 SELESAI di kode. Gerbang TETAP TERBUKA; merge + tag
`fase-4-selesai` tetap menunggu E2E HP + persetujuan Alvin.

Addendum T-426 — jantung kelihatan di panggung gelap (26 Nov, laporan
11:38 WIB): akar masalahnya bukan gagal load — mesh GLB render tapi tak
terbaca (warna asli GLB jauh lebih gelap dari warna T-405, panggung flat
gelap, cuma satu lampu arah). Perbaikan: lampu fill + rim ala mockup,
panggung jadi warna pusat gradien mockup, latar scene dijamin terang
lewat warna background Canvas. Mode Konduksi tetap 0,22 (mockup-exact,
ghost by design). Verifikasi T-426: typecheck 0, lint 0/0, cek:kelas OK,
`npm test` 649 hijau (vitest 329 + jest 320; 2 tes baru), expo export
--platform android OK (dist 20M). Seri T-420..T-426 SELESAI di kode.
Gerbang TETAP TERBUKA; merge + tag `fase-4-selesai` tetap menunggu E2E
HP + persetujuan Alvin.

Addendum T-427 — keluhan screenshot 12:34 (26 Nov): impuls kuning kurang bagus, label tak bisa dipencet, putar tak smooth, label nabrak + ketutup tombol zoom, strip EKG tak mentok pojok. Akar masalah: kilau impuls berubah biner (mockup lerp 0,35/frame); ambang PanResponder 5 px mencuri ketuk (mockup 12 px) + kartu detail di bawah lipatan sehingga ketuk yang berhasil tampak tak terjadi apa-apa; batas putar y ±1,0 (mockup ±1,6) tanpa inersia; tiga peta label tanpa layout; strip dibatasi min(320, width−48) + padding root. Perbaikan: modul murni gerakanHalus + tataLabel (port layout mockup: cap 11, PATH_OFF, zoom-zone push, garis penunjuk), putar halus + inersia + kilau lerp di useFrame, kartu detail digulir + berkedip emas saat dibuka, strip selebar layar. Verifikasi T-427: typecheck 0, lint 0/0, cek:kelas OK, `npm test` 669 hijau (vitest 345 + jest 324; 20 tes baru), expo export --platform android OK (dist 20M). Seri T-420..T-427 SELESAI di kode. Catatan jujur: label MASIH statis (tidak mengikuti putaran — celah DEC-62); timing bola impuls tetap sinkron PRD/strip (R2). Gerbang TETAP TERBUKA; merge + tag `fase-4-selesai` tetap menunggu E2E HP + persetujuan Alvin.

Addendum T-428 — bola impuls BESAR + jelas, gerak kebaca (26 Nov, perintah 12:39 WIB): bola/halo ×2 (0,062→0,124; halo 0,115→0,23; bola ≈14 px di HP) karena kamera mockup identik app — bedanya hanya lebar panggung (470 vs 320 px); tahan kedua bola sampai VENT_END (paritas fase mockup: hilang 50 ms setelah puncak R); jejak 6 hantu emas mengikuti bola utama (reset tiap ganti jalur). Transit TAK BISA dilambatkan dalam ms (timing PRD §12.1 sinkron strip — R2); yang membaik ukuran, durasi tampak, dan jejak. Verifikasi T-428: typecheck 0, lint 0/0, cek:kelas OK, `npm test` 675 hijau (vitest 349 + jest 326; 6 tes baru), expo export --platform android OK (dist 20M). Seri T-420..T-428 SELESAI di kode. Gerbang TETAP TERBUKA; merge + tag `fase-4-selesai` tetap menunggu E2E HP + persetujuan Alvin.

Addendum T-429 — strip hero Beranda full-bleed (26 Nov, perintah 12:59 WIB): strip Simulasi sudah mentok tepi sejak T-427 (diverifikasi — route tanpa padding); yang diperbaiki kini strip hero Beranda (rumus lama min(320, width−48) dalam px-6 → pembungkus beranda-strip-penuh margin −24 + lebar layar). Verifikasi T-429: typecheck 0, lint 0/0, cek:kelas OK, `npm test` 676 hijau (vitest 349 + jest 327; 1 tes baru), expo export --platform android OK (dist 20M). Gerbang TETAP TERBUKA; merge + tag `fase-4-selesai` tetap menunggu E2E HP + persetujuan Alvin.

Addendum T-430 — semua label bisa diketuk (26 Nov, nudge 13:00 WIB): hitSlop 12 di semua chip label (area ketuk ~52dp; visual chip ~28dp di bawah 48dp DoD — penyebab ketukan meleset tak ter-register yang tersisa setelah T-427); tes baru menekan SEMUA 9 chip yang tampil (4 bilik + 5 jalur) + assert hitSlop + onPilihBagian id kebab. Verifikasi T-430: typecheck 0, lint 0/0, cek:kelas OK, `npm test` 677 hijau (vitest 349 + jest 328; 1 tes baru), expo export --platform android OK (dist 20M). Seri T-420..T-430 SELESAI di kode. Gerbang TETAP TERBUKA; merge + tag `fase-4-selesai` tetap menunggu E2E HP + persetujuan Alvin.

Addendum T-431 — label melayang mengikuti putaran + warna merah pekat ala mockup (26 Nov, perintah 13:30 + 13:32 WIB, 2 screenshot perbandingan app 13:26 vs mockup 13:27): label kini diproyeksikan 3D→2D tiap frame (modul murni proyeksiLabel.ts — matematika = THREE.Vector3.project < 0.5px; arah pandang dari quaternion kamera, bukan titik lookAt; penulis di akhir useFrame → proyeksiRef, versi naik hanya bila berubah > 0.5px; pembaca LapisanLabel lewat rAF — hanya LapisanLabel yang re-render, Canvas tidak tersentuh; first paint statis) + sapuan vertikal mockup di tataLabel (TINGGI_CHIP 24, hitSlop tetap 12 = 48dp) + label pembuluh Aorta + Arteri pulmonal di mode realistis (set realistis = 11 label seperti mockup) + warna: ambient 0.5 #FFE9E2, key 1.15 [2.5,3,4], exposure 1.12, antialias, bidang latar gradasi radial (parameter cahaya/warna kini ANGKA PERSIS mockup; berhenti gradasi di theme.ts WARNA_GRADASI_PANGGUNG — tes theme memindai hex termasuk komentar). Impuls: radius tube jalur app 0.025 = mockup — tidak ada perubahan; bola T-428 (x2 + hold + jejak) sudah di bundle sejak 14:02, setelah screenshot Alvin. Verifikasi T-431: typecheck 0, lint 0/0, cek:kelas OK, TOTAL 705 hijau (vitest 371 + jest 334; baru: proyeksiLabel 10, gradasiPanggung 7, tataLabel 5, HeartView3D 2, theme 1), expo export --platform android OK (dist 20M). Temuan di luar cakupan (dicatat, bukan dikerjakan): offset frame E.3 0.30 — jangkar jalur/label app 0.30 lebih tinggi relatif ke pusat jantung dibanding mockup (bola SA app 0.84 di atas pusat vs mockup 0.54); memperbaiki frame menggeser bola impuls + tube jalur + sinkron EKG — tanyakan dulu ke Alvin. Gerbang TETAP TERBUKA; merge + tag `fase-4-selesai` tetap menunggu E2E HP + persetujuan Alvin — vonis warna + label mengikuti putaran hanya dari screenshot HP Alvin.

Addendum T-432 — pesan ramah saat Debug Remote JS aktif (2 Des, perintah 08:56 WIB "Coba"): redbox "GL is currently not available (Have you enabled remote debugging?)" di HP Alvin 08:52 — akar: Debug Remote JS nyala → JS jalan di Chrome, bukan Hermes → expo-gl throw di callback event _onSurfaceCreate (bukan render) → error boundary tidak menangkap → redbox; 3D mati → label melayang T-431 tak terlihat + kontrol lemot (JS lewat bridge). Perbaikan: deteksi heuristik mesin (dev && HermesInternal === undefined, modul murni debugJarakJauh.ts) + HeartView tidak pernah me-mount GLView saat aktif → 2D + banner "Debug Remote JS sedang aktif — jantung 3D tidak bisa tampil." + cara mematikan (goyang HP → matikan Debug Remote JS → tutup Expo Go → buka lagi tautan); dihitung tiap render, pulih sendiri saat debugging dimatikan (reload app). Verifikasi T-432: typecheck 0, lint 0/0, cek:kelas OK, TOTAL 711 hijau (vitest 375 + jest 336; baru: debugJarakJauh 4, HeartView 2), expo export --platform android OK (dist 20M); jest.setup.js kini menandai HermesInternal = {} (model perangkat Hermes normal). Gerbang TETAP TERBUKA; merge + tag `fase-4-selesai` tetap menunggu E2E HP + persetujuan Alvin.

Addendum T-433 — loading GLB jujur + tahan overlay sampai frame pertama (2 Des, laporan 08:59 WIB: 100% lalu blank 1–2 menit): progres hanya byte unduh (100% saat unduh pembuluh selesai, padahal parse + Box3 belum jalan) + loading unmount saat setData (Canvas baru mount, frame pertama belum keluar → layar hitam). Perbaikan: fase 'parse' sejak sebelum loadAsync ("Memproses model 3D…" tanpa % palsu) + log waktu tiap tahap + overlay TAHAN sampai frame pertama (teks "Menampilkan jantung 3D…" bila data ada tapi frame belum keluar). ENOENT scandir '<root>/heart3d' di log ditelusuri BUKAN dari HP (curl Muse sendiri 08:52, URL salah) — serving GLB sehat. Verifikasi T-433: typecheck 0, lint 0/0, cek:kelas OK, TOTAL 713 hijau (vitest 375 + jest 338; baru 2), expo export --platform android OK (dist 20M). Gerbang TETAP TERBUKA; merge + tag `fase-4-selesai` tetap menunggu E2E HP + persetujuan Alvin.

Addendum T-434 — kontrol 3D selalu bisa dipencet sesudah ketuk label (2 Des, laporan 08:59 WIB): akar utama gulir T-427 ke kartuY-8 membuat panggung 320 px hilang seluruhnya dari layar; akar kedua tombol zoom anak heart-gesture View (ketuk ber-gerak ≥12px dicuri PanResponder). Perbaikan: target gulir kartuY-8-128 (128 px panggung tetap terlihat, kedua tombol zoom di layar) + tombol zoom pindah ke luar heart-gesture View; hitSlop 12 chip utuh. Verifikasi T-434: typecheck 0, lint 0/0, cek:kelas OK, TOTAL 719 hijau (vitest 379 + jest 340; baru: gulirKartu 4, Simulasi 1, HeartView3D 1), expo export --platform android OK (dist 20M). Gerbang TETAP TERBUKA; merge + tag `fase-4-selesai` tetap menunggu E2E HP + persetujuan Alvin.

Addendum T-435 — diagnostik frame pertama lanjutan (2 Des, update 09:04 WIB: saat blank 1–2 menit CUMA label 3D yang muncul, GLB tidak): data sudah ke-load (label GLB hanya bila data ada) — bukan stall unduh/parse; bukan Pahatan (tak ada bentuk jantung sama sekali) — Canvas mount, frame GL belum mempresentasikan mesh; label saat blank = first paint statis (proyeksiRef baru ditulis di akhir useFrame). Perbaikan: log frame kedua "frame pertama terpresentasi (siklus frame 1: Xms)" + log sekali LapisanLabel "label statis — proyeksiRef null". Pengurangan biaya frame pertama hanya sesudah log mengukur. Verifikasi T-435: typecheck 0, lint 0/0, cek:kelas OK, TOTAL 721 hijau (vitest 379 + jest 342; baru 2), expo export --platform android OK (dist 20M). Gerbang TETAP TERBUKA; merge + tag `fase-4-selesai` tetap menunggu E2E HP + persetujuan Alvin.

Addendum T-436 — ambang fallback fps 30 → 15 (2 Des, perintah 09:41 WIB: "kalau Masih 17 20 mah biarin 3d model"): akar: guard T-411 FPS_MIN=30 — HP Alvin jalan 17–20 fps (di bawah 30) → sesudah 3 detik bermain SELALU alih ke 2D; bukan "sesaat" yang salah ukur, ambangnya yang terlalu tinggi untuk HP-nya. Perbaikan: FPS_MIN 30→15; aturan lain tetap (3 detik akumulasi di bawah ambang + reset bila pulih, warm-up 2 dtk, jepit delta 0,1 dtk, hanya saat bermain, terkunci + pulih via toggle Pengaturan). Dip sesaat di bawah 15 (< 3 detik) tetap tidak menembak. DEC-61 (spike ≥30) tidak tersentuh — itu kriteria go/no-go spike, bukan ambang fallback. Verifikasi T-436: typecheck 0, lint 0/0, cek:kelas OK, TOTAL 722 hijau (vitest 380 + jest 342; baru 1), expo export --platform android OK (dist 20M). Gerbang TETAP TERBUKA; merge + tag `fase-4-selesai` tetap menunggu E2E HP + persetujuan Alvin.

## 7. Penutupan gerbang (2026-12-02 ~13:13 WIB)

**Verdict E2E HP:** Alvin 2 Des 13:08 WIB: "Oke amann cuii ini semua
udahan" — lalu 13:09 WIB menyetujui eksplisit penutupan gerbang
("Tutup gerbang Fase 4 (merge + tag)"). Sesuai preseden Fase 1/2/3
(DEC-39/DEC-41/DEC-53/DEC-60), verdict umum ini menutup gerbang;
baris per-butir §3 sengaja TIDAK dibalik — butir 2–11 tetap
"BELUM DIJALANKAN" di tabel karena Alvin tidak melaporkan per-butir.
Butir 1 (spike + fps) sudah LOLOS sejak 25 Nov (57 fps).

**Verifikasi akhir (HEAD c417422, T-436):** typecheck 0, lint 0/0,
cek:kelas OK, `npm test` 722 hijau (vitest 380 + jest 342),
`npx expo export --platform android` OK (dist 20M).

**Cek commit akhir:** `git log --oneline main..HEAD` = 39 komit:
38 komit task (T-400..T-436; T-409 terdiri dari 2 komit) + 1 komit
docs (`a4a0328` laporan gerbang ini, sudah di-push 29 Nov atas
perintah Alvin).

**Merge + tag:** branch `fase-4-simulasi` di-merge ke `main`
(fast-forward) + tag `fase-4-selesai` pada komit penutup gerbang ini
(DEC-63). Push ke GitHub TIDAK dilakukan — hanya atas perintah Alvin
(komit T-432..T-436 + merge + tag masih lokal).

**Temuan yang dibawa (bukan penghambat gerbang):** offset frame E.3
0.30 (pertanyaan ke Alvin, belum dijawab — bola SA app 0.84 vs mockup
0.54 di atas pusat); kata sandi admin hilang (satu-satunya reset =
hapus data Expo Go — keputusan ditunda Alvin); fitur lupa sandi
(ditawarkan 1 Des + 2 Des, menunggu); .gitignore tes (klarifikasi
dulu sebelum dikerjakan); biaya frame pertama (log T-433/T-435 —
ukur dulu dari log Metro run berikutnya sebelum optimasi); kesenjangan
§5 (glow BlurMask, QT blok_av, galat startup SQLite, cutaway Katup
prosedural, deviasi bola Kent WPW/AVRT).
