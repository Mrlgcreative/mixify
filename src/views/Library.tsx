import { useMemo, useState, type ReactNode } from 'react';
import { ArrowDownToLine, Blend, Heart, Library, Plus } from 'lucide-react';

import { CardsSkeleton } from '../components/common/Detail';
import { ErrorState } from '../components/common/ErrorState';
import { MediaCard } from '../components/common/MediaCard';
import { NewPlaylistModal } from '../components/common/NewPlaylist';
import { TrackList } from '../components/common/TrackList';
import { Button, Chips, EmptyState, Page, PageTitle, SearchField } from '../components/ui/ui';
import { useLibrary } from '../hooks/useMusicApi';
import { t } from '../i18n';
import { useDownloads } from '../store/downloadStore';
import { useFollows } from '../store/followsStore';
import { useRouter } from '../store/routerStore';
import { countTracks } from '../utils/format';
import { albumsOf } from '../utils/track';

type Filter = 'all' | 'playlists' | 'artists' | 'albums' | 'offline';

const FILTERS: Array<{ value: Filter; label: string }> = [
  { value: 'all', label: 'Tout' },
  { value: 'playlists', label: 'Playlists' },
  { value: 'artists', label: 'Artistes' },
  { value: 'albums', label: 'Albums' },
  { value: 'offline', label: 'Hors ligne' },
];

const EMPTY: Record<Filter, string> = {
  all: 'Aime un titre, suis un artiste ou crée une playlist : tout se range ici.',
  playlists: 'Crée une playlist pour regrouper tes morceaux.',
  artists: 'Suis un artiste depuis sa page pour le retrouver ici.',
  albums: 'Les albums de tes titres likés s’affichent ici.',
  offline: 'Télécharge un titre avec son bouton « … » pour l’écouter sans connexion.',
};

/** Bibliothèque : favoris, playlists, artistes suivis, albums et téléchargements. */
export function LibraryView() {
  const { data, loading, error, retry } = useLibrary();
  const following = useFollows((s) => s.following);
  const downloads = useDownloads((s) => s.tracks);
  const go = useRouter((s) => s.go);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const albums = useMemo(() => albumsOf(data?.liked ?? []), [data]);

  const needle = query.trim().toLowerCase();
  const matches = (name: string) => !needle || name.toLowerCase().includes(needle);
  const shows = (name: Filter) => filter === 'all' || filter === name;

  const cards: ReactNode[] = [];
  if (data && shows('playlists')) {
    if (matches(t('Titres likés'))) {
      cards.push(
        <div key="liked" className="group relative">
          <span className="flex aspect-square w-full items-center justify-center rounded-card bg-primary text-primary-contrast transition group-hover:brightness-105">
            <Heart className="h-[42%] w-[42%]" fill="currentColor" />
          </span>
          <p className="mt-2.5 truncate text-[15px] font-bold">{t('Titres likés')}</p>
          <p className="text-sm text-muted">{countTracks(data.liked.length)}</p>
          <button
            type="button"
            onClick={() => go('liked')}
            aria-label={t('Titres likés')}
            className="absolute inset-0 rounded-card"
          />
        </div>,
      );
    }
    for (const playlist of data.playlists.filter((item) => matches(item.title))) {
      cards.push(
        <MediaCard
          key={playlist.id}
          title={playlist.title}
          subtitle={playlist.description ?? t('Playlist')}
          imageUrl={playlist.coverUrl}
          onSelect={() => go('playlist', { id: playlist.id })}
          className="w-full"
        />,
      );
    }
  }
  if (shows('artists')) {
    for (const artist of following.filter((item) => matches(item.name))) {
      cards.push(
        <MediaCard
          key={artist.id}
          title={artist.name}
          subtitle={t('Artiste')}
          shape="circle"
          imageUrl={artist.imageUrl}
          verified={artist.verified}
          onSelect={() => go('artist-page', { id: artist.id })}
          className="w-full"
        />,
      );
    }
  }
  if (shows('albums')) {
    for (const album of albums.filter((item) => matches(item.title))) {
      cards.push(
        <MediaCard
          key={album.id}
          title={album.title}
          subtitle={`${t('Album')} · ${album.artist?.name ?? ''}`}
          imageUrl={album.coverUrl}
          onSelect={() => go('album', { id: album.id })}
          className="w-full"
        />,
      );
    }
  }
  const offline = downloads.filter((track) => matches(track.title) || matches(track.artist.name));

  return (
    <Page>
      <PageTitle
        action={
          <span className="flex gap-2">
            <Button kind="soft" icon={Blend} onClick={() => go('mix')} className="md:hidden">
              {t('Mix')}
            </Button>
            <Button icon={Plus} onClick={() => setCreating(true)}>
              {t('Nouvelle playlist')}
            </Button>
          </span>
        }
      >
        {t('Bibliothèque')}
      </PageTitle>
      <div className="mt-5 flex flex-col gap-3 c-2xl:flex-row c-2xl:items-center">
        <Chips
          label={t('Filtrer la bibliothèque')}
          options={FILTERS}
          value={filter}
          onChange={setFilter}
          className="min-w-0 flex-1"
        />
        <SearchField
          value={query}
          onChange={setQuery}
          placeholder={t('Chercher ici')}
          className="c-2xl:w-[200px]"
        />
      </div>

      {filter === 'offline' ? (
        offline.length > 0 ? (
          <TrackList tracks={offline} columns={['album']} className="-mx-2 mt-5 md:-mx-3" />
        ) : (
          <EmptyState icon={ArrowDownToLine} title={t('Rien hors ligne')}>
            {t(EMPTY.offline)}
          </EmptyState>
        )
      ) : loading && !data ? (
        <div className="mt-6">
          <CardsSkeleton />
        </div>
      ) : error && !data ? (
        <ErrorState title={t('Bibliothèque indisponible')} error={error} onRetry={retry} />
      ) : cards.length > 0 ? (
        <div className="mt-6 grid grid-cols-2 gap-x-[18px] gap-y-[22px] c-md:grid-cols-3 c-2xl:grid-cols-4">
          {cards}
        </div>
      ) : (
        <EmptyState icon={Library} title={needle ? t('Aucun résultat') : t('Rien ici pour le moment')}>
          {needle ? t('Essaie un autre mot-clé.') : t(EMPTY[filter])}
        </EmptyState>
      )}
      {creating && <NewPlaylistModal onClose={() => setCreating(false)} />}
    </Page>
  );
}
