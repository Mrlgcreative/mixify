import { useState, type DragEvent, type KeyboardEvent } from 'react';
import { GripVertical, ListMusic, X } from 'lucide-react';

import { MAX_CROSSFADE_SECONDS, MIN_CROSSFADE_SECONDS } from '../../audio/crossfade';
import { t } from '../../i18n';
import { usePlayer } from '../../store/playerStore';
import type { Track, TransitionMode } from '../../types/music';
import { coverOf } from '../../utils/track';
import { trackLabel } from '../../utils/trackLabel';
import { Cover } from '../common/Cover';
import { Chips, EmptyState, Equalizer, IconButton } from '../ui/ui';

const TRANSITIONS: Array<{ value: TransitionMode; label: string }> = [
  { value: 'off', label: 'Aucun' },
  { value: 'automix', label: 'AutoMix' },
  { value: 'crossfade', label: 'Fondu' },
];

const HINTS: Record<TransitionMode, string> = {
  off: 'Les titres s’enchaînent sans fondu.',
  automix: 'Mixify aligne les rythmes et enchaîne sans coupure.',
  crossfade: 'La fin d’un titre se mêle au début du suivant.',
};

/** Passage d'un titre à l'autre : aucun, AutoMix ou fondu réglable. */
export function TransitionSettings() {
  const style = usePlayer((s) => s.transitionStyle);
  const seconds = usePlayer((s) => s.crossfadeSeconds);
  const { setTransitionStyle, setCrossfadeSeconds } = usePlayer.getState();
  return (
    <div>
      <Chips
        label={t('Passage entre les titres')}
        options={TRANSITIONS}
        value={style}
        onChange={setTransitionStyle}
        gold
      />
      <p className="mt-2.5 text-[13px] leading-snug text-muted">{t(HINTS[style])}</p>
      {style === 'crossfade' && (
        <label className="mt-3 flex items-center gap-3 text-sm font-bold">
          <span className="sr-only">{t('Durée du fondu en secondes')}</span>
          <input
            type="range"
            min={MIN_CROSSFADE_SECONDS}
            max={MAX_CROSSFADE_SECONDS}
            step={1}
            value={seconds}
            onChange={(event) => setCrossfadeSeconds(Number(event.target.value))}
            className="min-w-0 flex-1 accent-primary"
          />
          <span className="w-9 text-right tabular-nums">{seconds} s</span>
        </label>
      )}
    </div>
  );
}

function QueueRow({
  track,
  index,
  onDragStart,
  onDrop,
  target,
  onTarget,
}: {
  track: Track;
  index: number;
  onDragStart: () => void;
  onDrop: () => void;
  target: boolean;
  onTarget: () => void;
}) {
  const { playTrack, reorderQueue, removeFromQueue } = usePlayer.getState();
  const { title, artist } = trackLabel(track);
  const onKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    const step = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;
    if (!step) return;
    event.preventDefault();
    reorderQueue(index, index + step);
  };
  return (
    <li
      draggable
      onDragStart={(event: DragEvent) => {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', track.id);
        onDragStart();
      }}
      onDragOver={(event) => {
        event.preventDefault();
        onTarget();
      }}
      onDrop={(event) => {
        event.preventDefault();
        onDrop();
      }}
      className={`group relative flex h-[54px] items-center gap-3 rounded-card px-2 hover:bg-elevated/70 ${
        target ? 'shadow-[inset_0_2px_0_rgb(var(--accent-text))]' : ''
      }`}
    >
      <button
        type="button"
        onClick={() => void playTrack(track)}
        aria-label={t('Lire {title}', { title })}
        className="absolute inset-0 rounded-card"
      />
      <Cover imageUrl={coverOf(track)} className="pointer-events-none h-[42px] w-[42px] !rounded-[5px]" />
      <div className="pointer-events-none min-w-0 flex-1">
        <p className="truncate text-[15px] font-bold">{title}</p>
        <p className="truncate text-sm text-muted">{artist}</p>
      </div>
      <button
        type="button"
        onClick={() => removeFromQueue(index)}
        aria-label={t('Retirer {title} de la file', { title })}
        title={t('Retirer de la file')}
        className="relative flex h-9 w-8 items-center justify-center rounded-full text-muted hover:text-text lg:opacity-0 lg:focus-visible:opacity-100 lg:group-hover:opacity-100"
      >
        <X size={16} />
      </button>
      <button
        type="button"
        onKeyDown={onKey}
        aria-label={t('Déplacer {title} avec les flèches', { title })}
        className="relative flex h-9 w-7 cursor-grab items-center justify-center rounded-full text-muted active:cursor-grabbing"
      >
        <GripVertical size={18} />
      </button>
    </li>
  );
}

/** File d'attente : titre en cours, suite à ranger, passage entre les titres. */
export function QueuePanel({ onClose }: { onClose: () => void }) {
  const queue = usePlayer((s) => s.queue);
  const currentIndex = usePlayer((s) => s.currentIndex);
  const current = usePlayer((s) => s.currentTrack);
  const playing = usePlayer((s) => s.isPlaying);
  const { reorderQueue, clearQueue } = usePlayer.getState();
  const [dragged, setDragged] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const upcoming = queue.map((track, index) => ({ track, index })).slice(currentIndex + 1);

  const drop = (index: number) => {
    // En descendant, la ligne se pose avant la cible : tout remonte d'un cran.
    if (dragged !== null) reorderQueue(dragged, dragged < index ? index - 1 : index);
    setDragged(null);
    setOver(null);
  };

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center justify-between py-2.5 pl-[18px] pr-2">
        <h2 className="text-lg font-black">{t("File d'attente")}</h2>
        <IconButton icon={X} label={t('Fermer')} onClick={onClose} />
      </header>
      <div
        className="scrollbar-thin min-h-0 flex-1 overflow-y-auto px-2.5 pb-4"
        onDragEnd={() => {
          setDragged(null);
          setOver(null);
        }}
      >
        {current ? (
          <>
            <p className="px-2 pb-1.5 text-sm text-muted">{t('En cours')}</p>
            <div className="flex h-[58px] items-center gap-3 rounded-card bg-elevated px-2">
              <Cover imageUrl={coverOf(current)} className="h-[42px] w-[42px] !rounded-[5px]" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-bold text-accent-text">
                  {trackLabel(current).title}
                </p>
                <p className="truncate text-sm text-muted">{trackLabel(current).artist}</p>
              </div>
              <span className="pr-2">
                <Equalizer playing={playing} />
              </span>
            </div>
            {upcoming.length > 0 ? (
              <>
                <div className="flex items-center justify-between px-2 pb-1 pt-4">
                  <p className="text-sm text-muted">{t('À suivre · glisse pour ranger')}</p>
                  <button
                    type="button"
                    onClick={clearQueue}
                    className="rounded text-[13px] font-bold hover:underline"
                  >
                    {t('Vider')}
                  </button>
                </div>
                <ul>
                  {upcoming.map(({ track, index }) => (
                    <QueueRow
                      key={track.id}
                      track={track}
                      index={index}
                      onDragStart={() => setDragged(index)}
                      onDrop={() => drop(index)}
                      target={dragged !== null && over === index}
                      onTarget={() => over !== index && setOver(index)}
                    />
                  ))}
                </ul>
              </>
            ) : (
              <p className="px-2 pt-4 text-sm leading-relaxed text-muted">
                {t('Rien à suivre. Ajoute des titres avec le bouton « … » d’une chanson.')}
              </p>
            )}
          </>
        ) : (
          <EmptyState icon={ListMusic} title={t('Ta file est vide')}>
            {t('Lance une chanson, la suite s’affichera ici.')}
          </EmptyState>
        )}
        <section className="mx-0.5 mt-4 rounded-panel bg-elevated p-3.5 [&_button[aria-pressed=false]]:bg-line">
          <h3 className="mb-2.5 text-[15px] font-bold tracking-normal">
            {t('Passage entre les titres')}
          </h3>
          <TransitionSettings />
        </section>
      </div>
    </div>
  );
}
