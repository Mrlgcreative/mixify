import { Cover } from '../components/common/Cover';
import { DetailHeader, DetailSkeleton, DetailTools } from '../components/common/Detail';
import { ErrorState } from '../components/common/ErrorState';
import { TrackList } from '../components/common/TrackList';
import { useMixes } from '../hooks/useMusicApi';
import { t } from '../i18n';
import { knownMix } from '../store/mixStore';
import { coverOf } from '../utils/track';
import { DownloadAll, lengthOf, MixButton } from './Playlist';

/** Titres d'un mix ou d'un rayon ouvert depuis l'accueil. */
export function MixPage({ id }: { id: string }) {
  const known = knownMix(id);
  const { data, loading, error, retry } = useMixes();
  const mix = known ?? data?.find((item) => item.id === id);
  if (!mix) {
    if (loading) return <DetailSkeleton />;
    return <ErrorState title={t('Mix indisponible')} error={error} notFound={!error} onRetry={retry} />;
  }
  const cover = mix.coverUrl ?? coverOf(mix.tracks[0]);
  return (
    <div className="pb-10">
      <DetailHeader
        coverUrl={cover}
        kind={id.startsWith('rayon-') ? t('Sélection') : t('Mix')}
        title={mix.title}
        meta={
          <>
            {mix.subtitle && <span className="block">{mix.subtitle}</span>}
            {lengthOf(mix.tracks)}
          </>
        }
        cover={<Cover imageUrl={cover} className="h-full w-full !rounded-[10px]" />}
      >
        <DetailTools tracks={mix.tracks}>
          <MixButton tracks={mix.tracks} />
          <DownloadAll tracks={mix.tracks} />
        </DetailTools>
      </DetailHeader>
      <div className="relative mt-6 px-2 md:px-4">
        <TrackList tracks={mix.tracks} header numbered columns={['album', 'bpm']} />
      </div>
    </div>
  );
}
