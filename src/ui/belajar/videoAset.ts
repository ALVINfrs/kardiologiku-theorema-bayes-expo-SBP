// Aset video bundel (B7, DEC-68/DEC-72): require statis per assetId.
// Metro mengembalikan ID aset numerik (sama seperti .glb). assetId yang
// tidak dikenal ⇒ null (pemutar menampilkan galat, bukan crash).
// Modul ini hanya mengimpor TIPE dari expo-video, jadi aman di Node/vitest:
// require() di dalam switch baru jalan saat asetVideo() dipanggil.
import type { VideoSource } from 'expo-video';

export const ID_ASET_VIDEO = ['konduksi', 'ekg-dasar', 'nadi-bahaya'] as const;
export type IdAsetVideo = (typeof ID_ASET_VIDEO)[number];

export function asetVideo(assetId: string): VideoSource {
  switch (assetId) {
    case 'konduksi':
      return require('../../../assets/edukasi/video/konduksi.mp4') as number;
    case 'ekg-dasar':
      return require('../../../assets/edukasi/video/ekg-dasar.mp4') as number;
    case 'nadi-bahaya':
      return require('../../../assets/edukasi/video/nadi-bahaya.mp4') as number;
    default:
      return null;
  }
}
