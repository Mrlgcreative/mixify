import { BadgeCheck, ChevronLeft, Play } from 'lucide-react';

import { Cover } from '../components/common/Cover';
import { ErrorState } from '../components/common/ErrorState';
import { Skeleton, SkeletonCard, SkeletonTrackRow } from '../components/common/Skeleton';
import { TrackList } from '../components/common/TrackList';
import { usePlayer } from '../store/playerStore';
import { useTracks } from '../hooks/useMusicApi';

interface ArtistDetailProps {
  artistId: string;
  onBack: () => void;
}

export function ArtistDetail({ artistId, onBack }: ArtistDetailProps) {
  const { data: allTracks, loading, error, retry } = useTracks();
  const playTrack = usePlayer((s) => s.playTrack);

  if (loading && !allTracks) {
    return (
      <div className="px-4 py-6 md:px-6">
        <div className="mb-4 flex items-center gap-2">
          <Skeleton className="h-9 w-9 rounded-full" />
          <Skeleton className="h-5 w-16" />
        </div>
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end">
          <Skeleton className="h-40 w-40 rounded-full md:h-52 md:w-52" />
          <div className="flex-1 space-y-3">
            <Skeleton className="h-10 w-72 max-w-full" />
            <Skeleton className="h-4 w-40" />
            <div className="flex gap-2">
              <Skeleton className="h-9 w-28 rounded-full" />
              <Skeleton className="h-9 w-24 rounded-full" />
            </div>
          </div>
        </div>
        <div className="mb-8">
          <Skeleton className="mb-3 h-6 w-24" />
          <div className="overflow-hidden rounded-card bg-card">
            {Array.from({ length: 6 }).map((_, i) => (
              <SkeletonTrackRow key={i} />
            ))}
          </div>
        </div>
        <div>
          <Skeleton className="mb-3 h-6 w-20" />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error || !allTracks) {
    return (
      <div className="px-4 py-6 md:px-6">
        <button
          type="button"
          onClick={onBack}
          className="mb-4 flex items-center gap-1 text-sm text-subtle transition hover:text-white"
        >
          <ChevronLeft size={16} /> Retour
        </button>
        <ErrorState title="Artiste indisponible" error={error} onRetry={retry} />
      </div>
    );
  }

  const tracks = allTracks.filter((track) => track.artist?.id === artistId);
  const artist = tracks[0]?.artist;
  if (!artist || tracks.length === 0) {
    return (
      <div className="px-4 py-6 md:px-6">
        <button
          type="button"
          onClick={onBack}
          className="mb-4 flex items-center gap-1 text-sm text-subtle transition hover:text-white"
        >
          <ChevronLeft size={16} /> Retour
        </button>
        <ErrorState notFound />
      </div>
    );
  }

  return (
    <div className="px-4 py-6 md:px-6">
      <button
        type="button"
        onClick={onBack}
        className="mb-6 flex items-center gap-1 text-sm text-subtle transition hover:text-white"
      >
        <ChevronLeft size={16} /> Retour
      </button>

      <div className="flex flex-wrap items-end gap-6">
        <Cover
          seed={artist.id}
          title={artist.name}
          imageUrl={artist.imageUrl}
          rounded="full"
          fallback="profile"
          className="h-48 w-48 shrink-0 text-4xl"
        />
        <div>
          <p className="text-xs uppercase tracking-wider text-muted">Artiste</p>
          <div className="mt-2 flex items-center gap-2">
            <h1 className="text-4xl font-extrabold tracking-tight text-white">{artist.name}</h1>
            {(artist as any).verified && <BadgeCheck size={28} className="text-primary" />}
          </div>
          <p className="mt-2 text-sm text-muted">{tracks.length} titre{tracks.length > 1 ? 's' : ''}</p>
          <button
            type="button"
            onClick={() => void playTrack(tracks[0], tracks)}
            disabled={tracks.length === 0}
            className="mt-4 flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-bold text-black transition enabled:hover:scale-105 disabled:opacity-40"
          >
            <Play size={16} fill="currentColor" /> Lire tout
          </button>
        </div>
      </div>

      <div className="mt-8">
        <h2 className="mb-4 text-xl font-bold text-white">Titres populaires</h2>
        <TrackList tracks={tracks} />
      </div>
    </div>
  );
}
