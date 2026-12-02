// Ilustrasi pertama artikel (B6): id ilustrasi blok `gambar` pertama;
// tanpa gambar / id tak dikenal / blokJson rusak ⇒ 'il_konduksi'.
// Dipakai daftar artikel (hub) + header pembaca (B6 follow-up).
import { uraiBlok } from '../../content/artikelSchema';
import { ILUSTRASI } from './ilustrasi';

export function ilustrasiPertama(blokJson: string | null): string {
  try {
    const mentah = JSON.parse(blokJson ?? '[]') as unknown;
    if (Array.isArray(mentah)) {
      for (const m of mentah) {
        const blok = uraiBlok(m);
        if (blok && blok.tipe === 'gambar') {
          // ilustrasiId opsional di skema (T-509) — tanpa id ⇒ lanjut cari.
          const id = blok.ilustrasiId;
          if (id && ILUSTRASI[id]) return id;
        }
      }
    }
  } catch {
    // blokJson rusak ⇒ fallback
  }
  return 'il_konduksi';
}
