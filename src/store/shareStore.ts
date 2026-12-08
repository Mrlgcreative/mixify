import { create } from 'zustand';

import type { Track } from '../types/music';

interface ShareState {
  track: Track | null;
  open: (track: Track) => void;
  close: () => void;
}

/** Feuille de partage globale : n'importe quel écran peut l'ouvrir. */
export const useShare = create<ShareState>((set) => ({
  track: null,
  open: (track) => set({ track }),
  close: () => set({ track: null }),
}));
