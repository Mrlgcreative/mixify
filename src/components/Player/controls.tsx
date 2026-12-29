import { Repeat, Repeat1, Shuffle, SkipBack, SkipForward, Volume1, Volume2, VolumeX } from 'lucide-react';

import { t } from '../../i18n';
import { usePlayer } from '../../store/playerStore';
import { formatTime } from '../../utils/format';
import { PlayButton } from '../ui/ui';
import { ProgressBar } from './ProgressBar';

const REPEAT_LABELS = {
  off: 'Répéter la file',
  all: 'Répéter ce titre',
  one: 'Ne plus répéter',
} as const;

/** Aléatoire, précédent, lecture, suivant, répéter. */
export function Transport({ size = 38, wide = false }: { size?: number; wide?: boolean }) {
  const playing = usePlayer((s) => s.isPlaying);
  const shuffle = usePlayer((s) => s.shuffle);
  const repeat = usePlayer((s) => s.repeat);
  const { toggle, next, previous, toggleShuffle, cycleRepeat } = usePlayer.getState();
  const RepeatIcon = repeat === 'one' ? Repeat1 : Repeat;
  const skip = size > 50 ? 30 : 21;
  const small = size > 50 ? 22 : 18;
  const button = 'flex items-center justify-center rounded-full p-1.5 transition active:scale-90';

  return (
    <div className={`flex items-center ${wide ? 'w-full justify-between' : 'gap-4'}`}>
      <button
        type="button"
        onClick={toggleShuffle}
        aria-pressed={shuffle}
        aria-label={t('Mode aléatoire')}
        title={t('Mode aléatoire')}
        className={`${button} ${shuffle ? 'text-accent-text' : 'opacity-60 hover:opacity-100'}`}
      >
        <Shuffle size={small} />
      </button>
      <button
        type="button"
        onClick={() => void previous()}
        aria-label={t('Titre précédent')}
        title={t('Titre précédent')}
        className={`${button} hover:opacity-80`}
      >
        <SkipBack size={skip} fill="currentColor" />
      </button>
      <PlayButton playing={playing} size={size} onClick={() => void toggle()} />
      <button
        type="button"
        onClick={() => void next(true)}
        aria-label={t('Titre suivant')}
        title={t('Titre suivant')}
        className={`${button} hover:opacity-80`}
      >
        <SkipForward size={skip} fill="currentColor" />
      </button>
      <button
        type="button"
        onClick={cycleRepeat}
        aria-pressed={repeat !== 'off'}
        aria-label={t(REPEAT_LABELS[repeat])}
        title={t(REPEAT_LABELS[repeat])}
        className={`${button} ${repeat === 'off' ? 'opacity-60 hover:opacity-100' : 'text-accent-text'}`}
      >
        <RepeatIcon size={small} />
      </button>
    </div>
  );
}

/** Position dans le titre, avec les deux temps. */
export function Timeline({ stacked = false }: { stacked?: boolean }) {
  const position = usePlayer((s) => s.position);
  const duration = usePlayer((s) => s.duration);
  const seek = usePlayer((s) => s.seek);
  const bar = (
    <ProgressBar
      value={position}
      max={duration}
      onChange={seek}
      label={t('Position dans le morceau')}
      valueText={`${formatTime(position)} / ${formatTime(duration)}`}
      className="flex-1"
    />
  );
  const time = 'text-xs tabular-nums opacity-70';
  if (stacked) {
    return (
      <div>
        <div className="flex">{bar}</div>
        <div className="mt-1 flex justify-between">
          <span className={time}>{formatTime(position)}</span>
          <span className={time}>{formatTime(duration)}</span>
        </div>
      </div>
    );
  }
  return (
    <div className="flex w-full items-center gap-3">
      <span className={`${time} w-9 text-right`}>{formatTime(position)}</span>
      {bar}
      <span className={`${time} w-9`}>{formatTime(duration)}</span>
    </div>
  );
}

export function Volume({ className = 'w-20' }: { className?: string }) {
  const volume = usePlayer((s) => s.volume);
  const muted = usePlayer((s) => s.muted);
  const { setVolume, toggleMute } = usePlayer.getState();
  const level = muted ? 0 : volume;
  const Icon = level === 0 ? VolumeX : level < 0.5 ? Volume1 : Volume2;
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={toggleMute}
        aria-label={muted ? t('Réactiver le son') : t('Couper le son')}
        className="flex h-9 w-9 items-center justify-center rounded-full opacity-75 transition hover:opacity-100"
      >
        <Icon size={19} />
      </button>
      <ProgressBar value={level} max={1} onChange={setVolume} label={t('Volume')} className={className} />
    </div>
  );
}
