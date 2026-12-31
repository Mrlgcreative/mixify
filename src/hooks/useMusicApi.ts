import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { api, ApiError } from '../api/musicApi';
import type { ChartPeriod } from '../api/musicApi';
import { useLibraryStore } from '../store/libraryStore';
import { useSearchIndex } from '../store/searchIndex';
import { t } from '../i18n';
import { searchCatalogue, suggestWords } from '../utils/searchCatalogue';
import type {
  ArtistDashboard,
  ArtistStats,
  HistoryEntry,
  HomeFeed,
  Library,
  Mix,
  Playlist,
  SearchResults,
  Story,
  Track,
} from '../types/music';

export interface AsyncState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  /** Le backend a répondu 404 : le contenu n'existe pas. */
  notFound: boolean;
  /** Relance la requête (bouton « Réessayer »). */
  retry: () => void;
}

type AsyncData<T> = Omit<AsyncState<T>, 'retry'>;

/**
 * Hook générique d'accès à l'API : gère le chargement, l'erreur et
 * l'annulation des réponses obsolètes (frappe rapide dans la recherche).
 */
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]): AsyncState<T> {
  const [state, setState] = useState<AsyncData<T>>({
    data: null,
    loading: true,
    error: null,
    notFound: false,
  });
  const [revision, setRevision] = useState(0);
  const requestId = useRef(0);
  const retry = useCallback(() => setRevision((value) => value + 1), []);

  useEffect(() => {
    const id = ++requestId.current;
    setState((prev) => ({ ...prev, loading: true, error: null, notFound: false }));
    fn()
      .then((data) => {
        if (id === requestId.current) {
          setState({ data, loading: false, error: null, notFound: false });
        }
      })
      .catch((error: unknown) => {
        if (id === requestId.current) {
          setState({
            data: null,
            loading: false,
            error: error instanceof Error ? error.message : t('Erreur inconnue'),
            notFound: error instanceof ApiError && error.status === 404,
          });
        }
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- les dépendances sont fournies par l'appelant
  }, [...deps, revision]);

  return { ...state, retry };
}

/** Contenu de la page d'accueil. */
export function useHomeFeed(): AsyncState<HomeFeed> {
  const playlistRevision = useLibraryStore((state) => state.playlistRevision);
  return useAsync(() => api.getHome(), [playlistRevision]);
}

/** Mixes personnalisés générés côté serveur (anonymes = tendance). */
export function useMixes(): AsyncState<Mix[]> {
  return useAsync(() => api.getMixes(), []);
}

/** Stories actives des artistes (24 h). */
export function useStories(): AsyncState<Story[]> {
  return useAsync(() => api.getStories(), []);
}

/** Âge au-delà duquel la recherche relit le catalogue, sans rien bloquer à l'écran. */
const SEARCH_FRESH_MS = 60_000;

/**
 * Recherche immédiate dans le catalogue gardé sur l'appareil. Le serveur ne sert
 * qu'à le tenir à jour ; on ne l'attend qu'à la toute première visite.
 */
export function useSearch(
  query: string,
): Omit<AsyncState<SearchResults>, 'notFound'> & { words: string[] } {
  const index = useSearchIndex((state) => state.index);
  const { loading, error, retry } = useAsync(async () => {
    if (Date.now() - useSearchIndex.getState().at > SEARCH_FRESH_MS) await api.refreshSearch();
  }, []);
  const data = useMemo(() => (index ? searchCatalogue(index, query) : null), [index, query]);
  const words = useMemo(() => (index ? suggestWords(index, query) : []), [index, query]);
  return { data, words, loading: !index && loading, error: index ? null : error, retry };
}

/** Détail d'une playlist. */
export function usePlaylist(id: string | null): AsyncState<Playlist> {
  const playlistRevision = useLibraryStore((state) => state.playlistRevision);
  return useAsync(async () => {
    if (!id) throw new Error(t('Aucune playlist sélectionnée'));
    return api.getPlaylist(id);
  }, [id, playlistRevision]);
}

/** Bibliothèque de l'utilisateur. */
export function useLibrary(): AsyncState<Library> {
  const favoriteRevision = useLibraryStore((state) => state.favoriteRevision);
  const playlistRevision = useLibraryStore((state) => state.playlistRevision);
  return useAsync(() => api.getLibrary(), [favoriteRevision, playlistRevision]);
}

/** Catalogue complet (sélecteur d'ajout dans une playlist). */
export function useTracks(): AsyncState<Track[]> {
  return useAsync(() => api.getTracks(), []);
}

/** Classement des titres les plus écoutés (semaine, mois, année). */
export function useChart(period: ChartPeriod): AsyncState<Track[]> {
  return useAsync(() => api.getChart(period), [period]);
}

/** Historique d'écoute du compte (relancé via `revision`). */
export function useHistory(revision = 0): AsyncState<HistoryEntry[]> {
  return useAsync(() => api.getHistory(), [revision]);
}

/** Espace artiste : profil + morceaux du compte (relancé via `revision`). */
export function useMyArtist(revision = 0): AsyncState<ArtistDashboard | null> {
  return useAsync(() => api.getMyArtist(), [revision]);
}

/** Espace artiste : statistiques d'écoute du catalogue (relancées via `revision`). */
export function useArtistStats(revision = 0): AsyncState<ArtistStats | null> {
  return useAsync(() => api.getArtistStats(), [revision]);
}
