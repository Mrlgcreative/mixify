import { useState } from 'react';
import { Blend, ListMusic, Maximize2, MicVocal, MonitorSmartphone, Pause, Play, Speaker } from 'lucide-react';

import { tintStyle, useCoverPalette } from '../../hooks/useCoverPalette';
import { t } from '../../i18n';
import { usePlayer } from '../../store/playerStore';
import { useRouter } from '../../store/routerStore';
import { coverOf, hasArtistPage } from '../../utils/track';
import { trackLabel } from '../../utils/trackLabel';
import { Cover } from '../common/Cover';
import { LikeButton } from '../common/LikeButton';
import { IconButton } from '../ui/ui';
import { NowPlaying } from './NowPlaying';
import { OutputMenu } from './OutputMenu';
import { Timeline, Transport, Volume } from './controls';
import { usePlaybackSync } from './usePlaybackReporter';

/** Pastille AutoMix : allumée, les titres s'enchaînent en rythme. */
export function AutoMixPill() {
  const style = usePlayer((s) => s.transitionStyle);
  const mixing = usePlayer((s) => s.mixing);
  const setStyle = usePlayer((s) => s.setTransitionStyle);
  const active = style === 'automix';
  return (
    <button
      type="button"
      onClick={() => setStyle(active ? 'off' : 'automix')}
      aria-pressed={active}
      title={active ? t("Désactiver l'AutoMix") : t('Enchaîner les titres en rythme')}
      className={`flex h-[30px] shrink-0 items-center gap-2 rounded-full px-3 text-[13px] font-bold transition ${
        active ? 'bg-primary/15 text-accent-text' : 'opacity-60 hover:opacity-100'
      }`}
    >
      <Blend size={15} className={mixing ? 'animate-pulse' : ''} />
      {mixing ? t('Mixage') : 'AutoMix'}
    </button>
  );
}

/** Position en filet, seule à suivre chaque instant. */
function MiniProgress() {
  const ratio = usePlayer((s) => (s.duration > 0 ? Math.min(1, s.position / s.duration) : 0));
  return (
    <div className="absolute inset-x-2 bottom-0 h-[2px] rounded-full bg-white/25" aria-hidden="true">
      <div className="h-full rounded-full bg-[#f5f1e8]" style={{ width: `${ratio * 100}%` }} />
    </div>
  );
}

/** Lecture : barre du bas sur ordinateur, bandeau coloré sur téléphone. */
export function Player() {
  const { session, switchOutput } = usePlaybackSync();
  const track = usePlayer((s) => s.currentTrack);
  const playing = usePlayer((s) => s.isPlaying);
  const queueOpen = usePlayer((s) => s.queueOpen);
  const notice = usePlayer((s) => s.notice);
  const { toggle, toggleQueue, clearNotice } = usePlayer.getState();
  const playerOpen = useRouter((s) => s.playerOpen);
  const { setPlayerOpen, go } = useRouter.getState();
  const [outputOpen, setOutputOpen] = useState(false);
  const cover = coverOf(track);
  const palette = useCoverPalette(cover);

  if (!track) return null;
  const { title, artist } = trackLabel(track);

  return (
    <>
      {/* Ordinateur et tablette */}
      <footer
        aria-label={t('Lecteur')}
        className="hidden h-[84px] shrink-0 items-center gap-4 px-5 md:flex"
      >
        <div className="flex min-w-0 flex-1 items-center gap-3.5 lg:max-w-[330px] lg:basis-[330px]">
          <button
            type="button"
            onClick={() => setPlayerOpen(true)}
            aria-label={t('Ouvrir le lecteur en grand')}
            className="group relative shrink-0 rounded-md"
          >
            <Cover imageUrl={cover} className="h-14 w-14 !rounded-md" />
            <span className="absolute inset-0 hidden items-center justify-center rounded-md bg-black/50 text-white group-hover:flex">
              <Maximize2 size={18} />
            </span>
          </button>
          <div className="min-w-0">
            <p className="truncate text-[15px] font-bold">{title}</p>
            <button
              type="button"
              disabled={!hasArtistPage(track)}
              onClick={() => go('artist-page', { id: track.artist.id })}
              className="block max-w-full truncate text-sm text-muted enabled:hover:underline"
            >
              {artist}
            </button>
          </div>
          <LikeButton track={track} />
        </div>

        <div className="flex min-w-0 flex-[1.6] flex-col items-center gap-1.5">
          <Transport />
          <div className="w-full max-w-[640px]">
            <Timeline />
          </div>
        </div>

        <div className="flex min-w-0 flex-1 items-center justify-end gap-1 lg:max-w-[330px] lg:basis-[330px]">
          {session && (
            <IconButton
              icon={MonitorSmartphone}
              size={18}
              active={session.output === 'mobile'}
              label={
                session.output === 'web'
                  ? t('Continuer sur le téléphone')
                  : t('Reprendre dans ce navigateur')
              }
              onClick={() => void switchOutput(session.output === 'web' ? 'mobile' : 'web')}
            />
          )}
          <span className="mr-1 hidden lg:block">
            <AutoMixPill />
          </span>
          <IconButton icon={MicVocal} size={18} label={t('Paroles')} onClick={() => setPlayerOpen(true)} />
          <IconButton
            icon={ListMusic}
            size={18}
            active={queueOpen}
            aria-pressed={queueOpen}
            label={t("File d'attente")}
            onClick={toggleQueue}
          />
          <IconButton
            icon={Speaker}
            size={18}
            label={t('Où écouter ?')}
            onClick={() => setOutputOpen(true)}
          />
          <span className="hidden lg:block">
            <Volume className="w-[72px]" />
          </span>
        </div>
      </footer>

      {/* Téléphone */}
      <div
        className="on-dark tint-mini fixed inset-x-2 bottom-[calc(62px+env(safe-area-inset-bottom))] z-40 flex h-[58px] items-center gap-3 rounded-[10px] px-2 md:hidden"
        style={tintStyle(palette)}
      >
        <button
          type="button"
          onClick={() => setPlayerOpen(true)}
          aria-label={t('Ouvrir le lecteur')}
          className="absolute inset-0 rounded-[10px]"
        />
        <Cover imageUrl={cover} className="pointer-events-none h-[42px] w-[42px] !rounded-md" />
        <div className="pointer-events-none min-w-0 flex-1">
          <p className="truncate text-sm font-bold">{title}</p>
          <p className="truncate text-[13px] text-subtle">{artist}</p>
        </div>
        <LikeButton track={track} size={21} className="relative" />
        <button
          type="button"
          onClick={() => void toggle()}
          aria-label={playing ? t('Pause') : t('Lecture')}
          className="relative flex h-10 w-10 items-center justify-center"
        >
          {playing ? <Pause size={22} fill="currentColor" /> : <Play size={22} fill="currentColor" />}
        </button>
        <MiniProgress />
      </div>

      {notice && (
        <button
          type="button"
          role="alert"
          onClick={clearNotice}
          className="fixed bottom-[calc(130px+env(safe-area-inset-bottom))] left-1/2 z-[80] w-max max-w-[90vw] -translate-x-1/2 rounded-full bg-text px-5 py-3 text-sm font-bold text-bg md:bottom-24"
        >
          {notice}
        </button>
      )}
      {playerOpen && (
        <NowPlaying
          track={track}
          onClose={() => setPlayerOpen(false)}
          onOutput={() => setOutputOpen(true)}
        />
      )}
      {outputOpen && <OutputMenu onClose={() => setOutputOpen(false)} />}
    </>
  );
}
