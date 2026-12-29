import { useState, type CSSProperties } from 'react';
import { BarChart2 } from 'lucide-react';

import type { ChartPeriod } from '../api/musicApi';
import { Cover } from '../components/common/Cover';
import { TracksSkeleton, usePlayList } from '../components/common/Detail';
import { ErrorState } from '../components/common/ErrorState';
import { TrackList } from '../components/common/TrackList';
import { Chips, EmptyState, PlayButton } from '../components/ui/ui';
import { useChart } from '../hooks/useMusicApi';
import { t } from '../i18n';
import { usePlayer } from '../store/playerStore';
import type { Track } from '../types/music';
import { formatNumber } from '../utils/format';
import { coverOf } from '../utils/track';
import { trackLabel } from '../utils/trackLabel';

const PERIODS: Array<{ value: ChartPeriod; label: string }> = [
  { value: 'week', label: 'Semaine' },
  { value: 'month', label: 'Mois' },
  { value: 'year', label: 'Année' },
];

const GOLD = { '--tint-base': '#7A5A12', '--tint-light': '#F3DFA6' } as CSSProperties;

function Podium({ tracks }: { tracks: Track[] }) {
  const currentId = usePlayer((s) => s.currentTrack?.id);
  const { playTrack, toggle } = usePlayer.getState();
  return (
    <ol className="mt-7 grid grid-cols-1 gap-3 c-md:grid-cols-3 c-md:gap-4">
      {tracks.slice(0, 3).map((track, index) => {
        const { title } = trackLabel(track);
        const current = currentId === track.id;
        return (
          <li key={track.id}>
            <button
              type="button"
              onClick={() => void (current ? toggle() : playTrack(track, tracks))}
              className="flex h-[92px] w-full items-center gap-4 rounded-panel bg-elevated px-4 text-left transition hover:bg-line c-md:h-[150px]"
            >
              <span
                className={`w-9 text-center text-[44px] font-black leading-none c-md:text-[64px] ${index === 0 ? 'text-accent-text' : ''}`}
              >
                {index + 1}
              </span>
              <span className="flex min-w-0 flex-1 items-center gap-3.5 c-md:block">
                <Cover imageUrl={coverOf(track)} className="h-[62px] w-[62px]" />
                <span className="block min-w-0">
                  <span className={`block truncate font-bold c-md:mt-2.5 ${current ? 'text-accent-text' : ''}`}>
                    {title}
                  </span>
                  <span className="block truncate text-sm text-muted">
                    {t('{n} écoutes', { n: formatNumber(track.plays ?? 0) })}
                  </span>
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

/** Classement des titres les plus écoutés : semaine, mois ou année. */
export function ChartsView() {
  const [period, setPeriod] = useState<ChartPeriod>('week');
  const { data, loading, error, notFound, retry } = useChart(period);
  const tracks = data ?? [];
  const { playing, toggle } = usePlayList(tracks);

  return (
    <div className="relative pb-10" style={GOLD}>
      <div className="tint-top absolute inset-x-0 top-0 h-[300px]" />
      <div className="relative px-4 pt-6 md:px-7 md:pt-8">
        <h1 className="text-[40px] font-black leading-none md:text-[54px]">{t('Classement')}</h1>
        <p className="mt-2.5 font-medium text-subtle">{t('Les sons les plus écoutés sur Mixify')}</p>
        <div className="mt-5 flex items-center gap-5">
          <PlayButton playing={playing} size={54} disabled={tracks.length === 0} onClick={toggle} />
          <Chips label={t('Période du classement')} options={PERIODS} value={period} onChange={setPeriod} />
        </div>
        {loading ? (
          <TracksSkeleton rows={8} className="mt-10" />
        ) : error ? (
          <ErrorState title={t('Classement indisponible')} error={error} notFound={notFound} onRetry={retry} />
        ) : tracks.length === 0 ? (
          <EmptyState icon={BarChart2} title={t('Pas encore de classement')}>
            {t('Les titres apparaîtront ici dès que la communauté les aura écoutés.')}
          </EmptyState>
        ) : (
          <>
            <Podium tracks={tracks} />
            <TrackList
              tracks={tracks.slice(3)}
              context={tracks}
              numbered
              from={4}
              columns={['plays']}
              className="-mx-2 mt-5 md:-mx-3"
            />
          </>
        )}
      </div>
    </div>
  );
}
