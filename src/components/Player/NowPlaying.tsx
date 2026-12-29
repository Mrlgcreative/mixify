import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ListMusic, MicVocal, Share2, Speaker } from 'lucide-react';

import { tintStyle, useCoverPalette } from '../../hooks/useCoverPalette';
import { t } from '../../i18n';
import { usePlayer } from '../../store/playerStore';
import { useRouter } from '../../store/routerStore';
import { useShare } from '../../store/shareStore';
import type { Track } from '../../types/music';
import { formatTime } from '../../utils/format';
import { coverOf, hasArtistPage } from '../../utils/track';
import { trackLabel } from '../../utils/trackLabel';
import { Cover } from '../common/Cover';
import { LikeButton } from '../common/LikeButton';
import { TrackMenu } from '../common/TrackMenu';
import { NextRow } from '../Shell/RightPanel';
import { IconButton } from '../ui/ui';
import { ArtistCard } from './ArtistCard';
import { LyricsCard, LyricsView } from './Lyrics';
import { AutoMixPill } from './Player';
import { Timeline, Transport, Volume } from './controls';

interface NowPlayingProps {
  track: Track;
  onClose: () => void;
  onOutput: () => void;
}

/** Lecteur plein écran, aux couleurs de la pochette. */
export function NowPlaying({ track, onClose, onOutput }: NowPlayingProps) {
  const palette = useCoverPalette(coverOf(track));
  const root = useRef<HTMLDivElement>(null);
  const [lyricsOnly, setLyricsOnly] = useState(false);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    root.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      // Une fenêtre ouverte par-dessus se ferme d'abord.
      if (event.key === 'Escape' && !document.querySelector('[role="dialog"][aria-modal="true"]:not([data-player])')) {
        close.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div
      ref={root}
      data-player
      role="dialog"
      aria-modal="true"
      aria-label={t('Lecteur')}
      tabIndex={-1}
      style={tintStyle(palette)}
      className="on-dark tint-stage fixed inset-0 z-[70] animate-player-in pt-[env(safe-area-inset-top)] outline-none"
    >
      <Header track={track} onClose={lyricsOnly ? () => setLyricsOnly(false) : onClose} />
      <Desktop track={track} onOutput={onOutput} />
      {lyricsOnly ? (
        <div className="flex h-[calc(100%-64px)] flex-col px-6 pb-[calc(env(safe-area-inset-bottom)+20px)] md:hidden">
          <LyricsView track={track} className="min-h-0 flex-1" />
          <div className="pt-4">
            <Timeline stacked />
            <div className="mt-2">
              <Transport size={60} wide />
            </div>
          </div>
        </div>
      ) : (
        <Mobile track={track} onOutput={onOutput} onLyrics={() => setLyricsOnly(true)} />
      )}
    </div>
  );
}

function Header({ track, onClose }: { track: Track; onClose: () => void }) {
  return (
    <header className="flex h-16 items-center justify-between px-4 md:h-[84px] md:px-9">
      <IconButton icon={ChevronDown} size={27} label={t('Réduire le lecteur')} onClick={onClose} />
      <div className="min-w-0 px-3 text-center">
        <p className="text-sm text-subtle">{t('En lecture')}</p>
        <p className="truncate text-[15px] font-bold">
          {track.album?.title ?? trackLabel(track).artist}
        </p>
      </div>
      <TrackMenu track={track} size={24} />
    </header>
  );
}

function ArtistName({ track, className }: { track: Track; className: string }) {
  return (
    <button
      type="button"
      disabled={!hasArtistPage(track)}
      onClick={() => useRouter.getState().go('artist-page', { id: track.artist.id })}
      className={`block max-w-full truncate text-subtle enabled:hover:underline ${className}`}
    >
      {trackLabel(track).artist}
    </button>
  );
}

function Desktop({ track, onOutput }: { track: Track; onOutput: () => void }) {
  const queue = usePlayer((s) => s.queue);
  const index = usePlayer((s) => s.currentIndex);
  const [tab, setTab] = useState<'next' | 'artist'>('next');
  const upcoming = queue.slice(index + 1);

  return (
    <div className="hidden h-[calc(100%-84px)] flex-col px-10 pb-8 md:flex xl:px-16">
      <div className="flex min-h-0 flex-1 items-start gap-10 pt-4 xl:gap-16">
        <div className="w-[34%] max-w-[430px] shrink-0">
          {/* La hauteur borne la pochette sur les écrans bas. */}
          <Cover
            imageUrl={coverOf(track)}
            className="aspect-square w-full max-w-[calc(100dvh-400px)] !rounded-panel"
          />
          <div className="mt-6 flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <h1 className="line-clamp-2 break-words text-[30px] font-black leading-[1.1] xl:text-[40px]">
                {trackLabel(track).title}
              </h1>
              <ArtistName track={track} className="mt-1.5 text-lg" />
            </div>
            <LikeButton track={track} size={28} className="!h-12 !w-12" />
          </div>
        </div>
        <LyricsView track={track} className="h-full min-w-0 flex-1" />
        <aside className="hidden h-full max-h-[600px] w-[320px] shrink-0 flex-col rounded-[14px] bg-black/30 p-5 lg:flex">
          <div role="tablist" className="mb-2 flex gap-5 text-[15px] font-bold">
            {(['next', 'artist'] as const).map((name) => (
              <button
                key={name}
                type="button"
                role="tab"
                aria-selected={tab === name}
                onClick={() => setTab(name)}
                className={`rounded transition ${tab === name ? '' : 'opacity-50 hover:opacity-90'}`}
              >
                {name === 'next' ? t('À suivre') : t('Artiste')}
              </button>
            ))}
          </div>
          <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto">
            {tab === 'artist' ? (
              <ArtistCard track={track} className="!bg-transparent [&>div]:px-0" />
            ) : upcoming.length > 0 ? (
              upcoming.map((next) => (
                <NextRow
                  key={next.id}
                  track={next}
                  time={next.duration > 0 ? formatTime(next.duration) : undefined}
                />
              ))
            ) : (
              <p className="pt-2 text-sm leading-relaxed text-subtle">
                {t('Rien à suivre. Ajoute des titres avec le bouton « … » d’une chanson.')}
              </p>
            )}
          </div>
        </aside>
      </div>
      <div className="shrink-0 pt-6">
        <Timeline />
        <div className="mt-4 flex items-center">
          <div className="flex flex-1 rounded-full">
            <AutoMixPill />
          </div>
          <Transport size={62} />
          <div className="flex flex-1 items-center justify-end gap-1.5">
            <IconButton
              icon={Share2}
              label={t('Partager')}
              onClick={() => useShare.getState().open(track)}
            />
            <IconButton icon={Speaker} label={t('Où écouter ?')} onClick={onOutput} />
            <Volume className="w-[110px]" />
          </div>
        </div>
      </div>
    </div>
  );
}

function Mobile({
  track,
  onOutput,
  onLyrics,
}: {
  track: Track;
  onOutput: () => void;
  onLyrics: () => void;
}) {
  const toggleQueue = usePlayer((s) => s.toggleQueue);
  return (
    <div className="no-scrollbar h-[calc(100%-64px)] overflow-y-auto px-6 pb-[calc(env(safe-area-inset-bottom)+28px)] md:hidden">
      <div className="flex min-h-full flex-col justify-center pb-4">
        <Cover
          imageUrl={coverOf(track)}
          className="mx-auto aspect-square w-full max-w-[46dvh] !rounded-[10px]"
        />
        <div className="mt-7 flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-2xl font-black">{trackLabel(track).title}</h1>
            <ArtistName track={track} className="text-base" />
          </div>
          <LikeButton track={track} size={26} className="-mr-2" />
        </div>
        <div className="mt-5">
          <Timeline stacked />
        </div>
        <div className="mt-4">
          <Transport size={66} wide />
        </div>
        <div className="mt-6 flex items-center justify-between">
          <IconButton icon={Speaker} label={t('Où écouter ?')} onClick={onOutput} className="-ml-2.5" />
          <AutoMixPill />
          <IconButton icon={MicVocal} label={t('Paroles')} onClick={onLyrics} />
          <IconButton
            icon={Share2}
            label={t('Partager')}
            onClick={() => useShare.getState().open(track)}
          />
          <IconButton
            icon={ListMusic}
            label={t("File d'attente")}
            onClick={toggleQueue}
            className="-mr-2.5"
          />
        </div>
      </div>
      <LyricsCard track={track} onOpen={onLyrics} />
      <ArtistCard track={track} className="mt-4" />
    </div>
  );
}
