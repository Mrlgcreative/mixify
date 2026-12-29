import { useMemo, useState } from 'react';
import { RotateCw } from 'lucide-react';

import { Cover } from '../components/common/Cover';
import { DetailHeader, DetailSkeleton, DetailTools } from '../components/common/Detail';
import { ErrorState } from '../components/common/ErrorState';
import { stationCovers } from '../components/common/Radio';
import { TrackList } from '../components/common/TrackList';
import { IconButton } from '../components/ui/ui';
import { useTracks } from '../hooks/useMusicApi';
import { t } from '../i18n';
import { radioStations, stationProgram } from '../utils/radio';
import { lengthOf } from './Playlist';

/** Une radio : son programme du jour, à rebattre d'un geste. */
export function StationView({ id }: { id: string }) {
  const { data, loading, error, retry } = useTracks();
  // Le programme change chaque jour, et à chaque nouveau tirage.
  const [draw, setDraw] = useState(() => Math.floor(Date.now() / 86_400_000));
  const station = useMemo(() => {
    const { styles, singers } = radioStations(data ?? []);
    return [...styles, ...singers].find((item) => item.id === id);
  }, [data, id]);
  const program = useMemo(() => (station ? stationProgram(station, draw) : []), [station, draw]);

  if (loading && !data) return <DetailSkeleton round />;
  if (error || !data) return <ErrorState title={t('Radio indisponible')} error={error} onRetry={retry} />;
  if (!station) return <ErrorState notFound />;
  const [main, left, right] = stationCovers(station);

  return (
    <div className="pb-10">
      <DetailHeader
        tint={`color-mix(in srgb, ${station.color} 55%, #0a0a0b)`}
        kind={t('Radio')}
        title={station.name}
        meta={lengthOf(program)}
        cover={
          <span
            className="relative flex h-full w-full items-center justify-center rounded-[10px]"
            style={{ background: station.color }}
          >
            <Cover imageUrl={left} rounded="full" className="h-[72px] w-[72px]" />
            <span className="relative z-10 -mx-5 rounded-full" style={{ boxShadow: `0 0 0 5px ${station.color}` }}>
              <Cover imageUrl={main} rounded="full" className="h-[104px] w-[104px]" />
            </span>
            <Cover imageUrl={right} rounded="full" className="h-[72px] w-[72px]" />
          </span>
        }
      >
        <DetailTools tracks={program}>
          <IconButton
            icon={RotateCw}
            size={22}
            label={t('Changer le programme')}
            onClick={() => setDraw((value) => value + 1)}
          />
        </DetailTools>
      </DetailHeader>
      <div className="relative mt-6 px-2 md:px-4">
        <TrackList tracks={program} numbered header columns={['album', 'bpm']} />
      </div>
    </div>
  );
}
