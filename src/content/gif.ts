// Aset GIF bundel (B5, DEC-78): require statis per assetId.
// Metro mengembalikan ID aset numerik (sama seperti .mp4/.glb).
// assetId yang tidak dikenal ⇒ null (pembaca menampilkan galat, bukan
// crash). Modul ini hanya mengimpor TIPE dari expo-image, jadi aman di
// Node/vitest: require() di dalam switch baru jalan saat asetGif()
// dipanggil. GIF_PEMAKAI mencatat artikel pemakai tiap GIF.
import type { ImageSource } from 'expo-image';

export const ID_ASET_GIF = ['jantung', 'konduksi', 'strip-ekg'] as const;
export type IdAsetGif = (typeof ID_ASET_GIF)[number];

export const GIF_PEMAKAI: Record<IdAsetGif, string[]> = {
  jantung: ['art-sinus-normal'],
  konduksi: ['art-konduksi-ekg'],
  'strip-ekg': ['art-konduksi-ekg'],
};

export function asetGif(assetId: string): ImageSource | null {
  // expo-image ImageSource = objek { uri?... } (tanpa number), sementara
  // Metro mengembalikan ID aset numerik — di runtime expo-image
  // menerimanya (diregistrasi lewat asset registry). Cast ganda adalah
  // jalan yang benar; pola yang sama dipakai videoAset (VideoSource).
  switch (assetId) {
    case 'jantung':
      return require('../../assets/edukasi/gif/jantung.gif') as unknown as ImageSource;
    case 'konduksi':
      return require('../../assets/edukasi/gif/konduksi.gif') as unknown as ImageSource;
    case 'strip-ekg':
      return require('../../assets/edukasi/gif/strip-ekg.gif') as unknown as ImageSource;
    default:
      return null;
  }
}
