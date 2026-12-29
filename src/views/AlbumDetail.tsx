import { Share2 } from 'lucide-react';

import { Cover } from '../components/common/Cover';
import { DetailHeader, DetailSkeleton, DetailTools } from '../components/common/Detail';
import { ErrorState } from '../components/common/ErrorState';
import { TrackList } from '../components/common/TrackList';
import { IconButton } from '../components/ui/ui';
import { useTracks } from '../hooks/useMusicApi';
import { t } from '../i18n';
import { useRouter } from '../store/routerStore';
import { useShare } from '../store/shareStore';
import { coverOf, hasArtistPage } from '../utils/track';
import { DownloadAll, lengthOf } from './Playlist';

export function AlbumDetail({ albumId }: { albumId: string }) {
  const { data, loading, error, retry } = useTracks();
  const go = useRouter((s) => s.go);
  if (loading && !data) return <DetailSkeleton />;
  if (error || !data) return <ErrorState title={t('Album indisponible')} error={error} onRetry={retry} />;

  const tracks = data.filter((track) => track.album?.id === albumId);
  const album = tracks[0]?.album;
  if (!album) return <ErrorState notFound />;
  const cover = album.coverUrl ?? coverOf(tracks[0]);

  return (
    <div className="pb-10">
      <DetailHeader
        coverUrl={cover}
        kind={t('Album')}
        title={album.title}
        meta={
          <>
            {hasArtistPage(tracks[0]) ? (
              <button
                type="button"
                onClick={() => go('artist-page', { id: tracks[0].artist.id })}
                className="font-bold text-text hover:underline"
              >
                {tracks[0].artist.name}
              </button>
            ) : (
              tracks[0].artist.name
            )}
            {` · ${[album.year, lengthOf(tracks)].filter(Boolean).join(' · ')}`}
          </>
        }
        cover={<Cover imageUrl={cover} className="h-full w-full !rounded-[10px]" />}
      >
        <DetailTools tracks={tracks}>
          <DownloadAll tracks={tracks} />
          <IconButton
            icon={Share2}
            size={22}
            label={t('Partager')}
            onClick={() => useShare.getState().open(tracks[0])}
          />
        </DetailTools>
      </DetailHeader>
      <div className="relative mt-6 px-2 md:px-4">
        <TrackList tracks={tracks} numbered hideCover />
      </div>
    </div>
  );
}
