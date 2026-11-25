// T-202: state sesi (zustand murni; tanpa react/expo agar bisa dites Vitest).
// `pengguna` = akun yang login; `tamu` = masuk tanpa akun (tanpa sesi
// tersimpan — setelah restart aplikasi, tamu kembali ke gerbang, PRD §7.1).
import { create } from 'zustand';
import type { Pengguna } from '../data/repositories/user';

interface StateSesi {
  pengguna: Pengguna | null;
  tamu: boolean;
  aturSesi: (pengguna: Pengguna) => void;
  aturTamu: () => void;
  bersihkan: () => void;
}

export const useSesi = create<StateSesi>()((set) => ({
  pengguna: null,
  tamu: false,
  aturSesi: (pengguna) => set({ pengguna, tamu: false }),
  aturTamu: () => set({ pengguna: null, tamu: true }),
  bersihkan: () => set({ pengguna: null, tamu: false }),
}));
