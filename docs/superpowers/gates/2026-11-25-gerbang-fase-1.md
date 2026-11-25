# GERBANG FASE 1: Deteksi inti — 2026-11-25

Template PRD §17.1. Cabang: `fase-1-deteksi-inti`. Setelah laporan ini,
**BERHENTI** dan menunggu persetujuan pemilik (merge ke `main` + tag
`fase-1-selesai` hanya setelah disetujui).

## Commit

`git log --oneline main..HEAD` — **12 commit: 11 task (T-101 s.d. T-111) +
1 revisi T-111 (lint)**, semua berawalan `T-xxx:`, tidak ada masalah:

- `6fec694` T-101: modul seed KB + validator zod
- `8532a58` T-102: SQLite, migrasi #1, seeding KB
- `4070fdf` T-103: repository KB + setelan + antarmuka riwayat/user
- `9c20c7e` T-104: mesin inferensi Bayes (12 kasus emas hijau)
- `515a6a1` T-105: evaluator red flag R1–R7
- `3a71e82` T-106: store deteksi + DeteksiService (memoized)
- `e0059f6` T-107: wizard deteksi (mode, 3-4 langkah, 24 variabel)
- `bbd97a4` T-108: panel probabilitas live (top 3, bisa dilipat)
- `1b97b99` T-109: layar Hasil (red flag, top 3, Darurat tel:119)
- `ceb6865` T-110: layar Kenapa hasilnya begini (5 bagian + formatSkor)
- `320eb76` T-111: onboarding, Beranda, Pengaturan, Tentang
- `0345c72` T-111: perbaiki peringatan lint Array<T> menjadi T[]

## Perintah

Semua hijau, dijalankan ulang untuk gerbang ini (25 Nov 2026):

- typecheck ✓ (`tsc --noEmit`)
- lint ✓ (`expo lint`, 0 error, 0 warning — 3 warning `Array<T>` dari T-111
  sudah diperbaiki di `0345c72`)
- cek:kelas ✓ (tidak ada kelas terlarang)
- test ✓ — **124 tes lulus** (vitest 62: engine/sim/data/knowledge;
  jest 62: komponen), termasuk **12 kasus emas hijau** (T-104)
- `expo export --platform android` ✓ (bundle sukses)

## E2E (butir Fase 1, PRD §17.1: (4), (5), (6), (8: deteksi offline), (11) + khusus fase)

**Tunnel Expo Go MATI** — ngrok jalan buntu (agent v2 ditolak
ERR_NGROK_121, agent v3 ditolak ERR_NGROK_9009 karena proxy berbayar),
Cloudflare Tunnel diblokir (403), localtunnel stuck. Server Metro LAN
jalan di VM (`localhost:8081`) tapi tidak bisa dijangkau HP pemilik
(jaringan berbeda). Tiga opsi (serve dari PC pemilik / build APK / coba
zrok) sudah ditawarkan 25 Nov 12:51 WIB dan **belum dijawab**. Karena itu
semua butir yang butuh HP = **TIDAK DIJALANKAN**. Bukti parsial dari tes
unit dicatat di bawah sebagai bukti parsial — bukan "lulus".

| Butir | Hasil | Bukti |
| --- | --- | --- |
| (4) G01 menghasilkan AF teratas | TIDAK DIJALANKAN | Tes unit: DeteksiService G01 = Fibrilasi Atrium 81,9% (T-104/T-106); LayarHasil G01 menampilkan nama + 81,9% (T-109). Belum dilihat di HP. |
| (5) pingsan + nyeri dada → banner darurat | TIDAK DIJALANKAN | Tes unit: G07 (pingsan + qrs lebar + bpm > 100) → Takikardia Ventrikel 77,2% + 2 flag darurat + 1 segera (T-109). |
| (6) "Kenapa" cocok dengan angka Hasil | TIDAK DIJALANKAN | Tes unit: LayarKenapa memakai HasilInferensi yang sama dengan Hasil; prior normal '30%', skor top-1 '0,0571' (T-110). |
| (8) offline: deteksi tetap jalan | TIDAK DIJALANKAN | Arsitektur: SQLite lokal + engine murni tanpa jaringan (T-102/T-104). Belum dibuktikan dengan mode pesawat di HP. |
| (11) dark mode + font 1.3x | TIDAK DIJALANKAN | Tes unit: tema Sistem/Terang/Gelap menyimpan + setColorScheme('dark') (T-111). Font 1.3x adalah pengaturan OS — belum dicek di HP. |
| Onboarding + persetujuan disclaimer | TIDAK DIJALANKAN | Tes unit: "Lewati" tidak ada di slide 3; Lanjut slide 3 nonaktif sampai dicentang; centang → simpan + replace /(tabs) (T-111). |
| Banner data estimasi | TIDAK DIJALANKAN | Tes unit: banner tampil di Hasil (T-109) dan Tentang (T-111) selama KB.status = 'estimasi'. |
| 24 variabel bisa diisi | TIDAK DIJALANKAN | Tes unit: wizard menampilkan pertanyaan dari KB per kelompok, 3 langkah awam / 4 lanjutan (T-107). |
| "Tidak tahu" menghapus bukti | TIDAK DIJALANKAN | Tes unit: setBukti(id, undefined) menghapus kunci + hitung ulang (T-106); chip 'Tidak tahu' di wizard (T-107). |
| Panel live < 100 ms | TIDAK DIJALANKAN | Benchmark engine < 20 ms (T-104); pengukuran nyata di HP belum ada. |
| Hasil top-1 + Darurat tel:119 | TIDAK DIJALANKAN | Tes unit: bukaDarurat() memanggil Linking.openURL('tel:119') 1x (T-109). Perilaku dialer nyata hanya bisa dites di HP. |
| Tema Sistem/Terang/Gelap bekerja | TIDAK DIJALANKAN | Tes unit: lihat butir (11). |

## Addendum E2E HP (25 Nov ~14:00 WIB, setelah gerbang ditutup)

Pemilik mengetes E2E Fase 1 di HP-nya via link Expo Go dan menyatakan
(chat utama, 25 Nov ~14:00 WIB): "Fase 1 tadi e2e gua test di hp aman sihh".

**Verdict umum: LULUS di HP** berdasarkan pernyataan pemilik tersebut.
Catatan jujur: pemilik tidak melaporkan hasil per butir satu per satu, jadi
tabel di atas TIDAK diubah per butir — butir yang tadinya TIDAK DIJALANKAN
tetap tercatat begitu (dengan bukti tes unitnya), dan kelulusan ini adalah
verdict umum pemilik atas alur E2E, bukan bukti per butir. Bila nanti
ditemukan masalah khusus HP, diperbaiki sebagai revisi di fase berjalan.

## Matriks DoD

DoD per task (PRD §16) + DoD global (§16.0). "Sebagian" berarti bukti
lokal hijau, verifikasi visual di HP masuk E2E di atas.

| Task | DoD | Hasil |
| --- | --- | --- |
| T-101 | Seed KB tervalidasi zod (fail fast), VERSI_KB; 6 tes | ✓ |
| T-102 | expo-sqlite async API; migrasi #1 = DDL §10.2; seed KB (biner ya/tidak + likelihood); 4 tes via adapter node:sqlite | ✓ |
| T-103 | Repository KB muat() deep-equal seed; SetelanRepository; antarmuka riwayat/user; 2 tes | ✓ |
| T-104 | Port Bayes reference; 12 kasus emas ±0,1 pp; Σ posterior = 1; tanpa bukti = prior; benchmark < 20 ms; 20 tes | ✓ |
| T-105 | Port red flag R1–R7 verbatim (R5 mengecualikan R6; R4/R7 ambang posterior); 9 tes | ✓ |
| T-106 | DeteksiService.hitung = infer + red flag, memoized; store zustand (mode awam hapus bukti ekg, reset); 6 tes | ✓ |
| T-107 | Wizard data-driven dari KB (3 langkah awam / 4 lanjutan, 24 variabel); TriToggle + Chip + 'Tidak tahu'; Cukup butuh ≥ 1 jawaban; 5 tes | ✓ (Sebagian visual: render HP → E2E) |
| T-108 | Panel live top 3 + ProbBar animasi spring, bisa dilipat, ≥ 48dp; 4 tes | ✓ (Sebagian: < 100 ms di HP → E2E) |
| T-109 | Hasil: hero top-1 + SeverityBadge + saran; top 3 / semua 12; banner red flag + estimasi; disclaimer; Kenapa → /kenapa; 3 tombol fase berikut nonaktif "segera"; Darurat → tel:119; Ulangi reset; Dialog darurat; bukti kosong → redirect; 8 tes | ✓ (Sebagian: dialer nyata → E2E) |
| T-110 | Kenapa 5 bagian (rumus, prior 12, bukti→kecocokan top 3, kali + normalisasi, pendorong); formatSkor (ilmiah bila \|n\| < 1e-4); 9 tes (6 format + 3 komponen) | ✓ (Sebagian: cocok angka di HP → E2E) |
| T-111 | SetelanService (SecureStore, 3 tes); Onboarding 3 slide + persetujuan wajib (3 tes); Beranda (4 tes); Pengaturan tema/haptic/gerak (4 tes); Tentang (1 tes); gerbang app/index.tsx; _layout terapkan setelan tersimpan | ✓ (Sebagian: visual + tema di HP → E2E) |
| Global §16.0 | typecheck/lint/test hijau; tanpa hex/magic number di komponen; teks UI dari strings.ts; disclaimer/banner; a11y + target ≥ 48dp; 12 kasus emas; PROGRESS + DECISIONS diperbarui | ✓ Sebagian: hijau + 124 tes; hex hanya di theme.ts (tes theme); string kanonik terpusat di strings.ts (label a11y inline 'persetujuan'/'pengaturan'/'haptic' mengikuti preseden T-108); disclaimer di onboarding/Beranda/Hasil/Tentang + banner estimasi di Hasil/Tentang; a11y label + target ≥ 48dp di komponen; 12 kasus emas hijau; PROGRESS ✓ + DECISIONS ✓ (DEC-40 di bawah) |

## Temuan/risiko

- **E2E HP (dulu tertunda karena tunnel mati) sudah dites pemilik ~14:00 WIB
  dan lulus umum ("aman")** — lihat Addendum E2E HP di atas. Tunnel Expo Go
  yang dipakai: `exp://tldwk5s-anonymous-8082.exp.direct:80` (nyala 13:36 WIB).
  Catatan: `tel:119` dan font 1.3x tetap belum terbukti per butir di HP.
- **Push GitHub ditunda pemilik** — c62a65d + gate-close Fase 0 + tag
  `fase-0-selesai` ikut bundle berikutnya; bundle Fase 1 nanti otomatis
  membawa semuanya (Fase 0 + Fase 1).
- `tel:119` hanya terbukti di level `Linking.openURL`; dialer nyata belum
  dites di HP.
- Butir (11) font 1.3x adalah pengaturan OS, bukan setelan app — perlu
  dicek manual di HP (pengaturan aksesibilitas Android).
- Lint sempat 3 warning `Array<T>` dari kode T-111; sudah diperbaiki di
  commit `0345c72` (lint kini 0 warning).

## Keputusan baru

- DEC-40 (25 Nov): aturan mock Jest untuk modul ES — lihat
  `docs/DECISIONS.md`.
- DEC-41 (25 Nov): gerbang Fase 1 ditutup tanpa E2E HP — lihat
  `docs/DECISIONS.md`.

## Penutupan gerbang

**DITUTUP 25 Nov 2026 13:45 WIB atas perintah pemilik** ("Oke aman setuju
merge Dan lanjut fase 2") — perintah ini dicatat sebagai persetujuan merge
+ tag, menggantikan E2E HP yang belum dijalankan. Butir E2E di atas tetap
**TIDAK DIJALANKAN** (dicatat jujur, bukan "lulus"). Cek HP tetap bisa
dilakukan kapan saja via link Expo Go yang masih jalan
(`exp://tldwk5s-anonymous-8082.exp.direct:80`); bila ditemukan masalah
khusus HP, diperbaiki sebagai revisi di fase berjalan. Keputusan ini
dicatat sebagai DEC-41 di `docs/DECISIONS.md`.

## Status

**DITUTUP** — merge `fase-1-deteksi-inti` → `main` + tag `fase-1-selesai`
dilakukan 25 Nov 2026 atas persetujuan pemilik; E2E HP belum dijalankan
saat penutupan (lihat Penutupan gerbang), lalu **lulus umum di HP**
berdasarkan tes pemilik ~14:00 WIB (lihat Addendum E2E HP).
