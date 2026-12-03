// "Baca artikel terkait" — buka artikel untuk satu topik (R3-15).
// Dulu: kartu rekomendasi cuma mendorong ke tab Edukasi (dari hub itu
// no-op — dipencet tidak terjadi apa-apa), dan kuis memakai query DB
// langsung tanpa batas waktu (di HP antrean macet ⇒ ketuk menggantung
// selamanya). Sekarang: artikel dicari dari cache (Gerbang sudah
// memuat; tanpa DB, tanpa loading). Tidak ada artikel untuk topik itu
// ⇒ kembali ke daftar Edukasi (bukan layar kosong).
import type { Href } from 'expo-router';
import { BATAS_MUAT_MS, denganBatasWaktu } from '../../lib/batasWaktu';
import { bacaArtikelRingkasan } from '../../services/cacheAwal';

export async function bukaArtikelTerkait(
  topikId: string,
  push: (rute: Href) => void,
): Promise<void> {
  try {
    const daftar = await denganBatasWaktu(bacaArtikelRingkasan(), BATAS_MUAT_MS);
    const artikel = daftar.find((a) => a.topikId === topikId);
    push(artikel ? `/edukasi/artikel/${artikel.id}` : '/(tabs)/edukasi');
  } catch {
    push('/(tabs)/edukasi');
  }
}
