import type { ReactNode } from 'react';

import { Carousel, Section } from '../../components/common/Carousel';
import { Cover } from '../../components/common/Cover';
import { MediaCard } from '../../components/common/MediaCard';
import { TrackList } from '../../components/common/TrackList';
import { LogoMark } from '../../components/Logo/Logo';
import { Equalizer, PlayButton } from '../../components/ui/ui';
import { tintStyle, useCoverPalette } from '../../hooks/useCoverPalette';
import { useCurrentLine, useLyrics } from '../../hooks/useLyrics';
import { t } from '../../i18n';
import { isGuest } from '../../store/guestStore';
import { openMix } from '../../store/mixStore';
import { usePlayer } from '../../store/playerStore';
import { useRouter } from '../../store/routerStore';
import type { FollowedArtist, Mix, Track } from '../../types/music';
import { countTracks } from '../../utils/format';
import { chorusStart, lineIndexAt, type LyricLine } from '../../utils/lyricLines';
import { singersOf, type Voice } from '../../utils/radio';
import type { Song } from '../../utils/singable';
import { coverOf } from '../../utils/track';
import { trackLabel } from '../../utils/trackLabel';
import { useListPlay, useTrackPlay } from './ForYou';

const RELEASE_ROWS = 4;
const RELEASES = 12;
const STRIPS = ['#F3C24B', '#E5806F', '#7FB2E5', '#A58BE8', '#7CC6A4'];
const MOOD_COLORS = ['#7A4B2A', '#2F6B52', '#9A3D2C', '#3A4C86'];

/** « Dave, Tiakola, Yamê et d’autres ». */
export function singersLine(tracks: Track[], limit = 3): string {
  const names = [...new Set(tracks.flatMap(singersOf))];
  if (names.length === 0) return countTracks(tracks.length);
  const shown = names.slice(0, limit).join(', ');
  return names.length > limit ? t('{names} et d’autres', { names: shown }) : shown;
}

/** La page d'un chanteur : ses titres réunis, il n'a pas de compte ici. */
export const openVoice = ({ name, tracks }: Voice) =>
  openMix({
    id: `rayon-voix-${name.toLowerCase()}`,
    title: name,
    coverUrl: tracks.map(coverOf).find(Boolean),
    tracks,
  });

/** Carte carrée d'un titre jouable. */
function TrackCard({ track, queue }: { track: Track; queue: Track[] }) {
  const { current, playing, play } = useTrackPlay(track, queue);
  const { title, artist } = trackLabel(track);
  return (
    <MediaCard
      title={title}
      subtitle={artist}
      imageUrl={coverOf(track)}
      current={current}
      playing={playing}
      onPlay={play}
    />
  );
}

// ------------------------------------------------------------------- mix

export function MixTile({ mix, index, className = 'w-[164px]' }: { mix: Mix; index: number; className?: string }) {
  const { playing, play } = useListPlay(mix.tracks);
  const singers = singersLine(mix.tracks);
  return (
    <div className={`group relative shrink-0 ${className}`}>
      <div className="on-dark relative overflow-hidden rounded-card">
        <Cover
          imageUrl={mix.coverUrl ?? coverOf(mix.tracks[0])}
          className="aspect-square w-full !rounded-none transition group-hover:brightness-110"
        />
        <span className="absolute inset-0 bg-gradient-to-b from-[#0a0a0b33] from-20% to-[#0a0a0bd9]" />
        <span className="absolute left-2.5 top-2.5 flex h-5 items-center">
          {playing ? <Equalizer /> : <LogoMark className="h-5 w-5" />}
        </span>
        <span className="absolute inset-x-3 bottom-3.5 line-clamp-2 text-[22px] font-black leading-[1.05]">
          {mix.title}
        </span>
        <span
          className="absolute inset-x-0 bottom-0 h-[6px]"
          style={{ background: STRIPS[index % STRIPS.length] }}
        />
      </div>
      <p className="mt-2.5 line-clamp-2 text-[13px] font-medium leading-snug text-muted">{singers}</p>
      <button
        type="button"
        onClick={() => openMix(mix)}
        aria-label={t('Ouvrir le mix {title}, {singers}', { title: mix.title, singers })}
        className="absolute inset-0 rounded-card"
      />
      <span className="pointer-events-none absolute inset-x-0 top-0 aspect-square">
        <PlayButton
          playing={playing}
          size={42}
          onClick={play}
          label={
            playing ? t('Pause {title}', { title: mix.title }) : t('Lire {title}', { title: mix.title })
          }
          className="pointer-events-auto absolute right-2 top-2 hidden focus-visible:opacity-100 md:inline-flex md:opacity-0 md:group-hover:opacity-100"
        />
      </span>
    </div>
  );
}

export function Mixes({ mixes, onAll }: { mixes: Mix[]; onAll: () => void }) {
  if (mixes.length === 0) return null;
  return (
    <Carousel title={t('Tes mix du quotidien')} action={t('Tout voir')} onAction={onAll}>
      {mixes.map((mix, index) => (
        <MixTile key={mix.id} mix={mix} index={index} />
      ))}
    </Carousel>
  );
}

// --------------------------------------------------------------- sorties

/** Les derniers titres publiés, par colonnes de quatre. */
export function Releases({ tracks, onAll }: { tracks: Track[]; onAll: () => void }) {
  const latest = tracks.slice(0, RELEASES);
  if (latest.length === 0) return null;
  const columns = Array.from({ length: Math.ceil(latest.length / RELEASE_ROWS) }, (_, column) =>
    latest.slice(column * RELEASE_ROWS, (column + 1) * RELEASE_ROWS),
  );
  return (
    <Carousel title={t('Dernières sorties')} action={t('Tout voir')} onAction={onAll}>
      {columns.map((column) => (
        <TrackList
          key={column[0].id}
          tracks={column}
          context={tracks}
          className={`-mx-2 shrink-0 ${columns.length > 1 ? 'w-[88%] c-lg:w-[360px]' : 'w-full'}`}
        />
      ))}
    </Carousel>
  );
}

// ------------------------------------------------------------ classement

/** Dix titres, le rang en très grand à côté de la pochette. */
export function Top({ tracks, onAll }: { tracks: Track[]; onAll: () => void }) {
  const top = tracks.slice(0, 10);
  if (top.length < 3) return null;
  return (
    <Carousel title={t('Les plus écoutés de la semaine')} action={t('Tout voir')} onAction={onAll}>
      {top.map((track, index) => (
        <TopCard key={track.id} track={track} rank={index + 1} queue={top} />
      ))}
    </Carousel>
  );
}

function TopCard({ track, rank, queue }: { track: Track; rank: number; queue: Track[] }) {
  const { current, playing, play } = useTrackPlay(track, queue);
  const { title, artist } = trackLabel(track);
  return (
    <div className="group relative w-[202px] shrink-0">
      <div className="relative flex h-[136px] justify-end">
        <span
          aria-hidden="true"
          className={`absolute left-0 font-black leading-none ${
            rank > 9 ? '-bottom-1 text-[84px] tracking-[-0.1em]' : '-bottom-3 text-[124px] tracking-[-0.08em]'
          } ${rank === 1 ? 'text-accent-text' : 'text-text'}`}
        >
          {rank}
        </span>
        <Cover imageUrl={coverOf(track)} className="relative h-[136px] w-[136px] transition group-hover:brightness-110" />
        <span
          aria-hidden="true"
          className={`absolute bottom-2 right-2 transition ${playing ? '' : 'opacity-0 group-focus-within:opacity-100 group-hover:opacity-100'}`}
        >
          <PlayButton playing={playing} size={42} tabIndex={-1} />
        </span>
      </div>
      <div className="ml-[66px] mt-2.5">
        <p className={`truncate text-[15px] font-bold ${current ? 'text-accent-text' : ''}`}>{title}</p>
        <p className="truncate text-sm text-muted">{artist}</p>
      </div>
      <button
        type="button"
        onClick={play}
        aria-label={t('Numéro {rank}, {title}, {artist}', { rank, title, artist })}
        className="absolute inset-0 rounded-card"
      />
    </div>
  );
}

// --------------------------------------------------------------- paroles

/** Trois lignes du refrain ; elles suivent la chanson dès qu'elle joue. */
export function Sing({ songs }: { songs: Song[] }) {
  const [song, ...others] = songs;
  return song ? <SingTry key={song.track.id} song={song} others={others} /> : null;
}

function SingTry({ song: { track, duration }, others }: { song: Song; others: Song[] }) {
  const { lines, loading } = useLyrics(track, duration);
  if (loading) return null;
  const sung = lines.filter(({ text }) => text.length > 0);
  // Pas de paroles qui suivent la musique : on tente le titre d'après.
  if (sung.length < 3) return <Sing songs={others} />;
  return <SingCard track={track} lines={sung} />;
}

function SingCard({ track, lines }: { track: Track; lines: LyricLine[] }) {
  const cover = coverOf(track);
  const palette = useCoverPalette(cover);
  const { title, artist } = trackLabel(track);
  const active = usePlayer((s) => s.currentTrack?.id === track.id);
  const playing = usePlayer((s) => s.isPlaying) && active;
  const chorus = chorusStart(lines);
  const start = () => {
    const player = usePlayer.getState();
    // L'extrait servi sans compte ne va pas jusqu'au refrain.
    void (active ? player.toggle() : player.playTrack(track, [track], isGuest() ? 0 : Math.max(0, chorus - 1)));
  };
  return (
    <Section title={t('Chante avec les paroles')}>
      <div
        className="on-dark relative rounded-[16px] p-4 transition hover:brightness-110 md:p-6"
        style={{ ...tintStyle(palette), background: palette.base }}
      >
        <button
          type="button"
          onClick={() => {
            if (!playing) start();
            useRouter.getState().setPlayerOpen(true);
          }}
          aria-label={t('Chanter {title}, {artist}', { title, artist })}
          className="absolute inset-0 rounded-[16px]"
        />
        <div className="flex items-center gap-3">
          <Cover imageUrl={cover} className="h-[50px] w-[50px]" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-bold">{title}</p>
            <p className="truncate text-sm font-medium text-[#EDE8DD]">{artist}</p>
          </div>
          <PlayButton
            playing={playing}
            size={46}
            onClick={start}
            label={playing ? t('Pause {title}', { title }) : t('Lire {title}', { title })}
            className="relative"
          />
        </div>
        {active ? <LiveLines lines={lines} /> : <ThreeLines lines={lines} index={lineIndexAt(lines, chorus)} />}
      </div>
    </Section>
  );
}

/** À part : seules ces lignes se redessinent quand la musique avance. */
function LiveLines({ lines }: { lines: LyricLine[] }) {
  return <ThreeLines lines={lines} index={useCurrentLine(lines)} />;
}

function ThreeLines({ lines, index }: { lines: LyricLine[]; index: number }) {
  const middle = Math.max(0, index);
  // Au tout début, pas de ligne vide au-dessus de la première.
  const first = Math.max(0, middle - 1);
  return (
    <div className="mt-4 md:mt-5">
      {[first, first + 1, first + 2].map((at) => (
        <p
          key={at}
          className={`truncate text-[22px] font-black leading-[1.5] c-lg:text-[28px] ${at === middle ? '' : 'opacity-45'}`}
        >
          {lines[at]?.text ?? '\u00a0'}
        </p>
      ))}
    </div>
  );
}

// ---------------------------------------------------- « Parce que tu écoutes »

export function Because({
  artist,
  tracks,
  voice,
  onAll,
}: {
  artist: string;
  tracks: Track[];
  voice?: Voice;
  onAll: () => void;
}) {
  return (
    <Carousel
      title={artist}
      action={t('Tout voir')}
      onAction={onAll}
      heading={
        <button
          type="button"
          disabled={!voice}
          onClick={() => voice && openVoice(voice)}
          className="flex min-w-0 max-w-full items-center gap-3 rounded-card text-left"
        >
          <Cover
            imageUrl={(voice?.tracks ?? tracks).map(coverOf).find(Boolean)}
            rounded="full"
            fallback="profile"
            className="h-[52px] w-[52px]"
          />
          <span className="min-w-0">
            <span className="block text-sm font-medium text-muted">{t('Parce que tu écoutes')}</span>
            <span className="block truncate text-xl font-black leading-tight md:text-[22px]">{artist}</span>
          </span>
        </button>
      }
    >
      {tracks.map((track) => (
        <TrackCard key={track.id} track={track} queue={tracks} />
      ))}
    </Carousel>
  );
}

// -------------------------------------------------------------- ambiances

/** Une occasion, une couleur : chaque tuile ouvre ses titres. */
export function Moods({ moods }: { moods: Mix[] }) {
  // Des paires seulement : une tuile seule laisserait un trou.
  const shown = moods.slice(0, moods.length >= 4 ? 4 : 2);
  if (shown.length < 2) return null;
  return (
    <Section title={t('Ambiances')}>
      <div className={`grid grid-cols-2 gap-2.5 md:gap-3.5 ${shown.length > 2 ? 'c-2xl:grid-cols-4' : ''}`}>
        {shown.map((mood, index) => (
          <button
            key={mood.id}
            type="button"
            onClick={() => openMix(mood)}
            style={{ background: MOOD_COLORS[index] }}
            className="on-dark relative h-[100px] overflow-hidden rounded-[10px] p-3.5 text-left transition hover:brightness-110 md:h-[116px]"
          >
            <span className="mr-8 line-clamp-2 text-[15px] font-black leading-tight c-md:mr-12 c-md:text-[17px]">{t(mood.title)}</span>
            <Cover
              imageUrl={mood.coverUrl}
              className="absolute -bottom-2 -right-2.5 h-[72px] w-[72px] rotate-[22deg] md:h-[84px] md:w-[84px]"
            />
          </button>
        ))}
      </div>
    </Section>
  );
}

// --------------------------------------------------------------- artistes

/** Artistes suivis, puis chanteurs les plus écoutés. */
export function YourArtists({ following, voices }: { following: FollowedArtist[]; voices: Voice[] }) {
  const go = useRouter((s) => s.go);
  if (following.length + voices.length === 0) return null;
  const followed = new Set(following.map(({ name }) => name.toLowerCase()));
  const card = (key: string, props: { title: string; imageUrl?: string; verified?: boolean }, open: () => void): ReactNode => (
    <MediaCard key={key} shape="circle" className="w-[128px] md:w-[140px]" onSelect={open} {...props} />
  );
  return (
    <Carousel title={t('Tes artistes')}>
      {following.map(({ id, name, imageUrl, verified }) =>
        card(id, { title: name, imageUrl, verified }, () => go('artist-page', { id })),
      )}
      {voices
        .filter(({ name }) => !followed.has(name.toLowerCase()))
        .map((voice) =>
          card(voice.name, { title: voice.name, imageUrl: voice.tracks.map(coverOf).find(Boolean) }, () =>
            openVoice(voice),
          ),
        )}
    </Carousel>
  );
}
