// Deklarasi modul aset MP4 (video edukasi) untuk TypeScript (B7).
// Metro mengembalikan ID aset numerik untuk berkas .mp4, sama seperti gambar.
declare module '*.mp4' {
  const value: number;
  export default value;
}
