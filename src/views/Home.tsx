import { useEffect, useMemo, useState, type ReactNode } from 'react';

import { NotificationBell } from '../components/Notifications/NotificationBell';
import { AccountMenu } from '../components/Shell/TopBar';
import { StoriesBar } from '../components/Stories/StoriesBar';
import { Carousel, Section } from '../components/common/Carousel';
import { Cover } from '../components/common/Cover';
import { CardsSkeleton } from '../components/common/Detail';
import { ErrorState } from '../components/common/ErrorState';
import { RadioCard } from '../components/common/Radio';
import { Skeleton } from '../components/common/Skeleton';
import { TrackList } from '../components/common/TrackList';
import { Chips } from '../components/ui/ui';
import { useChart, useHistory, useHomeFeed, useMixes } from '../hooks/useMusicApi';
import { usePreview } from '../hooks/usePreview';
import { intlLocale, t } from '../i18n';
import { useFollows } from '../store/followsStore';
import { useLibraryStore } from '../store/libraryStore';
import { openMix } from '../store/mixStore';
import { useRouter } from '../store/routerStore';
import type { Mix, Shelf, Track } from '../types/music';
import { isPlaylist, isTrack } from '../utils/guards';
import {
  becauseYouListen,
  dailyDiscovery,
  heardVoices,
  readyMixes,
  sameStyleAs,
  weekSummary,
} from '../utils/homeMix';
import {
  homeFilters,
  MOMENT_TEXTS,
  momentAt,
  sectionOrder,
  spreadCovers,
  styleOfFilter,
  type SectionId,
} from '../utils/homePlan';
import { radioStations, voices, type Station } from '../utils/radio';
import { recommendTracks } from '../utils/recommend';
import { singable } from '../utils/singable';
import { coverOf, uniqueTracks } from '../utils/track';
import { trackLabel } from '../utils/trackLabel';
import { ForYou, QuickPicks, type Pick } from './home/ForYou';
import {
  Because,
  Mixes,
  MixTile,
  Moods,
  Releases,
  Sing,
  singersLine,
  Top,
  YourArtists,
} from './home/Shelves';
import { Week } from './home/Week';

const QUICK_PICKS = 6;
const GRID = 'grid grid-cols-2 gap-3 c-md:grid-cols-3 c-2xl:grid-cols-4 md:gap-4';

const isUpcoming = ({ releaseAt }: Track) => Boolean(releaseAt) && new Date(releaseAt ?? '').getTime() > Date.now();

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

function HomeSkeleton() {
  return (
    <div role="status" aria-label={t('Chargement…')}>
      <div className="grid grid-cols-2 gap-2 px-4 c-2xl:grid-cols-3 md:gap-3 md:px-7">
        {Array.from({ length: QUICK_PICKS }, (_, index) => (
          <Skeleton key={index} className="h-[60px] rounded-card md:h-[68px]" />
        ))}
      </div>
      <div className="mt-10 flex gap-4 overflow-hidden px-4 md:px-7">
        {[0, 1, 2, 3].map((index) => (
          <Skeleton key={index} className="h-[336px] w-[252px] shrink-0 rounded-[14px] md:w-[264px]" />
        ))}
      </div>
      <div className="mt-10 px-4 md:px-7">
        <CardsSkeleton />
      </div>
    </div>
  );
}

/** Accueil : ses chansons, les grandes cartes du moment, puis des rayons dans l'ordre de l'heure. */
export function Home() {
  const { data, loading, error, retry } = useHomeFeed();
  const { data: mixes, loading: mixesLoading } = useMixes();
  const { data: history, loading: historyLoading } = useHistory();
  const { data: chart } = useChart('week');
  const favorites = useLibraryStore((s) => s.favorites);
  const following = useFollows((s) => s.following);
  const go = useRouter((s) => s.go);
  // Figé à l'ouverture : rien ne change de place sous le doigt.
  const [openedAt] = useState(() => new Date());
  const [filter, setFilter] = useState('tout');
  const moment = momentAt(openedAt);
  const texts = MOMENT_TEXTS[moment];
  useEffect(() => () => usePreview.getState().stop(), []);

  const shelves = useMemo(() => data?.shelves ?? [], [data]);
  const catalogue = useMemo(
    () => uniqueTracks(shelves.flatMap(({ items }) => items.filter(isTrack))).filter((track) => !isUpcoming(track)),
    [shelves],
  );
  const styleMixes = useMemo(() => readyMixes(catalogue), [catalogue]);
  const stations = useMemo(() => {
    const { styles, singers } = radioStations(catalogue);
    return [...styles, ...singers];
  }, [catalogue]);
  const news = useMemo(
    () =>
      (shelves.find(({ id }) => id === 'nouveautes')?.items ?? [])
        .filter(isTrack)
        .filter((track) => !isUpcoming(track)),
    [shelves],
  );
  const quick = useMemo(() => {
    const recent = (history ?? []).flatMap(({ track }) => track ?? []);
    // Compte neuf : les titres du moment complètent la grille.
    return uniqueTracks([...recent, ...(chart ?? []), ...catalogue]).slice(0, QUICK_PICKS);
  }, [catalogue, chart, history]);

  const personal = useMemo(() => {
    const entries = history ?? [];
    const discovery = dailyDiscovery(catalogue, favorites, entries, openedAt);
    const liked = catalogue.filter(({ id }) => favorites[id]);
    const advice = recommendTracks(catalogue, favorites).find(({ id }) => id !== discovery?.id);
    return {
      discovery,
      discoveryLike: discovery && sameStyleAs(discovery, entries),
      advice,
      adviceLike: liked.find(({ genre }) => genre && genre === advice?.genre),
      heard: heardVoices(catalogue, entries),
      because: becauseYouListen(catalogue, entries, openedAt.getTime()),
      week: weekSummary(entries, openedAt, intlLocale()),
      songs: singable(uniqueTracks([...quick, ...liked, ...catalogue])),
    };
  }, [catalogue, favorites, history, openedAt, quick]);

  // Un seul passage dans l'ordre de la page : deux cartes voisines n'ont pas la même image.
  const cards = useMemo(() => {
    const { discovery, advice, heard } = personal;
    const served = (mixes ?? []).find((mix) => mix.tracks.length > 0);
    // Sans mix du serveur, le catalogue garde une carte jouable.
    const mix: Mix | null =
      served ??
      (mixesLoading || catalogue.length === 0
        ? null
        : { id: 'accueil', title: t('Ta sélection du jour'), tracks: catalogue });
    const [favourite] = heard;
    const radio =
      stations.find(({ name }) => name === favourite?.name) ??
      stations.find(({ tracks }) => tracks.some(({ id }) => id === favourite?.tracks[0]?.id)) ??
      stations[0];
    const occasions = (shelves.find(({ id }) => id === 'ambiances')?.items ?? []).filter(isPlaylist);
    const moods = [
      ...occasions,
      // Trop peu d'occasions : les styles sans mix complètent les tuiles.
      ...stations
        .filter(
          ({ id, name }) =>
            !id.startsWith('radio-voix-') && !styleMixes.some(({ title }) => title.startsWith(name)),
        )
        .map(({ id, name, tracks }) => ({ id: `ambiance-${id}`, title: name, tracks })),
    ].slice(0, 4);
    const covers = spreadCovers(
      [
        ...(mix ? [{ id: 'mix', tracks: mix.tracks }] : []),
        ...(radio ? [{ id: 'radio', tracks: radio.tracks }] : []),
        ...styleMixes.map(({ id, tracks }) => ({ id, tracks })),
        ...moods.map(({ id, tracks }) => ({ id, tracks })),
      ],
      [...quick, discovery, advice].map((track) => coverOf(track)),
    );
    return {
      mix,
      radio,
      favourite,
      covers,
      moods: moods.map(({ id, title, tracks }): Mix => ({ id, title, tracks, coverUrl: covers.get(id) })),
      tiles: styleMixes.map((item): Mix => ({ ...item, title: t(item.title), coverUrl: covers.get(item.id) })),
    };
  }, [catalogue, mixes, mixesLoading, personal, quick, shelves, stations, styleMixes]);

  if (!loading && (error || !data)) {
    return <ErrorState title={t('Accueil indisponible')} error={error} onRetry={retry} />;
  }

  const filters = homeFilters(styleMixes, stations.length > 0);
  // Un style peut disparaître du catalogue après un rafraîchissement.
  const shownFilter = filters.some(({ value }) => value === filter) ? filter : 'tout';
  const { discovery, discoveryLike, advice, adviceLike, heard, because, week, songs } = personal;
  const { mix, radio, favourite, covers, moods, tiles } = cards;

  const picks: Pick[] = [];
  const single = (id: string, kicker: string, track: Track, reason: string): Pick => ({
    id,
    kicker,
    title: trackLabel(track).title,
    reason,
    cover: coverOf(track),
    tracks: [track, ...catalogue.filter((other) => other.id !== track.id)],
    taste: track,
  });
  if (mix) {
    picks.push({
      id: 'mix',
      kicker: t(texts.mix),
      title: mix.title,
      reason: singersLine(mix.tracks),
      cover: covers.get('mix'),
      tracks: mix.tracks,
      onOpen: () => openMix({ ...mix, coverUrl: covers.get('mix') ?? mix.coverUrl }),
    });
  }
  if (discovery) {
    picks.push(
      single(
        'decouverte',
        t('Découverte du jour'),
        discovery,
        discoveryLike
          ? t('Dans le style de {title}', { title: trackLabel(discoveryLike).title })
          : t('Tu ne l’as jamais écoutée'),
      ),
    );
  }
  if (radio) {
    picks.push({
      id: 'radio',
      kicker: t('Radio'),
      title: radio.name,
      reason: favourite
        ? t('Parce que tu écoutes {name}', { name: favourite.name })
        : singersLine(radio.tracks),
      cover: covers.get('radio'),
      tracks: radio.tracks,
      onOpen: () => go('station', { id: radio.id }),
    });
  }
  if (advice) {
    picks.push(
      single(
        'conseil',
        t('Conseillé pour toi'),
        advice,
        adviceLike
          ? t('Parce que tu aimes {title}', { title: trackLabel(adviceLike).title })
          : t('D’après tes titres likés'),
      ),
    );
  }

  const sections: Record<SectionId, ReactNode> = {
    stories: <StoriesBar />,
    mix: <Mixes mixes={tiles} onAll={() => setFilter('mix')} />,
    sorties: (
      <>
        <Releases tracks={news} onAll={() => setFilter('nouveautes')} />
        <Upcoming shelf={shelves.find(({ id }) => id === 'sort-bientot')} />
      </>
    ),
    semaine: <Top tracks={chart ?? []} onAll={() => go('charts')} />,
    paroles: <Sing songs={songs} />,
    'parce-que': because && (
      <Because
        artist={because.artist}
        tracks={because.tracks}
        voice={voices(catalogue, catalogue.length).find(({ name }) => name === because.artist)}
        onAll={() =>
          openMix({
            id: 'rayon-parce-que',
            title: t('Parce que tu écoutes {name}', { name: because.artist }),
            tracks: because.tracks,
          })
        }
      />
    ),
    ambiances: <Moods moods={moods} />,
    artistes: <YourArtists following={following} voices={heard} />,
    radios: stations.length > 0 && (
      <Carousel title={t('Radios populaires')} action={t('Tout voir')} onAction={() => setFilter('radios')}>
        {stations.map((station) => (
          <RadioCard key={station.id} station={station} className="w-[182px]" />
        ))}
      </Carousel>
    ),
    bilan: <Week week={week} />,
  };

  return (
    <div className="pb-10">
      <header className="flex items-center gap-3 px-4 pt-4 md:px-7 md:pt-7">
        <span className="md:hidden">
          <AccountMenu size={36} />
        </span>
        <h1 className="min-w-0 flex-1 truncate text-[26px] font-black leading-tight md:text-[34px]">
          {t(texts.hello)}
        </h1>
        <span className="md:hidden">
          <NotificationBell />
        </span>
      </header>
      {loading || historyLoading ? (
        <div className="pt-[70px]">
          <HomeSkeleton />
        </div>
      ) : (
        <>
          <Chips
            label={t('Filtres')}
            options={filters}
            value={shownFilter}
            onChange={setFilter}
            gold
            className="px-4 pb-4 pt-4 md:px-7 md:pb-5"
          />
          {shownFilter === 'tout' ? (
            <>
              <QuickPicks tracks={quick} />
              <ForYou title={t(texts.forYou)} picks={picks} />
              {sectionOrder(moment).map((id) => (
                <div key={id}>{sections[id]}</div>
              ))}
            </>
          ) : (
            <Filtered filter={shownFilter} news={news} tiles={tiles} stations={stations} />
          )}
        </>
      )}
    </div>
  );
}

/** Contenu d'une pastille, sans quitter l'accueil. */
function Filtered({
  filter,
  news,
  tiles,
  stations,
}: {
  filter: string;
  news: Track[];
  tiles: Mix[];
  stations: Station[];
}) {
  if (filter === 'mix') {
    return (
      <div className={`${GRID} px-4 md:px-7`}>
        {tiles.map((mix, index) => (
          <MixTile key={mix.id} mix={mix} index={index} className="w-full" />
        ))}
      </div>
    );
  }
  if (filter === 'radios') {
    return (
      <div className={`${GRID} px-4 md:px-7`}>
        {stations.map((station) => (
          <RadioCard key={station.id} station={station} />
        ))}
      </div>
    );
  }
  const style = styleOfFilter(filter);
  const index = tiles.findIndex(({ id }) => id === style);
  const tile = index < 0 ? undefined : tiles[index];
  const station = tile && stations.find(({ id }) => id === `radio-${tile.id}`);
  return (
    <>
      {tile && (
        <div className={`${GRID} px-4 md:px-7`}>
          <MixTile mix={tile} index={index} className="w-full" />
          {station && <RadioCard station={station} />}
        </div>
      )}
      <Section title={tile ? t('Toutes les chansons') : t('Dernières sorties')}>
        <TrackList tracks={tile ? tile.tracks : news} columns={['album']} className="-mx-2 md:-mx-3" />
      </Section>
    </>
  );
}
