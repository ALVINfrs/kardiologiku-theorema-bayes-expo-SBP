// T-106: store deteksi (zustand murni; tanpa react/expo agar bisa dites Vitest).
// Mode awam menghapus bukti kelompok ekg; setiap perubahan bukti menghitung
// ulang hasil lewat DeteksiService (memoized).
import { create } from 'zustand';
import type { Bukti, Mode, NilaiBukti } from '../engine/types';
import { KB } from '../knowledge/seed';
import { DeteksiService, type HasilDeteksi } from '../services/deteksi';

const ID_EKG = KB.variabel.filter((v) => v.kelompok === 'ekg').map((v) => v.id);

interface StateDeteksi {
  mode: Mode;
  langkah: number;
  bukti: Bukti;
  hasil: HasilDeteksi;
  adaptif: boolean;
  setMode: (mode: Mode) => void;
  setLangkah: (n: number) => void;
  setBukti: (id: string, nilai: NilaiBukti | undefined) => void;
  setAdaptif: (b: boolean) => void;
  reset: () => void;
}

const stateAwal = (): Pick<StateDeteksi, 'mode' | 'langkah' | 'bukti' | 'hasil' | 'adaptif'> => ({
  mode: 'awam',
  langkah: 0,
  bukti: {},
  hasil: DeteksiService.hitung({}),
  adaptif: false,
});

export const useDeteksi = create<StateDeteksi>()((set) => ({
  ...stateAwal(),
  setMode: (mode) =>
    set((s) => {
      if (mode === s.mode) return s;
      let bukti = s.bukti;
      if (mode === 'awam') {
        bukti = Object.fromEntries(Object.entries(s.bukti).filter(([id]) => !ID_EKG.includes(id)));
      }
      return { mode, bukti, hasil: DeteksiService.hitung(bukti) };
    }),
  setLangkah: (langkah) => set({ langkah }),
  setBukti: (id, nilai) =>
    set((s) => {
      const bukti = { ...s.bukti };
      if (nilai === undefined) delete bukti[id];
      else bukti[id] = nilai;
      return { bukti, hasil: DeteksiService.hitung(bukti) };
    }),
  setAdaptif: (b) => set({ adaptif: b }),
  reset: () => set(stateAwal()),
}));
