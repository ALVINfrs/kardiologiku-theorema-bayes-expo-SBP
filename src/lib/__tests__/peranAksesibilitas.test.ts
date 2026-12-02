// Penjaga B2 (redbox 17:48): semua nilai accessibilityRole di src/ + app/
// harus ada di daftar valid React Native — "slider" BUKAN nilai valid
// (Android/RCTView menolaknya saat runtime) dan pernah lolos karena Jest
// memakai mock RN yang tidak memvalidasi prop native ini.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const PERAN_VALID = new Set([
  'none',
  'button',
  'link',
  'search',
  'image',
  'keyboardkey',
  'text',
  'adjustable',
  'imagebutton',
  'header',
  'summary',
  'alert',
  'checkbox',
  'combobox',
  'menu',
  'menubar',
  'menuitem',
  'progressbar',
  'radio',
  'radiogroup',
  'scrollbar',
  'spinbutton',
  'switch',
  'tab',
  'tablist',
  'timer',
  'toolbar',
  'list',
  'listitem',
  'grid',
  'row',
  'rowheader',
  'columnheader',
  'tree',
  'treegrid',
  'application',
  'banner',
  'complementary',
  'contentinfo',
  'dialog',
  'document',
  'form',
  'group',
  'log',
  'main',
  'navigation',
  'note',
  'region',
  'status',
  'article',
  'definition',
  'directory',
  'feed',
  'heading',
  'img',
  'term',
  'table',
  'presentation',
]);

function kumpulkan(awal: string, keluar: string[] = []): string[] {
  for (const nama of readdirSync(awal)) {
    const jalan = join(awal, nama);
    if (statSync(jalan).isDirectory()) {
      kumpulkan(jalan, keluar);
    } else if (/\.tsx?$/.test(nama) && !jalan.includes('__tests__')) {
      keluar.push(jalan);
    }
  }
  return keluar;
}

describe('peran aksesibilitas (B2)', () => {
  it('semua accessibilityRole valid di React Native', () => {
    const berkas = [...kumpulkan('src'), ...kumpulkan('app')];
    const tidakValid: string[] = [];
    for (const b of berkas) {
      const isi = readFileSync(b, 'utf8');
      for (const cocok of isi.matchAll(/accessibilityRole=\{?["']([^"'}]+)["']/g)) {
        if (!PERAN_VALID.has(cocok[1])) {
          tidakValid.push(`${b}: ${cocok[1]}`);
        }
      }
    }
    expect(tidakValid).toEqual([]);
  });
});
