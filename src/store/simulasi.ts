// T-406: store pemutar simulasi (zustand murni; tanpa react/expo).
// Jam BUKAN di store — SharedValue lokal di layar pemutar (T-406).
import { create } from 'zustand';

export type KecepatanSimulasi = 0.25 | 0.5 | 1;

interface StateSimulasi {
  iramaId: string;
  berjalan: boolean;
  kecepatan: KecepatanSimulasi;
  haptic: boolean;
  setIrama: (id: string) => void;
  setBerjalan: (b: boolean) => void;
  setKecepatan: (k: KecepatanSimulasi) => void;
  setHaptic: (b: boolean) => void;
  reset: () => void;
}

export const useSimulasi = create<StateSimulasi>()((set) => ({
  iramaId: 'normal',
  // T-416: default autoplay ala mockup (playing=true; reduceMotion
  // ditangani pemutar — sim diam bila gerak dikurangi).
  berjalan: true,
  kecepatan: 1,
  haptic: true,
  setIrama: (iramaId) => set({ iramaId }),
  setBerjalan: (berjalan) => set({ berjalan }),
  setKecepatan: (kecepatan) => set({ kecepatan }),
  setHaptic: (haptic) => set({ haptic }),
  reset: () => set({ iramaId: 'normal', berjalan: true, kecepatan: 1, haptic: true }),
}));
