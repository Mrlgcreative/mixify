import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Loader2 } from 'lucide-react';

import { api, completeMobileLogin, getTrackById, setToken } from './api/musicApi';
import { AuthScreen } from './components/Auth/AuthScreen';
import { VerificationGate } from './components/Auth/VerificationGate';
import { referralCodeFromUrl } from './components/Auth/authValidation';
import { AddToPlaylist } from './components/common/AddToPlaylist';
import { ErrorState } from './components/common/ErrorState';
import { AccountGate } from './components/Guest/AccountGate';
import { MobileNav } from './components/MobileNav/MobileNav';
import { Player } from './components/Player/Player';
import { PosterSheet } from './components/Share/PosterSheet';
import { ShareSheet } from './components/Share/ShareSheet';
import { LeftPanel } from './components/Shell/LeftPanel';
import { RightPanel } from './components/Shell/RightPanel';
import { TopBar } from './components/Shell/TopBar';
import { useLocale, t } from './i18n';
import { useAuthStore } from './store/authStore';
import { useConsent } from './store/consentStore';
import { useDownloadsSync } from './store/downloadStore';
import { useFollows } from './store/followsStore';
import { needAccount, takeWish, useGuest, type Wish } from './store/guestStore';
import { useLibraryStore } from './store/libraryStore';
import { usePlayer } from './store/playerStore';
import { isPrivate, useRouter, type Route } from './store/routerStore';
import type { ViewName } from './types/music';
import { Admin } from './views/Admin';
import { Loading } from './views/admin/shared';
import { AlbumDetail } from './views/AlbumDetail';
import { ArtistDetail } from './views/ArtistDetail';
import { ArtistStudio } from './views/ArtistStudio';
import { Authorize } from './views/Authorize';
import { ChartsView } from './views/Charts';
import { Home } from './views/Home';
import { LibraryView } from './views/Library';
import { MixPage } from './views/MixPage';
import { MixView } from './views/MixView';
import { LikedView, PlaylistDetail } from './views/Playlist';
import { PrivacyView } from './views/Privacy';
import { Profile } from './views/Profile';
import { SearchView } from './views/Search';
import { StationView } from './views/Station';
import { StoryNew } from './views/StoryNew';
import { TrackShareView } from './views/TrackShare';

// Chargé à la demande : la documentation ne pèse pas sur l'accueil.
const Developer = lazy(() =>
  import('./views/Developer').then(
    (module) => ({ default: module.Developer }),
    // Hors connexion, ou site republié depuis l'ouverture de la page.
    () => ({
      default: () => (
        <ErrorState
          error={t('Cette page n’a pas pu s’ouvrir. Vérifie ta connexion puis recharge.')}
          onRetry={() => window.location.reload()}
        />
      ),
    }),
  ),
);

/** Écrans larges : ils prennent la place du panneau « En lecture ». */
const WIDE: ViewName[] = ['profile', 'artist', 'story-new'];

/** Évite de traiter deux fois le même deep link (StrictMode / getLaunchUrl). */
let lastAuthUrl = '';

/** Identifiant de morceau depuis l'URL publique de partage `/track/<id>`. */
function sharedTrackIdFromPath(): string | null {
  const match = window.location.pathname.match(/^\/track\/([^/]+)\/?$/);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

/**
 * Arrivée par un lien public : `?ecouter=<id>` prépare une chanson,
 * `?artiste=<id>&suivre=1` propose de suivre l'artiste.
 */
async function openArrival(params: URLSearchParams): Promise<void> {
  const trackId = params.get('ecouter');
  if (trackId) {
    // Un navigateur ne laisse pas une page se lancer seule : la chanson attend.
    const track = await getTrackById(trackId);
    if (!usePlayer.getState().currentTrack) usePlayer.getState().cue(track);
  }
  const artistId = params.get('artiste');
  if (artistId && params.has('suivre') && !useAuthStore.getState().user) {
    needAccount({ kind: 'follow', artist: await api.getArtist(artistId) });
  }
}

/** Le compte vient d'être ouvert : on termine ce que la personne voulait faire. */
async function fulfil(wish: Wish): Promise<void> {
  if (wish.kind === 'listen') await usePlayer.getState().playTrack(wish.track);
  if (wish.kind === 'like' && !useLibraryStore.getState().favorites[wish.trackId]) {
    await useLibraryStore.getState().toggleFavorite(wish.trackId);
  }
  if (wish.kind === 'follow') {
    const { following, toggle } = useFollows.getState();
    if (!following.some((artist) => artist.id === wish.artist.id)) await toggle(wish.artist);
  }
}

function Screen({
  route,
  query,
  opened,
  onQueryChange,
  onOpenQuery,
}: {
  route: Route;
  query: string;
  opened: boolean;
  onQueryChange: (query: string) => void;
  onOpenQuery: (query: string) => void;
}) {
  const id = route.id ?? '';
  switch (route.view) {
    case 'home':
      return <Home />;
    case 'search':
      return <SearchView query={query} opened={opened} onType={onQueryChange} onOpen={onOpenQuery} />;
    case 'charts':
      return <ChartsView />;
    case 'library':
      return <LibraryView />;
    case 'liked':
      return <LikedView />;
    case 'playlist':
      return <PlaylistDetail key={id} id={id} />;
    case 'album':
      return <AlbumDetail albumId={id} />;
    case 'artist-page':
      return <ArtistDetail key={id} artistId={id} />;
    case 'station':
      return <StationView id={id} />;
    case 'mix-page':
      return <MixPage id={id} />;
    case 'story-new':
      return <StoryNew />;
    case 'mix':
      return <MixView />;
    case 'artist':
      return <ArtistStudio tab={route.tab} />;
    case 'profile':
      return <Profile tab={route.tab} />;
    case 'admin':
    case 'developer':
      return null; // Pleine page, rendue à part.
  }
}

/** Site connecté : barre du haut, trois panneaux, lecteur. */
function Shell() {
  const route = useRouter((s) => s.route);
  const hasTrack = usePlayer((s) => Boolean(s.currentTrack));
  const [query, setQuery] = useState('');
  /** Dernière recherche validée : la page complète, au lieu des suggestions. */
  const [openedQuery, setOpenedQuery] = useState('');
  const scroller = useRef<HTMLDivElement>(null);
  useDownloadsSync();

  // Chaque écran s'ouvre en haut.
  useEffect(() => {
    scroller.current?.scrollTo(0, 0);
  }, [route.view, route.id, route.tab]);

  const changeQuery = (value: string) => {
    setQuery(value);
    if (value.trim() && useRouter.getState().route.view !== 'search') {
      useRouter.getState().go('search');
    }
  };
  const openQuery = (value: string) => {
    setOpenedQuery(value.trim());
    changeQuery(value);
  };
  const wide = WIDE.includes(route.view);

  return (
    <div className="flex h-full flex-col overflow-hidden bg-bg pt-[env(safe-area-inset-top)] text-text">
      {route.view === 'admin' ? (
        <Admin tab={route.tab} />
      ) : route.view === 'developer' ? (
        <Suspense fallback={<Loading />}>
          <Developer tab={route.tab} id={route.id} />
        </Suspense>
      ) : (
        <>
          <TopBar query={query} onQueryChange={changeQuery} onOpenQuery={openQuery} />
          <div
            className={`flex min-h-0 flex-1 md:gap-2 md:px-2 ${hasTrack ? '' : 'md:pb-2'}`}
          >
            <LeftPanel />
            <main className="min-w-0 flex-1 overflow-hidden md:rounded-panel md:bg-panel">
              <div
                ref={scroller}
                className={`scrollbar-thin h-full overflow-y-auto overflow-x-hidden md:!pb-0 ${
                  hasTrack
                    ? 'pb-[calc(128px+env(safe-area-inset-bottom))]'
                    : 'pb-[calc(62px+env(safe-area-inset-bottom))]'
                }`}
              >
                <div className="cq min-h-full">
                  <Screen
                    route={route}
                    query={query}
                    opened={openedQuery === query.trim()}
                    onQueryChange={changeQuery}
                    onOpenQuery={openQuery}
                  />
                </div>
              </div>
            </main>
            <RightPanel wide={wide} />
          </div>
          <MobileNav />
        </>
      )}
      <Player />
      <AddToPlaylist />
      <ShareSheet />
      <PosterSheet />
      <AccountGate />
    </div>
  );
}

export default function App() {
  const auth = useGuest((s) => s.auth);
  const route = useRouter((s) => s.route);
  const user = useAuthStore((s) => s.user);
  const authReady = useAuthStore((s) => s.ready);
  const initAuth = useAuthStore((s) => s.init);
  const consent = useConsent((s) => s.consent);
  const loadFavorites = useLibraryStore((s) => s.loadFavorites);
  const loadFollows = useFollows((s) => s.load);
  const resetFollows = useFollows((s) => s.reset);
  // Abonnement à la langue : un changement re-rend tout l'arbre (t() est pur).
  useLocale();

  // Retour OAuth Google de l'app : deep link → code court → session.
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let disposed = false;

    const handle = async (url: string) => {
      if (disposed || url === lastAuthUrl) return;
      lastAuthUrl = url;
      const result = await completeMobileLogin(url);
      if (disposed) return;
      if (result.token) {
        setToken(result.token);
        window.location.replace('/');
      } else if (result.error) {
        useAuthStore.setState({ error: result.error });
      }
    };

    const listener = CapacitorApp.addListener('appUrlOpen', ({ url }) => {
      void handle(url);
    });
    void CapacitorApp.getLaunchUrl().then((launch) => {
      if (launch?.url) void handle(launch.url);
    });

    return () => {
      disposed = true;
      void listener.then((appListener) => appListener.remove());
    };
  }, []);

  // Reprend la session enregistrée (token localStorage -> /api/auth/me).
  useEffect(() => {
    void initAuth();
  }, [initAuth]);

  // Favoris et abonnements du compte, puis le geste qui a mené à l'inscription.
  const confirmed = user?.email_verified === true;
  const accountId = confirmed ? user?.id : undefined;
  useEffect(() => {
    if (!accountId) {
      resetFollows();
      useLibraryStore.setState({ favorites: {} });
      return;
    }
    useGuest.setState({ wish: null, auth: null });
    void Promise.all([loadFavorites(), loadFollows()]).then(() => {
      const wish = takeWish();
      return wish ? fulfil(wish) : undefined;
    }).catch(() => undefined);
  }, [accountId, loadFavorites, loadFollows, resetFollows]);

  // Compte ouvert ou fermé : le titre en cours repart en entier, ou en extrait.
  const previousAccount = useRef<string>();
  useEffect(() => {
    if (!authReady) return;
    const { currentTrack, cue } = usePlayer.getState();
    if (previousAccount.current !== accountId && currentTrack) cue(currentTrack);
    previousAccount.current = accountId;
  }, [authReady, accountId]);

  // Paramètres d'arrivée, lus une fois la session connue.
  const arrival = useRef(new URLSearchParams(window.location.search));
  useEffect(() => {
    referralCodeFromUrl();
  }, []);
  useEffect(() => {
    if (!authReady) return;
    const params = arrival.current;
    arrival.current = new URLSearchParams();
    void openArrival(params).catch(() => undefined);
  }, [authReady]);

  // Lien de partage public : la carte du morceau s'affiche sans compte.
  const sharedTrackId = sharedTrackIdFromPath();
  if (sharedTrackId) return <TrackShareView id={sharedTrackId} />;

  // Page légale publique : accessible sans compte (exigée par le Play Store).
  if (window.location.pathname.replace(/\/+$/, '') === '/privacy') return <PrivacyView />;

  if (!authReady) {
    return (
      <div className="flex h-full items-center justify-center gap-3 bg-bg text-muted">
        <Loader2 size={18} className="animate-spin" /> {t('Chargement…')}
      </div>
    );
  }

  if (!user) {
    // Adresse d'une playlist ouverte sans compte : elle a besoin de la connexion.
    const locked = isPrivate(route.view);
    if (auth || locked || consent) {
      return (
        <AuthScreen
          key={auth ?? 'login'}
          initialMode={auth ?? 'login'}
          onClose={() => {
            useGuest.getState().closeAuth();
            useConsent.getState().clear();
            if (locked) useRouter.getState().replace({ view: 'home' });
          }}
        />
      );
    }
    return <Shell key="visiteur" />;
  }

  // Adresse non vérifiée : aucun accès à l'app avant confirmation du lien email.
  if (user.email_verified !== true) return <VerificationGate />;

  // Une application demande l'accès à ce compte : rien d'autre avant la réponse.
  if (consent) return <Authorize consent={consent} />;

  // La clé remonte les vues au changement de compte : ses données sont rechargées.
  return <Shell key={user.id} />;
}
