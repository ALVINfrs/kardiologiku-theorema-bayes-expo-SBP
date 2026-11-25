// Deklarasi modul aset GLB (model 3D) untuk TypeScript (T-400).
// Metro mengembalikan ID aset numerik untuk berkas .glb, sama seperti gambar.
declare module '*.glb' {
  const value: number;
  export default value;
}
