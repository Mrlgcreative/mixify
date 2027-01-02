import { useMemo, useState } from 'react';
import { BadgeCheck, Globe, Share2, Shuffle } from 'lucide-react';

import { api } from '../api/musicApi';
import { FollowButton } from '../components/Follow/FollowButton';
import { BackButton, DetailSkeleton, usePlayList } from '../components/common/Detail';
import { ErrorState } from '../components/common/ErrorState';
import { MediaCard } from '../components/common/MediaCard';
import { TrackList } from '../components/common/TrackList';
import { IconButton, PlayButton, SectionTitle } from '../components/ui/ui';
import { tintStyle, useCoverPalette } from '../hooks/useCoverPalette';
import { useAsync, useTracks } from '../hooks/useMusicApi';
import { t } from '../i18n';
import { useRouter } from '../store/routerStore';
import { useShare } from '../store/shareStore';
import type { Artist, ArtistProfile } from '../types/music';
import { formatNumber } from '../utils/format';
import { albumsOf } from '../utils/track';

const SHORT_LIST = 5;

export function ArtistDetail({ artistId }: { artistId: string }) {
  const { data: catalogue, loading, error, retry } = useTracks();
  const profile = useAsync<ArtistProfile>(() => api.getArtist(artistId), [artistId]);
  const go = useRouter((s) => s.go);
  const [all, setAll] = useState(false);
  const tracks = useMemo(
    () =>
      (catalogue ?? [])
        .filter((track) => track.artist.id === artistId)
        .sort((a, b) => (b.plays ?? 0) - (a.plays ?? 0)),
    [catalogue, artistId],
  );
  const { playing, toggle, shuffle } = usePlayList(tracks);
  const card = profile.data;
  const artist: Artist | undefined = card ?? tracks[0]?.artist;
  const photo = card?.bannerUrl ?? card?.imageUrl;
  const palette = useCoverPalette(photo);

  if ((loading && !catalogue) || (profile.loading && !artist)) return <DetailSkeleton round />;
  if (!artist) {
    return (
      <ErrorState
        title={t('Artiste indisponible')}
        error={error ?? profile.error}
        notFound={profile.notFound}
        onRetry={() => {
          retry();
          profile.retry();
        }}
      />
    );
  }

  const albums = albumsOf(tracks);
  const meta = [
    card && t('{n} abonnés', { n: formatNumber(card.followers) }),
    card?.country,
  ].filter(Boolean);
  const website = card?.websiteUrl && /^https?:\/\//i.test(card.websiteUrl) ? card.websiteUrl : null;

  return (
    <div className="pb-10">
      <header className="on-dark relative flex h-[330px] flex-col justify-end overflow-hidden bg-elevated">
        {photo ? (
          <img src={photo} alt="" className="absolute inset-0 h-full w-full object-cover object-[50%_25%]" />
        ) : (
          <div className="absolute inset-0" style={{ ...tintStyle(palette), background: palette.base }} />
        )}
        <div className="photo-scrim absolute inset-0" />
        <BackButton className="absolute left-4 top-2" />
        <div className="relative px-4 pb-5 md:px-7">
          {artist.verified && (
            <p className="flex items-center gap-2 font-bold">
              <BadgeCheck size={20} className="text-primary" />
              {t('Artiste certifié')}
            </p>
          )}
          <h1 className="line-clamp-2 break-words pb-1 text-[48px] font-black leading-[1] c-lg:text-[clamp(56px,11cqi,92px)]">
            {artist.name}
          </h1>
          {meta.length > 0 && <p className="mt-2 font-medium">{meta.join(' · ')}</p>}
        </div>
      </header>

      <div className="px-4 md:px-7">
        <div className="mt-4 flex flex-wrap items-center gap-3 text-subtle">
          <PlayButton playing={playing} size={58} disabled={tracks.length === 0} onClick={toggle} className="mr-2" />
          <FollowButton artist={artist} size="md" />
          <IconButton
            icon={Shuffle}
            size={24}
            label={t('Lecture aléatoire')}
            disabled={tracks.length === 0}
            onClick={shuffle}
          />
          {tracks[0] && (
            <IconButton
              icon={Share2}
              size={22}
              label={t('Partager')}
              onClick={() => useShare.getState().open(tracks[0])}
            />
          )}
        </div>

        <div className="mt-8 grid gap-x-10 gap-y-9 c-2xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <section className="min-w-0">
            <SectionTitle
              action={tracks.length > SHORT_LIST ? (all ? t('Réduire') : t('Tout voir')) : undefined}
              onAction={() => setAll((value) => !value)}
            >
              {t('Populaires')}
            </SectionTitle>
            {tracks.length > 0 ? (
              <TrackList
                tracks={all ? tracks : tracks.slice(0, SHORT_LIST)}
                context={tracks}
                numbered
                detail={(track) =>
                  track.plays ? t('{n} écoutes', { n: formatNumber(track.plays) }) : (track.album?.title ?? t('Titre'))
                }
                className="-mx-2 mt-2 md:-mx-3"
              />
            ) : (
              <p className="mt-3 text-muted">{t('Aucun titre publié pour le moment.')}</p>
            )}
          </section>
          <div className="min-w-0 space-y-8">
            {albums.length > 0 && (
              <section>
                <SectionTitle>{t('Albums')}</SectionTitle>
                <div className="mt-3.5 grid grid-cols-2 gap-4 c-md:grid-cols-4 c-2xl:grid-cols-2">
                  {albums.slice(0, all ? undefined : 4).map((album) => (
                    <MediaCard
                      key={album.id}
                      title={album.title}
                      subtitle={album.year ? String(album.year) : undefined}
                      imageUrl={album.coverUrl}
                      onSelect={() => go('album', { id: album.id })}
                      className="w-full"
                    />
                  ))}
                </div>
              </section>
            )}
            {(card?.bio || website) && (
              <section>
                <SectionTitle>{t('À propos')}</SectionTitle>
                {card?.bio && (
                  <p className="mt-2.5 whitespace-pre-line break-words leading-relaxed text-subtle">{card.bio}</p>
                )}
                {website && (
                  <a
                    href={website}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-flex max-w-full items-center gap-2 font-bold hover:underline"
                  >
                    <Globe size={17} className="shrink-0" />
                    <span className="truncate">{website.replace(/^https?:\/\/(www\.)?/i, '')}</span>
                  </a>
                )}
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
