import type { HistoryEntry, Track } from '../types/music';
import { singersOf, slug, styleOf, voices, type Voice } from './radio.ts';
import { trackLabel } from './trackLabel.ts';

/** Même logique que l'accueil de l'application : mobile-rn/src/lib/homeMix.ts. */

const DAY_MS = 24 * 60 * 60 * 1000;

function playedSince(history: HistoryEntry[], since: number): Track[] {
  return history.flatMap(({ track, playedAt }) =>
    track && new Date(playedAt).getTime() >= since ? [track] : [],
  );
}

/** Un titre jamais écouté ni liké, le même toute la journée. */
export function dailyDiscovery(
  catalogue: Track[],
  favoriteIds: Record<string, string>,
  history: HistoryEntry[],
  day: Date,
): Track | null {
  const heard = new Set(history.map((entry) => entry.track?.id));
  const fresh = catalogue.filter((track) => !heard.has(track.id) && !favoriteIds[track.id]);
  if (fresh.length === 0) return null;
  const number = Math.floor(Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) / DAY_MS);
  return fresh[number % fresh.length];
}

/** Vrai chanteur : écrit dans le titre ou en collaboration, jamais le compte qui publie. */
function singerOf(track: Track): string | null {
  const { artist } = trackLabel(track);
  const guest = /\sfeat\.?\s+(.+)$/i.exec(track.artist.name)?.[1];
  if (guest) return guest.replace(/_+/g, ' ').trim();
  return artist === track.artist.name ? null : artist;
}

/** Le chanteur le plus écouté récemment, ses autres titres, puis le même genre. */
export function becauseYouListen(
  catalogue: Track[],
  history: HistoryEntry[],
  now: number,
  limit = 12,
): { artist: string; tracks: Track[] } | null {
  const recent = playedSince(history, now - 14 * DAY_MS);
  const counts = new Map<string, number>();
  for (const track of recent) {
    const singer = singerOf(track);
    if (singer) counts.set(singer, (counts.get(singer) ?? 0) + 1);
  }
  const artist = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];
  if (!artist) return null;

  const genres = new Set(
    recent.filter((track) => singerOf(track) === artist).map((track) => track.genre),
  );
  const same = catalogue.filter((track) => singerOf(track) === artist);
  const close = catalogue.filter(
    (track) => track.genre && genres.has(track.genre) && !same.includes(track),
  );
  const heard = new Set(recent.map((track) => track.id));
  const freshFirst = (tracks: Track[]) => [
    ...tracks.filter((track) => !heard.has(track.id)),
    ...tracks.filter((track) => heard.has(track.id)),
  ];
  const tracks = [...freshFirst(same), ...freshFirst(close)].slice(0, limit);
  return tracks.length >= 3 ? { artist, tracks } : null;
}

/** Chanteurs déjà écoutés, le plus écouté d'abord, avec leurs titres du catalogue. */
export function heardVoices(catalogue: Track[], history: HistoryEntry[], limit = 10): Voice[] {
  const plays = new Map<string, number>();
  for (const { track } of history) {
    for (const name of track ? singersOf(track) : []) {
      plays.set(name.toLowerCase(), (plays.get(name.toLowerCase()) ?? 0) + 1);
    }
  }
  const count = ({ name }: Voice) => plays.get(name.toLowerCase()) ?? 0;
  return voices(catalogue, Infinity)
    .filter((voice) => count(voice) > 0)
    .sort((a, b) => count(b) - count(a))
    .slice(0, limit);
}

/** Un titre déjà écouté du même style, pour dire à quoi ressemble une découverte. */
export function sameStyleAs(track: Track, history: HistoryEntry[]): Track | null {
  if (!track.genre) return null;
  return (
    history.find((entry) => entry.track && entry.track.id !== track.id && entry.track.genre === track.genre)
      ?.track ?? null
  );
}

export interface ReadyMix {
  id: string;
  title: string;
  tracks: Track[];
}

/** Noms affichés sur l'accueil, quand le style seul est trop court. */
const MIX_TITLES: Record<string, string> = {
  Rumba: 'Rumba congolaise',
  Rap: 'Rap congolais',
};
const MIN_MIX_TRACKS = 3;
/** Chaque chanson d'un mix est mesurée : au-delà, la préparation serait trop longue. */
const MAX_MIX_TRACKS = 30;

/** Un mix par style, les plus fournis d'abord ; mêmes identifiants que les rayons. */
export function readyMixes(catalogue: Track[]): ReadyMix[] {
  const found = new Map<string, ReadyMix>();
  for (const track of catalogue) {
    const style = styleOf(track);
    if (!style) continue;
    const id = slug(style);
    const mix = found.get(id);
    if (mix) mix.tracks.push(track);
    else found.set(id, { id, title: MIX_TITLES[style] ?? style, tracks: [track] });
  }
  return [...found.values()]
    .filter(({ tracks }) => tracks.length >= MIN_MIX_TRACKS)
    .sort((a, b) => b.tracks.length - a.tracks.length)
    .map((mix) => ({ ...mix, tracks: mix.tracks.slice(0, MAX_MIX_TRACKS) }));
}

export interface WeekSummary {
  /** Sept jours, d'il y a six jours à aujourd'hui. */
  days: { label: string; name: string; plays: number }[];
  total: number;
  /** Chanteur le plus écouté, s'il est connu. */
  singer: string | null;
}

/** Nombre d'écoutes par jour : les durées manquent trop souvent pour parler en minutes. */
export function weekSummary(history: HistoryEntry[], now: Date, locale = 'fr-FR'): WeekSummary {
  const singers = new Map<string, number>();
  const days = Array.from({ length: 7 }, (_, index) => {
    const at = (offset: number) =>
      new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6 + index + offset);
    const from = at(0);
    const played = history.filter(({ playedAt }) => {
      const time = new Date(playedAt).getTime();
      return time >= from.getTime() && time < at(1).getTime();
    });
    for (const { track } of played) {
      const [singer] = track ? singersOf(track) : [];
      if (singer) singers.set(singer, (singers.get(singer) ?? 0) + 1);
    }
    const name = from.toLocaleDateString(locale, { weekday: 'long' });
    return { name, label: name.charAt(0).toUpperCase(), plays: played.length };
  });
  return {
    days,
    total: days.reduce((sum, day) => sum + day.plays, 0),
    singer: [...singers].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
  };
}
