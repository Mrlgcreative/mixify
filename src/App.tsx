import { useEffect, useRef, useState, type UIEvent } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Loader2 } from 'lucide-react';

import { completeMobileLogin, setToken } from './api/musicApi';
import { AdGate } from './components/Ads/AdGate';
import { AuthScreen } from './components/Auth/AuthScreen';
import { VerificationGate } from './components/Auth/VerificationGate';
import { Onboarding } from './components/Onboarding/Onboarding';
import { Header } from './components/Header/Header';
import { MobileNav } from './components/MobileNav/MobileNav';
import { Player } from './components/Player/Player';
import { QueuePanel } from './components/Queue/QueuePanel';
import { ShareSheet } from './components/Share/ShareSheet';
import { Sidebar } from './components/Sidebar/Sidebar';
import { Home } from './views/Home';
import { MixView } from './views/MixView';
import { Admin } from './views/Admin';
import { ArtistStudio } from './views/ArtistStudio';
import { LibraryView, PlaylistDetail } from './views/Library';
import { Profile } from './views/Profile';
import { SearchView } from './views/Search';
import { ChartsView } from './views/Charts';
import { Subscription } from './views/Subscription';
import { AlbumDetail } from './views/AlbumDetail';
import { ArtistDetail } from './views/ArtistDetail';
import { TrackShareView } from './views/TrackShare';
import { PrivacyView } from './views/Privacy';
import { useAuthStore } from './store/authStore';
import { useFollows } from './store/followsStore';
import { useLibraryStore } from './store/libraryStore';
import { usePlayer } from './store/playerStore';
import { useSubscriptionStore } from './store/subscriptionStore';
import { applyTheme, getAccent, theme } from './theme/theme';
import type { ViewName } from './types/music';

interface Navigation {
  stack: ViewName[];
  cursor: number;
}

/** Évite de traiter deux fois le même deep link (StrictMode / getLaunchUrl). */
let lastAuthUrl = '';

/** Identifiant de playlist depuis une URL `/playlist/<id>`. */
function playlistIdFromPath(): string | null {
  const match = window.location.pathname.match(/^\/playlist\/([^/]+)\/?$/);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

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

export default function App() {
  const [nav, setNav] = useState<Navigation>({ stack: ['home'], cursor: 0 });
  const [query, setQuery] = useState('');
  const [playlistRoute, setPlaylistRoute] = useState<string | null>(() => playlistIdFromPath());
  const [albumRoute, setAlbumRoute] = useState<string | null>(null);
  const [artistRoute, setArtistRoute] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [onboarded, setOnboarded] = useState(() => {
    try {
      return localStorage.getItem('mixify.onboarded') === '1';
    } catch {
      return true; // stockage indisponible : on ne bloque pas l'accès aux pages de compte
    }
  });
  const queueOpen = usePlayer((s) => s.queueOpen);
  const hasTrack = usePlayer((s) => Boolean(s.currentTrack));
  const [compactNav, setCompactNav] = useState(false);
  const lastScrollTop = useRef(0);
  const scrollTravel = useRef(0);
  const user = useAuthStore((s) => s.user);
  const authReady = useAuthStore((s) => s.ready);
  const initAuth = useAuthStore((s) => s.init);
  const loadFavorites = useLibraryStore((s) => s.loadFavorites);
  const loadFollows = useFollows((s) => s.load);
  const resetFollows = useFollows((s) => s.reset);
  const loadSubscriptions = useSubscriptionStore((s) => s.load);
  const resetSubscriptions = useSubscriptionStore((s) => s.reset);

  // Applique le thème (accent persistant) au montage.
  useEffect(() => {
    applyTheme({ ...theme, colors: { ...theme.colors, primary: getAccent() } });
  }, []);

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

  // La barre mobile se replie en défilant vers le bas (comme Apple Music) et
  // réapparaît au défilement inverse ou en haut de page.
  useEffect(() => {
    const query = window.matchMedia('(max-width: 767px)');
    const onChange = () => {
      if (!query.matches) setCompactNav(false);
    };
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  const handleScroll = (event: UIEvent<HTMLDivElement>) => {
    const top = event.currentTarget.scrollTop;
    const delta = top - lastScrollTop.current;
    lastScrollTop.current = top;
    if (window.innerWidth >= 768 || top <= 24) {
      scrollTravel.current = 0;
      setCompactNav(false);
      return;
    }
    scrollTravel.current =
      delta > 0
        ? Math.max(0, scrollTravel.current + delta)
        : Math.min(0, scrollTravel.current + delta);
    if (scrollTravel.current >= 12) {
      scrollTravel.current = 0;
      setCompactNav(true);
    } else if (scrollTravel.current <= -12) {
      scrollTravel.current = 0;
      setCompactNav(false);
    }
  };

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

  // Statut Premium : conditionne les pubs, le hors ligne et la qualité haute.
  useEffect(() => {
    if (user) void loadSubscriptions();
    else resetSubscriptions();
  }, [user, loadSubscriptions, resetSubscriptions]);

  // Après une connexion, la prochaine déconnexion repart de l'écran de connexion.
  useEffect(() => {
    if (user) setAuthMode('login');
  }, [user]);

  // Les boutons précédent/suivant du navigateur suivent l'URL des playlists.
  useEffect(() => {
    const sync = () => setPlaylistRoute(playlistIdFromPath());
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);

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

  if (!onboarded) return <Onboarding onFinish={finishOnboarding} />;

  if (!authReady) {
    return (
      <div className="bg-grid flex h-full items-center justify-center gap-3 bg-bg text-muted">
        <Loader2 size={18} className="animate-spin" /> Chargement…
      </div>
    );
  }

  if (!user) return <AuthScreen key={authMode} initialMode={authMode} />;

  // Adresse non vérifiée : aucun accès à l'app avant confirmation du lien email.
  if (user.email_verified === false) return <VerificationGate />;

  const view = nav.stack[nav.cursor];

  const navigate = (next: ViewName) => {
    setCompactNav(false);
    if (playlistRoute) window.history.pushState({}, '', '/');
    setPlaylistRoute(null);
    setAlbumRoute(null);
    setArtistRoute(null);
    setNav((current) => {
      const stack = current.stack.slice(0, current.cursor + 1);
      stack.push(next);
      return { stack, cursor: stack.length - 1 };
    });
  };

  /** Met à jour la recherche et ouvre la page de résultats au besoin. */
  const changeQuery = (value: string) => {
    setQuery(value);
    if (value.trim() && (playlistRoute || view !== 'search')) navigate('search');
  };

  /** Ouvre la page dédiée `/playlist/<id>`. */
  const openPlaylist = (id: string) => {
    setPlaylistRoute(id);
    window.history.pushState({}, '', `/playlist/${encodeURIComponent(id)}`);
  };

  /** Quitte la page playlist pour la bibliothèque. */
  const closePlaylist = () => {
    setPlaylistRoute(null);
    window.history.pushState({}, '', '/library');
    setNav((current) => {
      const stack = current.stack.slice(0, current.cursor + 1);
      if (stack[stack.length - 1] !== 'library') stack.push('library');
      return { stack, cursor: stack.length - 1 };
    });
  };

  const openAlbum = (id: string) => {
    setPlaylistRoute(null);
    setArtistRoute(null);
    setAlbumRoute(id);
  };

  const closeAlbum = () => {
    setAlbumRoute(null);
  };

  const openArtist = (id: string) => {
    setPlaylistRoute(null);
    setAlbumRoute(null);
    setArtistRoute(id);
  };

  const closeArtist = () => {
    setArtistRoute(null);
  };

  return (
    // La clé remonte les vues après connexion/déconnexion : les données
    // dépendant du compte (bibliothèque, playlists) sont rechargées.
    <div
      key={user?.id ?? 'invite'}
      className="bg-grid flex h-full flex-col overflow-hidden bg-bg pt-[env(safe-area-inset-top)] text-text"
    >
      <div className="flex min-h-0 flex-1 gap-0 overflow-hidden p-0 md:gap-2 md:p-2">
        <Sidebar
          view={playlistRoute ? 'library' : view}
          onNavigate={navigate}
          onSelectPlaylist={openPlaylist}
        />

        {/* Mobile : transparent, le quadrillage du fond (racine) reste visible. */}
        <main className="flex min-w-0 flex-1 flex-col overflow-hidden md:rounded-panel md:bg-grid md:bg-panel">
          <Header
            view={playlistRoute ? 'library' : view}
            query={query}
            onQueryChange={changeQuery}
            onSubmitQuery={() => navigate('search')}
            onOpenProfile={() => navigate('profile')}
          />

          {/* Le padding est dans la zone défilante : le contenu passe sous les
              barres flottantes (tab bar, lecteur) tout en restant atteignable. */}
          <div
            className={`scrollbar-thin min-h-0 flex-1 overflow-y-auto md:pb-0 ${
              hasTrack
                ? compactNav
                  ? 'pb-[calc(80px+env(safe-area-inset-bottom))]' // lecteur compact dans la barre de tabs
                  : 'pb-[calc(104px+64px+env(safe-area-inset-bottom)+16px)]'
                : 'pb-[calc(72px+env(safe-area-inset-bottom)+12px)]'
            }`}
            onScroll={handleScroll}
          >
            {playlistRoute ? (
              <PlaylistDetail id={playlistRoute} onBack={closePlaylist} />
            ) : albumRoute ? (
              <AlbumDetail albumId={albumRoute} onBack={closeAlbum} />
            ) : artistRoute ? (
              <ArtistDetail artistId={artistRoute} onBack={closeArtist} />
            ) : (
              <>
                {view === 'home' && <Home onOpenAlbum={openAlbum} onOpenArtist={openArtist} />}
                {view === 'search' && <SearchView query={query} onSearch={changeQuery} />}
                {view === 'charts' && <ChartsView />}
                {view === 'library' && <LibraryView onSelect={openPlaylist} />}
                {view === 'mix' && <MixView />}
                {view === 'artist' && <ArtistStudio />}
                {view === 'admin' && <Admin />}
                {view === 'subscription' && <Subscription />}
                {view === 'profile' && (
                  <Profile onSelectPlaylist={openPlaylist} onNavigate={navigate} />
                )}
              </>
            )}

            <Player compact={compactNav} onOpenArtist={openArtist} />
            <MobileNav
              view={playlistRoute ? 'library' : view}
              onNavigate={navigate}
              compact={compactNav}
            />
          </div>
        </main>
        {queueOpen && <QueuePanel />}
      </div>
      <AdGate onSubscribe={() => navigate('subscription')} />
      <ShareSheet />
    </div>
  );
}
