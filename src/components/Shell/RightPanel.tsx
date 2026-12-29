import { Share2 } from 'lucide-react';

import { tintStyle, useCoverPalette } from '../../hooks/useCoverPalette';
import { t } from '../../i18n';
import { usePlayer } from '../../store/playerStore';
import { useRouter } from '../../store/routerStore';
import { useShare } from '../../store/shareStore';
import type { Track } from '../../types/music';
import { coverOf, hasArtistPage } from '../../utils/track';
import { trackLabel } from '../../utils/trackLabel';
import { Cover } from '../common/Cover';
import { TrackMenu } from '../common/TrackMenu';
import { ArtistCard } from '../Player/ArtistCard';
import { LyricsCard } from '../Player/Lyrics';
import { QueuePanel } from '../Queue/QueuePanel';
import { IconButton } from '../ui/ui';

/** Ligne simple d'un titre à suivre. */
export function NextRow({ track, time }: { track: Track; time?: string }) {
  const { title, artist } = trackLabel(track);
  return (
    <button
      type="button"
      onClick={() => void usePlayer.getState().playTrack(track)}
      className="flex w-full items-center gap-3.5 rounded-card py-1.5 text-left hover:bg-white/5"
    >
      <Cover imageUrl={coverOf(track)} className="h-11 w-11 !rounded-md" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-bold">{title}</span>
        <span className="block truncate text-sm text-subtle">{artist}</span>
      </span>
      {time && <span className="pr-1 text-sm tabular-nums text-subtle">{time}</span>}
    </button>
  );
}

function NowPanel({ track }: { track: Track }) {
  const palette = useCoverPalette(coverOf(track));
  const queue = usePlayer((s) => s.queue);
  const index = usePlayer((s) => s.currentIndex);
  const toggleQueue = usePlayer((s) => s.toggleQueue);
  const { go, setPlayerOpen } = useRouter.getState();
  const { title, artist } = trackLabel(track);
  const upcoming = queue.slice(index + 1, index + 4);

  return (
    <div className="on-dark tint-panel h-full" style={tintStyle(palette)}>
      <div className="no-scrollbar h-full overflow-y-auto p-[18px]">
        <header className="-mt-1.5 mb-2 flex items-center justify-between">
          <h2 className="text-[15px] font-bold tracking-normal">{t('En lecture')}</h2>
          <TrackMenu track={track} className="-mr-2.5" />
        </header>
        <button
          type="button"
          onClick={() => setPlayerOpen(true)}
          aria-label={t('Ouvrir le lecteur en grand')}
          className="block w-full"
        >
          <Cover imageUrl={coverOf(track)} className="aspect-square w-full !rounded-[10px]" />
        </button>
        <div className="mt-4 flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-[22px] font-black leading-tight">{title}</h3>
            <button
              type="button"
              disabled={!hasArtistPage(track)}
              onClick={() => go('artist-page', { id: track.artist.id })}
              className="block max-w-full truncate text-[15px] text-subtle enabled:hover:underline"
            >
              {artist}
            </button>
          </div>
          <IconButton
            icon={Share2}
            label={t('Partager')}
            onClick={() => useShare.getState().open(track)}
            className="-mr-2.5"
          />
        </div>
        <LyricsCard track={track} onOpen={() => setPlayerOpen(true)} />
        {upcoming.length > 0 && (
          <section className="mt-5">
            <div className="mb-1 flex items-baseline justify-between">
              <h3 className="text-[15px] font-bold tracking-normal">{t('À suivre')}</h3>
              <button
                type="button"
                onClick={toggleQueue}
                className="text-[13px] font-bold text-subtle hover:text-text"
              >
                {t('Tout voir')}
              </button>
            </div>
            {upcoming.map((next) => (
              <NextRow key={next.id} track={next} />
            ))}
          </section>
        )}
        <ArtistCard track={track} className="mt-5" />
      </div>
    </div>
  );
}

/**
 * Panneau de droite. La file remplace « En lecture » ; sur un écran étroit,
 * elle passe par-dessus la page et « En lecture » disparaît.
 */
export function RightPanel({ wide }: { wide: boolean }) {
  const track = usePlayer((s) => s.currentTrack);
  const queueOpen = usePlayer((s) => s.queueOpen);
  const toggleQueue = usePlayer((s) => s.toggleQueue);

  if (queueOpen) {
    return (
      <>
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          onClick={toggleQueue}
          className={`fixed inset-0 z-[74] cursor-default bg-black/50 ${wide ? '' : 'xl:hidden'}`}
        />
        <aside
          aria-label={t("File d'attente")}
          className={`fixed inset-x-0 bottom-0 top-[calc(env(safe-area-inset-top)+48px)] z-[75] overflow-hidden rounded-t-[18px] bg-panel pb-[env(safe-area-inset-bottom)] text-text md:inset-x-auto md:bottom-[92px] md:right-2 md:top-16 md:w-[340px] md:rounded-panel md:ring-1 md:ring-line ${
            wide ? '' : 'xl:static xl:z-auto xl:w-[312px] xl:shrink-0 xl:ring-0'
          }`}
        >
          <QueuePanel onClose={toggleQueue} />
        </aside>
      </>
    );
  }
  if (!track || wide) return null;
  return (
    <aside
      aria-label={t('En lecture')}
      className="hidden w-[312px] shrink-0 overflow-hidden rounded-panel xl:block"
    >
      <NowPanel track={track} />
    </aside>
  );
}
