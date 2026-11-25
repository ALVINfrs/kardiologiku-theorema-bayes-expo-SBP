# Fase 1: Deteksi inti — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deteksi inti offline tanpa akun: seed KB tervalidasi di SQLite, engine Bayes 12 kasus emas hijau, red flag, store deteksi, wizard, panel live, layar Hasil + Kenapa, onboarding/Beranda/Pengaturan/Tentang.

**Architecture:** Fungsi murni di `src/engine/` + `src/knowledge/` (tanpa import react/expo, dites Vitest di Node); SQLite lewat antarmuka `SqlExecutor` (implementasi expo-sqlite di app, adapter `node:sqlite` in-memory untuk tes); state deteksi di Zustand; layar sebagai komponen `src/ui/components/` yang dites Jest+RNTL dengan route `app/` sebagai wrapper tipis.

**Tech Stack:** Expo SDK 58, `expo-router`, `expo-sqlite` (async API), `zod`, `zustand`, NativeWind v4.2.x, Reanimated 4, vitest (logika murni) + Jest + jest-expo (komponen), Context7 untuk dok library terbaru (DEC-36).

**Spec:** `docs/PRD.md` v1.1 §16 (Fase 1: T-101 s.d. T-111) + §9.4 (kontrak tipe), §10.2/§10.3 (DDL + seeding), §11.1/§11.2 (Bayes + red flag), §13.1 (wizard), Lampiran B (kasus emas) + `docs/DESIGN.md` v1.1 (§7 wireframe, §12 copy, §18.1 onboarding) + `docs/AGENTS.md` (§4-§7). Design: `docs/superpowers/specs/2026-11-25-kardiologiku-expo-design.md`. Acuan engine: `docs/reference/engine/` (bayes.ts, redflag.ts, types.ts + tes; sudah lulus 12 kasus emas — titik awal T-104/T-105, bukan pengganti DoD).

## Global Constraints

- Satu task = satu commit, pesan `T-xxx: ringkasan`; branch `fase-1-deteksi-inti` dari `main`; jangan `--force`; jangan commit rahasia.
- Tiap task: TDD (tes gagal dulu, lihat gagal, implementasi minimal, tes hijau); `npm run typecheck`, `npm run lint`, `npm test` hijau; `npm run cek:kelas` hijau; `docs/PROGRESS.md` dicentang (tanggal + 1-2 baris + file); keputusan baru di `docs/DECISIONS.md`.
- Tidak ada hex/magic number visual di komponen (pakai token); teks UI dari `src/content/strings.ts` (tambah konstanta baru di sana, jangan inline di komponen); komponen interaktif punya `accessibilityLabel` dan target ≥ 48dp; 12 kasus emas tetap hijau (mulai T-104).
- Dilarang: hard-code hex di komponen, kelas warna bawaan Tailwind, gradient, blur, `rounded-2xl` (DESIGN §15.4); LLM, Supabase/Firebase, target web, analitik; jangan ubah `docs/PRD.md`, seed (angka klinis), skema, atau keputusan terkunci tanpa izin pemilik.
- Domain terms Bahasa Indonesia (`hipotesis`, `bukti`, `riwayat`); file `camelCase.ts`, komponen `PascalCase.tsx`; named export (kecuali halaman Expo Router).
- Pasang paket SELALU lewat `npx expo install` (versi ikut bundel SDK). Library di luar PRD §6.3 = minta izin pemilik dulu.
- `src/engine/` dan `src/knowledge/` dilarang meng-import `react`, `react-native`, `expo-*`. Angka acuan: `EPS = 1e-6`, normalisasi prior di awal, hitung di ruang log.
- Context7 (DEC-36) dipakai untuk dok library terbaru saat dibutuhkan (mis. expo-sqlite di T-102); PRD/DESIGN tetap menang bila bertentangan.
- Jalankan perintah Expo/Metro dengan `TMPDIR=/home/hatch/workspace/.tmp` (DEC-31: /tmp tmpfs 512 MB).

## Review Focus

1. Seed JSON diimpor dari `docs/` (di luar `src/`) — Metro harus tetap membundelnya; bila `expo export` gagal memuat JSON, pindahkan salinan ke `src/knowledge/` dan catat sebagai ruling (sumber tunggal tetap `docs/kb-seed.v0.1.json`).
2. API async `expo-sqlite` SDK 58 (nama/metode, transaksi) bisa berbeda dari asumsi PRD — verifikasi via Context7 di T-102 sebelum menulis migrasi; jangan menebak signature.
3. Adapter tes `node:sqlite` vs `expo-sqlite` asli — keduanya SQLite, tapi binding parameter/pesan galat bisa berbeda; SQL migrasi harus jalan di keduanya (tes T-102 membuktikan di Node; export + Expo Go membuktikan bundel).
4. RNTL `render` bersifat async dan update store butuh `act()` — tes komponen yang mengubah store tanpa `act()` memberi peringatan/false-negative; tiap tes komponen yang menyentuh store membungkus perubahan di `act()`.
5. `tel:119` tidak bisa dites di emulator tanpa dialer — perilaku nyata hanya lewat E2E gerbang Fase 1 di HP pemilik; tes unit hanya membuktikan `Linking.openURL('tel:119')` dipanggil.

---

### Task 1: T-101 — Modul seed KB + validator

**Files:**
- Create: `src/knowledge/seed.ts`, `src/knowledge/validate.ts`, `src/knowledge/__tests__/seed.test.ts`
- Modify: `vitest.config.mts` (tambah `'src/knowledge/**/*.test.ts'` ke `include`), `package.json` + `package-lock.json` (zod via `npx expo install zod`)

**Interfaces:**
- Consumes: `BasisPengetahuan` dari `src/engine/types.ts` (T-004); `docs/kb-seed.v0.1.json` (versi `0.1.0`, status `estimasi`, 12 hipotesis, 24 variabel).
- Produces: `KB: BasisPengetahuan` (seed tervalidasi saat impor); `VERSI_KB: string` (= `KB.versi`); `skemaBasisPengetahuan: z.ZodType<BasisPengetahuan>`; `validasiBasisPengetahuan(kb: BasisPengetahuan): string[]` (kosong = valid); `parseBasisPengetahuan(data: unknown): BasisPengetahuan` (throw `Error` berisi semua galat bila tidak valid).

- [ ] **Step 1: Pasang zod**

Run: `npx expo install zod`
Expected: zod terpasang; `package.json` berubah.

- [ ] **Step 2: Tulis tes gagal `src/knowledge/__tests__/seed.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { KB } from '../seed';
import { validasiBasisPengetahuan } from '../validate';

describe('seed KB', () => {
  it('validator mengembalikan [] untuk seed', () => {
    expect(validasiBasisPengetahuan(KB)).toEqual([]);
  });
  it('12 hipotesis dan 24 variabel', () => {
    expect(KB.hipotesis).toHaveLength(12);
    expect(KB.variabel).toHaveLength(24);
  });
  it('jumlah prior = 1', () => {
    const jumlah = KB.hipotesis.reduce((a, h) => a + h.prior, 0);
    expect(Math.abs(jumlah - 1)).toBeLessThan(1e-9);
  });
  it('setiap baris kategori berjumlah 1', () => {
    for (const v of KB.variabel) {
      if (v.tipe !== 'kategori') continue;
      for (const baris of v.p) {
        expect(Math.abs(baris.reduce((a, b) => a + b, 0) - 1)).toBeLessThan(1e-9);
      }
    }
  });
  it('menolak data rusak (prior diubah)', () => {
    const rusak = structuredClone(KB);
    rusak.hipotesis[0].prior = 0.5;
    expect(validasiBasisPengetahuan(rusak).length).toBeGreaterThan(0);
  });
  it('menolak bentuk salah (zod)', () => {
    expect(() => parseBasisPengetahuan({ versi: 1 })).toThrow();
  });
});
```

- [ ] **Step 3: Run tes, pastikan gagal**

Run: `npx vitest run src/knowledge/__tests__/seed.test.ts`
Expected: FAIL — modul belum ada (`Failed to resolve import`).

- [ ] **Step 4: Implementasi `src/knowledge/seed.ts`**

Satu sumber kebenaran: impor JSON dari `docs/kb-seed.v0.1.json` (jangan salin berkas; `resolveJsonModule: true` sudah aktif via `expo/tsconfig.base`). Validasi saat impor lewat `parseBasisPengetahuan` (gagal = throw, fail fast):

```ts
import dokumen from '../../docs/kb-seed.v0.1.json';
import { parseBasisPengetahuan } from './validate';
import type { BasisPengetahuan } from '../engine/types';

export const KB: BasisPengetahuan = parseBasisPengetahuan(dokumen);
export const VERSI_KB: string = KB.versi;
```

- [ ] **Step 5: Implementasi `src/knowledge/validate.ts`**

Skema zod mengikuti kontrak §9.4 persis (field + tipe sama dengan seed JSON; `bantuan` boleh `null`/absen; `pYa`/`p` array number). `validasiBasisPengetahuan` = port aturan dari `docs/reference/engine/bayes.ts` (jumlah prior = 1 toleransi 1e-9; ID ganda; prior di (0,1); acuan harus ada di `kb.acuan`; panjang `pYa`/`p` = jumlah hipotesis; tiap baris kategori berjumlah 1 toleransi 1e-9; tiap nilai di (0,1)) DITAMBAH hasil parse zod (bila zod gagal, kembalikan pesan galat zod sebagai string). `parseBasisPengetahuan` memakai `skemaBasisPengetahuan.safeParse`; bila gagal, throw `Error` berisi semua pesan (dipakai `seed.ts`).

- [ ] **Step 6: Run tes, pastikan hijau**

Run: `npx vitest run src/knowledge/__tests__/seed.test.ts`
Expected: PASS (6 tes).

- [ ] **Step 7: Verifikasi akhir task**

Run: `npm run typecheck && npm run lint && npm test && npm run cek:kelas && TMPDIR=/home/hatch/workspace/.tmp npx expo export --platform android`
Expected: semua hijau; export sukses (membuktikan Metro membundel JSON seed dari `docs/` — Review Focus 1).

- [ ] **Step 8: Commit**

```bash
git add src/knowledge/ vitest.config.mts package.json package-lock.json
git commit -m "T-101: modul seed KB + validator zod"
```

- [ ] **Step 9: Centang PROGRESS.md** (T-101: tanggal + 1-2 baris + file) — sertakan di commit yang sama.

---

### Task 2: T-102 — SQLite, migrasi, seeding

**Files:**
- Create: `src/data/db.ts`, `src/data/migrations.ts`, `src/data/seed.ts`, `src/data/__tests__/migrasi.test.ts`, `src/data/__tests__/bantuanNode.ts`
- Modify: `package.json` + `package-lock.json` (`expo-sqlite` via `npx expo install expo-sqlite`)

**Interfaces:**
- Consumes: `KB`, `VERSI_KB` (T-101); DDL §10.2 (migrasi #1, `PRAGMA user_version = 1`); aturan seeding §10.3.
- Produces: `SqlExecutor` (interface: `execAsync(sql)`, `runAsync(sql, params?)`, `getAllAsync<T>(sql, params?)`, `getFirstAsync<T>(sql, params?)` — semua Promise; `SqlParams = (string | number | null)[]`); `dapatkanDb(nama?: string): Promise<SQLiteDatabase>` (dynamic import `expo-sqlite`, singleton, `openDatabaseAsync`); `buatExecutor(db): SqlExecutor` (adaptasi tipis atas metode async expo-sqlite); `MIGRASI: { versi: number; sql: string }[]`; `jalankanMigrasi(ex: SqlExecutor): Promise<number>` (mengembalikan versi akhir); `seedKbIfNeeded(ex: SqlExecutor): Promise<{ disisipkan: number; dilewati: number }>`.

- [ ] **Step 1: Verifikasi API expo-sqlite via Context7 (DEC-36)**

Pakai konektor Context7 (`custom.context7`): `resolve-library-id` untuk `expo-sqlite`, lalu `query-docs` untuk API async SDK 58 (`openDatabaseAsync`, `execAsync`, `runAsync`, `getAllAsync`, `getFirstAsync`, transaksi). Catat nama/metode yang benar; bila berbeda dari plan, ruling di ledger dan sesuaikan `SqlExecutor`.
Expected: nama metode + signature tercatat sebelum menulis kode.

- [ ] **Step 2: Pasang expo-sqlite**

Run: `npx expo install expo-sqlite`
Expected: terpasang; `package.json` berubah.

- [ ] **Step 3: Tulis helper tes `src/data/__tests__/bantuanNode.ts`**

Adapter `node:sqlite` (Node 24, tanpa flag — sudah diverifikasi jalan) ke `SqlExecutor`: `DatabaseSync(':memory:')`, `exec`/`prepare().run()`/`prepare().all()`/`prepare().get()` dibungkus Promise; `tutup()` menutup DB. Helper mengekspor `buatDbMemori(): { executor: SqlExecutor; tutup: () => void }`.

- [ ] **Step 4: Tulis tes gagal `src/data/__tests__/migrasi.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { buatDbMemori } from './bantuanNode';
import { jalankanMigrasi } from '../migrations';
import { seedKbIfNeeded } from '../seed';

describe('migrasi + seeding', () => {
  it('peluncuran pertama membuat DB lengkap (12 hipotesis, 24 variabel)', async () => {
    const { executor, tutup } = buatDbMemori();
    const versi = await jalankanMigrasi(executor);
    expect(versi).toBe(1);
    await seedKbIfNeeded(executor);
    const h = await executor.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM hipotesis');
    const v = await executor.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM variabel');
    expect(h?.n).toBe(12);
    expect(v?.n).toBe(24);
    const l = await executor.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM likelihood');
    expect(l?.n).toBeGreaterThan(0);
    tutup();
  });
  it('menjalankan ulang tidak menggandakan data', async () => {
    const { executor, tutup } = buatDbMemori();
    await jalankanMigrasi(executor);
    await seedKbIfNeeded(executor);
    const r1 = await seedKbIfNeeded(executor);
    expect(r1.disispkan).toBe(0);
    const h = await executor.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM hipotesis');
    expect(h?.n).toBe(12);
    tutup();
  });
  it('kb_versi tercatat', async () => {
    const { executor, tutup } = buatDbMemori();
    await jalankanMigrasi(executor);
    await seedKbIfNeeded(executor);
    const row = await executor.getFirstAsync<{ versi: string }>('SELECT versi FROM kb_versi ORDER BY id DESC LIMIT 1');
    expect(row?.versi).toBe('0.1.0');
    tutup();
  });
  it('user_version = 1 setelah migrasi', async () => {
    const { executor, tutup } = buatDbMemori();
    await jalankanMigrasi(executor);
    const row = await executor.getFirstAsync<{ v: number }>('PRAGMA user_version');
    expect(row?.v).toBe(1);
    tutup();
  });
});
```

(Catatan: `PRAGMA user_version` mengembalikan kolom `user_version`, bukan `v` — sesuaikan alias di implementasi tes saat eksekusi: `SELECT ... ` hmm, `PRAGMA user_version` menghasilkan satu baris satu kolom bernama `user_version`. Tes di atas memakai alias `v` yang salah untuk PRAGMA — perbaiki saat implementasi menjadi `getFirstAsync<{ user_version: number }>('PRAGMA user_version')`. Ruling ini dicatat di sini agar pelaksana tidak mengikuti tes mentah di atas secara buta.)

- [ ] **Step 5: Run tes, pastikan gagal**

Run: `npx vitest run src/data/__tests__/migrasi.test.ts`
Expected: FAIL — modul belum ada.

- [ ] **Step 6: Implementasi `src/data/db.ts`**

`SqlExecutor` + `SqlParams` + `buatExecutor` (adaptasi: `runAsync` expo-sqlite mengembalikan `{ changes, lastInsertRowid }`; `getFirstAsync` mengembalikan `T | null`). `dapatkanDb`: dynamic import `expo-sqlite` (jangan impor statis di atas berkas — impor statis native module merusak tes Node), `openDatabaseAsync(nama ?? 'kardiologiku.db')`, singleton per nama, aktifkan `PRAGMA foreign_keys = ON` setelah buka. `db.ts` hanya `import type { SQLiteDatabase } from 'expo-sqlite'` (type-only, terhapus saat kompilasi).

- [ ] **Step 7: Implementasi `src/data/migrations.ts`**

`MIGRASI[0]` = migrasi #1: DDL §10.2 **verbatim** (semua `CREATE TABLE` + `CREATE INDEX`, diawali `PRAGMA foreign_keys = ON;`). `jalankanMigrasi(ex)`: baca `PRAGMA user_version`, jalankan migrasi yang versinya lebih besar **berurutan dalam transaksi** (`BEGIN` / `COMMIT`, `ROLLBACK` bila gagal), lalu `PRAGMA user_version = <versi akhir>`; kembalikan versi akhir. Dilarang mengubah migrasi lama (AGENTS §7).

- [ ] **Step 8: Implementasi `src/data/seed.ts`**

`seedKbIfNeeded(ex)` sesuai §10.3: baca `app_meta` kunci `kb_seed_versi`; bila sama dengan `KB.versi` → kembalikan `{ disisipkan: 0, dilewati: <jumlah baris KB> }` tanpa menulis. Bila beda/baru: upsert hanya baris dengan `diubah_pakar = 0` (hipotesis, variabel, nilai_variabel, likelihood); sisipkan baris baru; seed `sumber` dari `KB.acuan` dan `hipotesis_sumber` dari `hipotesis[].acuan`; catat baris baru di `kb_versi` (versi + status + catatan + dibuat_pada ISO); simpan `kb_seed_versi` di `app_meta`. Variabel biner disimpan dengan dua nilai (`ya`, `tidak`) di `nilai_variabel` dan dua baris likelihood (p dan 1−p). Kembalikan `{ disisipkan, dilewati }` (dilewati = baris `diubah_pakar = 1` yang tidak ditimpa — pada seed awal 0).

- [ ] **Step 9: Run tes, pastikan hijau**

Run: `npx vitest run src/data/__tests__/migrasi.test.ts`
Expected: PASS (4 tes).

- [ ] **Step 10: Verifikasi akhir task**

Run: `npm run typecheck && npm run lint && npm test && npm run cek:kelas`
Expected: semua hijau.

- [ ] **Step 11: Commit**

```bash
git add src/data/ package.json package-lock.json
git commit -m "T-102: SQLite, migrasi #1, seeding KB"
```

- [ ] **Step 12: Centang PROGRESS.md** (T-102) — sertakan di commit yang sama.

---

### Task 3: T-103 — Repository

**Files:**
- Create: `src/data/repositories/kb.ts`, `src/data/repositories/setelan.ts`, `src/data/repositories/riwayat.ts`, `src/data/repositories/user.ts`, `src/data/__tests__/repositories.test.ts`

**Interfaces:**
- Consumes: `SqlExecutor` (T-102); `KB` (T-101); DDL §10.2.
- Produces: `KbRepository` (class, konstruktor menerima `SqlExecutor`; `muat(): Promise<BasisPengetahuan>`); `SetelanRepository` (`baca(kunci: string): Promise<string | null>`, `tulis(kunci: string, nilai: string): Promise<void>`); `RiwayatRepository` (interface saja — implementasi T-205); `UserRepository` (interface saja — implementasi T-202).

- [ ] **Step 1: Tulis tes gagal `src/data/__tests__/repositories.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { buatDbMemori } from './bantuanNode';
import { jalankanMigrasi } from '../migrations';
import { seedKbIfNeeded } from '../seed';
import { KbRepository } from '../repositories/kb';
import { SetelanRepository } from '../repositories/setelan';
import { KB } from '../../knowledge/seed';

describe('KbRepository.muat()', () => {
  it('deep-equal dengan seed', async () => {
    const { executor, tutup } = buatDbMemori();
    await jalankanMigrasi(executor);
    await seedKbIfNeeded(executor);
    const kb = await new KbRepository(executor).muat();
    expect(kb).toEqual(KB);
    tutup();
  });
});

describe('SetelanRepository', () => {
  it('baca/tulis lolos', async () => {
    const { executor, tutup } = buatDbMemori();
    await jalankanMigrasi(executor);
    const repo = new SetelanRepository(executor);
    expect(await repo.baca('tema')).toBeNull();
    await repo.tulis('tema', 'gelap');
    expect(await repo.baca('tema')).toBe('gelap');
    await repo.tulis('tema', 'terang');
    expect(await repo.baca('tema')).toBe('terang');
    tutup();
  });
});
```

- [ ] **Step 2: Run tes, pastikan gagal**

Run: `npx vitest run src/data/__tests__/repositories.test.ts`
Expected: FAIL — modul belum ada.

- [ ] **Step 3: Implementasi `src/data/repositories/kb.ts`**

`muat()`: baca `hipotesis` (urut `urutan`), `hipotesis_sumber` → `acuan[]` per hipotesis, `variabel` (urut `urutan`), `nilai_variabel` (urut `urutan`), `likelihood`; rakit `BasisPengetahuan` (`versi`/`status`/`catatan` dari baris terakhir `kb_versi` + `acuan` dari tabel `sumber`; `versi` fallback ke `VERSI_KB` bila tabel kosong). Variabel biner: `pYa[i]` = p baris `nilai_id = 'ya'` untuk hipotesis ke-i. Variabel kategori: `p[i][j]` = p baris nilai ke-j (urut `nilai_variabel.urutan`). Semua query parameterized.

- [ ] **Step 4: Implementasi `src/data/repositories/setelan.ts` + interface `riwayat.ts` + `user.ts`**

`SetelanRepository`: `baca` = `SELECT value FROM setelan WHERE key = ?` (null bila tak ada); `tulis` = `INSERT ... ON CONFLICT(key) DO UPDATE SET value = excluded.value`. `riwayat.ts` mengekspor interface `RiwayatRepository` (metode `simpan`, `daftar`, `detail`, `hapus` — signature mengikuti kolom tabel `riwayat` §10.2; implementasi T-205). `user.ts` mengekspor interface `UserRepository` (metode `buat`, `cariBerdasarkanEmail`, `cariBerdasarkanId`, `ubahRole`, `nonaktifkan` — implementasi T-202).

- [ ] **Step 5: Run tes, pastikan hijau**

Run: `npx vitest run src/data/__tests__/repositories.test.ts`
Expected: PASS.

- [ ] **Step 6: Verifikasi akhir task**

Run: `npm run typecheck && npm run lint && npm test && npm run cek:kelas`
Expected: semua hijau.

- [ ] **Step 7: Commit**

```bash
git add src/data/
git commit -m "T-103: repository KB + setelan + antarmuka riwayat/user"
```

- [ ] **Step 8: Centang PROGRESS.md** (T-103) — sertakan di commit yang sama.

---

### Task 4: T-104 — Mesin inferensi Bayes

**Files:**
- Create: `src/engine/bayes.ts`, `src/engine/__tests__/bayes.test.ts`

**Interfaces:**
- Consumes: `BasisPengetahuan`, `Bukti`, `HasilInferensi`, `Pendorong` dari `src/engine/types.ts` (T-004); `KB` dari `src/knowledge/seed.ts` (T-101); validator dari `src/knowledge/validate.ts` (T-101).
- Produces: `normalisasi(xs: number[]): number[]`; `kemungkinanBukti(v: Variabel, nilai: NilaiBukti): { p: number[]; label: string } | null`; `infer(kb: BasisPengetahuan, bukti: Bukti): HasilInferensi`; `pendorong(hasil: HasilInferensi, kb: BasisPengetahuan, topId: string, lawanId: string): Pendorong[]`.

- [ ] **Step 1: Tulis tes gagal `src/engine/__tests__/bayes.test.ts`**

Adaptasi `docs/reference/engine/__tests__/bayes.test.ts`: impor `KB` dari `../../knowledge/seed` (bukan JSON docs); impor `infer`, `pendorong` dari `../bayes`; impor `validasiBasisPengetahuan` dari `../../knowledge/validate` untuk tes "seed KB valid". Isi identik dengan acuan: 12 kasus emas (G01–G12, toleransi ±0,1 pp, urutan teratas sama), posterior berjumlah 1 (1e-12), tanpa bukti = prior (toBeCloseTo 12), bukti tak dikenal diabaikan, pendorong terurut menurun, cepat (< 20 ms rata-rata, 200 iterasi).

- [ ] **Step 2: Run tes, pastikan gagal**

Run: `npx vitest run src/engine/__tests__/bayes.test.ts`
Expected: FAIL — modul belum ada.

- [ ] **Step 3: Implementasi `src/engine/bayes.ts`**

Port `docs/reference/engine/bayes.ts` **tanpa** `validasiBasisPengetahuan` (sudah di `src/knowledge/validate.ts`, T-101 — jangan duplikasi). Aturan keras AGENTS §7: bukti tak terisi dilewati; hitung di ruang log (`log-sum-exp` via `maks` + `exp(l - maks)`); `EPS = 1e-6`; normalisasi prior di awal; urutan seri = urutan KB (sort stabil: hanya bandingkan posterior, jangan tambah tie-break lain).

- [ ] **Step 4: Run tes, pastikan hijau**

Run: `npx vitest run src/engine/__tests__/bayes.test.ts`
Expected: PASS — 12 kasus emas + 5 tes sifat.

- [ ] **Step 5: Verifikasi akhir task**

Run: `npm run typecheck && npm run lint && npm test && npm run cek:kelas`
Expected: semua hijau; 12 kasus emas hijau (mulai dicatat di laporan tiap task berikutnya).

- [ ] **Step 6: Commit**

```bash
git add src/engine/
git commit -m "T-104: mesin inferensi Bayes (12 kasus emas hijau)"
```

- [ ] **Step 7: Centang PROGRESS.md** (T-104) — sertakan di commit yang sama.

---

### Task 5: T-105 — Evaluator red flag

**Files:**
- Create: `src/engine/redflag.ts`, `src/engine/__tests__/redflag.test.ts`

**Interfaces:**
- Consumes: `infer` (T-104); `BasisPengetahuan`, `Bukti`, `HasilInferensi`, `RedFlag` dari `src/engine/types.ts`; tabel aturan PRD §11.2 (R1–R7).
- Produces: `evaluasiRedFlag(kb: BasisPengetahuan, bukti: Bukti, hasil: HasilInferensi): RedFlag[]` (urut darurat > segera > waspada; R5 mengecualikan R6).

- [ ] **Step 1: Tulis tes gagal `src/engine/__tests__/redflag.test.ts`**

Adaptasi `docs/reference/engine/__tests__/redflag.test.ts`: impor `KB` dari `../../knowledge/seed`; impor `infer` dari `../bayes`, `evaluasiRedFlag` dari `../redflag`. Isi identik dengan acuan + butir Lampiran B (a)–(h): R1, R2, R3, R4 (G07: VT 77,2% ⇒ R4; R3 dan R6 juga aktif), R5 dan bukan R6, R6 saja, R7 (G01: AF 81,9% ⇒ waspada), tanpa bukti ⇒ `[]`, urutan darurat → segera → waspada.

- [ ] **Step 2: Run tes, pastikan gagal**

Run: `npx vitest run src/engine/__tests__/redflag.test.ts`
Expected: FAIL — modul belum ada.

- [ ] **Step 3: Implementasi `src/engine/redflag.ts`**

Port `docs/reference/engine/redflag.ts` (aturan R1–R7 verbatim §11.2; judul/pesan persis seperti di acuan — jangan ubah kata-katanya). Aturan tidak boleh dilemahkan (AGENTS §7).

- [ ] **Step 4: Run tes, pastikan hijau**

Run: `npx vitest run src/engine/__tests__/redflag.test.ts`
Expected: PASS (9 tes).

- [ ] **Step 5: Verifikasi akhir task**

Run: `npm run typecheck && npm run lint && npm test && npm run cek:kelas`
Expected: semua hijau.

- [ ] **Step 6: Commit**

```bash
git add src/engine/
git commit -m "T-105: evaluator red flag R1-R7"
```

- [ ] **Step 7: Centang PROGRESS.md** (T-105) — sertakan di commit yang sama.

---

### Task 6: T-106 — Store deteksi + DeteksiService

**Files:**
- Create: `src/store/deteksi.ts`, `src/services/deteksi.ts`, `src/store/__tests__/deteksi.test.ts`, `src/services/__tests__/deteksi.test.ts`

**Interfaces:**
- Consumes: `infer` (T-104); `evaluasiRedFlag` (T-105); `KB` (T-101); `Mode`, `Bukti`, `HasilInferensi`, `RedFlag` dari `src/engine/types.ts`.
- Produces: `useDeteksi` (zustand): state `{ mode: Mode; langkah: number; bukti: Bukti; hasil: HasilDeteksi }` + aksi `setMode(mode)`, `setLangkah(n: number)`, `setBukti(id: string, nilai: NilaiBukti | undefined)`, `reset()`; `HasilDeteksi` (interface: `{ hasil: HasilInferensi; flags: RedFlag[] }`); `DeteksiService.hitung(bukti: Bukti): HasilDeteksi` (memoized: kunci `JSON.stringify(bukti)`; kunci sama ⇒ objek hasil yang sama persis).

- [ ] **Step 1: Tulis tes gagal `src/services/__tests__/deteksi.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { DeteksiService } from '../deteksi';
import { infer } from '../../engine/bayes';
import { evaluasiRedFlag } from '../../engine/redflag';
import { KB } from '../../knowledge/seed';

describe('DeteksiService.hitung', () => {
  it('hasil sama dengan infer + redflag manual (G01)', () => {
    const bukti = { bpm: 'lebih_100', ritme: 'tidak_teratur', berdebar: true };
    const r = DeteksiService.hitung(bukti);
    expect(r.hasil).toEqual(infer(KB, bukti));
    expect(r.flags).toEqual(evaluasiRedFlag(KB, bukti, r.hasil));
    expect(r.hasil.daftar[0].id).toBe('fibrilasi_atrium');
  });
  it('memoized: bukti sama (isi) mengembalikan objek yang sama', () => {
    const a = DeteksiService.hitung({ bpm: 'lebih_100' });
    const b = DeteksiService.hitung({ bpm: 'lebih_100' });
    expect(b).toBe(a);
  });
  it('bukti beda menghitung ulang', () => {
    const a = DeteksiService.hitung({ bpm: 'lebih_100' });
    const b = DeteksiService.hitung({ bpm: 'kurang_60' });
    expect(b).not.toBe(a);
    expect(b.hasil.daftar[0].id).not.toBe(a.hasil.daftar[0].id);
  });
});
```

- [ ] **Step 2: Tulis tes gagal `src/store/__tests__/deteksi.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { useDeteksi } from '../deteksi';

const segar = () => useDeteksi.setState({ mode: 'awam', langkah: 0, bukti: {}, hasil: undefined as never });

describe('store deteksi', () => {
  it('pindah ke awam menghapus bukti ekg', () => {
    segar();
    useDeteksi.getState().setMode('lanjutan');
    useDeteksi.getState().setBukti('qrs', 'lebar');
    useDeteksi.getState().setBukti('berdebar', true);
    useDeteksi.getState().setMode('awam');
    expect(useDeteksi.getState().bukti).toEqual({ berdebar: true });
  });
  it('hasil otomatis diperbarui saat bukti berubah', () => {
    segar();
    useDeteksi.getState().setBukti('bpm', 'lebih_100');
    expect(useDeteksi.getState().hasil.hasil.daftar[0].id).toBe('sinus_takikardia');
  });
  it('reset mengosongkan bukti dan langkah', () => {
    segar();
    useDeteksi.getState().setBukti('bpm', 'lebih_100');
    useDeteksi.getState().setLangkah(2);
    useDeteksi.getState().reset();
    expect(useDeteksi.getState().bukti).toEqual({});
    expect(useDeteksi.getState().langkah).toBe(0);
  });
});
```

(Catatan: `hasil` awal store = hasil `hitung({})` (prior), bukan `undefined` — sesuaikan `segar()` dan `reset()` di implementasi: state awal `hasil: DeteksiService.hitung({})`. Tes di atas memakai `undefined as never` hanya sebagai placeholder reset; pelaksana sesuaikan agar `segar()` memulihkan state awal yang benar.)

- [ ] **Step 3: Run tes, pastikan gagal**

Run: `npx vitest run src/store/__tests__/deteksi.test.ts src/services/__tests__/deteksi.test.ts`
Expected: FAIL — modul belum ada.

- [ ] **Step 4: Implementasi `src/services/deteksi.ts` + `src/store/deteksi.ts`**

Service: `hitung(bukti)` = `{ hasil: infer(KB, bukti), flags: evaluasiRedFlag(KB, bukti, hasil) }` dengan cache `Map<string, HasilDeteksi>` kunci `JSON.stringify(bukti)` (bukti ≤ 24 kunci; urutan kunci stabil karena `setBukti` membangun objek baru dari state yang sama). Store (zustand `create`): state awal `{ mode: 'awam', langkah: 0, bukti: {}, hasil: DeteksiService.hitung({}) }`; `setBukti(id, nilai)`: nilai `undefined` ⇒ hapus kunci (bukti "tidak tahu"); lalu `hasil = DeteksiService.hitung(buktiBaru)`; `setMode(mode)`: bila mode baru `'awam'`, hapus semua bukti variabel kelompok `ekg` (daftar id dari `KB.variabel.filter(v => v.kelompok === 'ekg')`) lalu hitung ulang; `setLangkah(n)`; `reset()` ⇒ state awal. Store tidak meng-import react/expo (zustand murni) agar tetap bisa dites Vitest.

- [ ] **Step 5: Run tes, pastikan hijau**

Run: `npx vitest run src/store/__tests__/deteksi.test.ts src/services/__tests__/deteksi.test.ts`
Expected: PASS.

- [ ] **Step 6: Verifikasi akhir task**

Run: `npm run typecheck && npm run lint && npm test && npm run cek:kelas`
Expected: semua hijau.

- [ ] **Step 7: Commit**

```bash
git add src/store/ src/services/
git commit -m "T-106: store deteksi + DeteksiService (memoized)"
```

- [ ] **Step 8: Centang PROGRESS.md** (T-106) — sertakan di commit yang sama.

---

### Task 7: T-107 — Wizard Deteksi

**Files:**
- Create: `src/ui/components/WizardDeteksi.tsx`, `src/ui/__tests__/WizardDeteksi.test.tsx`
- Modify: `app/(tabs)/deteksi.tsx` (ganti placeholder → wrapper tipis `<WizardDeteksi />`), `src/content/strings.ts` (tambah copy wizard)

**Interfaces:**
- Consumes: `useDeteksi` (T-106); `KB` (T-101); komponen DESIGN §6 (`TriToggle`, `Chip`, `Stepper`, `Button`, `Card`, `Banner`, `Toast`); `useRouter` dari `expo-router`.
- Produces: `WizardDeteksi` (komponen tanpa props; membaca store langsung); route `app/(tabs)/deteksi.tsx` (wrapper).

- [ ] **Step 1: Tambah copy ke `src/content/strings.ts`**

```ts
export const WIZARD_CUKUP = 'Cukup, lihat hasil';
export const WIZARD_MIN_SATU_JAWABAN = 'Jawab minimal 1 pertanyaan dulu ya';
export const WIZARD_KEMBALI = 'Kembali';
export const WIZARD_LANJUT = 'Lanjut';
export const MODE_AWAM_LABEL = 'Awam';
export const MODE_LANJUTAN_LABEL = 'Lanjutan';
export const WIZARD_TIDAK_TAHU = 'Tidak tahu';
export const teksLangkah = (n: number, total: number) => `Langkah ${n} dari ${total}`;
```

- [ ] **Step 2: Tulis tes gagal `src/ui/__tests__/WizardDeteksi.test.tsx`** (Jest + RNTL; `jest.mock('expo-router', () => ({ useRouter: () => ({ push: dorongMock }) }))` dengan `dorongMock = jest.fn()`)

Tes (bungkus perubahan store di `act()`; RNTL `render` async — `await render(<WizardDeteksi />)`):
1. Semua 24 variabel bisa diisi: untuk tiap kelompok (denyut/gejala/risiko di mode awam; + ekg di mode lanjutan), pertanyaan dari `KB.variabel` tampil (cari teks `pertanyaan` via `screen.getByText`).
2. "Tidak tahu" menghapus bukti: tekan `Tidak tahu` pada variabel yang sudah dijawab `Ya` ⇒ `useDeteksi.getState().bukti[id]` menjadi `undefined`.
3. "Cukup, lihat hasil" tanpa jawaban ⇒ Toast/pesan `WIZARD_MIN_SATU_JAWABAN` tampil dan `dorongMock` TIDAK dipanggil; dengan 1 jawaban ⇒ `dorongMock` dipanggil dengan `'/hasil'`.
4. Pindah mode ke Awam menyembunyikan kelompok ekg (teks pertanyaan variabel ekg tidak ada di layar).
5. Stepper menampilkan `teksLangkah` yang benar per langkah.

- [ ] **Step 3: Run tes, pastikan gagal**

Run: `npx jest src/ui/__tests__/WizardDeteksi.test.tsx`
Expected: FAIL — komponen belum ada.

- [ ] **Step 4: Implementasi `src/ui/components/WizardDeteksi.tsx`**

Sesuai wireframe DESIGN §7 + state §13.1 (PilihMode → Denyut → Gejala → Risiko → EKG (lanjutan) / Selesai (awam); tiap langkah bisa "Cukup, lihat hasil"): pemilih mode di atas (dua `Chip` Awam/Lanjutan, `accessibilityLabel` `mode-awam`/`mode-lanjutan`); `Stepper` ("Langkah X dari N", N = 3 awam / 4 lanjutan); pertanyaan dirender **data-driven dari `KB.variabel` per kelompok** (jangan hard-code daftar pertanyaan): biner → `TriToggle` (Ya/Tidak/Tidak tahu); kategori → `Chip` per nilai + chip `Tidak tahu`; tiap kontrol `accessibilityLabel` = id variabel; jawaban tersimpan lewat `setBukti` (nilai) / hapus lewat `setBukti(id, undefined)` untuk "Tidak tahu"; tombol `[ Kembali ]` (langkah > 0) dan `[ Lanjut ]` (langkah < N-1); tombol `WIZARD_CUKUP` di tiap langkah (validasi min 1 jawaban, bila kosong tampilkan `Toast`/`Banner` dengan `WIZARD_MIN_SATU_JAWABAN`); `PeluangLive` BELUM di sini (T-108 menambahkan di bawah wizard — sisakan penanda posisi di bawah tombol, komentar `/* T-108: PeluangLive di sini */`).

- [ ] **Step 5: Ganti `app/(tabs)/deteksi.tsx` menjadi wrapper**

```tsx
import { WizardDeteksi } from '../../src/ui/components/WizardDeteksi';

export default function LayarDeteksi() {
  return <WizardDeteksi />;
}
```

- [ ] **Step 6: Run tes, pastikan hijau**

Run: `npx jest src/ui/__tests__/WizardDeteksi.test.tsx`
Expected: PASS.

- [ ] **Step 7: Verifikasi akhir task**

Run: `npm run typecheck && npm run lint && npm test && npm run cek:kelas && TMPDIR=/home/hatch/workspace/.tmp npx expo export --platform android`
Expected: semua hijau; export sukses (wizard ter-bundel).

- [ ] **Step 8: Commit**

```bash
git add src/ui/components/WizardDeteksi.tsx src/ui/__tests__/WizardDeteksi.test.tsx "app/(tabs)/deteksi.tsx" src/content/strings.ts
git commit -m "T-107: wizard deteksi (mode, 3-4 langkah, 24 variabel)"
```

- [ ] **Step 9: Centang PROGRESS.md** (T-107) — sertakan di commit yang sama.

---

### Task 8: T-108 — Panel probabilitas live

**Files:**
- Create: `src/ui/components/PeluangLive.tsx`, `src/ui/__tests__/PeluangLive.test.tsx`
- Modify: `src/ui/components/WizardDeteksi.tsx` (pasang `<PeluangLive />` di posisi penanda T-107)

**Interfaces:**
- Consumes: `useDeteksi` (T-106 — `hasil` memoized); `ProbBar` (T-002); `formatPersen` (T-004).
- Produces: `PeluangLive` (komponen tanpa props; top 3 + ProbBar animasi, bisa dilipat).

- [ ] **Step 1: Tulis tes gagal `src/ui/__tests__/PeluangLive.test.tsx`** (Jest + RNTL)

Tes:
1. Render dengan bukti G01 ⇒ menampilkan top 3 (`Fibrilasi Atrium`, `Atrial Flutter`, ...) dengan persen (`81,9%`).
2. Setelah `act(() => setBukti('bpm', 'kurang_60'))` ⇒ panel menampilkan top 3 baru (tanpa render ulang manual).
3. Ketuk header lipat ⇒ panel menciut (top 3 tidak tampil); ketuk lagi ⇒ tampil kembali.
4. `accessibilityLabel` header = `peluang-live-header`.

- [ ] **Step 2: Run tes, pastikan gagal**

Run: `npx jest src/ui/__tests__/PeluangLive.test.tsx`
Expected: FAIL — komponen belum ada.

- [ ] **Step 3: Implementasi `src/ui/components/PeluangLive.tsx`**

Header "Peluang sementara (live)" + tombol lipat (ikon chevron, `accessibilityLabel="peluang-live-header"`, target ≥ 48dp); isi: top 3 dari `hasil.hasil.daftar` dengan `ProbBar` (periksa `ProbBar`: bila belum menganimasikan lebar, bungkus dengan `useAnimatedStyle` + `PEGAS_BAR` dari `motion.ts` — jangan ubah `ProbBar` bila sudah beranimasi); teks persen via `formatPersen`. Pembaruan < 100 ms dijamin arsitektur (store menghitung ulang sinkron saat `setBukti`, `infer` < 20 ms) — tes butir 2 di atas membuktikannya secara perilaku. Pasang di `WizardDeteksi` menggantikan komentar penanda T-107.

- [ ] **Step 4: Run tes, pastikan hijau**

Run: `npx jest src/ui/__tests__/PeluangLive.test.tsx`
Expected: PASS.

- [ ] **Step 5: Verifikasi akhir task**

Run: `npm run typecheck && npm run lint && npm test && npm run cek:kelas`
Expected: semua hijau.

- [ ] **Step 6: Commit**

```bash
git add src/ui/components/PeluangLive.tsx src/ui/__tests__/PeluangLive.test.tsx src/ui/components/WizardDeteksi.tsx
git commit -m "T-108: panel probabilitas live (top 3, bisa dilipat)"
```

- [ ] **Step 7: Centang PROGRESS.md** (T-108) — sertakan di commit yang sama.

---

### Task 9: T-109 — Layar Hasil

**Files:**
- Create: `src/ui/components/LayarHasil.tsx`, `src/ui/__tests__/LayarHasil.test.tsx`, `src/lib/tautan.ts`
- Modify: `app/hasil.tsx` (ganti placeholder → wrapper tipis), `src/content/strings.ts` (tambah copy hasil bila perlu)

**Interfaces:**
- Consumes: `useDeteksi` (T-106); `KB` (T-101); `EMERGENCY_BUTTON`, `BANNER_DATA_ESTIMASI`, `DISCLAIMER_SHORT`, `LABEL_HASIL_UTAMA` dari `strings.ts`; komponen DESIGN §6 (`Banner`, `SeverityBadge`, `ProbBar`, `Button`, `Dialog`, `Card`); `useRouter` dari `expo-router`.
- Produces: `LayarHasil` (komponen tanpa props); `bukaTautan(url: string): Promise<void>` + `bukaDarurat(): Promise<void>` di `src/lib/tautan.ts` (wrapper `Linking.openURL` dari `react-native`; `bukaDarurat` membuka `'tel:119'`).

- [ ] **Step 1: Tulis tes gagal `src/ui/__tests__/LayarHasil.test.tsx`** (Jest + RNTL; mock `expo-router` (`useRouter` → `{ push, replace }` jest.fn) dan mock `@/lib/tautan` (`bukaDarurat` jest.fn))

Tes (set bukti lewat store dalam `act()` sebelum render):
1. Bukti G01 ⇒ hero menampilkan `FIBRILASI ATRIUM` + `81,9%` + `SeverityBadge` keparahan hipotesis + saran hipotesis.
2. Top 3 tampil; ketuk "Lihat semua 12" ⇒ 12 baris tampil.
3. `BANNER_DATA_ESTIMASI` + `DISCLAIMER_SHORT` tampil (status seed `estimasi`).
4. Tekan tombol Darurat ⇒ `bukaDarurat` dipanggil (1 kali).
5. Bukti memicu flag darurat (G07) ⇒ `Dialog` peringatan tampil dengan judul flag.
6. Tombol "Bagaimana kalau?", Simulasi, Ekspor PDF tampil nonaktif berlabel "segera" (disabled).
7. Tanpa bukti ⇒ `replace` dipanggil dengan `'/(tabs)/deteksi'` (kembali ke wizard).
8. Tekan "Kenapa hasilnya begini?" ⇒ `push` dipanggil dengan `'/kenapa'`.

- [ ] **Step 2: Run tes, pastikan gagal**

Run: `npx jest src/ui/__tests__/LayarHasil.test.tsx`
Expected: FAIL — komponen belum ada.

- [ ] **Step 3: Implementasi `src/lib/tautan.ts` + `src/ui/components/LayarHasil.tsx`**

`tautan.ts`: `import { Linking } from 'react-native'`; `bukaTautan(url)` = `Linking.openURL(url)`; `bukaDarurat()` = `bukaTautan('tel:119')`. (Modul ini TIDAK dites Vitest — ia meng-import react-native; perilakunya dites lewat mock di tes LayarHasil.)
`LayarHasil` sesuai wireframe DESIGN §7: `Banner` tanda bahaya (bila `flags` ada, urut darurat dulu) di atas; hero top-1 (`LABEL_HASIL_UTAMA`, nama besar, `formatPersen(posterior)`, `SeverityBadge`); top 3 `ProbBar` + "Lihat semua 12" (useState, tampilkan 12 bila dibuka); saran (`hip.saran`); `BANNER_DATA_ESTIMASI` (karena `KB.status === 'estimasi'`); `DISCLAIMER_SHORT`; tombol: Kenapa (aktif → `/kenapa`), "Bagaimana kalau?" / Simulasi / Ekspor PDF (nonaktif + label "segera"), Darurat (`EMERGENCY_BUTTON` → `bukaDarurat()`), Ulangi (`reset()` store + `replace('/(tabs)/deteksi')`); `Dialog` peringatan otomatis bila ada flag `darurat` (judul + pesan flag pertama, tombol "Mengerti" menutup); tanpa bukti (`Object.keys(bukti).length === 0`) ⇒ `useEffect` memanggil `replace('/(tabs)/deteksi')` sekali.

- [ ] **Step 4: Ganti `app/hasil.tsx` menjadi wrapper**

```tsx
import { LayarHasil } from '../src/ui/components/LayarHasil';

export default function LayarHasilRoute() {
  return <LayarHasil />;
}
```

- [ ] **Step 5: Run tes, pastikan hijau**

Run: `npx jest src/ui/__tests__/LayarHasil.test.tsx`
Expected: PASS.

- [ ] **Step 6: Verifikasi akhir task**

Run: `npm run typecheck && npm run lint && npm test && npm run cek:kelas && TMPDIR=/home/hatch/workspace/.tmp npx expo export --platform android`
Expected: semua hijau; export sukses.

- [ ] **Step 7: Commit**

```bash
git add src/ui/components/LayarHasil.tsx src/ui/__tests__/LayarHasil.test.tsx src/lib/tautan.ts app/hasil.tsx src/content/strings.ts
git commit -m "T-109: layar Hasil (red flag, top 3, Darurat tel:119)"
```

- [ ] **Step 8: Centang PROGRESS.md** (T-109) — sertakan di commit yang sama.

---

### Task 10: T-110 — Layar "Kenapa hasilnya begini?"

**Files:**
- Create: `src/ui/components/LayarKenapa.tsx`, `src/ui/__tests__/LayarKenapa.test.tsx`
- Modify: `app/kenapa.tsx` (ganti placeholder → wrapper tipis), `src/lib/format.ts` + `src/lib/__tests__/format.test.ts` (tambah `formatSkor`)

**Interfaces:**
- Consumes: `useDeteksi` (T-106); `KB` (T-101); `pendorong` (T-104); `formatPersen`, `formatPersenAngka` (T-004).
- Produces: `LayarKenapa` (komponen tanpa props); `formatSkor(n: number): string` (notasi ilmiah bila |n| < 1e-4: `toExponential(1)` dengan koma desimal, mis. `1,2e-5`; bila |n| ≥ 0,01: `toFixed(4)` koma desimal; `0` ⇒ `'0'`).

- [ ] **Step 1: Tulis tes gagal `formatSkor` di `src/lib/__tests__/format.test.ts`** (tambah ke berkas tes yang sudah ada)

```ts
describe('formatSkor', () => {
  it('notasi ilmiah untuk skor sangat kecil', () => {
    expect(formatSkor(0.000012)).toBe('1,2e-5');
    expect(formatSkor(0.0000003)).toBe('3,0e-7');
  });
  it('desimal biasa untuk skor cukup besar', () => {
    expect(formatSkor(0.123456)).toBe('0,1235');
  });
  it('nol', () => {
    expect(formatSkor(0)).toBe('0');
  });
});
```

- [ ] **Step 2: Tulis tes gagal `src/ui/__tests__/LayarKenapa.test.tsx`** (Jest + RNTL; set bukti G01 lewat store dalam `act()`)

Tes:
1. 5 bagian tampil: rumus (`P(H|E)`), prior (tabel memuat prior `normal` 30,0%), bukti→kecocokan (tiap langkah menampilkan `nilaiLabel` + `kemungkinan` top-1), kali + normalisasi (`skor` + `penyebut` + posterior top-1 `81,9%`), pendorong (+ dan −, urutan sesuai `pendorong(hasil, KB, top1, top2)`).
2. Semua angka identik dengan `HasilInferensi` di store (bandingkan `formatPersen(posterior)` hasil store dengan teks di layar).
3. Skor sangat kecil tampil sebagai notasi ilmiah (cari teks mengandung `e-`).

- [ ] **Step 3: Run tes, pastikan gagal**

Run: `npx vitest run src/lib/__tests__/format.test.ts && npx jest src/ui/__tests__/LayarKenapa.test.tsx`
Expected: FAIL — `formatSkor` dan komponen belum ada.

- [ ] **Step 4: Implementasi `formatSkor` + `src/ui/components/LayarKenapa.tsx`**

`formatSkor` sesuai signature di atas. `LayarKenapa` 5 bagian sesuai wireframe DESIGN §7: (1) rumus `P(H|E) ∝ P(H) × ∏ P(E|H)` (teks, font mono); (2) tabel prior (12 hipotesis: nama + `formatPersen(prior)`); (3) bukti→kecocokan per langkah **untuk top 3** (tiap langkah: pertanyaan + nilaiLabel + `kemungkinan` tiap top-3 via `formatSkor`); (4) kali lalu normalisasi (skor tiap top-3 via `formatSkor`, penyebut via `formatSkor`, posterior via `formatPersen`); (5) pendorong utama (`pendorong(hasil, KB, top1, top2)`: 3 teratas rasio tertinggi bertanda `+`, 2 terbawah bertanda `−`, tampilkan `rasio` via `formatSkor`). Teks mono untuk angka; layout tetap terbaca di font 1.3x (hindari kolom sempit; angka boleh wrap).

- [ ] **Step 5: Ganti `app/kenapa.tsx` menjadi wrapper**

```tsx
import { LayarKenapa } from '../src/ui/components/LayarKenapa';

export default function LayarKenapaRoute() {
  return <LayarKenapa />;
}
```

- [ ] **Step 6: Run tes, pastikan hijau**

Run: `npx vitest run src/lib/__tests__/format.test.ts && npx jest src/ui/__tests__/LayarKenapa.test.tsx`
Expected: PASS.

- [ ] **Step 7: Verifikasi akhir task**

Run: `npm run typecheck && npm run lint && npm test && npm run cek:kelas`
Expected: semua hijau.

- [ ] **Step 8: Commit**

```bash
git add src/ui/components/LayarKenapa.tsx src/ui/__tests__/LayarKenapa.test.tsx app/kenapa.tsx src/lib/format.ts src/lib/__tests__/format.test.ts
git commit -m "T-110: layar Kenapa hasilnya begini (5 bagian + formatSkor)"
```

- [ ] **Step 9: Centang PROGRESS.md** (T-110) — sertakan di commit yang sama.

---

### Task 11: T-111 — Onboarding, Beranda, Pengaturan dasar, Tentang

**Files:**
- Create: `src/ui/components/Onboarding.tsx`, `src/ui/components/Beranda.tsx`, `src/services/setelan.ts`, `src/ui/__tests__/Onboarding.test.tsx`, `src/ui/__tests__/Beranda.test.tsx`, `src/ui/__tests__/Pengaturan.test.tsx`, `src/ui/__tests__/Tentang.test.tsx`
- Modify: `app/(onboarding)/index.tsx`, `app/(tabs)/index.tsx`, `app/pengaturan.tsx`, `app/tentang.tsx`, `app/index.tsx` (gerbang onboarding), `app/_layout.tsx` (muat setelan saat start), `src/content/strings.ts` (copy baru bila perlu)

**Interfaces:**
- Consumes: `LogoHero`, `TraceDraw`, `PressScale` (T-002/T-005/T-006); `useDeteksi` (T-106); `useTema` + `usePengaturanGerak` (T-002/T-005); `KB` (T-101); `bukaDarurat` (T-109); `expo-secure-store` (persistensi setelan §10.4).
- Produces: `Onboarding` (3 slide + persetujuan); `Beranda` (header, strip statis, tombol, hasil terakhir, darurat); layar Pengaturan (tema/haptic/reduceMotion) + Tentang (status data, versi KB, acuan, disclaimer, atribusi); `SetelanService` (`bacaSetelan(): Promise<SetelanApp>`, `simpanSetelan(patch: Partial<SetelanApp>): Promise<void>`; `SetelanApp = { tema: 'sistem' | 'terang' | 'gelap'; haptic: boolean; reduceMotion: 'sistem' | 'penuh' | 'kurangi'; onboardingSelesai: boolean }` — kunci SecureStore: `tema`, `haptic` (`1`/`0`), `reduce_motion`, `onboarding_selesai`).

- [ ] **Step 1: Tulis tes gagal `src/services/setelan.ts` — di mana?**

`setelan.ts` meng-import `expo-secure-store` (native) ⇒ TIDAK bisa dites Vitest. Tesnya Jest: `src/ui/__tests__/SetelanService.test.tsx`? Bukan — berkas tes untuk service di Jest: buat `src/services/__tests__/setelan.test.ts` dan **jalankan dengan Jest** (bukan Vitest): perluas `jest.config.js` `testMatch` menjadi `['**/src/ui/**/*.test.{ts,tsx}', '**/src/services/__tests__/setelan.test.ts']` — hmm, jangan perluas testMatch hanya untuk satu berkas. Keputusan: tes service ini tinggal di `src/ui/__tests__/SetelanService.test.ts` (Jest; `jest.mock('expo-secure-store', () => ({ getItemAsync: jest.fn(), setItemAsync: jest.fn() }))`).

```ts
import { describe, expect, it, jest } from '@jest/globals';
// mock expo-secure-store di atas berkas (jest.mock hoisting)
describe('SetelanService', () => {
  it('baca mengembalikan default bila kosong', async () => { /* ... */ });
  it('simpan menulis kunci yang benar', async () => { /* ... */ });
});
```

(Kode tes lengkap ditulis pelaksana mengikuti pola mock di atas; yang dipin: default `{ tema: 'sistem', haptic: true, reduceMotion: 'sistem', onboardingSelesai: false }`; simpan hanya menulis kunci yang berubah.)

- [ ] **Step 2: Tulis tes gagal Onboarding / Beranda / Pengaturan / Tentang** (Jest + RNTL; mock `expo-router` dan `expo-secure-store` bila perlu)

- Onboarding: slide 1 tampil (logo hero); "Lewati" ada di slide 1-2, TIDAK ada di slide 3; tombol Lanjut di slide 3 nonaktif sebelum centang persetujuan, aktif sesudahnya; centang ⇒ `simpanSetelan({ onboardingSelesai: true })` terpanggil saat Lanjut.
- Beranda: tanpa bukti ⇒ bagian "Hasil terakhir" tidak tampil; dengan bukti G01 ⇒ tampil `Fibrilasi Atrium 81,9%`; tombol Darurat ⇒ `bukaDarurat` dipanggil (mock `@/lib/tautan`); tombol "Mulai Deteksi" ⇒ `push('/(tabs)/deteksi')`.
- Pengaturan: tiga pilihan tema tampil; pilih "Gelap" ⇒ `simpanSetelan` dipanggil dengan `tema: 'gelap'`; toggle haptic/reduceMotion memanggil simpan + mengubah store (`usePengaturanGerak`).
- Tentang: menampilkan versi KB (`0.1.0`), banner data estimasi, `DISCLAIMER_LONG`, dan daftar acuan (minimal 1 entri, mis. `esc_af_2020`).

- [ ] **Step 3: Run tes, pastikan gagal**

Run: `npx jest src/ui/__tests__/Onboarding.test.tsx src/ui/__tests__/Beranda.test.tsx src/ui/__tests__/Pengaturan.test.tsx src/ui/__tests__/Tentang.test.tsx src/ui/__tests__/SetelanService.test.ts`
Expected: FAIL — modul belum ada.

- [ ] **Step 4: Implementasi `src/services/setelan.ts`**

Wrapper `expo-secure-store` (dynamic import TIDAK perlu — service ini hanya dipakai di runtime app + Jest; Vitest tidak pernah meng-importnya): `bacaSetelan()` membaca 4 kunci (default bila null: tema `sistem`, haptic `true`, reduceMotion `sistem`, onboardingSelesai `false`); `simpanSetelan(patch)` menulis hanya kunci yang ada di patch (`haptic` sebagai `'1'`/`'0'`; boolean lain sebagai string yang sama).

- [ ] **Step 5: Implementasi `Onboarding`, `Beranda`, Pengaturan, Tentang**

- `Onboarding` (DESIGN §18.1): 3 slide state-based (index + tombol Lanjut/Lewati + titik progres memanjang di slide aktif). Slide 1: `LogoHero` (tampilJantung). Slide 2: "Ketuk jantungnya" — ketuk `LogoHero` (bungkus `PressScale`) ⇒ satu denyut (skala via Reanimated, sudah di `LogoHero`) + `TraceDraw` menulis + `Haptics.selectionAsync()` (lewati bila reduceMotion). Slide 3: persetujuan disclaimer (`DISCLAIMER_SHORT`) + kotak centang kustom (kotak border + ikon `Check` lucide saat tercentang, 48dp, `accessibilityLabel="persetujuan"`) — tombol Lanjut nonaktif sampai dicentang; "Lewati" TIDAK ada di slide 3. Lanjut di slide 3 ⇒ `simpanSetelan({ onboardingSelesai: true })` + `replace('/(tabs)')`.
- `Beranda`: header "Halo" + gear (`Settings` lucide → `/pengaturan`); strip EKG hero **statis** (`TraceDraw` statis — animasi penuh menyusul Fase 4); kartu "Mulai Deteksi" → `/(tabs)/deteksi`; tombol Simulasi 3D / Kuis / Tap Nadi → rute masing-masing (placeholder, tetap bisa dibuka); "Hasil terakhir" hanya bila `bukti` tak kosong (top-1 + `formatPersen`); tombol Darurat (`EMERGENCY_BUTTON` → `bukaDarurat()`); `DISCLAIMER_SHORT`.
- Pengaturan (`app/pengaturan.tsx` — layar penuh, bukan komponen terpisah): pilihan tema (3 `Chip`: Sistem/Terang/Gelap → `setColorScheme` dari `useColorScheme()` nativewind + `simpanSetelan`); haptic (`Switch` react-native, `accessibilityLabel="haptic"`); reduceMotion (3 `Chip`: Sistem/Penuh/Kurangi → `usePengaturanGerak.setManual` + `simpanSetelan`). Nilai awal dari `bacaSetelan()` saat layar dibuka.
- Tentang (`app/tentang.tsx`): `BANNER_DATA_ESTIMASI` bila `KB.status !== 'tervalidasi'`; versi KB (`KB.versi`); status data (`KB.status`); daftar acuan (`Object.entries(KB.acuan)` — kunci + sitasi); `DISCLAIMER_LONG`; atribusi gambar (`ATRIBUSI_JANTUNG`).
- `app/index.tsx` gerbang: `useEffect` baca `bacaSetelan()`; bila `onboardingSelesai` false ⇒ `<Redirect href="/(onboarding)" />`; bila true ⇒ `<Redirect href="/(tabs)" />`; selama memuat ⇒ `null` (splash masih tampil dari `_layout`). Catatan: T-201 (Fase 2) memperluas gerbang ini dengan cek sesi — jangan hapus struktur gerbang, tambah di T-201.
- `app/_layout.tsx`: setelah font siap, panggil `bacaSetelan()` dan terapkan ke store (`usePengaturanGerak.setManual` sesuai `reduceMotion`; tema via `setColorScheme` dari `useTema()`) — sebelum `Splash` selesai.

- [ ] **Step 6: Ganti route placeholder**

`app/(onboarding)/index.tsx` → `<Onboarding />`; `app/(tabs)/index.tsx` → `<Beranda />`. `app/pengaturan.tsx` dan `app/tentang.tsx` berisi layar penuh (bukan wrapper — komponennya tinggal di route karena memakai `useTema`/store langsung; tesnya tetap RNTL atas route).

- [ ] **Step 7: Run tes, pastikan hijau**

Run: `npx jest src/ui/__tests__/Onboarding.test.tsx src/ui/__tests__/Beranda.test.tsx src/ui/__tests__/Pengaturan.test.tsx src/ui/__tests__/Tentang.test.tsx src/ui/__tests__/SetelanService.test.ts`
Expected: PASS.

- [ ] **Step 8: Verifikasi akhir task**

Run: `npm run typecheck && npm run lint && npm test && npm run cek:kelas && TMPDIR=/home/hatch/workspace/.tmp npx expo export --platform android`
Expected: semua hijau; export sukses.

- [ ] **Step 9: Commit**

```bash
git add src/ui/components/Onboarding.tsx src/ui/components/Beranda.tsx src/services/setelan.ts src/ui/__tests__/ app/\(onboarding\)/index.tsx "app/(tabs)/index.tsx" app/pengaturan.tsx app/tentang.tsx app/index.tsx app/_layout.tsx src/content/strings.ts
git commit -m "T-111: onboarding, Beranda, Pengaturan, Tentang"
```

- [ ] **Step 10: Centang PROGRESS.md** (T-111) — sertakan di commit yang sama.

---

## Gerbang Fase 1

Setelah T-111: jalankan gerbang PRD §17.1 (cek commit `git log --oneline main..HEAD` = 11 commit `T-10x:`/`T-11x:`; perintah hijau; E2E di Expo Go/emulator per butir §17.1; matriks DoD; perbarui PROGRESS + DECISIONS; tulis `docs/superpowers/gates/2026-11-25-gerbang-fase-1.md`), lalu **BERHENTI** menunggu persetujuan pemilik. E2E Fase 1 (butir khusus): wizard menjawab 24 variabel; panel live < 100 ms; Hasil menampilkan top-1 + Darurat `tel:119` (di HP); Kenapa angkanya identik dengan Hasil; onboarding tidak bisa dilewati tanpa persetujuan; tema Sistem/Terang/Gelap bekerja.

## Catatan pelaksanaan

- (Diisi saat eksekusi: per-task catatan, ruling, dan bukti tes.)
- Konteks: eksekusi inline oleh agent (pemilik: "jangan dispatch subagent buat review", 25 Nov 09:40 WIB); TDD unit → E2E; commit per task; fase berurutan.
- Context7 dipakai mulai Fase 1 (DEC-36) — pertama di T-102 (expo-sqlite SDK 58).
