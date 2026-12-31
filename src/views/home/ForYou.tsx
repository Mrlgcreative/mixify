import { AudioLines, Square } from 'lucide-react';

import { Carousel } from '../../components/common/Carousel';
import { Cover } from '../../components/common/Cover';
import { Equalizer, PlayButton } from '../../components/ui/ui';
import { useCoverPalette } from '../../hooks/useCoverPalette';
import { usePreview } from '../../hooks/usePreview';
import { t } from '../../i18n';
import { usePlayer } from '../../store/playerStore';
import type { Track } from '../../types/music';
import { coverOf } from '../../utils/track';
import { trackLabel } from '../../utils/trackLabel';

/** Titre en cours, et de quoi le lancer ou le mettre en pause. */
export function useTrackPlay(track: Track, queue: Track[]) {
  const current = usePlayer((s) => s.currentTrack?.id === track.id);
  const playing = usePlayer((s) => s.isPlaying) && current;
  const play = () => {
    const player = usePlayer.getState();
    void (current ? player.toggle() : player.playTrack(track, queue));
  };
  return { current, playing, play };
}

/** Vrai quand la file du lecteur est cette liste. */
export function useListPlay(tracks: Track[]) {
  const active = usePlayer(
    (s) => s.queue.length === tracks.length && s.queue[0]?.id === tracks[0]?.id && s.currentTrack !== null,
  );
  const playing = usePlayer((s) => s.isPlaying) && active;
  const play = () => {
    const player = usePlayer.getState();
    void (active ? player.toggle() : player.playTrack(tracks[0], tracks));
  };
  return { playing, play };
}

/** Six titres à relancer d'un geste, visibles sans défiler. */
export function QuickPicks({ tracks }: { tracks: Track[] }) {
  if (tracks.length === 0) return null;
  return (
    <ul className="grid grid-cols-2 gap-2 px-4 c-2xl:grid-cols-3 md:gap-3 md:px-7">
      {tracks.map((track) => (
        <QuickPick key={track.id} track={track} queue={tracks} />
      ))}
    </ul>
  );
}

function QuickPick({ track, queue }: { track: Track; queue: Track[] }) {
  const { current, playing, play } = useTrackPlay(track, queue);
  const { title, artist } = trackLabel(track);
  return (
    <li className="group relative">
      <button
        type="button"
        onClick={play}
        aria-label={playing ? t('Pause {title}', { title }) : `${t('Lire {title}', { title })}, ${artist}`}
        className="flex h-[60px] w-full items-center gap-3 overflow-hidden rounded-card bg-elevated pr-3 text-left transition hover:bg-line md:h-[68px]"
      >
        <Cover imageUrl={coverOf(track)} className="h-full w-[60px] !rounded-none md:w-[68px]" />
        <span
          className={`line-clamp-2 min-w-0 flex-1 break-words text-sm font-bold leading-[1.2] md:text-[15px] ${current ? 'text-accent-text' : ''}`}
        >
          {title}
        </span>
        {playing && <Equalizer />}
      </button>
    </li>
  );
}

export interface Pick {
  id: string;
  /** Au-dessus de la carte : « Découverte du jour ». */
  kicker: string;
  title: string;
  /** Pourquoi cette carte est là. */
  reason: string;
  cover?: string;
  /** Titres lancés par le bouton doré. */
  tracks: Track[];
  /** Page à ouvrir ; un titre seul se lance. */
  onOpen?: () => void;
  /** Titre à goûter quelques secondes sans quitter l'accueil. */
  taste?: Track;
}

export function ForYou({ title, picks }: { title: string; picks: Pick[] }) {
  if (picks.length === 0) return null;
  return (
    <Carousel title={title}>
      {picks.map((pick) => (
        <PickCard key={pick.id} pick={pick} />
      ))}
    </Carousel>
  );
}

function PickCard({ pick }: { pick: Pick }) {
  const { kicker, title, reason, cover, tracks, onOpen, taste } = pick;
  const { base } = useCoverPalette(cover);
  const list = useListPlay(tracks);
  const single = useTrackPlay(tracks[0], tracks);
  const { playing, play } = onOpen ? list : single;
  const tasting = usePreview((s) => taste !== undefined && s.id === taste.id);
  return (
    <div className="w-[252px] shrink-0 md:w-[264px]">
      <p className="mb-2 truncate text-[13px] font-medium text-muted">{kicker}</p>
      <div
        className="on-dark group relative overflow-hidden rounded-[14px] transition hover:brightness-110"
        style={{ background: base }}
      >
        <div className="relative">
          <Cover imageUrl={cover} className="aspect-square w-full !rounded-none" />
          <span
            className="absolute inset-x-0 bottom-0 h-24"
            style={{ background: `linear-gradient(${base}00, ${base})` }}
          />
        </div>
        <div className="h-[84px] pl-4 pr-[72px] pt-2">
          <p className="truncate text-[17px] font-black leading-tight">{title}</p>
          <p className="mt-0.5 line-clamp-2 text-[13px] font-medium leading-[1.25] text-[#EDE8DD]">{reason}</p>
        </div>
        <button
          type="button"
          onClick={onOpen ?? play}
          aria-label={`${kicker} : ${title}. ${reason}`}
          className="absolute inset-0 rounded-[14px]"
        />
        {taste && (
          <button
            type="button"
            onClick={() => usePreview.getState().toggle(taste)}
            aria-label={tasting ? t('Arrêter l’extrait') : t('Écouter un extrait de {title}', { title })}
            className={`absolute left-2.5 top-2.5 flex h-[38px] items-center gap-2 rounded-full px-3.5 text-[13px] font-bold transition ${
              tasting ? 'bg-primary text-primary-contrast' : 'bg-[#0a0a0bb8] text-text hover:bg-[#0a0a0b]'
            }`}
          >
            {tasting ? <Square size={12} fill="currentColor" /> : <AudioLines size={16} />}
            {tasting ? t('Arrêter') : t('Extrait')}
          </button>
        )}
        <PlayButton
          playing={playing}
          size={46}
          onClick={play}
          label={playing ? t('Pause {title}', { title }) : t('Lire {title}', { title })}
          className="absolute bottom-5 right-3"
        />
      </div>
    </div>
  );
}
