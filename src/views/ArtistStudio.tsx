import { useState } from 'react';

import { Cover } from '../components/common/Cover';
import { CardsSkeleton } from '../components/common/Detail';
import { ErrorState } from '../components/common/ErrorState';
import { Tabs } from '../components/ui/ui';
import { useArtistStats, useMyArtist } from '../hooks/useMusicApi';
import { t } from '../i18n';
import { useRouter } from '../store/routerStore';
import { Overview } from './studio/Overview';
import { Publish } from './studio/Publish';
import { CreateArtist, StudioProfile } from './studio/StudioProfile';
import { StudioTracks } from './studio/StudioTracks';

type Tab = 'overview' | 'tracks' | 'publish' | 'profile';

const TABS: Array<{ value: Tab; label: string }> = [
  { value: 'overview', label: "Vue d'ensemble" },
  { value: 'tracks', label: 'Morceaux' },
  { value: 'publish', label: 'Publier' },
  { value: 'profile', label: 'Profil' },
];

/** Espace artiste : chiffres, catalogue, publication et page publique. */
export function ArtistStudio({ tab }: { tab?: string }) {
  const [revision, setRevision] = useState(0);
  const { data, loading, error } = useMyArtist(revision);
  const stats = useArtistStats(revision);
  const refresh = () => setRevision((value) => value + 1);
  const active = TABS.find((item) => item.value === tab)?.value ?? 'overview';
  const open = (value: Tab) => useRouter.getState().replace({ view: 'artist', tab: value });

  if (loading && !data) {
    return (
      <div className="px-4 pt-8 md:px-7">
        <CardsSkeleton />
      </div>
    );
  }
  if (error && !data) {
    return <ErrorState title={t('Espace artiste indisponible')} error={error} onRetry={refresh} />;
  }
  if (!data) return <CreateArtist onCreated={refresh} />;

  return (
    <div className="pb-12">
      <div className="flex items-center gap-6 border-b border-line px-4 md:px-7">
        <Tabs
          label={t('Espace artiste')}
          options={TABS}
          value={active}
          onChange={open}
          className="-mb-px min-w-0 flex-1 !border-0"
        />
        <span className="hidden items-center gap-2.5 c-2xl:flex">
          <Cover imageUrl={data.artist.imageUrl} rounded="full" fallback="profile" className="h-9 w-9" />
          <span className="max-w-[180px] truncate font-bold">{data.artist.name}</span>
        </span>
      </div>
      {active === 'overview' && (
        <Overview data={data} stats={stats.data} onPublish={() => open('publish')} onTracks={() => open('tracks')} />
      )}
      {active === 'tracks' && (
        <StudioTracks
          artist={data.artist}
          tracks={data.tracks}
          stats={stats.data}
          onPublish={() => open('publish')}
          onChanged={refresh}
        />
      )}
      {active === 'publish' && (
        <Publish artist={data.artist} onPublished={refresh} onSeeTracks={() => open('tracks')} />
      )}
      {active === 'profile' && (
        <StudioProfile
          key={data.artist.id}
          artist={data.artist}
          trackCount={data.tracks.length}
          onSaved={refresh}
        />
      )}
    </div>
  );
}
