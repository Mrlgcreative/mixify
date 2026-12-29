import { useMemo, useState } from 'react';

import { NotificationBell } from '../components/Notifications/NotificationBell';
import { AccountMenu } from '../components/Shell/TopBar';
import { StoriesBar } from '../components/Stories/StoriesBar';
import { Carousel, Section } from '../components/common/Carousel';
import { Cover } from '../components/common/Cover';
import { CardsSkeleton, usePlayList } from '../components/common/Detail';
import { ErrorState } from '../components/common/ErrorState';
import { MediaCard } from '../components/common/MediaCard';
import { RadioCard } from '../components/common/Radio';
import { TrackList } from '../components/common/TrackList';
import { Chips, PlayButton } from '../components/ui/ui';
import { useChart, useHistory, useHomeFeed, useMixes } from '../hooks/useMusicApi';
import { intlLocale, t } from '../i18n';
import { openMix } from '../store/mixStore';
import { usePlayer } from '../store/playerStore';
import { useRouter } from '../store/routerStore';
import type { Mix, Shelf, Track } from '../types/music';
import { countTracks } from '../utils/format';
import { isAlbum, isArtist, isPlaylist, isTrack } from '../utils/guards';
import { radioStations } from '../utils/radio';
import { coverOf, uniqueTracks } from '../utils/track';
import { trackLabel } from '../utils/trackLabel';

type Filter = 'all' | 'music' | 'radio';

const FILTERS: Array<{ value: Filter; label: string }> = [
  { value: 'all', label: 'Tout' },
  { value: 'music', label: 'Musique' },
  { value: 'radio', label: 'Radio' },
];

/** Rayons affichés ailleurs sur la page, sous une autre forme. */
const PLACED = ['nouveautes', 'sort-bientot', 'artistes', 'tempo', 'ambiances', 'playlists'];

/** Filtres, et compte sur téléphone (l'ordinateur a sa barre du haut). */
function HomeBar({ filter, onFilter }: { filter: Filter; onFilter: (value: Filter) => void }) {
  return (
    <div className="relative z-20 flex items-center gap-2.5 px-4 pt-3 md:px-[26px] md:pt-5">
      <span className="md:hidden">
        <AccountMenu size={36} />
      </span>
      <Chips
        label={t('Filtres')}
        options={FILTERS}
        value={filter}
        onChange={onFilter}
        gold
        className="min-w-0 flex-1"
      />
      <span className="md:hidden">
        <NotificationBell />
      </span>
    </div>
  );
}

/** Mix du jour, posé sur la pochette de son premier titre. */
function Hero({ mix }: { mix: Mix | null }) {
  const { playing, toggle } = usePlayList(mix?.tracks ?? []);
  if (!mix) return null;
  const singers = [...new Set(mix.tracks.map((track) => trackLabel(track).artist))];
  return (
    <div className="absolute inset-x-4 bottom-5 z-10 flex items-end gap-4 md:inset-x-7 md:bottom-4">
      <div className="min-w-0 flex-1">
        <p className="font-medium">{t('Ton mix du jour')}</p>
        <button
          type="button"
          onClick={() => openMix(mix)}
          className="mt-0.5 block max-w-full text-left"
        >
          <h1 className="line-clamp-2 pb-1 text-[40px] font-black leading-[1.02] hover:underline c-lg:text-[clamp(44px,7cqi,58px)]">
            {mix.title}
          </h1>
        </button>
        <p className="mt-1 truncate font-medium text-subtle">{singers.slice(0, 3).join(', ')}</p>
      </div>
      <PlayButton playing={playing} size={64} onClick={toggle} />
    </div>
  );
}

function TrackCards({ title, tracks, onAll }: { title: string; tracks: Track[]; onAll?: () => void }) {
  const currentId = usePlayer((s) => s.currentTrack?.id);
  const isPlaying = usePlayer((s) => s.isPlaying);
  const { playTrack, toggle } = usePlayer.getState();
  if (tracks.length === 0) return null;
  return (
    <Carousel title={title} action={onAll && t('Tout voir')} onAction={onAll}>
      {tracks.slice(0, 20).map((track) => {
        const label = trackLabel(track);
        const current = currentId === track.id;
        return (
          <MediaCard
            key={track.id}
            title={label.title}
            subtitle={label.artist}
            imageUrl={coverOf(track)}
            current={current}
            playing={current && isPlaying}
            onPlay={() => void (current ? toggle() : playTrack(track, tracks))}
          />
        );
      })}
    </Carousel>
  );
}

/** Rayon du catalogue : titres, albums, artistes ou playlists mêlés. */
function ShelfRow({ shelf }: { shelf: Shelf }) {
  const go = useRouter((s) => s.go);
  const currentId = usePlayer((s) => s.currentTrack?.id);
  const isPlaying = usePlayer((s) => s.isPlaying);
  const { playTrack, toggle } = usePlayer.getState();
  const tracks = shelf.items.filter(isTrack);
  const openAll =
    tracks.length > 1
      ? () => openMix({ id: `rayon-${shelf.id}`, title: shelf.title, subtitle: shelf.subtitle, tracks })
      : undefined;
  return (
    <Carousel title={shelf.title} action={openAll && t('Tout voir')} onAction={openAll}>
      {shelf.items.slice(0, 24).map((item) => {
        if (isTrack(item)) {
          const label = trackLabel(item);
          const current = currentId === item.id;
          return (
            <MediaCard
              key={item.id}
              title={label.title}
              subtitle={label.artist}
              imageUrl={coverOf(item)}
              current={current}
              playing={current && isPlaying}
              onPlay={() => void (current ? toggle() : playTrack(item, tracks))}
            />
          );
        }
        if (isPlaylist(item)) {
          return (
            <MediaCard
              key={item.id}
              title={item.title}
              subtitle={item.description ?? countTracks(item.tracks.length)}
              imageUrl={item.coverUrl ?? coverOf(item.tracks[0])}
              onSelect={() => openMix({ id: item.id, title: item.title, tracks: item.tracks })}
              onPlay={() => void playTrack(item.tracks[0], item.tracks)}
            />
          );
        }
        if (isAlbum(item)) {
          return (
            <MediaCard
              key={item.id}
              title={item.title}
              imageUrl={item.coverUrl}
              onSelect={() => go('album', { id: item.id })}
            />
          );
        }
        return isArtist(item) ? (
          <MediaCard
            key={item.id}
            title={item.name}
            subtitle={t('Artiste')}
            shape="circle"
            imageUrl={item.imageUrl}
            verified={item.verified}
            onSelect={() => go('artist-page', { id: item.id })}
          />
        ) : null;
      })}
    </Carousel>
  );
}

/** Sorties annoncées, un album comptant pour une seule. */
function Upcoming({ shelf }: { shelf?: Shelf }) {
  const releases = new Map<string, { title: string; artist: string; cover?: string; at?: string }>();
  for (const track of (shelf?.items ?? []).filter(isTrack)) {
    const id = track.album?.id ?? track.id;
    if (releases.has(id)) continue;
    const label = trackLabel(track);
    releases.set(id, {
      title: track.album?.title ?? label.title,
      artist: label.artist,
      cover: coverOf(track),
      at: track.releaseAt,
    });
  }
  if (releases.size === 0) return null;
  const dateOf = (iso?: string) => {
    const date = new Date(iso ?? '');
    if (Number.isNaN(date.getTime())) return t('Date à confirmer');
    return t('Sortie le {date}', {
      date: date.toLocaleDateString(intlLocale(), { day: 'numeric', month: 'long' }),
    });
  };
  return (
    <Section title={t('Sort bientôt')}>
      <ul className="grid gap-3 c-md:grid-cols-2">
        {[...releases].map(([id, item]) => (
          <li key={id} className="flex items-center gap-4 rounded-panel bg-elevated p-3">
            <Cover imageUrl={item.cover} className="h-[76px] w-[76px]" />
            <div className="min-w-0">
              <p className="truncate text-[17px] font-black">{item.title}</p>
              <p className="truncate text-sm text-muted">{item.artist}</p>
              <p className="mt-1 text-sm font-bold text-accent-text">{dateOf(item.at)}</p>
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}

export function Home() {
  const { data, loading, error, retry } = useHomeFeed();
  const { data: mixes, loading: mixesLoading } = useMixes();
  const { data: history } = useHistory();
  const { data: chart } = useChart('week');
  const go = useRouter((s) => s.go);
  const [filter, setFilter] = useState<Filter>('all');

  const shelves = useMemo(() => data?.shelves ?? [], [data]);
  const catalogue = useMemo(
    () =>
      uniqueTracks(
        shelves.filter((shelf) => shelf.id !== 'sort-bientot').flatMap((shelf) => shelf.items.filter(isTrack)),
      ),
    [shelves],
  );
  const stations = useMemo(() => radioStations(catalogue), [catalogue]);
  const recent = useMemo(
    () => uniqueTracks((history ?? []).flatMap((entry) => entry.track ?? [])).slice(0, 12),
    [history],
  );

  if (!loading && (error || !data)) {
    return <ErrorState title={t('Accueil indisponible')} error={error} onRetry={retry} />;
  }

  const bar = <HomeBar filter={filter} onFilter={setFilter} />;
  if (filter === 'radio') {
    return (
      <div className="pb-10">
        {bar}
        {[
          { title: t('Par style'), list: stations.styles },
          { title: t('Par artiste'), list: stations.singers },
        ].map(
          ({ title, list }) =>
            list.length > 0 && (
              <Section key={title} title={title}>
                <div className="grid grid-cols-2 gap-3 c-md:grid-cols-3 c-2xl:grid-cols-4 md:gap-4">
                  {list.map((station) => (
                    <RadioCard key={station.id} station={station} />
                  ))}
                </div>
              </Section>
            ),
        )}
        {loading && (
          <Section title={t('Par style')}>
            <CardsSkeleton />
          </Section>
        )}
        {!loading && stations.styles.length + stations.singers.length === 0 && (
          <p className="px-4 pt-10 text-muted md:px-7">
            {t('Les radios arriveront avec plus de titres au catalogue.')}
          </p>
        )}
      </div>
    );
  }

  const shelf = (id: string) => shelves.find((item) => item.id === id);
  const tracksOf = (id: string) => (shelf(id)?.items ?? []).filter(isTrack);
  const serverMixes = (mixes ?? []).filter((mix) => mix.tracks.length > 0);
  // Sans mix du serveur, le catalogue garde une une jouable.
  const daily: Mix | null =
    serverMixes[0] ??
    (mixesLoading || catalogue.length === 0
      ? null
      : { id: 'accueil', title: t('Ta sélection du jour'), tracks: catalogue });
  const made: Mix[] = [
    ...serverMixes.slice(1),
    ...(shelf('ambiances')?.items ?? []).filter(isPlaylist),
    { id: 'tempo', title: t('Mix par tempo'), subtitle: shelf('tempo')?.subtitle, tracks: tracksOf('tempo') },
  ].filter((mix) => mix.tracks.length > 0);
  const news = tracksOf('nouveautes');
  const artists = shelf('artistes');
  const photo = coverOf(daily?.tracks[0]) ?? daily?.coverUrl;

  return (
    <div className="pb-10">
      <div className="on-dark relative h-[400px] md:h-[348px]">
        {photo && (
          <img
            src={photo}
            alt=""
            className="absolute inset-0 h-full w-full animate-hero-fade object-cover object-[50%_30%]"
          />
        )}
        <div className="photo-scrim absolute inset-0" />
        {bar}
        <Hero mix={daily} />
      </div>

      {loading ? (
        <>
          <Section title={t("Reprendre l'écoute")}>
            <CardsSkeleton />
          </Section>
          <Section title={t('Le top de la semaine')}>
            <CardsSkeleton />
          </Section>
        </>
      ) : (
        <>
          {filter === 'all' && <StoriesBar />}
          <TrackCards title={t("Reprendre l'écoute")} tracks={recent} />
          {filter === 'all' && stations.styles.length > 0 && (
            <Carousel title={t('Tes radios')} action={t('Tout voir')} onAction={() => setFilter('radio')}>
              {[...stations.styles, ...stations.singers].slice(0, 10).map((station) => (
                <RadioCard key={station.id} station={station} className="w-[182px]" />
              ))}
            </Carousel>
          )}
          {chart && chart.length > 0 && (
            <Section title={t('Le top de la semaine')} action={t('Tout voir')} onAction={() => go('charts')}>
              <div className="-mx-2 grid gap-x-4 md:-mx-3 c-lg:grid-cols-2">
                <TrackList tracks={chart.slice(0, 3)} context={chart} numbered />
                <TrackList tracks={chart.slice(3, 6)} context={chart} numbered from={4} />
              </div>
            </Section>
          )}
          {made.length > 0 && (
            <Carousel title={t('Concocté pour toi')}>
              {made.map((mix) => (
                <MediaCard
                  key={mix.id}
                  title={mix.title}
                  subtitle={mix.subtitle ?? countTracks(mix.tracks.length)}
                  imageUrl={mix.coverUrl ?? coverOf(mix.tracks[0])}
                  onSelect={() => openMix(mix)}
                  onPlay={() => void usePlayer.getState().playTrack(mix.tracks[0], mix.tracks)}
                />
              ))}
            </Carousel>
          )}
          <TrackCards
            title={t('Nouveautés')}
            tracks={news}
            onAll={() => openMix({ id: 'rayon-nouveautes', title: t('Nouveautés'), tracks: news })}
          />
          <Upcoming shelf={shelf('sort-bientot')} />
          {shelves
            .filter((item) => !PLACED.includes(item.id))
            .map((item) => (
              <ShelfRow key={item.id} shelf={item} />
            ))}
          {artists && <ShelfRow shelf={artists} />}
        </>
      )}
    </div>
  );
}
