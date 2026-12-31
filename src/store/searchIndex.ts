import { create } from 'zustand';

import type { SearchIndex } from '../utils/searchCatalogue';

const KEY = 'mixify.catalogue.v1';

/** Copie de la dernière visite : la première lettre tapée trouve déjà. */
function readSaved(): SearchIndex | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<SearchIndex> | null;
    if (!Array.isArray(saved?.tracks) || !Array.isArray(saved.artists)) return null;
    return { tracks: saved.tracks, artists: saved.artists, playlists: [] };
  } catch {
    return null;
  }
}

interface SearchIndexState {
  index: SearchIndex | null;
  /** Dernière mise à jour depuis le serveur ; 0 pour une copie enregistrée. */
  at: number;
  feed: (index: SearchIndex) => void;
}

/** Catalogue gardé sur l'appareil pour chercher sans attendre le serveur. */
export const useSearchIndex = create<SearchIndexState>((set) => ({
  index: readSaved(),
  at: 0,
  feed: (index) => {
    set({ index, at: Date.now() });
    try {
      // Ni liens d'écoute (personnels), ni paroles, ni playlists : rien de privé sur le disque.
      const tracks = index.tracks.map((track) => ({
        ...track,
        streamUrl: undefined,
        lyrics: undefined,
      }));
      localStorage.setItem(KEY, JSON.stringify({ tracks, artists: index.artists }));
    } catch {
      /* stockage plein ou bloqué : la recherche marche, sans copie pour la prochaine visite */
    }
  },
}));

/** Les playlists appartiennent au compte : elles partent avec lui. */
export function forgetSearchPlaylists() {
  useSearchIndex.setState(({ index }) => ({
    index: index && { ...index, playlists: [] },
    at: 0,
  }));
}
