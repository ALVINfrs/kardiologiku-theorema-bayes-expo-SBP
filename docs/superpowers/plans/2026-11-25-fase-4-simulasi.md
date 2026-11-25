# Simulasi Jantung 3D + EKG (Fase 4) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Layar Simulasi yang memutar 12 irama jantung — jantung 3D GLB + strip EKG + haptic selalu sinkron dari satu jadwal — se-interaktif mockup web, ditambah tur terpandu per irama.

**Architecture:** Satu `BeatSchedule` murni (seeded, deterministik) dibaca tiga konsumen: `EkgSynth` menggambar gelombang, `KonduksiModel` menggerakkan impuls di jantung 3D/2D, haptic memicu getar. Jam dipegang satu SharedValue Reanimated (`getTime`), bukan state React. GLB HuBMAP dari mockup dipakai ulang (DEC-25); jalur konduksi tetap overlay prosedural dari `heartGeometry.ts`.

**Tech Stack:** Expo SDK 58, TypeScript strict, `three` + `@react-three/fiber/native` + `expo-gl` + `expo-asset` (diputuskan di spike T-400), `@shopify/react-native-skia` (strip), Reanimated 4, zustand, Vitest (logika murni) + Jest (UI).

**Spec:** `docs/superpowers/specs/2026-11-25-simulasi-3d-ekg-design.md` (DISETUJUI 25 Nov ~19:58 WIB); PRD §12, §13, Lampiran E, DESIGN §9/§10.

## Global Constraints

- Satu task = satu commit `T-xxx:`; branch `fase-4-simulasi`; urut ID PRD; gerbang fase di akhir, lalu BERHENTI menunggu persetujuan pemilik.
- Eksekusi inline oleh pelaksana (perintah pemilik 25 Nov): skill superpowers, TDD unit → E2E, **tanpa review subagent**.
- `src/sim/` dan `src/engine/` dilarang meng-import `react`, `react-native`, `expo-*` (fungsi murni, dites di Node/Vitest). RNG selalu lewat `src/lib/rng.ts` (ber-seed).
- Semua teks UI di `src/content/strings.ts`; warna hanya dari token (`src/ui/theme.ts`); `npm run cek:kelas` hijau; lint 0 error 0 warning; typecheck hijau.
- Medis (AGENTS §7): tanpa klaim baru tanpa sumber terverifikasi; tanpa nama obat spesifik (DEC-52); `SIMULASI_NOTE` selalu tampil; label "simulasi edukasi, bukan EKG pasien".
- 12 kasus emas Bayes tetap hijau; `npm test` hijau tiap akhir task; `expo export --platform android` hijau untuk task UI.
- Offline penuh; tanpa library di luar PRD §6.3 tanpa catatan DECISIONS.md. Tanpa LLM, tanpa web, tanpa analitik.
- T-400 spike dulu dan go/no-go: bila gagal ⇒ BERHENTI dan lapor pemilik (DEC-14 aktif, T-405 ditunda).

## Review Focus

1. **GLB gagal muat di perangkat** (path salah, `glb` belum masuk `assetExts`, ukuran) → Simulasi harus menampilkan fallback (2D/jantung pahatan), bukan layar kosong atau crash. Tes: T-405 (fallback saat load gagal).
2. **fps < 30 di HP pemilik** → fallback otomatis ke 2D dalam 3 detik + toggle manual tetap ada. Tes: T-405 (`onFpsRendah` → 2D) + T-408 (toggle).
3. **Jam tidak sinkron** (strip, jantung, haptic pakai jam berbeda) → satu `getTime` untuk ketiganya. Tes: T-402/T-405 (posisi impuls + nilai EKG pada `t` yang sama konsisten dengan jadwal).
4. **reduceMotion ON** → impuls jadi penanda statis, strip diam, tapi semua tetap bisa diketuk/dibaca. Tes: T-408.
5. **Langkah tur merujuk event yang tidak ada di jadwal irama itu** (mis. `BLOCKED` di irama normal) → tur hanya memakai event yang ada di jadwal irama itu. Tes: T-410 (setiap langkah dicek ke `buatJadwal`).

---

## File Structure

**Dibuat:**
- `src/sim/rhythms.ts` — `BeatKind`, `IramaSpec`, `IRAMA` (12), `iramaDariId`, `modeDariIrama`
- `src/sim/beatSchedule.ts` — `BeatEvent`, `BeatSchedule`, `buatJadwal`
- `src/sim/ekgSynth.ts` — `sintesisEkg(schedule, tMs)` + tabel Gaussian §12.4
- `src/sim/heartGeometry.ts` — data murni E.2/E.3 (bagian, jalur, node) + `normDalamVolume`
- `src/sim/konduksi.ts` — `posisiImpuls(schedule, tMs)`
- `src/ui/sim/EkgStrip.tsx` — strip Skia dari `sintesisEkg` + playhead
- `src/ui/sim/HeartView2D.tsx` — skema SVG dari data yang sama
- `src/ui/sim/HeartView3D.tsx` — R3F native + GLB + overlay konduksi
- `src/ui/sim/HeartView.tsx` — pemilih 3D/2D (`HeartViewProps` Lampiran E.7)
- `src/ui/sim/TurSimulasi.tsx` — overlay tur terpandu
- `src/content/turSimulasi.ts` — naskah tur per irama
- `src/store/simulasi.ts` — zustand: iramaId/berjalan/kecepatan (jam BUKAN di sini)
- `app/simulasi/[irama].tsx` — layar pemutar
- `docs/SIM-VALIDASI.md` — validasi morfologi + performa (T-409)
- `assets/heart3d/heart.glb`, `assets/heart3d/blood-vasculature.glb` — unduh ulang HuBMAP

**Diubah:**
- `app/(tabs)/simulasi.tsx` — daftar 12 kartu irama + preview mini (placeholder → nyata)
- `app/(tabs)/index.tsx` (Beranda) — strip hero `EkgStrip` (T-402)
- `src/ui/components/LayarHasil.tsx` — tombol `HASIL_SIMULASI` jadi nyata (T-406)
- `src/services/setelan.ts` + `app/pengaturan.tsx` — kunci `simulasi_3d` + toggle (T-408)
- `src/content/strings.ts` — semua string baru Simulasi/Tur
- `metro.config.js` — `glb` ke `assetExts` (T-400)
- `package.json` — `three`, `@react-three/fiber`, `expo-gl`, `expo-asset` (T-400)
- `docs/ATTRIBUTION.md` — baris GLB HuBMAP (T-400)
- `docs/DECISIONS.md`, `docs/PROGRESS.md` — tiap task

**Dipakai ulang (jangan dibangun ulang):**
- `src/sim/polaStrip.ts` + `StripEkgMini`/`StripEkgAnimasi` — preview mini kartu irama (via `polaIrama`)
- `__mocks__/@shopify/react-native-skia.js` — mock Skia Jest (T-306)
- `useReduceMotion`, `useTema`, `Card`, `Button`, `Toast` — komponen yang ada

---

### Task 1: T-400 — Spike 3D (go/no-go)

**Files:**
- Create (scratch, DIHAPUS sebelum commit): `app/spike-3d.tsx`
- Create: `assets/heart3d/heart.glb`, `assets/heart3d/blood-vasculature.glb`
- Modify: `package.json`, `metro.config.js`, `docs/ATTRIBUTION.md`, `docs/DECISIONS.md`, `docs/PROGRESS.md`

**Interfaces:**
- Consumes: DEC-25 (GLB mockup dipakai ulang); PRD Lampiran E.9 (syarat GLB)
- Produces: versi `three`/`@react-three/fiber`/`expo-gl`/`expo-asset` yang terpasang; GLB di `assets/heart3d/`; keputusan go/no-go + fps terukur (di DECISIONS.md)

- [ ] **Step 1: Instal dependensi 3D lewat `npx expo install three @react-three/fiber expo-gl expo-asset`**
- [ ] **Step 2: Unduh GLB dari manifest resmi HuBMAP HRA ke `assets/heart3d/`** — `heart.glb` (heart-female v1.3, CC BY 4.0) + `blood-vasculature.glb` (blood vasculature female v1.3). Catat URL + ukuran tiap berkas di `docs/ATTRIBUTION.md` (baris baru, lisensi CC BY 4.0).
- [ ] **Step 3: Tambahkan `glb` ke `assetExts` Metro** di `metro.config.js`.
- [ ] **Step 4: Tulis layar spike scratch `app/spike-3d.tsx`** — `Canvas` R3F native + `GLTFLoader` muat `heart.glb` + `blood-vasculature.glb` via `expo-asset`; putar grup via PanResponder (seret 1 jari); cubit 2 jari ubah `camera.position.z` (2,8–6,0); teks fps hidup (hitung frame per detik, tampil sebagai Text). Tanpa impuls, tanpa konduksi, tanpa strip — hanya render + gestur + fps.
- [ ] **Step 5: Verifikasi di HP pemilik via Expo Go** — pemilik melaporkan: fps (angka di layar), putar jalan, cubit-zoom jalan. Syarat lolos: **≥ 30fps**.
- [ ] **Step 6: Bila gagal (fps < 30 / crash / GLB tidak tampil) ⇒ BERHENTI dan lapor pemilik** — aktifkan DEC-14 (2D saja), tandai T-405 "ditunda" di PROGRESS.md; JANGAN lanjut ke Task 2.
- [ ] **Step 7: Hapus `app/spike-3d.tsx`** (spike itu throwaway; komponen asli dibangun di T-405).
- [ ] **Step 8: Catat di `docs/DECISIONS.md`** — versi terpasang (three/fiber/expo-gl/expo-asset), URL + ukuran GLB, jumlah segitiga tiap GLB, fps terukur, keputusan go/no-go. Konflik anggaran segitiga T-405 (≤ 12k vs GLB): bila fps ≥ 30, anggaran segitiga digantikan anggaran fps — catat sebagai DEC di sini.
- [ ] **Step 9: Centang T-400 di PROGRESS.md, commit**

```bash
git add package.json package-lock.json metro.config.js assets/heart3d docs/ATTRIBUTION.md docs/DECISIONS.md docs/PROGRESS.md
git commit -m "T-400: spike 3D GLB (>=30fps, go)"
```

### Task 2: T-401 — Irama, BeatScheduler

**Files:**
- Create: `src/sim/rhythms.ts`, `src/sim/beatSchedule.ts`
- Test: `src/sim/__tests__/rhythms.test.ts`, `src/sim/__tests__/beatSchedule.test.ts`

**Interfaces:**
- Consumes: PRD §12.1 (waktu normal satu detak), §12.2 (graf konduksi), §12.3 (tabel 12 irama), §12.5 (mode khusus); `src/lib/rng.ts`
- Produces: `BeatKind`, `IramaSpec { id, bpm, jitter, gelombangP: 'ada' | 'tidak_ada' | 'gergaji' | 'tersembunyi', pr: number | null, qrs: number, qtc: number | null, bpmAtrium?: number, qrsEktopik?: number, peluangPvc?: number }`, `IRAMA`, `iramaDariId(id)`, `modeDariIrama(iramaId)`, `BeatEvent { kind: BeatKind; tMs: number }`, `BeatSchedule { iramaId: string; durasiMs: number; seed: number; events: BeatEvent[] }`, `buatJadwal(spec: IramaSpec, durasiMs: number, seed: number): BeatSchedule`

- [ ] **Step 1: Write the failing test** (`rhythms.test.ts` + `beatSchedule.test.ts`)
  - `IRAMA` berisi 12 entri, id sesuai urutan seed (`normal` … `blok_av`); nilai §12.3: normal bpm 75/jitter 0,02; sinus_takikardia 130/0,02; sinus_bradikardia 48/0,03; fibrilasi_atrium 110/0,35; atrial_flutter ventrikel 150/atrium 300; svt 180/0,01; pvc 75 + `qrsEktopik` 140 + `peluangPvc` 0,2; vt 170; wpw 75/PR 100/QRS 130; long_qt 70/QTc 520; brugada 75/QRS 100/QTc 410; blok_av ventrikel 45/atrium 90.
  - `iramaDariId('wpw').pr` = 100; `iramaDariId('tidak-ada')` throws.
  - `modeDariIrama`: normal/sinus_takikardia/sinus_bradikardia/long_qt/brugada → `'normal'`; fibrilasi_atrium → `'af'`; atrial_flutter → `'flutter'`; svt → `'avrt'`; pvc → `'pvc'`; vt → `'vt'`; wpw → `'wpw'`; blok_av → `'blok'`.
  - `buatJadwal(IRAMA normal, 10000, 1)`: BPM rata-rata (dari jarak `VENT_START`) dalam ±3% dari 75; urutan event satu detak valid (SA_FIRE → ATRIA_START → AV_ENTER → AV_EXIT → HIS → PURKINJE → VENT_START → VENT_END → REPOL_PEAK); `AV_ENTER` = ATRIA_START + 60 ms; `VENT_START` − ATRIA_START = PR (160 ms); deterministik (seed sama → events sama persis).
  - AF: jarak RR tidak beraturan (CV > 0,2); flutter: ada event `FLUTTER_WAVE`; blok_av: ada event `BLOCKED` + sebagian detak tanpa `VENT_START`; wpw: ada `ACCESSORY_START`; pvc: ada `ECTOPIC_FIRE` + detak PVC tanpa `ATRIA_START` (tanpa P) + jeda kompensasi setelahnya.
- [ ] **Step 2: Run test to verify it fails**

Run: `TMPDIR=/home/hatch/workspace/.tmp npx vitest run src/sim/__tests__/rhythms.test.ts src/sim/__tests__/beatSchedule.test.ts`
Expected: FAIL (modul belum ada)

- [ ] **Step 3: Implement `rhythms.ts` + `beatSchedule.ts`** — jadwal dibangun detak per detak dari `ATRIA_START`; RR = 60000/bpm × (1 + jitter × (rng−0,5)×2); waktu antar-event per §12.1 (AV_ENTER +60, AV_EXIT +140, HIS +150, PURKINJE +165, VENT_START = PR, VENT_END = PR+QRS, REPOL_PEAK = VENT_START + 0,65×QT, QT = QTc×√RR detik (Bazett)); event khusus per §12.5 (Kent/AVRT/AF/flutter/ektopik/blok). RNG hanya lewat `src/lib/rng.ts`.
- [ ] **Step 4: Run test to verify it passes** (perintah Step 2). Expected: PASS
- [ ] **Step 5: Verifikasi** — `npm run typecheck`, `npm run lint`, `npm test` hijau
- [ ] **Step 6: Centang T-401 di PROGRESS.md, commit**

```bash
git add src/sim/rhythms.ts src/sim/beatSchedule.ts src/sim/__tests__/rhythms.test.ts src/sim/__tests__/beatSchedule.test.ts docs/PROGRESS.md
git commit -m "T-401: irama dan BeatScheduler (12 irama, deterministik)"
```

### Task 3: T-402 — EkgSynth + EkgStrip

**Files:**
- Create: `src/sim/ekgSynth.ts`, `src/ui/sim/EkgStrip.tsx`
- Test: `src/sim/__tests__/ekgSynth.test.ts`, `src/ui/__tests__/EkgStrip.test.tsx`
- Modify: `app/(tabs)/index.tsx` (Beranda: strip hero), `src/content/strings.ts`

**Interfaces:**
- Consumes: `BeatSchedule` (Task 2); PRD §12.4 (tabel Gaussian + modifikasi per irama), DESIGN §10 (25 mm/s, 10 mm/mV, kisi, kalibrasi, label, caliper); pola gambar Skia dari `StripEkgMini`
- Produces: `sintesisEkg(schedule: BeatSchedule, tMs: number): number` (mV, murni, deterministik); `EkgStrip({ schedule, getTime, lebar?, tinggi?, testID? })`

- [ ] **Step 1: Write the failing test**
  - `ekgSynth.test.ts`: `sintesisEkg` pada puncak R (t = VENT_START) ≈ +1,00 mV (±0,05); pada P (t = VENT_START − 200 ms) ≈ +0,15 mV; normal: nilai di antara detak ≈ 0; deterministik (panggil 2× → sama); WPW: ada defleksi delta sebelum QRS (nilai pada VENT_START − 50 ms > 0,1 mV); PVC: detak ektopik tanpa P (nilai 200 ms sebelum R ektopik < 0,05 mV) + T terbalik (nilai pada REPOL_PEAK < 0); AF: tidak ada P (nilai 200 ms sebelum R < 0,05 mV pada detak mana pun); Long QT: jarak R→T lebih jauh dari normal (argmax T − VENT_START > 300 ms vs normal ≈ 250 ms).
  - `EkgStrip.test.tsx`: render dengan jadwal normal → `skia-path` ada + grid lines ada; `getTime` berubah → path berubah (render ulang dengan `getTime` berbeda → path string berbeda); reduceMotion dipaksa (`usePengaturanGerak.setManual(true)`) → path sama dengan `getTime` awal (statis).
- [ ] **Step 2: Run test to verify it fails**

Run: `TMPDIR=/home/hatch/workspace/.tmp npx vitest run src/sim/__tests__/ekgSynth.test.ts` dan `TMPDIR=/home/hatch/workspace/.tmp npx jest src/ui/__tests__/EkgStrip.test.tsx`
Expected: FAIL (modul/komponen belum ada)

- [ ] **Step 3: Implement `ekgSynth.ts`** — satu detak = jumlah Gaussian `A·exp(−(t−μ)²/(2σ²))`, t relatif terhadap puncak R (detik): P (+0,15/−0,20/0,025), Q (−0,10/−0,025/0,010), R (+1,00/0/0,012), S (−0,25/+0,025/0,010), T (+0,30/+0,25/0,045, μ dari QT); modifikasi per irama §12.4 (delta WPW, PVC tanpa P + σ_R 0,025 + T −0,35, VT σ_R 0,045 + T berlawanan, Brugada elevasi J +0,35 + T −0,2, Long QT μ_T digeser + σ_T 0,06, AF f-wave sinus 6–8 Hz 0,03 mV tanpa P, flutter gigi gergaji periode 0,2 s, blok AV P tanpa QRS pada detak BLOCKED). Fungsi murni, sampling implisit 250 Hz (pemanggil yang mencuplik).
- [ ] **Step 4: Implement `EkgStrip.tsx`** — Skia Canvas + kisi (pola `StripEkgMini`: 3 garis grid `warna.gridSmall`) + Path dari `sintesisEkg` yang dicuplik pada jendela waktu berjalan (skala 25 mm/s × 10 mm/mV, DESIGN §10) + garis playhead dari shared value Reanimated yang membaca `getTime()`; `useReduceMotion()` → jendela awal, playhead diam. Pakai mock Skia yang ada (`__mocks__/@shopify/react-native-skia.js`); Skia `Path`/`Line` tidak menerima `testID` — testID di Canvas.
- [ ] **Step 5: Pasang strip hero di Beranda** — `app/(tabs)/index.tsx`: `<EkgStrip>` di bawah kartu ajakan (jadwal irama normal, durasi 10 detik, `getTime` jam berjalan lokal halaman — putar terus, bukan dari store simulasi).
- [ ] **Step 6: Run test to verify it passes** (perintah Step 2 + `npm test`). Expected: PASS
- [ ] **Step 7: Verifikasi** — typecheck, lint, cek:kelas, `npm test`, `expo export --platform android` hijau
- [ ] **Step 8: Centang T-402 di PROGRESS.md, commit**

```bash
git add src/sim/ekgSynth.ts src/sim/__tests__/ekgSynth.test.ts src/ui/sim/EkgStrip.tsx src/ui/__tests__/EkgStrip.test.tsx "app/(tabs)/index.tsx" src/content/strings.ts docs/PROGRESS.md
git commit -m "T-402: EkgSynth + EkgStrip (Skia, sinkron jadwal)"
```

### Task 4: T-403 — Geometri jantung + KonduksiModel

**Files:**
- Create: `src/sim/heartGeometry.ts`, `src/sim/konduksi.ts`
- Test: `src/sim/__tests__/heartGeometry.test.ts`, `src/sim/__tests__/konduksi.test.ts`

**Interfaces:**
- Consumes: PRD Lampiran E.2 (bagian + posisi/skala/rotZ), E.3 (node + jalur + tes volume), §12.2 (graf konduksi); `BeatSchedule` (Task 2)
- Produces: `BAGIAN: Record<BagianJantung, { posisi, skala, rotZ, segmen }>`, `JALUR: JalurKonduksi[]`, `NODE_SA`, `NODE_AV`, `FOKUS_EKTOPIK`, `normDalamVolume(p, b): number`, `posisiImpuls(schedule, tMs): { x, y, z, jalurId } | null`

- [ ] **Step 1: Write the failing test**
  - `heartGeometry.test.ts`: `BAGIAN.ventricle_l.posisi` = [0.30, −0.47, −0.05], skala [0.62, 0.88, 0.56], rotZ +0.45; `BAGIAN.atrium_r.posisi` = [−0.60, 0.48, 0.05]; `JALUR` memuat `internodal`, `bachmann`, `bundle_his`, `bb_r`, `bb_l`, `purkinje_r`, `purkinje_l`, `accessory_kent`; `normDalamVolume(NODE_SA, 'atrium_r')` < 1,12; `normDalamVolume(NODE_AV, 'atrium_r')` < 1,12; tiap titik `bundle_his` ⇒ norma < 1,12 di salah satu ventrikel; tiap titik `bb_r`/`purkinje_r` ⇒ norma < 1,12 di `ventricle_r`; tiap titik `bb_l`/`purkinje_l`/`FOKUS_EKTOPIK` ⇒ norma < 1,12 di `ventricle_l`; `accessory_kent` ⇒ norma < 1,12 di `atrium_l` atau `ventricle_l`.
  - `konduksi.test.ts`: jadwal normal 10 detik, seed 1 — `posisiImpuls(schedule, tMs = ATRIA_START + 30)` berada di jalur `internodal`; pada `tMs = VENT_START` berada di `bb_l` atau `bb_r` (cabang Purkinje); pada `tMs` di luar detak (sebelum SA_FIRE pertama) → `null`; deterministik (panggil 2× → sama).
- [ ] **Step 2: Run test to verify it fails**

Run: `TMPDIR=/home/hatch/workspace/.tmp npx vitest run src/sim/__tests__/heartGeometry.test.ts src/sim/__tests__/konduksi.test.ts`
Expected: FAIL (modul belum ada)

- [ ] **Step 3: Implement `heartGeometry.ts`** — salin data E.2/E.3 verbatim (posisi/skala/rotZ bagian, titik kontrol tiap jalur, node SA/AV, fokus ektopik); `normDalamVolume(p, b)` = norma `|S⁻¹ · Rz(−θ) · (p − c)|`. **TANPA import `three`.**
- [ ] **Step 4: Implement `konduksi.ts`** — `posisiImpuls` mencari segmen jadwal aktif pada `tMs` (dari `SA_FIRE` sampai `VENT_END` detak berjalan), lalu interpolasi **linear** antar titik kontrol jalur yang sesuai (cukup untuk posisi penanda; tube 3D memakai `CatmullRomCurve3` dari titik yang sama). Di luar detak → `null`. Loop AVRT/flutter/AF: `posisiImpuls` mengikuti jalur loop yang sedang aktif (`RETRO_ATRIA` → Kent arah balik; `FLUTTER_WAVE` → loop flutter; `FIB_WAVELET` → titik acak ber-seed di atrium).
- [ ] **Step 5: Run test to verify it passes** (perintah Step 2). Expected: PASS
- [ ] **Step 6: Verifikasi** — typecheck, lint, `npm test` hijau
- [ ] **Step 7: Centang T-403 di PROGRESS.md, commit**

```bash
git add src/sim/heartGeometry.ts src/sim/konduksi.ts src/sim/__tests__/heartGeometry.test.ts src/sim/__tests__/konduksi.test.ts docs/PROGRESS.md
git commit -m "T-403: geometri jantung + KonduksiModel (data murni, tes volume)"
```

### Task 5: T-404 — HeartView 2D (fallback permanen)

**Files:**
- Create: `src/ui/sim/HeartView2D.tsx`
- Test: `src/ui/__tests__/HeartView2D.test.tsx`

**Interfaces:**
- Consumes: `BAGIAN`, `JALUR`, `posisiImpuls` (Task 4); `BeatSchedule`, `getTime` (Task 2/6); `react-native-svg` (sudah terpasang); token `warna`
- Produces: `HeartView2D({ schedule, getTime, mode, tampilkanLabel, tembusPandang, onFpsRendah? })` — subset `HeartViewProps` (tanpa fps: 2D tidak memicu `onFpsRendah`)

- [ ] **Step 1: Write the failing test**
  - Render jadwal normal → SVG berisi 4 elips bagian (testID `jantung-2d-ventricle_l` dst.) + jalur konduksi (testID `jalur-internodal` dst.) + penanda impuls (testID `impuls-2d`).
  - `tampilkanLabel={false}` → tidak ada teks label; `true` → label SA/AV/His ada.
  - Mode `wpw` → jalur Kent terlihat (testID `jalur-accessory_kent`); mode `normal` → Kent tidak ada.
  - Mode `blok` → pada `tMs` detak terblokir, penanda impuls di `node_av` (posisi ≈ NODE_AV yang diproyeksikan).
- [ ] **Step 2: Run test to verify it fails**

Run: `TMPDIR=/home/hatch/workspace/.tmp npx jest src/ui/__tests__/HeartView2D.test.tsx`
Expected: FAIL (komponen belum ada)

- [ ] **Step 3: Implement `HeartView2D.tsx`** — skema SVG dari data yang sama: proyeksi (x, −y) dari `heartGeometry.ts`; elips bagian (skala + rotZ → `ellipse` + `transform`); jalur sebagai `Polyline`/`Path` dari titik kontrol; node sebagai lingkaran; impuls sebagai lingkaran emas di `posisiImpuls(schedule, getTime()*1000)`; warna depolarisasi: bagian menyala (`heartActive`) saat `tMs` di antara event aktifnya (atrium saat ATRIA_START..ATRIA_END, ventrikel saat VENT_START..VENT_END); Kent hanya bila mode `wpw`/`avrt`; tampil di light/dark (token `warna`).
- [ ] **Step 4: Run test to verify it passes** (perintah Step 2). Expected: PASS
- [ ] **Step 5: Verifikasi** — typecheck, lint, cek:kelas, `npm test`, `expo export --platform android` hijau
- [ ] **Step 6: Centang T-404 di PROGRESS.md, commit**

```bash
git add src/ui/sim/HeartView2D.tsx src/ui/__tests__/HeartView2D.test.tsx docs/PROGRESS.md
git commit -m "T-404: HeartView 2D (fallback permanen, SVG)"
```

### Task 6: T-405 — HeartView 3D

**Files:**
- Create: `src/ui/sim/HeartView3D.tsx`, `src/ui/sim/HeartView.tsx`
- Test: `src/ui/__tests__/HeartView3D.test.tsx`, `src/ui/__tests__/HeartView.test.tsx`
- Modify: `src/content/strings.ts`, `docs/DECISIONS.md` (bila ada penyesuaian koordinat)

**Interfaces:**
- Consumes: `BAGIAN`, `JALUR`, `posisiImpuls` (Task 4); `BeatSchedule`, `getTime`; GLB `assets/heart3d/` (Task 1); `three`, `@react-three/fiber/native`, `expo-gl`, `expo-asset`; `HeartViewProps` (Lampiran E.7); `HeartView2D` (Task 5)
- Produces: `HeartView3D({ schedule, getTime, mode, tampilkanLabel, tembusPandang, onFpsRendah })`, `HeartView(props)` (pemilih 3D/2D)

- [ ] **Step 1: Write the failing test**
  - `HeartView.test.tsx`: `USE_3D` true + fps oke → render `HeartView3D` (testID `heart-view-3d`); `USE_3D` false → `HeartView2D` (testID `heart-view-2d`); `onFpsRendah` dipanggil → beralih ke 2D (render ulang → testID 2D).
  - `HeartView3D.test.tsx`: render dengan jadwal normal → Canvas ada; mesh GLB dimuat (mock `GLTFLoader` → mesh bernama `ventricle_l` dst. tampil); mode `wpw` → jalur Kent terlihat; mode `normal` → Kent tidak ada; `tampilkanLabel={false}` → tidak ada label; ketuk mesh `ventricle_l` (mock tap) → callback info terpanggil dengan id bagian itu; `tampilkanPembuluh={false}` → mesh pembuluh tidak ada; `potongan={true}` → mesh katup terlihat (testID `katup-mitral` dst.); `tembusPandang={false}` → bilik opacity 0,9 (mode Realistis); `tembusPandang={true}` → opacity 0,5 + jalur terlihat (mode Konduksi).
  - **Catatan mock:** `three` + `@react-three/fiber/native` di-mock di Jest (Canvas → View; mesh → View dengan testID nama mesh). Animasi `useFrame` tidak diamati di Jest — yang dipinkan: struktur, mode, label, tap, fallback.
- [ ] **Step 2: Run test to verify it fails**

Run: `TMPDIR=/home/hatch/workspace/.tmp npx jest src/ui/__tests__/HeartView3D.test.tsx src/ui/__tests__/HeartView.test.tsx`
Expected: FAIL (komponen belum ada)

- [ ] **Step 3: Implement `HeartView3D.tsx`** — ikuti Lampiran E: `Canvas` R3F native; GLB dimuat via `expo-asset` + `GLTFLoader` (mesh dipetakan ke bagian E.2 lewat tabel `PEMETA_MESH_GLB`; mesh tanpa peta dirender apa adanya); pembuluh GLB diwarnai per kelompok (arteri merah, vena biru, koroner merah gelap — dari nama mesh; bila nama tidak cocok, biarkan warna bawaan GLB) dan disembunyikan bila prop `tampilkanPembuluh` false (default true); jalur konduksi tampil bila prop `tampilkanJalur` true (default true — bisa dimatikan dari layar pemutar); potongan "Katup & Dinding" (prop `potongan`, default false): bila true, dinding depan disembunyikan dan mesh katup + septum GLB ditonjolkan; label tampil bila prop `tampilkanLabel` true (default true) dan bisa diketuk → kartu info; mode Realistis/Konduksi lewat prop `tembusPandang` (false → bilik opacity 0,9, jalur disembunyikan; true → opacity 0,5 + jalur terlihat); "Ikuti impuls" (prop `ikutiImpuls`, default false): bila true, target kamera mengikuti `posisiImpuls(schedule, getTime()*1000)` tiap frame; jalur konduksi sebagai `TubeGeometry` dari `CatmullRomCurve3` (titik dari `heartGeometry.ts`); node sebagai bola (menyala saat event aktif); impuls sebagai bola emas di `posisiImpuls` (kolam ≤ 8); material E.4 (bilik transparan opacity 0,5, `depthWrite=false`; cahaya ambient 0,7 + directional); kamera fov 40 posisi (0, 0.1, 4.3); rotasi awal grup y = −0,35; animasi event → visual per tabel E.5; **satu** `useFrame`, waktu dari `getTime()`, **tanpa `setState` per frame**; geometri/material `useMemo` + `dispose` saat unmount; `pixelRatio` maks 2; `frameloop="always"` hanya saat memutar.
- [ ] **Step 4: Implement gestur (E.6)** — `PanResponder` pada overlay: seret 1 jari memutar grup (`rotation.y += dx·0,01`, `rotation.x += dy·0,01`; batas y ±1,0 rad, x ±0,6 rad); cubit 2 jari ubah `camera.position.z` (2,8–6,0); ketuk dua kali / tombol "Reset kamera" kembalikan posisi awal. Tombol +/− zoom 48dp (paritas mockup).
- [ ] **Step 5: Implement `HeartView.tsx`** — pemilih: 3D bila `USE_3D` dan fps oke, selain itu 2D; `onFpsRendah` (fps < 30 selama 3 detik, diukur di `useFrame` 3D) → alihkan ke 2D + panggil callback.
- [ ] **Step 6: Run test to verify it passes** (perintah Step 2). Expected: PASS
- [ ] **Step 7: Verifikasi** — typecheck, lint, cek:kelas, `npm test`, `expo export --platform android` hijau; **ceklist visual E.8** dibaca ulang — hasil per butir (lolos/gagal) dicatat di `docs/DECISIONS.md`; bila bentuk janggal, setel koordinat ±0,1 (tes volume harus tetap lolos; perubahan dicatat di DECISIONS.md).
- [ ] **Step 8: Centang T-405 di PROGRESS.md, commit**

```bash
git add src/ui/sim/HeartView3D.tsx src/ui/sim/HeartView.tsx src/ui/__tests__/HeartView3D.test.tsx src/ui/__tests__/HeartView.test.tsx src/content/strings.ts docs/DECISIONS.md docs/PROGRESS.md
git commit -m "T-405: HeartView 3D (GLB + konduksi + gestur, fallback 2D)"
```

---

### Task 7: T-406 — Layar Simulasi

**Files:**
- Create: `src/store/simulasi.ts`, `app/simulasi/[irama].tsx`
- Test: `src/ui/__tests__/Simulasi.test.tsx`, `src/ui/__tests__/LayarHasil.test.tsx` (update tombol Simulasi)
- Modify: `app/(tabs)/simulasi.tsx` (placeholder → daftar irama), `src/ui/components/LayarHasil.tsx`, `src/content/strings.ts`

**Interfaces:**
- Consumes: `IRAMA`, `buatJadwal`, `modeDariIrama` (Task 2); `EkgStrip` (Task 3); `HeartView` (Task 6); `polaIrama` + `StripEkgMini` (T-310); `SIMULASI_NOTE` + `HASIL_SIMULASI` (sudah ada di strings.ts); PRD §12.6 (state pemutar + kontrol), §13 (rute)
- Produces: `useSimulasi` (zustand: `{ iramaId, berjalan, kecepatan: 0.25 | 0.5 | 1, setIrama, setBerjalan, setKecepatan, reset })`; layar daftar + layar pemutar; tombol Hasil → `/simulasi/<top1>`

- [ ] **Step 1: Write the failing test**
  - `Simulasi.test.tsx`: daftar menampilkan 12 kartu (satu per irama, nama dari seed) + tiap kartu memuat `strip-mini-<pola>`; tekan kartu `fibrilasi_atrium` → `mockDorong` dipanggil dengan `/simulasi/fibrilasi_atrium`.
  - Layar pemutar (render `app/simulasi/[irama].tsx` dengan param `fibrilasi_atrium`): `EkgStrip` ada + `HeartView` ada + tombol putar/jeda ada; tekan putar → `berjalan` true (teks tombol berubah jadi jeda); chip kecepatan `0,5x` → `kecepatan` 0,5; panel "Apa yang terjadi?" menampilkan `deskripsi` seed fibrilasi_atrium; `SIMULASI_NOTE` tampil; toggle label P/QRS/T ada.
  - `LayarHasil.test.tsx`: tombol `HASIL_SIMULASI` sudah TIDAK di daftar "segera"; tekan → `mockDorong` dipanggil dengan `/simulasi/fibrilasi_atrium` (untuk hasil G01).
- [ ] **Step 2: Run test to verify it fails**

Run: `TMPDIR=/home/hatch/workspace/.tmp npx jest src/ui/__tests__/Simulasi.test.tsx`
Expected: FAIL (layar belum ada)

- [ ] **Step 3: Implement `src/store/simulasi.ts`** — zustand `{ iramaId: 'normal', berjalan: false, kecepatan: 1, setIrama, setBerjalan, setKecepatan, reset }`. **Jam BUKAN di store.**
- [ ] **Step 4: Implement jam pemutar di layar pemutar** — layar memiliki `const waktu = useSharedValue(0)` (ms); `useEffect`: bila `berjalan`, `setInterval(16)` menambah `waktu.value += 16 * kecepatan` dan me-loop ke 0 di akhir jadwal (durasi jadwal 30 detik); cleanup bersihkan interval. `getTime = () => waktu.value / 1000` (detik, sesuai E.7) diteruskan ke `EkgStrip` + `HeartView`. Tidak ada `setState` per frame.
- [ ] **Step 5: Implement `app/(tabs)/simulasi.tsx`** — daftar 12 kartu (nama + `ringkas` seed + `<StripEkgMini pola={polaIrama(id)} />`); tekan kartu → `router.push('/simulasi/<id>')`.
- [ ] **Step 6: Implement `app/simulasi/[irama].tsx`** — baca `id` dari `useLocalSearchParams`; jadwal = `buatJadwal(iramaDariId(id), 30000, 1)` (durasi 30 detik, seed 1); `mode = modeDariIrama(id)`; susunan: `<HeartView schedule getTime mode tampilkanLabel tembusPandang />` + `<EkgStrip schedule getTime />` + kontrol §12.6 (putar/jeda, kecepatan 0,25x/0,5x/1x, langkah per detak — tombol "detak berikut" melompat ke `VENT_START` berikutnya, toggle label P/QRS/T/PR/QT, caliper — garis ukur di strip, reset kamera, toggle haptic) + toggle tampilan (Jalur Listrik, Pembuluh, Potongan "Katup & Dinding", "Ikuti impuls", Realistis/Konduksi via `tembusPandang`) + panel "Apa yang terjadi?" (`hipotesis.deskripsi` dari seed + keterangan simulasi) + `SIMULASI_NOTE` selalu tampil. Ganti irama → jadwal dibuat ulang + `waktu.value = 0` + `berjalan` false (state Siap, §12.6).
- [ ] **Step 7: Sambungkan tombol Hasil** — `LayarHasil.tsx`: `HASIL_SIMULASI` keluar dari `FITUR_SEGERA` (tinggal tidak ada — daftar segera jadi kosong; bila kosong, jangan render baris "segera" sama sekali) dan jadi Button nyata `push('/simulasi/' + top1.id)`.
- [ ] **Step 8: Run test to verify it passes** (perintah Step 2 + `npm test`). Expected: PASS
- [ ] **Step 9: Verifikasi** — typecheck, lint, cek:kelas, `npm test`, `expo export --platform android` hijau
- [ ] **Step 10: Centang T-406 di PROGRESS.md, commit**

```bash
git add src/store/simulasi.ts "app/simulasi/[irama].tsx" "app/(tabs)/simulasi.tsx" src/ui/components/LayarHasil.tsx src/ui/__tests__/Simulasi.test.tsx src/ui/__tests__/LayarHasil.test.tsx src/content/strings.ts docs/PROGRESS.md
git commit -m "T-406: layar Simulasi (daftar + pemutar, sinkron)"
```

### Task 8: T-407 — Mode khusus

**Files:**
- Modify: `src/ui/sim/HeartView3D.tsx`, `src/ui/sim/HeartView2D.tsx`, `src/sim/beatSchedule.ts` (bila ada event khusus yang belum diemisikan)
- Test: `src/ui/__tests__/HeartView3D.test.tsx` (tambah), `src/ui/__tests__/HeartView2D.test.tsx` (tambah), `src/sim/__tests__/beatSchedule.test.ts` (tambah bila perlu)

**Interfaces:**
- Consumes: `mode` (`HeartViewProps`); event khusus dari `buatJadwal` (Task 2); PRD §12.5 (WPW, AVRT, AF, flutter, ektopik, blok), Lampiran E.5 (event → visual)
- Produces: visual mode khusus di 3D + 2D

- [ ] **Step 1: Write the failing test**
  - `HeartView3D.test.tsx` tambah: mode `wpw` → jalur Kent terlihat (testID `jalur-accessory_kent`) + ventrikel kiri menyala sebagian (testID `ventricle_l-delta`); mode `avrt` → loop AVRT terlihat (testID `loop-avrt`); mode `af` → partikel wavelet di atrium (testID `fib-wavelet`); mode `flutter` → loop flutter (testID `loop-flutter`); mode `pvc`/`vt` → penanda ektopik di fokus (testID `fokus-ektopik`); mode `blok` → pada detak terblokir, impuls berhenti di nodus AV (testID `impuls-terblokir`).
  - `HeartView2D.test.tsx` tambah: mode `wpw` → Kent terlihat; mode `blok` → penanda berhenti di AV.
  - Bila `buatJadwal` belum mengemisikan event yang dibutuhkan (mis. `RETRO_ATRIA` untuk AVRT), tambah tes jadwal di `beatSchedule.test.ts` dulu.
- [ ] **Step 2: Run test to verify it fails**

Run: `TMPDIR=/home/hatch/workspace/.tmp npx jest src/ui/__tests__/HeartView3D.test.tsx src/ui/__tests__/HeartView2D.test.tsx`
Expected: FAIL (visual mode belum ada)

- [ ] **Step 3: Implement visual mode khusus** — 3D (per E.5): WPW — partikel menyusur `accessory_kent`, `ventricle_l` menyala 40% dari titik masuk sampai `VENT_START` (delta) lalu penuh; AVRT — partikel berputar di loop AVRT (node_av → bundle_his → bb_l → Kent balik → node_av, ~330 ms); AF — 3–5 partikel acak ber-seed di atrium (0,8 unit/dtk, umur 0,25 dtk); flutter — partikel berputar di loop flutter (periode 0,2 s); PVC/VT — penanda di `FOKUS_EKTOPIK`, ventrikel menyala dari titik itu tanpa aktivasi atrium; blok — partikel berhenti di `node_av`, berkedip `warn`, lalu memudar pada event `BLOCKED`. 2D: padanan SVG-nya (Kent, loop, penanda ektopik, impuls berhenti di AV).
- [ ] **Step 4: Run test to verify it passes** (perintah Step 2). Expected: PASS
- [ ] **Step 5: Verifikasi** — typecheck, lint, cek:kelas, `npm test`, `expo export --platform android` hijau
- [ ] **Step 6: Centang T-407 di PROGRESS.md, commit**

```bash
git add src/ui/sim/HeartView3D.tsx src/ui/sim/HeartView2D.tsx src/sim/beatSchedule.ts src/ui/__tests__/HeartView3D.test.tsx src/ui/__tests__/HeartView2D.test.tsx src/sim/__tests__/beatSchedule.test.ts docs/PROGRESS.md
git commit -m "T-407: mode khusus (WPW, AVRT, AF, flutter, ektopik, blok)"
```

### Task 9: T-408 — Haptic, reduceMotion, pengaturan 3D/2D

**Files:**
- Modify: `app/simulasi/[irama].tsx` (jam + haptic + reduceMotion), `src/services/setelan.ts`, `app/pengaturan.tsx`, `src/ui/sim/HeartView.tsx`
- Test: `src/ui/__tests__/Simulasi.test.tsx` (tambah), `src/ui/__tests__/Pengaturan.test.tsx` (tambah, bila ada; bila belum ada, buat)

**Interfaces:**
- Consumes: `BeatSchedule` (Task 2); `expo-haptics` (sudah terpasang); `usePengaturanGerak` (T-111); `SetelanService` (T-111); DESIGN §8
- Produces: haptic mengikuti `VENT_START`; perilaku reduceMotion; kunci setelan `simulasi_3d` (boolean, default true) + toggle di Pengaturan

- [ ] **Step 1: Write the failing test**
  - Haptic: jam maju melewati `VENT_START` saat `berjalan` + haptic aktif → `Haptics.impactAsync` dipanggil (mock expo-haptics, pola T-303); saat haptic nonaktif di setelan → tidak dipanggil.
  - reduceMotion dipaksa → strip tampil statis (path sama walau `getTime` berubah — pola T-402) + impuls 3D/2D jadi penanda statis di posisi SA (testID `impuls-2d` tetap ada, posisi tetap).
  - Pengaturan: toggle "Tampilan 3D" ada; mematikan → `setelan.simulasi_3d` false; `HeartView` dengan `simulasi_3d` false → render 2D walau `USE_3D` true.
- [ ] **Step 2: Run test to verify it fails**

Run: `TMPDIR=/home/hatch/workspace/.tmp npx jest src/ui/__tests__/Simulasi.test.tsx`
Expected: FAIL (perilaku belum ada)

- [ ] **Step 3: Implement haptic** — di interval jam (Task 7 Step 4): tiap tick, periksa event `VENT_START` yang terlewati antara `waktu` lama dan baru; bila ada dan setelan haptic aktif → `void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)`. Satu getar per detak, bukan per event lain.
- [ ] **Step 4: Implement reduceMotion** — bila `useReduceMotion()` true: jam tidak maju otomatis (tombol putar jadi langkah-per-detak manual); `EkgStrip` tampilkan jendela awal statis; impuls jadi penanda statis di `NODE_SA`; tanpa skala denyut grup.
- [ ] **Step 5: Implement toggle 3D/2D** — `SetelanService`: kunci `simulasi_3d` (default true, `SETELAN_DEFAULT` + kunci SecureStore `simulasi_3d`); `app/pengaturan.tsx`: switch "Tampilan 3D" (string baru di strings.ts); `HeartView`: 3D hanya bila `USE_3D` DAN `simulasi_3d` DAN fps oke.
- [ ] **Step 6: Run test to verify it passes** (perintah Step 2 + `npm test`). Expected: PASS
- [ ] **Step 7: Verifikasi** — typecheck, lint, cek:kelas, `npm test`, `expo export --platform android` hijau
- [ ] **Step 8: Centang T-408 di PROGRESS.md, commit**

```bash
git add "app/simulasi/[irama].tsx" src/services/setelan.ts app/pengaturan.tsx src/ui/sim/HeartView.tsx src/ui/__tests__/Simulasi.test.tsx src/content/strings.ts docs/PROGRESS.md
git commit -m "T-408: haptic, reduceMotion, toggle 3D/2D"
```

### Task 10: T-410 — Tur terpandu (C, tambahan di luar PRD)

**Files:**
- Create: `src/content/turSimulasi.ts`, `src/ui/sim/TurSimulasi.tsx`
- Test: `src/content/__tests__/turSimulasi.test.ts` (Vitest — data murni), `src/ui/__tests__/TurSimulasi.test.tsx` (Jest)
- Modify: `app/simulasi/[irama].tsx` (tombol + overlay tur), `src/content/strings.ts`

**Interfaces:**
- Consumes: `BeatSchedule` + `buatJadwal` (Task 2); `hipotesis.deskripsi` + `saran` + `acuan` seed; PRD §12.5; pola cerita T-311 (sumber kalimat terbatas)
- Produces: `LangkahTur { id: string; judul: string; isi: string; event: BeatKind }`, `TUR: Record<string, LangkahTur[]>`, `TurSimulasi({ iramaId, schedule, getTime, onKeluar })`

- [ ] **Step 1: Write the failing test**
  - `turSimulasi.test.ts` (Vitest): 12 irama punya tur, tiap tur ≥ 3 langkah; **setiap langkah merujuk event yang ada di jadwal irama itu** (`buatJadwal(irama, 30000, 1).events` memuat `langkah.event`); tiap langkah punya `judul` + `isi` tak kosong; **pindai 21 nama obat** (pola T-307: amiodaron, metoprolol, loprolol, bisoprolol, atenolol, propranolol, sotalol, flekainid, propafenon, diltiazem, verapamil, digoksin, warfarin, aspirin, klopidogrel, heparin, rivaroksaban, apiksaban, dabigatran, atorvastatin, statin) atas seluruh `isi` — tidak ada yang muncul; tiap `isi` tertelusur: mengandung frasa dari `deskripsi`/`saran` seed irama itu atau dari §12.5 (tes meminkan dengan memeriksa `isi` mengandung minimal satu kata kunci dari sumbernya — daftar kata kunci ditulis eksplisit di tes).
  - `TurSimulasi.test.tsx` (Jest): tekan "Mulai tur" → langkah 1 tampil + jadwal dijeda (tombol putar menunjukkan jeda); tekan "Lanjut" → langkah 2 tampil; langkah terakhir → tombol "Selesai" → overlay hilang + jadwal lanjut berjalan.
- [ ] **Step 2: Run test to verify it fails**

Run: `TMPDIR=/home/hatch/workspace/.tmp npx vitest run src/content/__tests__/turSimulasi.test.ts` dan `TMPDIR=/home/hatch/workspace/.tmp npx jest src/ui/__tests__/TurSimulasi.test.tsx`
Expected: FAIL (modul/komponen belum ada)

- [ ] **Step 3: Tulis naskah tur di `src/content/turSimulasi.ts`** — 12 tur (satu per irama), tiap langkah `{ id, judul, isi, event }`. **Aturan konten (design §6): isi hanya dari `deskripsi`/`saran`/`keparahan` seed, 10 acuan seed, dan PRD §12.5.** Contoh AF (4 langkah): 1. `SA_FIRE` "Nodus SA menyala, tapi atrium tidak mengikuti" — 2. `FIB_WAVELET` "Atrium bergetar — banyak gelombang kecil acak" — 3. `AV_ENTER` "Nodus AV meneruskan tak teratur — kadang cepat, kadang lambat" — 4. `VENT_START` "Ventrikel berdenyut tak beraturan — itulah kenapa nadinya tidak teratur". (Naskah akhir tiap irama ditulis di task ini; pola AF di atas adalah contoh bentuknya.)
- [ ] **Step 4: Implement `TurSimulasi.tsx`** — overlay di atas pemutar: kartu langkah (judul + isi + "Langkah n dari m"), tombol Lanjut/Kembali/Keluar; saat langkah aktif, jadwal **dijeda** pada `tMs` event langkah itu (atur `waktu.value` ke event + `berjalan` false) dan sorot nodus terkait (teruskan `sorotan` ke `HeartView` via prop opsional `sorotan?: BeatKind`; strip cukup dijeda pada waktunya); "Selesai" → overlay hilang + `berjalan` true.
- [ ] **Step 5: Pasang tombol "Mulai tur" di layar pemutar** (`app/simulasi/[irama].tsx`) + string baru di strings.ts.
- [ ] **Step 6: Run test to verify it passes** (perintah Step 2 + `npm test`). Expected: PASS
- [ ] **Step 7: Verifikasi** — typecheck, lint, cek:kelas, `npm test`, `expo export --platform android` hijau
- [ ] **Step 8: Centang T-410 di PROGRESS.md, commit**

```bash
git add src/content/turSimulasi.ts src/content/__tests__/turSimulasi.test.ts src/ui/sim/TurSimulasi.tsx src/ui/__tests__/TurSimulasi.test.tsx "app/simulasi/[irama].tsx" src/content/strings.ts docs/PROGRESS.md
git commit -m "T-410: tur terpandu per irama"
```

### Task 11: T-409 — Validasi morfologi dan performa

**Files:**
- Create: `docs/SIM-VALIDASI.md`
- Modify: `src/sim/rhythms.ts` / `src/sim/ekgSynth.ts` (HANYA bila revisi parameter diperlukan — tiap revisi dicatat di dokumen + commit terpisah dengan ID T-409), `docs/DECISIONS.md`, `docs/PROGRESS.md`

**Interfaces:**
- Consumes: `sintesisEkg` + `IRAMA` (Task 2/3); acuan seed (10 guideline); buku/jurnal pembanding
- Produces: `docs/SIM-VALIDASI.md` (tabel per irama: bentuk EKG + urutan aktivasi vs sumber; revisi parameter; profil performa)

- [ ] **Step 1: Bandingkan morfologi** — untuk tiap 12 irama, hitung dari `sintesisEkg` (amplitudo P/QRS/T, PR, QRS, QTc) dan bandingkan dengan tabel §12.4 + acuan seed yang relevan (mis. AF → esc_af_2020; SVT/WPW/flutter → esc_svt_2019 + acc_svt_2015; PVC/VT → aha_va_2017 + esc_va_2022; bradikardia/blok → acc_brady_2018; long QT/Brugada → hrs_inherited_2013). Catat sumber pembanding per irama di dokumen.
- [ ] **Step 2: Revisi parameter bila perlu** — bila ada nilai yang menyimpang dari sumber, ubah di `rhythms.ts`/`ekgSynth.ts` (satu commit `T-409: revisi parameter <irama>`), catat nilai lama → baru + alasan di dokumen. **Tanpa revisi tanpa sumber.**
- [ ] **Step 3: Profil performa** — catat fps terukur (dari spike T-400 + verifikasi T-405 di HP pemilik), jumlah segitiga GLB, ukuran bundle. Target 60fps (min 30).
- [ ] **Step 4: Tulis `docs/SIM-VALIDASI.md`** — tabel per irama + sumber + revisi + performa.
- [ ] **Step 5: Verifikasi** — typecheck, lint, `npm test` hijau (bila ada revisi kode)
- [ ] **Step 6: Centang T-409 di PROGRESS.md, commit**

```bash
git add docs/SIM-VALIDASI.md src/sim/rhythms.ts src/sim/ekgSynth.ts docs/DECISIONS.md docs/PROGRESS.md
git commit -m "T-409: validasi morfologi dan performa"
```

### Task 12: Gerbang Fase 4

**Files:**
- Create: `docs/superpowers/gates/2026-11-25-gerbang-fase-4.md`
- Modify: `docs/PROGRESS.md`, `docs/DECISIONS.md`

- [ ] **Step 1: Cek commit** — `git log --oneline main..HEAD` ⇒ satu commit per task (T-400 s.d. T-410), semua berawalan ID task. Laporkan task tanpa commit atau commit tanpa ID.
- [ ] **Step 2: Perintah hijau** — `npm run typecheck`, `npm run lint`, `npm run cek:kelas`, `npm test`, `expo export --platform android`.
- [ ] **Step 3: E2E HP (PRD §17.1, penomoran PRD)** — laporkan per butir dengan bukti (lulus/gagal/TIDAK DIJALANKAN, jangan tulis "lulus" untuk yang tidak dijalankan): (1) spike GLB tampil + fps ≥ 30; (2) 12 irama berdetak sinkron (jantung + EKG + haptic); (3) putar/jeda/kecepatan/langkah-per-detak bekerja; (4) ketuk bagian jantung → kartu info; (5) ikuti impuls + zoom + reset kamera; (6) mode WPW/AVRT/AF/flutter/blok tampil benar; (7) tur terpandu lengkap 12 irama; (8) fallback 2D (toggle + otomatis); (9) reduceMotion dihormati; (10) masuk dari Hasil membuka irama teratas; (11) strip hero Beranda tampil.
- [ ] **Step 4: Matriks DoD** — task × butir DoD PRD (T-400 s.d. T-409 + T-410) + DoD global §16.0.
- [ ] **Step 5: Perbarui PROGRESS.md + DECISIONS.md, tulis laporan gerbang, lalu BERHENTI** — merge + tag `fase-4-selesai` hanya atas persetujuan pemilik.

```bash
git add docs/superpowers/gates/2026-11-25-gerbang-fase-4.md docs/PROGRESS.md docs/DECISIONS.md
git commit -m "Gerbang Fase 4: DITUTUP (DEC-xx)"
```
