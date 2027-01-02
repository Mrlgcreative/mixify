import { create } from 'zustand';

import type { ViewName } from '../types/music';
import { needAccount } from './guestStore';

/** Écran affiché. `id` pour une playlist, un album, un artiste ou une radio ; `tab` pour un onglet. */
export interface Route {
  view: ViewName;
  id?: string;
  tab?: string;
}

interface HistoryState {
  route: Route;
  /** Nombre d'écrans ouverts avant celui-ci. */
  depth: number;
}

interface RouterStore {
  route: Route;
  /** Lecteur plein écran ouvert. */
  playerOpen: boolean;
  go: (view: ViewName, extra?: Omit<Route, 'view'>) => void;
  /** Change d'onglet sans empiler un écran de plus. */
  replace: (route: Route) => void;
  back: () => void;
  setPlayerOpen: (open: boolean) => void;
}

/** Écrans liés à un compte : un visiteur est invité à en créer un. */
const PRIVATE: ViewName[] = [
  'library',
  'liked',
  'playlist',
  'mix',
  'story-new',
  'artist',
  'profile',
  'admin',
  'developer',
];
export const isPrivate = (view: ViewName) => PRIVATE.includes(view);

function pathOf(route: Route): string {
  if (route.view === 'playlist' && route.id) return `/playlist/${encodeURIComponent(route.id)}`;
  // Adresse gardée : on recharge ou on partage une page de la documentation.
  if (route.view === 'developer') {
    const query = new URLSearchParams({ developpeur: route.tab ?? 'apps' });
    if (route.id) query.set('app', route.id);
    return `/?${query}`;
  }
  return '/';
}

const same = (a: Route, b: Route) => a.view === b.view && a.id === b.id && a.tab === b.tab;

function initialRoute(): Route {
  // Lien « Écoute en entier » ou « Suivre » de la page publique d'un artiste.
  const artist = new URLSearchParams(window.location.search).get('artiste');
  if (artist) return { view: 'artist-page', id: artist };
  const query = new URLSearchParams(window.location.search);
  const space = query.get('developpeur');
  if (space !== null) return { view: 'developer', tab: space, id: query.get('app') ?? undefined };
  const id = window.location.pathname.match(/^\/playlist\/([^/]+)\/?$/)?.[1];
  if (!id) return { view: 'home' };
  try {
    return { view: 'playlist', id: decodeURIComponent(id) };
  } catch {
    return { view: 'playlist', id };
  }
}

const depth = () => (window.history.state as HistoryState | null)?.depth ?? 0;

/** Navigation : chaque écran entre dans l'historique, le bouton retour fonctionne. */
export const useRouter = create<RouterStore>((set, get) => ({
  route: initialRoute(),
  playerOpen: false,

  go(view, extra) {
    if (isPrivate(view) && !needAccount({ kind: 'account' })) return;
    const route: Route = { view, ...extra };
    set({ playerOpen: false });
    if (same(route, get().route)) return;
    window.history.pushState({ route, depth: depth() + 1 }, '', pathOf(route));
    set({ route });
  },

  replace(route) {
    window.history.replaceState({ route, depth: depth() }, '', pathOf(route));
    set({ route });
  },

  back() {
    if (depth() > 0) window.history.back();
    else get().replace({ view: 'home' });
  },

  setPlayerOpen: (playerOpen) => set({ playerOpen }),
}));

window.addEventListener('popstate', (event) => {
  const state = event.state as HistoryState | null;
  useRouter.setState({ route: state?.route ?? initialRoute(), playerOpen: false });
});
