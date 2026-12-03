// T-604 ikon aplikasi: jantung solid merah + garis EKG putih di depannya
// (perintah Alvin 3 Des 22:02 WIB — jangan pakai ikon default Expo).
// - SVG sumber (docs/assets/logo/) memuat desain baru: jantung solid
//   fill #B3122F + garis EKG putih.
// - PNG 1024x1024: icon RGB (full-bleed), foreground + monochrome RGBA.
// - PNG harus BERBEDA dari tanda outline lama (hash di bawah = berkas lama).
// - app.json (icon + adaptiveIcon) menunjuk ke ketiganya.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..', '..');

// Hash SHA-256 berkas ikon LAMA (tanda outline) — ikon baru wajib berbeda.
const HASH_LAMA: Record<string, string> = {
  'assets/icon-1024.png':
    '6d5c98e5244f06360e8246ec4af2a392d950f6a5ef14879020a05ad8f4f66bd3',
  'assets/icon-foreground-1024.png':
    'd8588a1a8af0f0888b5d11cca15ea9862e9707db395de7ce1fad8d96156760ca',
  'assets/icon-monochrome-1024.png':
    '18a70d0e46d5694d27b4c4f237ddf6da6a530313f6dbec738005006df590f3c2',
};

function sha256(relatif: string): string {
  return createHash('sha256').update(readFileSync(join(ROOT, relatif))).digest('hex');
}

/** Baca IHDR PNG: [lebar, tinggi, bitDepth, colorType]. */
function ihdr(relatif: string): [number, number, number, number] {
  const d = readFileSync(join(ROOT, relatif));
  if (d.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') {
    throw new Error(`${relatif}: bukan PNG`);
  }
  return [
    d.readUInt32BE(16),
    d.readUInt32BE(20),
    d[24],
    d[25],
  ];
}

describe('ikon aplikasi T-604', () => {
  it('SVG sumber memuat desain baru (jantung solid + EKG putih)', () => {
    for (const svg of [
      'docs/assets/logo/icon-1024.svg',
      'docs/assets/logo/icon-foreground-1024.svg',
    ]) {
      const teks = readFileSync(join(ROOT, svg), 'utf8');
      // Jalur jantung (berakhir 40 62Z) terisi solid merah — bukan outline.
      expect(teks).toContain('40 62Z" fill="#B3122F"');
      expect(teks).toContain('stroke="#FFFFFF"');
    }
  });

  it('PNG 1024x1024, tipe warna benar, bukan ikon lama', () => {
    const harapan: Record<string, number> = {
      'assets/icon-1024.png': 2, // RGB, full-bleed
      'assets/icon-foreground-1024.png': 6, // RGBA, transparan
      'assets/icon-monochrome-1024.png': 6, // RGBA, transparan
    };
    const hashBaru: string[] = [];
    for (const [relatif, colorType] of Object.entries(harapan)) {
      expect(existsSync(join(ROOT, relatif))).toBe(true);
      const [w, h, bit, ct] = ihdr(relatif);
      expect([w, h]).toEqual([1024, 1024]);
      expect(bit).toBe(8);
      expect(ct).toBe(colorType);
      const hash = sha256(relatif);
      expect(hash).not.toBe(HASH_LAMA[relatif]);
      hashBaru.push(hash);
    }
    expect(new Set(hashBaru).size).toBe(3);
  });

  it('app.json menunjuk ke ketiga berkas ikon', () => {
    const app = JSON.parse(
      readFileSync(join(ROOT, 'app.json'), 'utf8'),
    ) as {
      expo: {
        icon: string;
        android: {
          adaptiveIcon: {
            foregroundImage: string;
            monochromeImage: string;
          };
        };
      };
    };
    for (const p of [
      app.expo.icon,
      app.expo.android.adaptiveIcon.foregroundImage,
      app.expo.android.adaptiveIcon.monochromeImage,
    ]) {
      expect(p.startsWith('./assets/')).toBe(true);
      expect(existsSync(join(ROOT, p.replace(/^\.\//, '')))).toBe(true);
    }
  });
});
