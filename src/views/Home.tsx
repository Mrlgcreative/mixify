import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';

import { Carousel } from '../components/common/Carousel';
import { Cover } from '../components/common/Cover';
import { ErrorState } from '../components/common/ErrorState';
import { MediaCard } from '../components/common/MediaCard';
import { LogoMark } from '../components/Logo/Logo';
import { SkeletonCard } from '../components/common/Skeleton';
import { useHistory, useHomeFeed, useMixes } from '../hooks/useMusicApi';
import { StoriesBar } from '../components/Stories/StoriesBar';
import { usePlayer } from '../store/playerStore';
import { useAuthStore } from '../store/authStore';
import { isAlbum, isArtist, isPlaylist, isTrack } from '../utils/guards';
import type { Shelf, Track } from '../types/music';

interface ShelfProps {
  shelf: Shelf;
}

/** Un rayon de la page d'accueil, adapté au type de contenu. */
function ShelfRow({ shelf, onOpenAlbum, onOpenArtist }: ShelfProps & HomeProps) {
  const playTrack = usePlayer((s) => s.playTrack);
  const currentTrack = usePlayer((s) => s.currentTrack);
  const isPlaying = usePlayer((s) => s.isPlaying);
  const toggle = usePlayer((s) => s.toggle);

  const tracks = shelf.items.filter(isTrack);
  const context = tracks.length > 0 ? tracks : undefined;

  return (
    <Carousel title={shelf.title} subtitle={shelf.subtitle}>
      {shelf.items.map((item) => {
        if (isTrack(item)) {
          const active = currentTrack?.id === item.id;
          return (
            <MediaCard
              key={item.id}
              seed={item.id}
              title={item.title}
              subtitle={item.artist.name}
              playing={active && isPlaying}
              imageUrl={item.album?.coverUrl ?? item.coverUrl}
              onPlay={() => (active ? void toggle() : void playTrack(item, context))}
            />
          );
        }
        if (isPlaylist(item)) {
          return (
            <MediaCard
              key={item.id}
              seed={item.id}
              title={item.title}
              subtitle={item.description ?? `${item.tracks.length} titres`}
              imageUrl={item.coverUrl}
              onPlay={() => void playTrack(item.tracks[0], item.tracks)}
            />
          );
        }
        if (isAlbum(item)) {
          return (
            <MediaCard
              key={item.id}
              seed={item.id}
              title={item.title}
              subtitle={`${item.year ?? ''} ${item.artist?.name ?? ''}`.trim()}
              imageUrl={item.coverUrl}
              onSelect={onOpenAlbum ? () => onOpenAlbum(item.id) : undefined}
            />
          );
        }
        if (isArtist(item)) {
          return (
            <MediaCard
              key={item.id}
              seed={item.id}
              title={item.name}
              subtitle={item.genres?.join(' · ')}
              shape="circle"
              onSelect={onOpenArtist ? () => onOpenArtist(item.id) : undefined}
              imageUrl={item.imageUrl}
              fallback="profile"
              verified={(item as any).verified}
            />
          );
        }
        return null;
      })}
    </Carousel>
  );
}

/**
 * Sorties à venir en bannières : pochette à gauche, titre, nombre de morceaux
 * et date de sortie à droite. Regroupées par album quand il y en a un.
 */
function UpcomingRow({ shelf }: { shelf: Shelf }) {
  const groups = new Map<
    string,
    {
      id: string;
      title: string;
      artist?: string;
      coverUrl?: string;
      releaseAt?: string;
      count: number;
    }
  >();
  for (const track of shelf.items.filter(isTrack)) {
    const id = track.album?.id ?? track.id;
    const entry = groups.get(id) ?? {
      id,
      title: track.album?.title ?? track.title,
      artist: track.artist.name,
      coverUrl: track.album?.coverUrl ?? track.coverUrl,
      releaseAt: track.releaseAt,
      count: 0,
    };
    entry.count += 1;
    if (track.releaseAt && (!entry.releaseAt || track.releaseAt < entry.releaseAt)) {
      entry.releaseAt = track.releaseAt;
    }
    groups.set(id, entry);
  }
  const items = [...groups.values()];
  if (items.length === 0) return null;

  const releaseLabel = (iso?: string) => {
    if (!iso) return 'Date à confirmer';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return 'Date à confirmer';
    return `Sortie le ${new Intl.DateTimeFormat('fr-FR', {
      day: 'numeric',
      month: 'short',
    }).format(date)}`;
  };

  return (
    <section className="mb-8">
      <header className="mb-3 px-1">
        <h2 className="text-xl font-bold text-white">{shelf.title}</h2>
        {shelf.subtitle && <p className="text-sm text-muted">{shelf.subtitle}</p>}
      </header>
      <div className="flex flex-col gap-2.5">
        {items.map((item) => (
          <div
            key={item.id}
            className="relative h-[190px] overflow-hidden rounded-panel border border-white/10 bg-card"
          >
            {item.coverUrl ? (
              <img src={item.coverUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center bg-primary text-primary-contrast">
                <LogoMark className="h-[42%] w-[42%]" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-[#070708]/95 via-[#070708]/70 to-[#070708]/10" />
            <div className="absolute right-3 top-3 rounded-full border border-primary/50 bg-black/50 px-3 py-1.5 text-[11px] font-bold text-primary backdrop-blur">
              {releaseLabel(item.releaseAt)}
            </div>
            <div className="absolute inset-x-5 bottom-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-primary">
                Prochaine sortie
              </p>
              <h3 className="mt-1 truncate text-2xl font-extrabold tracking-tight text-white">
                {item.title}
              </h3>
              {item.artist && <p className="truncate text-sm text-white/70">{item.artist}</p>}
              <span className="mt-2.5 inline-flex rounded-full bg-white/10 px-2.5 py-1 text-[11px] text-white/85">
                {item.count} morceau{item.count > 1 ? 'x' : ''}
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/** Section « Tes mix » : mixes personnalisés générés côté serveur, lancés en un tap. */
function MixesRow() {
  const { data: mixes } = useMixes();
  const playTrack = usePlayer((s) => s.playTrack);
  if (!mixes || mixes.length === 0) return null;
  return (
    <Carousel title="Tes mix" subtitle="Générés pour toi, prêts à joueur">
      {mixes.map((mix) => (
        <MediaCard
          key={mix.id}
          seed={mix.id}
          title={mix.title}
          subtitle={
            mix.subtitle ??
            `${mix.tracks.length} titres · ${formatMixDuration(mix.estimatedDurationMs)}`
          }
          imageUrl={mix.coverUrl}
          onPlay={() => mix.tracks[0] && void playTrack(mix.tracks[0], mix.tracks)}
        />
      ))}
    </Carousel>
  );
}

function formatMixDuration(ms?: number): string {
  if (!ms) return '';
  const minutes = Math.round(ms / 60_000);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return `${hours} h ${String(minutes % 60).padStart(2, '0')}`;
}

/** Raccourci compact d'une ligne : pochette, titre, lecture au survol. */
function Shortcut({ track, queue }: { track: Track; queue: Track[] }) {
  const playTrack = usePlayer((s) => s.playTrack);
  const currentTrack = usePlayer((s) => s.currentTrack);
  const isPlaying = usePlayer((s) => s.isPlaying);
  const toggle = usePlayer((s) => s.toggle);

  const active = currentTrack?.id === track.id;

  const coverUrl = track.coverUrl ?? track.album?.coverUrl;

  return (
    <button
      type="button"
      onClick={() => (active ? void toggle() : void playTrack(track, queue))}
      aria-label={`${active && isPlaying ? 'Pause' : 'Lire'} ${track.title}`}
      className="group relative flex h-[60px] items-center gap-3 overflow-hidden rounded-card border border-white/10 bg-card pr-2.5 text-left transition hover:border-primary/40"
      style={
        coverUrl
          ? { backgroundImage: `url(${coverUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }
          : undefined
      }
    >
      <span className="absolute inset-0 bg-gradient-to-r from-[#070708]/95 via-[#070708]/60 to-[#070708]/25 transition group-hover:to-[#070708]/45" />
      <span className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-white/15 bg-white/[0.08] shadow-[0_6px_14px_rgba(0,0,0,0.4)]">
        <Cover seed={track.id} title={track.title} imageUrl={coverUrl} className="h-full w-full text-xs" />
      </span>
      <span className="relative min-w-0 flex-1">
        <span className="block truncate text-xs font-semibold text-white sm:text-[13px]">
          {track.title}
        </span>
        <span className="mt-0.5 block truncate text-[10px] text-white/60 sm:text-[11px]">
          {track.artist.name}
        </span>
      </span>
      <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/20 bg-black/40 text-white transition group-hover:border-primary group-hover:bg-primary group-hover:text-primary-contrast">
        {active && isPlaying ? (
          <Pause size={12} fill="currentColor" />
        ) : (
          <Play size={12} fill="currentColor" className="ml-0.5" />
        )}
      </span>
    </button>
  );
}

interface HomeProps {
  onOpenAlbum?: (id: string) => void;
  onOpenArtist?: (id: string) => void;
}

/** Rotation du carrousel « À la une » (ms). */
const HERO_INTERVAL_MS = 7000;

/** Copie mélangée (Fisher-Yates) : l'ordre change à chaque visite. */
function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function Home({ onOpenAlbum, onOpenArtist }: HomeProps = {}) {
  const { data, loading, error, retry } = useHomeFeed();
  const user = useAuthStore((s) => s.user);
  const history = useHistory(user ? 0 : -1);
  const greeting = data?.greeting ?? '';
  const playTrack = usePlayer((s) => s.playTrack);

  // File d'attente et diapositives du carrousel : catalogue dédoublonné, ordre
  // aléatoire. Le bouton lance le mix depuis le titre affiché.
  const heroQueue = useMemo(() => {
    const seen = new Set<string>();
    return (data?.shelves ?? [])
      .flatMap((shelf) => shelf.items)
      .filter(isTrack)
      .filter((track) => {
        if (seen.has(track.id)) return false;
        seen.add(track.id);
        return true;
      });
  }, [data]);
  const slides = useMemo(() => shuffle(heroQueue), [heroQueue]);
  const [index, setIndex] = useState(0);
  const [manualPaused, setManualPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const paused = manualPaused || hovered;

  useEffect(() => {
    if (paused || slides.length < 2) return;
    const timer = window.setTimeout(
      () => setIndex((current) => (current + 1) % slides.length),
      HERO_INTERVAL_MS,
    );
    return () => window.clearTimeout(timer);
  }, [paused, slides.length, index]);

  const goTo = (next: number) => {
    if (slides.length > 0) setIndex((next + slides.length) % slides.length);
  };

  if (loading) {
    return (
      <div className="px-4 pb-10 md:px-6">
        <div className="mt-2 h-8 w-48 animate-pulse rounded-md bg-white/10 md:h-9" />
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex items-center gap-2 rounded-card bg-white/5 pr-2 sm:gap-3 sm:pr-3">
              <div className="h-10 w-10 animate-pulse rounded-l-card bg-white/10 sm:h-12 sm:w-12" />
              <div className="h-4 flex-1 animate-pulse rounded bg-white/10" />
            </div>
          ))}
        </div>
        <div className="mt-8 h-40 animate-pulse rounded-panel bg-white/5 md:h-48" />
        <div className="mt-8 space-y-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i}>
              <div className="mb-3 h-6 w-40 animate-pulse rounded bg-white/10" />
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                {Array.from({ length: 6 }).map((_, j) => (
                  <SkeletonCard key={j} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6">
        <ErrorState title="Accueil indisponible" error={error} onRetry={retry} />
      </div>
    );
  }

  const localShelf = data.shelves.find((shelf) => shelf.id === 'kolwezi');
  const localIds = new Set((localShelf?.items ?? []).filter(isTrack).map((track) => track.id));
  const activeIndex = slides.length > 0 ? index % slides.length : 0;
  const hero = slides[activeIndex];
  // Au plus 5 points, fenêtre centrée sur le slide actif : la barre ne
  // s'allonge plus avec le catalogue.
  const dotStart = Math.max(0, Math.min(activeIndex - 2, slides.length - 5));
  const visibleDots = slides
    .slice(dotStart, dotStart + 5)
    .map((slide, offset) => ({ slide, slideIndex: dotStart + offset }));

  // Raccourcis : les six premiers titres du catalogue publié.
  const catalog = data.shelves.find((shelf) => shelf.id === 'nouveautes')?.items ?? [];
  const catalogTracks = catalog.filter(isTrack);
  const historyCounts = new Map<string, number>();
  for (const entry of history.data ?? []) {
    const key = entry.track?.id ?? entry.title;
    if (!key) continue;
    historyCounts.set(key, (historyCounts.get(key) ?? 0) + 1);
  }
  const shortcuts = [...catalogTracks]
    .sort((a, b) => (historyCounts.get(b.id) ?? 0) - (historyCounts.get(a.id) ?? 0))
    .slice(0, 6);
  const otherShelves = data.shelves;

  return (
    <div className="px-4 pb-10 md:px-6">
      <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-white md:text-3xl">
        {greeting}
        {greeting && user?.name ? `, ${user.name.split(' ')[0]}` : ''}
      </h2>

      <StoriesBar />

      {shortcuts.length > 0 && (
        <section className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3">
          {shortcuts.map((track) => (
            <Shortcut key={track.id} track={track} queue={catalog.filter(isTrack)} />
          ))}
        </section>
      )}

      {/* À la une : affiche plein cadre, l'interface s'efface devant le titre. */}
      <section
        className="relative mt-8 h-[280px] overflow-hidden rounded-panel border border-white/10 bg-card md:h-[320px]"
        role="region"
        aria-roledescription="carrousel"
        aria-label="Mix à la une"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocusCapture={() => setHovered(true)}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setHovered(false);
        }}
      >
        {hero?.album?.coverUrl || hero?.coverUrl ? (
          <img
            key={`img-${hero?.id ?? 'mixify'}`}
            src={hero.album?.coverUrl ?? hero.coverUrl}
            alt=""
            className="absolute inset-0 h-full w-full animate-hero-fade object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-primary/35 via-card to-panel" />
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070708]/95 via-[#070708]/35 to-transparent" />

        <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-3">
          <span className="rounded-full border border-white/15 bg-black/45 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-primary backdrop-blur">
            {hero && localIds.has(hero.id) ? 'Scène de Kolwezi' : 'À la une'}
          </span>
          {slides.length > 1 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => goTo(activeIndex - 1)}
                aria-label="Mix précédent"
                className="rounded-full border border-white/20 bg-black/45 p-2 text-white transition hover:border-primary/60"
              >
                <ChevronLeft size={15} />
              </button>
              <button
                type="button"
                onClick={() => setManualPaused((value) => !value)}
                aria-label={manualPaused ? 'Reprendre le carrousel' : 'Mettre le carrousel en pause'}
                className="rounded-full border border-white/20 bg-black/45 p-2 text-white transition hover:border-primary/60"
              >
                {manualPaused ? <Play size={15} fill="currentColor" /> : <Pause size={15} />}
              </button>
              <button
                type="button"
                onClick={() => goTo(activeIndex + 1)}
                aria-label="Mix suivant"
                className="rounded-full border border-white/20 bg-black/45 p-2 text-white transition hover:border-primary/60"
              >
                <ChevronRight size={15} />
              </button>
            </div>
          )}
        </div>

        <div key={`text-${hero?.id ?? 'mixify'}`} className="absolute inset-x-5 bottom-4 animate-hero-in">
          <p className="truncate text-xs font-medium text-white/75">
            {hero
              ? `${hero.artist.name}${hero.album?.title ? ` · ${hero.album.title}` : ''}`
              : 'Les artistes de Kolwezi et du Congo, réunis sur Mixify.'}
          </p>
          <h2 className="mt-1 line-clamp-2 break-words text-3xl font-extrabold tracking-tight text-white md:text-4xl">
            {hero?.title ?? 'Ton mix du jour est prêt'}
          </h2>
          <p className="mt-1 max-w-md text-xs text-white/60">
            Enchaînement automatique, tempo aligné, transitions sans couture.
          </p>
          <div className="mt-4 flex items-center gap-4">
            <button
              type="button"
              onClick={() => hero && void playTrack(hero, heroQueue)}
              disabled={!hero}
              className="flex flex-none items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-bold text-primary-contrast transition enabled:hover:scale-[1.02] disabled:opacity-40"
            >
              <Play size={16} fill="currentColor" /> Écouter le mix
            </button>
            {slides.length > 1 && (
              <div className="flex min-w-0 flex-1 flex-wrap items-center">
                {visibleDots.map(({ slide, slideIndex }) => (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => goTo(slideIndex)}
                    aria-label={`Afficher ${slide.title}`}
                    aria-current={slideIndex === activeIndex ? 'true' : undefined}
                    className="group flex h-6 w-5 items-center justify-center"
                  >
                    <span
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        slideIndex === activeIndex
                          ? 'w-5 bg-primary'
                          : 'w-1.5 bg-white/40 group-hover:bg-white/70'
                      }`}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="mt-8">
        <MixesRow />
        {otherShelves.map((shelf) =>
          shelf.id === 'sort-bientot' ? (
            <UpcomingRow key={shelf.id} shelf={shelf} />
          ) : (
            <ShelfRow key={shelf.id} shelf={shelf} onOpenAlbum={onOpenAlbum} onOpenArtist={onOpenArtist} />
          ),
        )}
      </div>
    </div>
  );
}
