import type { ReactNode } from 'react';
import { ArrowDownToLine, BadgeCheck, Play } from 'lucide-react';

import { intlLocale, t } from '../../i18n';
import { useDownloads } from '../../store/downloadStore';
import { usePlayer } from '../../store/playerStore';
import type { Track } from '../../types/music';
import { formatTime } from '../../utils/format';
import { coverOf } from '../../utils/track';
import { trackLabel } from '../../utils/trackLabel';
import { Equalizer } from '../ui/ui';
import { Cover } from './Cover';
import { LikeButton } from './LikeButton';
import { TrackMenu } from './TrackMenu';

interface TrackListProps {
  tracks: Track[];
  /** Colonnes facultatives, affichées quand la place le permet. */
  columns?: Array<'album' | 'bpm' | 'plays'>;
  /** Titres des colonnes au-dessus de la liste. */
  header?: boolean;
  /** Rang à gauche de la pochette. */
  numbered?: boolean;
  /** Premier rang affiché. */
  from?: number;
  /** Album : toutes les pochettes seraient les mêmes. */
  hideCover?: boolean;
  /** Retire le titre (édition d'une playlist). */
  onRemove?: (track: Track) => void;
  /** Liste jouée au clic, si plus longue que la liste affichée. */
  context?: Track[];
  /** Remplace le nom de l'artiste sous le titre. */
  detail?: (track: Track) => ReactNode;
  className?: string;
}

/** Tableau de titres : un clic sur la ligne lance la lecture. */
export function TrackList({
  tracks,
  columns = [],
  header = false,
  numbered = false,
  from = 1,
  hideCover = false,
  onRemove,
  context,
  detail,
  className = '',
}: TrackListProps) {
  const has = (name: 'album' | 'bpm' | 'plays') => columns.includes(name);
  return (
    <div className={`cq ${className}`}>
      {header && (
        <div className="mb-2 hidden items-center gap-3.5 border-b border-line px-3 pb-2.5 text-[13px] text-muted c-lg:flex">
          {numbered && <span className="w-6 text-center">#</span>}
          <span className="flex-1">{t('Titre')}</span>
          {has('album') && <span className="hidden w-[170px] c-2xl:block">{t('Album')}</span>}
          {has('bpm') && <span className="hidden w-[52px] c-lg:block">BPM</span>}
          {has('plays') && <span className="hidden w-[130px] c-lg:block">{t('Écoutes')}</span>}
          <span className="w-[116px] pr-8 text-right">{t('Durée')}</span>
        </div>
      )}
      <ul>
        {tracks.map((track, index) => (
          <Row
            key={track.playlistEntryId ?? track.id}
            track={track}
            rank={numbered ? from + index : null}
            hideCover={hideCover}
            album={has('album')}
            bpm={has('bpm')}
            plays={has('plays')}
            detail={detail?.(track)}
            onPlay={() => void usePlayer.getState().playTrack(track, context ?? tracks)}
            onRemove={onRemove && (() => onRemove(track))}
          />
        ))}
      </ul>
    </div>
  );
}

function Row({
  track,
  rank,
  hideCover,
  album,
  bpm,
  plays,
  detail,
  onPlay,
  onRemove,
}: {
  track: Track;
  rank: number | null;
  hideCover: boolean;
  album: boolean;
  bpm: boolean;
  plays: boolean;
  detail?: ReactNode;
  onPlay: () => void;
  onRemove?: () => void;
}) {
  const current = usePlayer((s) => s.currentTrack?.id === track.id);
  const playing = usePlayer((s) => s.isPlaying && s.currentTrack?.id === track.id);
  const toggle = usePlayer((s) => s.toggle);
  const saved = useDownloads((s) => s.ids.has(track.id));
  const { title, artist } = trackLabel(track);
  const start = () => (current ? void toggle() : onPlay());

  return (
    <li
      className={`group relative flex h-[58px] items-center gap-3.5 rounded-card px-2 md:px-3 ${
        current ? 'bg-elevated' : 'hover:bg-elevated/60'
      }`}
    >
      {/* Le bouton couvre la ligne ; les actions passent au-dessus. */}
      <button
        type="button"
        onClick={start}
        aria-label={playing ? t('Pause {title}', { title }) : t('Lire {title}', { title })}
        className="absolute inset-0 rounded-card"
      />
      {rank !== null && (
        <span className="pointer-events-none flex w-6 shrink-0 justify-center text-[15px] font-bold tabular-nums text-muted">
          {current ? (
            <Equalizer playing={playing} />
          ) : (
            <>
              <span className="group-hover:hidden">{rank}</span>
              <Play size={15} fill="currentColor" className="hidden text-text group-hover:block" />
            </>
          )}
        </span>
      )}
      {!hideCover && (
        <Cover imageUrl={coverOf(track)} className="pointer-events-none h-[42px] w-[42px] !rounded-[5px]" />
      )}
      <div className="pointer-events-none min-w-0 flex-1">
        <p className={`truncate text-[15px] font-bold ${current ? 'text-accent-text' : 'text-text'}`}>
          {title}
        </p>
        <p className="flex items-center gap-1.5 text-sm text-muted">
          {saved && (
            <ArrowDownToLine
              size={13}
              className="shrink-0 text-accent-text"
              aria-label={t('Disponible hors ligne')}
            />
          )}
          <span className="truncate">{detail ?? artist}</span>
          {!detail && track.artist.verified && (
            <BadgeCheck size={14} className="shrink-0 text-accent-text" aria-label={t('Artiste certifié')} />
          )}
        </p>
      </div>
      {album && (
        <span className="pointer-events-none hidden w-[170px] shrink-0 truncate text-sm text-muted c-2xl:block">
          {track.album?.title ?? ''}
        </span>
      )}
      {bpm && (
        <span className="pointer-events-none hidden w-[52px] shrink-0 text-sm tabular-nums text-muted c-lg:block">
          {track.bpm ? Math.round(track.bpm) : '–'}
        </span>
      )}
      {plays && (
        <span className="pointer-events-none hidden w-[130px] shrink-0 text-sm tabular-nums text-muted c-lg:block">
          {t('{n} écoutes', { n: (track.plays ?? 0).toLocaleString(intlLocale()) })}
        </span>
      )}
      <div className="relative flex shrink-0 items-center text-muted">
        <LikeButton track={track} className="hidden sm:inline-flex" />
        <span className="pointer-events-none hidden w-11 text-right text-sm tabular-nums c-md:block">
          {track.duration > 0 ? formatTime(track.duration) : '–'}
        </span>
        <TrackMenu track={track} onRemove={onRemove} className="-mr-2 hover:text-text" />
      </div>
    </li>
  );
}
