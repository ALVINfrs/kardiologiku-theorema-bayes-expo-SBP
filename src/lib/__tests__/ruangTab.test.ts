// Penjaga B3 (keluhan scroll 17:51): tiap ScrollView VERTIKAL di layar yang
// bisa dijangkau dari tab (5 tab + semua rute push dari tab) wajib memakai
// contentContainerStyle dengan paddingBottom >= 96 (RUANG_TAB_BAWAH) supaya
// konten paling bawah tidak ketutup tab bar. pb-8 di className ScrollView
// TIDAK cukup di Android — padding itu tidak menambah area gulir.
// ScrollView horizontal + layar di luar tab (Login, SetupAdmin, Onboarding,
// dev/galeri, LayarPlaceholder yang tak terpakai) TIDAK masuk daftar ini.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const RUANG_MIN = 96;

const BERKAS_TAB = [
  'app/(tabs)/edukasi.tsx',
  'app/edukasi/berita.tsx',
  'app/edukasi/jurnal.tsx',
  'app/edukasi/lencana.tsx',
  'app/kuis/index.tsx',
  'app/kuis/[mode].tsx',
  'app/pakar/index.tsx',
  'app/pakar/berita.tsx',
  'app/pakar/hipotesis/[id].tsx',
  'app/pakar/variabel/[id].tsx',
  'app/pakar/soal/[id].tsx',
  'app/pakar/soal/baru.tsx',
  'app/pakar/artikel/[id].tsx',
  'app/riwayat/index.tsx',
  'app/tentang.tsx',
  'app/whatif.tsx',
  'app/pengaturan.tsx',
  'src/ui/components/Beranda.tsx',
  'src/ui/components/Daftar.tsx',
  'src/ui/components/LayarHasil.tsx',
  'src/ui/components/LayarKenapa.tsx',
  'src/ui/components/Profil.tsx',
  'src/ui/components/TapNadi.tsx',
  'src/ui/components/WizardDeteksi.tsx',
  'src/ui/sim/PemutarSimulasi.tsx',
  'src/ui/belajar/PembacaArtikel.tsx',
];

function cukupRuang(tag: string): boolean {
  if (!tag.includes('contentContainerStyle')) return false;
  if (tag.includes('RUANG_TAB_BAWAH')) return true;
  const cocok = tag.match(/paddingBottom:\s*(\d+)/);
  return cocok !== null && Number(cocok[1]) >= RUANG_MIN;
}

describe('ruang bawah tab (B3)', () => {
  it('konstanta RUANG_TAB_BAWAH ada di theme.ts dan >= 96', () => {
    const tema = readFileSync('src/ui/theme.ts', 'utf8');
    const cocok = tema.match(/RUANG_TAB_BAWAH\s*=\s*(\d+)/);
    expect(cocok).not.toBeNull();
    expect(Number(cocok?.[1] ?? 0)).toBeGreaterThanOrEqual(RUANG_MIN);
  });

  it('semua ScrollView vertikal di layar tab memakai contentContainerStyle + paddingBottom cukup', () => {
    const kurang: string[] = [];
    for (const berkas of BERKAS_TAB) {
      const isi = readFileSync(berkas, 'utf8');
      // Tag pembuka ScrollView bisa memuat prop panah (onScroll={(e) => ...})
      // — terminator `>` yang didahului `=` (dari `=>`) bukan penutup tag.
      const tag = isi.match(/<ScrollView[\s\S]*?(?<!\=)>/g) ?? [];
      const vertikal = tag.filter((t) => !t.includes('horizontal'));
      for (const t of vertikal) {
        if (!cukupRuang(t)) kurang.push(berkas);
      }
      expect(vertikal.length).toBeGreaterThan(0);
    }
    expect(kurang).toEqual([]);
  });
});
