import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { WARNA_GRADASI_PANGGUNG, WARNA_LABEL_CHIP, tema, warnaSimulasi } from '../theme';

const KUNCI_TOKEN = [
  'paper',
  'gridSmall',
  'gridBold',
  'surface',
  'line',
  'ink',
  'inkMuted',
  'trace',
  'traceSoft',
  'ok',
  'okBg',
  'warn',
  'warnBg',
  'high',
  'highBg',
  'danger',
  'dangerBg',
  'info',
  'infoBg',
  'conductionIdle',
  'panggung',
] as const;

const HEX = /^#[0-9a-fA-F]{6}$/;

function semuaBerkas(dir: string, keluar: string[] = []): string[] {
  for (const nama of readdirSync(dir)) {
    const jalur = join(dir, nama);
    if (statSync(jalur).isDirectory()) {
      if (nama === 'node_modules' || nama === '.git') continue;
      semuaBerkas(jalur, keluar);
    } else if (/\.(ts|tsx)$/.test(nama)) {
      keluar.push(jalur);
    }
  }
  return keluar;
}

describe('theme.ts — satu-satunya sumber hex (DESIGN §3, §15.1)', () => {
  it('setiap token ada di light dan dark', () => {
    for (const kunci of KUNCI_TOKEN) {
      expect(tema.light[kunci]).toMatch(HEX);
      expect(tema.dark[kunci]).toMatch(HEX);
    }
  });

  it('nilai token light sama dengan DESIGN §3.1', () => {
    expect(tema.light.paper).toBe('#FBF1EE');
    expect(tema.light.ink).toBe('#1D2A3A');
    expect(tema.light.trace).toBe('#B3122F');
    expect(tema.light.surface).toBe('#FFFFFF');
    expect(tema.light.conductionIdle).toBe('#D9C7BF');
    // T-426: panggung 3D lebih terang (pusat gradien .heart-stage mockup)
    // — nilai lama terlalu gelap sehingga jantung merah gelap tak
    // terbaca (laporan Alvin 26 Nov 11:38 WIB).
    expect(tema.light.panggung).toBe('#4A2A30');
  });

  it('nilai token dark sama dengan DESIGN §3.2', () => {
    expect(tema.dark.paper).toBe('#141A22');
    expect(tema.dark.surface).toBe('#1E2530');
    expect(tema.dark.trace).toBe('#FF6B81');
    expect(tema.dark.ink).toBe('#E8EDF4');
    expect(tema.dark.conductionIdle).toBe('#566275');
    // T-426: sama dengan light — panggung 3D satu warna (pusat gradien mockup).
    expect(tema.dark.panggung).toBe('#4A2A30');
  });

  it('warna simulasi (§3.3) lengkap dan hex valid', () => {
    for (const nilai of Object.values(warnaSimulasi)) {
      expect(nilai).toMatch(HEX);
    }
    expect(warnaSimulasi.impulse).toBe('#FFE08A');
    expect(warnaSimulasi.nodeGlow).toBe('#FFC857');
    // T-414: pembuluh mengikuti VESSEL_MATS mockup.
    expect(warnaSimulasi.vesselArt).toBe('#B03A2E');
    expect(warnaSimulasi.vesselVen).toBe('#3E6391');
    expect(warnaSimulasi.vesselCor).toBe('#7E2A20');
    // T-414: jalur emas mockup (PATH_COL + simpul + bola impuls).
    expect(warnaSimulasi.jalurRedup).toBe('#C9AFA6');
    expect(warnaSimulasi.jalurAktif).toBe('#FFC21F');
    expect(warnaSimulasi.simpulEmas).toBe('#FFD94D');
    expect(warnaSimulasi.impulsTerang).toBe('#FFF3B0');
    // T-426: fill + rim light mockup (key/fill/rim) — jantung merah gelap
    // butuh cahaya dari tiga arah agar terbaca di panggung gelap.
    expect(warnaSimulasi.cahayaIsi).toBe('#FFD9C4');
    expect(warnaSimulasi.cahayaTepi).toBe('#FF9D8A');
  });

  it('warna chip label 3D mengikuti .hlabel mockup (T-414)', () => {
    expect(WARNA_LABEL_CHIP.latar).toBe('rgba(24,12,16,0.78)');
    expect(WARNA_LABEL_CHIP.garis).toBe('rgba(255,233,228,0.30)');
    expect(WARNA_LABEL_CHIP.teks).toBe('#FFE9E4');
    // T-427: garis penunjuk label (mockup leaderSvg).
    expect(WARNA_LABEL_CHIP.penunjuk).toBe('rgba(255,224,190,0.55)');
  });

  it('warna gradasi panggung mengikuti .heart-stage mockup (T-431)', () => {
    expect([...WARNA_GRADASI_PANGGUNG]).toEqual([
      '#4A2A30',
      '#2A171C',
      '#1B0F13',
    ]);
  });

  it('tidak ada hex di luar theme.ts (src/ dan app/)', () => {
    const akar = join(__dirname, '..', '..', '..');
    const berkas = semuaBerkas(join(akar, 'src')).concat(
      semuaBerkas(join(akar, 'app')),
    );
    const pelanggar: string[] = [];
    for (const jalur of berkas) {
      if (jalur.endsWith('src/ui/theme.ts')) continue;
      if (jalur.includes('__tests__')) continue;
      const isi = readFileSync(jalur, 'utf8');
      const cocok = isi.match(/#[0-9a-fA-F]{6}\b/g);
      if (cocok) pelanggar.push(`${jalur}: ${cocok.join(', ')}`);
    }
    expect(pelanggar).toEqual([]);
  });
});
