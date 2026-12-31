import { useEffect, useMemo, useState } from 'react';
import { ArrowUpLeft, Search, SearchX, X } from 'lucide-react';

import { Cover } from '../components/common/Cover';
import { TracksSkeleton, usePlayList } from '../components/common/Detail';
import { ErrorState } from '../components/common/ErrorState';
import { MediaCard } from '../components/common/MediaCard';
import { TrackList } from '../components/common/TrackList';
import { Chips, EmptyState, Page, PageTitle, PlayButton, SearchField, SectionTitle } from '../components/ui/ui';
import { useSearch, useTracks } from '../hooks/useMusicApi';
import { t } from '../i18n';
import { useRouter } from '../store/routerStore';
import type { SearchResults, Track } from '../types/music';
import { fold, typedLength } from '../utils/searchCatalogue';
import { coverOf } from '../utils/track';
import { trackLabel } from '../utils/trackLabel';

type Kind = 'all' | 'tracks' | 'artists' | 'albums' | 'playlists';

const KINDS: Array<{ value: Kind; label: string }> = [
  { value: 'all', label: 'Tout' },
  { value: 'tracks', label: 'Titres' },
  { value: 'artists', label: 'Artistes' },
  { value: 'albums', label: 'Albums' },
  { value: 'playlists', label: 'Playlists' },
];

const GENRES = [
  { name: 'Rumba', color: '#B4472A' },
  { name: 'Ndombolo', color: '#1B4C80' },
  { name: 'Gospel', color: '#53308A' },
  { name: 'Afrobeat', color: '#17614A' },
  { name: 'Rap', color: '#A32A51' },
  { name: 'Amapiano', color: '#0F5C6A' },
  { name: 'R&B', color: '#7A5A12' },
  { name: 'Folklore', color: '#6B2D1F' },
];

const RECENT_KEY = 'mixify.recherches';

function readRecent(): string[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]');
    return Array.isArray(list) ? list.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

function saveRecent(list: string[]) {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  } catch {
    /* stockage indisponible : l'historique ne survit pas */
  }
}

interface SearchViewProps {
  query: string;
  /** Recherche validée : page complète des résultats. */
  opened: boolean;
  onType: (query: string) => void;
  onOpen: (query: string) => void;
}

export function SearchView({ query, opened, onType, onOpen }: SearchViewProps) {
  return (
    <Page>
      {/* La barre du haut n'existe pas sur téléphone. */}
      <form
        role="search"
        className="mb-6 md:hidden"
        onSubmit={(event) => {
          event.preventDefault();
          onOpen(query);
          // Range le clavier du téléphone.
          (document.activeElement as HTMLElement | null)?.blur();
        }}
      >
        <SearchField tall value={query} onChange={onType} placeholder={t('Une chanson, un artiste…')} />
      </form>
      {!query.trim() ? (
        <Explore onSearch={onOpen} />
      ) : opened ? (
        <Results query={query} />
      ) : (
        <Suggestions query={query} onType={onType} onOpen={onOpen} />
      )}
    </Page>
  );
}

/** Pendant la frappe : les mots proposés, puis les résultats dans une seule liste. */
function Suggestions({ query, onType, onOpen }: Omit<SearchViewProps, 'opened'>) {
  const { data, words, error, retry } = useSearch(query);
  const go = useRouter((s) => s.go);

  if (error) return <ErrorState title={t('Recherche indisponible')} error={error} onRetry={retry} />;
  if (!data) return <TracksSkeleton rows={8} />;

  const links = [
    ...data.artists.slice(0, 2).map((artist) => ({
      id: artist.id,
      title: artist.name,
      detail: t('Artiste'),
      imageUrl: artist.imageUrl,
      round: true,
      select: () => go('artist-page', { id: artist.id }),
    })),
    ...data.albums.filter(({ title }) => fold(title).includes(fold(query))).slice(0, 2).map((album) => ({
      id: album.id,
      title: album.title,
      detail: [t('Album'), album.artist?.name].filter(Boolean).join(' · '),
      imageUrl: album.coverUrl,
      round: false,
      select: () => go('album', { id: album.id }),
    })),
    ...data.playlists.slice(0, 2).map((playlist) => ({
      id: playlist.id,
      title: playlist.title,
      detail: t('Playlist'),
      imageUrl: playlist.coverUrl,
      round: false,
      select: () => go('playlist', { id: playlist.id }),
    })),
  ];
  if (data.tracks.length + links.length === 0) return <NoResult query={query} />;

  return (
    <div className="-mx-2 md:-mx-3">
      <ul aria-label={t('Suggestions')}>
        {words.map((word) => {
          const typed = typedLength(word, query);
          return (
            <li key={word} className="relative flex h-[46px] items-center gap-3.5 rounded-card px-2 text-muted hover:bg-elevated/60 md:px-3">
              <button type="button" onClick={() => onOpen(word)} aria-label={word} className="absolute inset-0 rounded-card" />
              <span className="pointer-events-none flex w-[42px] shrink-0 justify-center">
                <Search size={18} aria-hidden="true" />
              </span>
              <span className="pointer-events-none min-w-0 flex-1 truncate text-[15.5px]">
                {word.slice(0, typed)}
                <b className="font-bold text-text">{word.slice(typed)}</b>
              </span>
              <button
                type="button"
                aria-label={t('Compléter avec « {word} »', { word })}
                // Garde le curseur dans le champ.
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => onType(`${word} `)}
                className="relative -mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:text-text"
              >
                <ArrowUpLeft size={18} />
              </button>
            </li>
          );
        })}
      </ul>
      <TrackList
        tracks={data.tracks.slice(0, 6)}
        context={data.tracks}
        detail={(track) => `${t('Titre')} · ${trackLabel(track).artist}`}
        className="mt-2"
      />
      <ul>
        {links.map((link) => (
          <li key={link.id}>
            <button
              type="button"
              onClick={link.select}
              className="flex h-[58px] w-full items-center gap-3.5 rounded-card px-2 text-left hover:bg-elevated/60 md:px-3"
            >
              <Cover
                imageUrl={link.imageUrl}
                rounded={link.round ? 'full' : 'card'}
                fallback={link.round ? 'profile' : 'logo'}
                className={`h-[42px] w-[42px] ${link.round ? '' : '!rounded-[5px]'}`}
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-bold">{link.title}</span>
                <span className="block truncate text-sm text-muted">{link.detail}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => onOpen(query)}
        className="mt-3 rounded-full px-2 py-2.5 text-[15px] font-bold text-muted hover:text-text md:px-3"
      >
        {t('Voir tous les résultats')}
      </button>
    </div>
  );
}

function NoResult({ query }: { query: string }) {
  return (
    <EmptyState icon={SearchX} title={t('Aucun résultat')}>
      {t('Aucun résultat pour « {query} ». Essaie un autre mot-clé.', { query })}
    </EmptyState>
  );
}

function Explore({ onSearch }: { onSearch: (query: string) => void }) {
  const [recent, setRecent] = useState(readRecent);
  const { data: catalogue } = useTracks();
  const covers = useMemo(() => {
    const used = new Set<string>();
    return GENRES.map(({ name }) => {
      const cover = (catalogue ?? [])
        .filter((track) => track.genre?.toLowerCase().includes(name.toLowerCase().slice(0, 4)))
        .map(coverOf)
        .find((url) => url && !used.has(url));
      if (cover) used.add(cover);
      return cover;
    });
  }, [catalogue]);
  const forget = (value: string) => {
    const next = recent.filter((item) => item !== value);
    setRecent(next);
    saveRecent(next);
  };

  return (
    <>
      <PageTitle>{t('Rechercher')}</PageTitle>
      {recent.length > 0 && (
        <section className="mt-5">
          <SectionTitle>{t('Tes dernières recherches')}</SectionTitle>
          <ul className="mt-3 flex flex-wrap gap-2.5">
            {recent.map((item) => (
              <li key={item} className="flex h-9 items-center rounded-full bg-elevated text-sm font-bold">
                <button type="button" onClick={() => onSearch(item)} className="h-full rounded-l-full pl-4 pr-1.5">
                  {item}
                </button>
                <button
                  type="button"
                  onClick={() => forget(item)}
                  aria-label={t('Oublier « {query} »', { query: item })}
                  className="flex h-full items-center rounded-r-full pl-1 pr-3 text-muted hover:text-text"
                >
                  <X size={14} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="mt-8">
        <SectionTitle>{t('Genres d’ici')}</SectionTitle>
        <div className="mt-3.5 grid grid-cols-2 gap-3 c-lg:grid-cols-4 md:gap-3.5">
          {GENRES.map(({ name, color }, index) => (
            <button
              key={name}
              type="button"
              onClick={() => onSearch(name)}
              style={{ background: color }}
              className="group relative h-[112px] overflow-hidden rounded-panel text-left text-[#f5f1e8] c-lg:h-[236px]"
            >
              <span className="absolute left-4 top-3.5 text-xl font-black c-lg:text-[23px]">
                {name}
              </span>
              {covers[index] && (
                <Cover
                  imageUrl={covers[index]}
                  className="absolute -bottom-3 -right-4 h-[76px] w-[76px] rotate-[14deg] transition-transform duration-200 group-hover:rotate-[8deg] c-lg:-bottom-[18px] c-lg:-right-[22px] c-lg:h-[134px] c-lg:w-[134px]"
                />
              )}
            </button>
          ))}
        </div>
      </section>
    </>
  );
}

/** L'artiste dont le nom correspond, sinon le premier titre. */
function BestResult({ query, results }: { query: string; results: SearchResults }) {
  const go = useRouter((s) => s.go);
  const needle = fold(query);
  const artist =
    results.artists.find(({ name }) => fold(name).startsWith(needle)) ??
    (results.tracks.length === 0 ? results.artists[0] : undefined);
  const track: Track | undefined = results.tracks[0];
  const tracks = artist ? results.tracks.filter((item) => item.artist.id === artist.id) : results.tracks;
  const { playing, toggle } = usePlayList(tracks);
  if (!artist && !track) return null;
  const title = artist?.name ?? trackLabel(track).title;
  const open = artist ? () => go('artist-page', { id: artist.id }) : toggle;
  return (
    <section>
      <SectionTitle>{t('Meilleur résultat')}</SectionTitle>
      <div className="relative mt-3.5 h-[232px] rounded-panel bg-elevated p-5 transition hover:bg-line">
        <Cover
          imageUrl={artist ? artist.imageUrl : coverOf(track)}
          rounded={artist ? 'full' : 'card'}
          fallback={artist ? 'profile' : 'logo'}
          className="h-[104px] w-[104px]"
        />
        <p className="mt-4 truncate text-[32px] font-black leading-tight">{title}</p>
        <p className="mt-1 truncate pr-16 text-[15px] text-muted">
          {artist ? t('Artiste') : `${t('Titre')} · ${trackLabel(track).artist}`}
        </p>
        <button type="button" onClick={open} aria-label={title} className="absolute inset-0 rounded-panel" />
        {tracks.length > 0 && (
          <PlayButton playing={playing} size={52} onClick={toggle} className="absolute bottom-[18px] right-[18px]" />
        )}
      </div>
    </section>
  );
}

const GRID = 'mt-3.5 grid grid-cols-2 gap-x-4 gap-y-6 c-md:grid-cols-4 c-2xl:grid-cols-5';

function Results({ query }: { query: string }) {
  const { data, loading, error, retry } = useSearch(query);
  const go = useRouter((s) => s.go);
  const [chosen, setKind] = useState<Kind>('all');
  // La lettre suivante peut vider la rubrique choisie.
  const kind = chosen !== 'all' && data?.[chosen].length ? chosen : 'all';

  const total = data
    ? data.tracks.length + data.albums.length + data.artists.length + data.playlists.length
    : 0;

  // Retient une recherche qui a donné quelque chose, une fois la frappe finie.
  useEffect(() => {
    const clean = query.trim();
    if (loading || total === 0 || clean.length < 3) return;
    const timer = setTimeout(() => {
      const others = readRecent().filter((item) => {
        const known = item.toLowerCase();
        return known !== clean.toLowerCase() && !clean.toLowerCase().startsWith(known);
      });
      saveRecent([clean, ...others].slice(0, 8));
    }, 1200);
    return () => clearTimeout(timer);
  }, [query, loading, total]);

  if (error) return <ErrorState title={t('Recherche indisponible')} error={error} onRetry={retry} />;
  if (loading || !data) return <TracksSkeleton rows={8} />;
  if (total === 0) return <NoResult query={query} />;

  const all = kind === 'all';
  const shows = (name: Kind, count: number) => count > 0 && (all || kind === name);
  const artists = all ? data.artists.slice(0, 5) : data.artists;
  const albums = all ? data.albums.slice(0, 5) : data.albums;

  return (
    <>
      <Chips
        label={t('Type de résultat')}
        value={kind}
        onChange={setKind}
        options={KINDS.filter(({ value }) => value === 'all' || data[value].length > 0)}
      />
      {all ? (
        <div className="mt-6 grid gap-x-6 gap-y-8 c-lg:grid-cols-[300px_minmax(0,1fr)]">
          <BestResult query={query} results={data} />
          {data.tracks.length > 0 && (
            <section>
              <SectionTitle>{t('Titres')}</SectionTitle>
              <TrackList tracks={data.tracks.slice(0, 4)} context={data.tracks} className="-mx-2 mt-3 md:-mx-3" />
            </section>
          )}
        </div>
      ) : (
        shows('tracks', data.tracks.length) && (
          <TrackList tracks={data.tracks} columns={['album']} className="-mx-2 mt-5 md:-mx-3" />
        )
      )}
      {shows('artists', data.artists.length) && (
        <section className="mt-8">
          <SectionTitle>{t('Artistes')}</SectionTitle>
          <div className={GRID}>
            {artists.map((artist) => (
              <MediaCard
                key={artist.id}
                title={artist.name}
                subtitle={t('Artiste')}
                shape="circle"
                imageUrl={artist.imageUrl}
                verified={artist.verified}
                onSelect={() => go('artist-page', { id: artist.id })}
                className="w-full"
              />
            ))}
          </div>
        </section>
      )}
      {shows('albums', data.albums.length) && (
        <section className="mt-8">
          <SectionTitle>{t('Albums')}</SectionTitle>
          <div className={GRID}>
            {albums.map((album) => (
              <MediaCard
                key={album.id}
                title={album.title}
                subtitle={album.artist?.name}
                imageUrl={album.coverUrl}
                onSelect={() => go('album', { id: album.id })}
                className="w-full"
              />
            ))}
          </div>
        </section>
      )}
      {shows('playlists', data.playlists.length) && (
        <section className="mt-8">
          <SectionTitle>{t('Playlists')}</SectionTitle>
          <div className={GRID}>
            {data.playlists.map((playlist) => (
              <MediaCard
                key={playlist.id}
                title={playlist.title}
                subtitle={playlist.description}
                imageUrl={playlist.coverUrl}
                onSelect={() => go('playlist', { id: playlist.id })}
                className="w-full"
              />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
