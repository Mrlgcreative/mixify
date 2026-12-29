import type { CSSProperties, ReactNode } from 'react';
import { ArrowLeft, Shuffle } from 'lucide-react';

import { tintStyle, useCoverPalette } from '../../hooks/useCoverPalette';
import { t } from '../../i18n';
import { usePlayer } from '../../store/playerStore';
import { useRouter } from '../../store/routerStore';
import type { Track } from '../../types/music';
import { IconButton, PlayButton } from '../ui/ui';
import { Skeleton } from './Skeleton';

/** Retour à l'écran d'avant, sur téléphone seulement. */
export function BackButton({ className = '' }: { className?: string }) {
  const back = useRouter((s) => s.back);
  return (
    <IconButton
      icon={ArrowLeft}
      size={24}
      label={t('Retour')}
      onClick={back}
      className={`-ml-2 !opacity-100 md:hidden ${className}`}
    />
  );
}

/** Lance une liste ; en pause si elle joue déjà. */
export function usePlayList(tracks: Track[]) {
  const inList = usePlayer((s) =>
    Boolean(s.currentTrack && tracks.some((track) => track.id === s.currentTrack?.id)),
  );
  const playing = usePlayer((s) => s.isPlaying) && inList;
  const toggle = () => {
    const player = usePlayer.getState();
    if (inList) void player.toggle();
    else void player.playTrack(tracks[0], tracks);
  };
  const shuffle = () => {
    const player = usePlayer.getState();
    if (!player.shuffle) player.toggleShuffle();
    void player.playTrack(tracks[Math.floor(Math.random() * tracks.length)], tracks);
  };
  return { playing, toggle, shuffle };
}

/** Lecture, aléatoire, puis les actions de l'écran. */
export function DetailTools({ tracks, children }: { tracks: Track[]; children?: ReactNode }) {
  const { playing, toggle, shuffle } = usePlayList(tracks);
  const empty = tracks.length === 0;
  return (
    <div className="mt-6 flex flex-wrap items-center gap-2 text-subtle">
      <PlayButton playing={playing} size={58} disabled={empty} onClick={toggle} className="mr-3" />
      <IconButton
        icon={Shuffle}
        size={24}
        label={t('Lecture aléatoire')}
        disabled={empty}
        onClick={shuffle}
      />
      {children}
    </div>
  );
}

/** En-tête d'une playlist, d'un album ou d'une radio, teinté par la pochette. */
export function DetailHeader({
  cover,
  coverUrl,
  tint,
  kind,
  title,
  meta,
  children,
}: {
  cover: ReactNode;
  coverUrl?: string;
  /** Couleur imposée quand il n'y a pas de pochette. */
  tint?: string;
  kind: string;
  title: string;
  meta?: ReactNode;
  children?: ReactNode;
}) {
  const palette = useCoverPalette(coverUrl);
  const style = tintStyle(palette) as Record<string, string>;
  if (tint) {
    style['--tint-base'] = tint;
    style['--tint-light'] = `color-mix(in srgb, ${tint} 38%, white)`;
  }
  return (
    <header className="relative">
      <div className="tint-top absolute inset-x-0 top-0 h-[400px]" style={style as CSSProperties} />
      <div className="relative px-4 pt-2 md:px-7 md:pt-10">
        <BackButton />
        <div className="mt-1 flex flex-col items-start gap-5 c-md:flex-row c-md:items-end c-md:gap-[26px] md:mt-0">
          <div className="h-[190px] w-[190px] shrink-0 max-md:mx-auto c-md:max-md:mx-0">{cover}</div>
          <div className="min-w-0 flex-1">
            <p className="font-medium">{kind}</p>
            <h1 className="mb-2 mt-1 line-clamp-3 break-words text-[32px] font-black leading-[1.05] c-lg:text-[clamp(38px,7cqi,62px)]">
              {title}
            </h1>
            {meta && <div className="font-medium text-subtle">{meta}</div>}
          </div>
        </div>
        {children}
      </div>
    </header>
  );
}

export function DetailSkeleton({ round = false }: { round?: boolean }) {
  return (
    <div className="px-4 pt-14 md:px-7 md:pt-10" aria-hidden="true">
      <div className="flex items-end gap-6">
        <Skeleton className={`h-[190px] w-[190px] shrink-0 ${round ? '!rounded-full' : ''}`} />
        <div className="hidden flex-1 space-y-3 sm:block">
          <Skeleton className="h-14 w-3/5" />
          <Skeleton className="h-5 w-2/5" />
        </div>
      </div>
      <TracksSkeleton className="mt-24" />
    </div>
  );
}

export function TracksSkeleton({ rows = 6, className = '' }: { rows?: number; className?: string }) {
  return (
    <div className={className} aria-hidden="true">
      {Array.from({ length: rows }, (_, row) => (
        <div key={row} className="flex h-[58px] items-center gap-3.5 px-3">
          <Skeleton className="h-[42px] w-[42px]" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-2/5" />
            <Skeleton className="h-3 w-1/4" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function CardsSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="flex gap-4 overflow-hidden" aria-hidden="true">
      {Array.from({ length: count }, (_, card) => (
        <div key={card} className="w-[148px] shrink-0">
          <Skeleton className="aspect-square w-full" />
          <Skeleton className="mt-3 h-3.5 w-3/4" />
          <Skeleton className="mt-2 h-3 w-1/2" />
        </div>
      ))}
    </div>
  );
}
