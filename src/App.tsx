import { useEffect, useRef, useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Loader2 } from 'lucide-react';

import { completeMobileLogin, setToken } from './api/musicApi';
import { AuthScreen } from './components/Auth/AuthScreen';
import { VerificationGate } from './components/Auth/VerificationGate';
import { AddToPlaylist } from './components/common/AddToPlaylist';
import { MobileNav } from './components/MobileNav/MobileNav';
import { Onboarding } from './components/Onboarding/Onboarding';
import { Player } from './components/Player/Player';
import { ShareSheet } from './components/Share/ShareSheet';
import { LeftPanel } from './components/Shell/LeftPanel';
import { RightPanel } from './components/Shell/RightPanel';
import { TopBar } from './components/Shell/TopBar';
import { useLocale, t } from './i18n';
import { useAuthStore } from './store/authStore';
import { useDownloadsSync } from './store/downloadStore';
import { useFollows } from './store/followsStore';
import { useLibraryStore } from './store/libraryStore';
import { usePlayer } from './store/playerStore';
import { useRouter, type Route } from './store/routerStore';
import type { ViewName } from './types/music';
import { Admin } from './views/Admin';
import { AlbumDetail } from './views/AlbumDetail';
import { ArtistDetail } from './views/ArtistDetail';
import { ArtistStudio } from './views/ArtistStudio';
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
    </div>
  );
}

export default function App() {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [onboarded, setOnboarded] = useState(() => {
    try {
      return localStorage.getItem('mixify.onboarded') === '1';
    } catch {
      return true; // stockage indisponible : on ne bloque pas l'accès aux pages de compte
    }
  });
  const user = useAuthStore((s) => s.user);
  const authReady = useAuthStore((s) => s.ready);
  const initAuth = useAuthStore((s) => s.init);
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

  // Charge les favoris et abonnements du compte.
  useEffect(() => {
    if (user) {
      void loadFavorites();
      void loadFollows();
    } else {
      resetFollows();
    }
  }, [user, loadFavorites, loadFollows, resetFollows]);

  // Après une connexion, la prochaine déconnexion repart de l'écran de connexion.
  useEffect(() => {
    if (user) setAuthMode('login');
  }, [user]);

  const finishOnboarding = (next: 'login' | 'register') => {
    try {
      localStorage.setItem('mixify.onboarded', '1');
    } catch {
      /* stockage indisponible : l'onboarding reviendra au prochain chargement */
    }
    setAuthMode(next);
    setOnboarded(true);
  };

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
    return onboarded ? (
      <AuthScreen key={authMode} initialMode={authMode} />
    ) : (
      <Onboarding onFinish={finishOnboarding} />
    );
  }

  // Adresse non vérifiée : aucun accès à l'app avant confirmation du lien email.
  if (user.email_verified === false) return <VerificationGate />;

  // La clé remonte les vues au changement de compte : ses données sont rechargées.
  return <Shell key={user.id} />;
}
