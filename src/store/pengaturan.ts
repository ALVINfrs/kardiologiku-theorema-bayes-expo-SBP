// Store pengaturan (AGENTS §5: Zustand tinggal di src/store/).
// Override manual reduceMotion: null = ikut sistem; true/false = paksa.

import { create } from 'zustand';

interface PengaturanGerak {
  /** null = ikut sistem; true/false = paksa. */
  manual: boolean | null;
  setManual: (nilai: boolean | null) => void;
  /** T-408: tampilkan simulasi 3D (false = paksa 2D); dihidrasi dari setelan. */
  tampilan3d: boolean;
  setTampilan3d: (nilai: boolean) => void;
}

export const usePengaturanGerak = create<PengaturanGerak>()((set) => ({
  manual: null,
  setManual: (manual) => set({ manual }),
  tampilan3d: true,
  setTampilan3d: (tampilan3d) => set({ tampilan3d }),
}));
