import { isGuest } from '../store/guestStore';
import type { Track } from '../types/music';
import { parseLyrics } from './lyricLines';

const KEY = 'mixify.singable.v1';
const MAX = 60;

/** Durée réelle des titres dont les paroles suivent la musique, apprise en les écoutant. */
function known(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, number>;
  } catch {
    return {};
  }
}

export function rememberSingable(id: string, duration: number): void {
  const all = known();
  if (all[id] === duration || duration <= 0) return;
  delete all[id];
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify(Object.fromEntries([...Object.entries(all), [id, duration]].slice(-MAX))),
    );
  } catch {
    /* stockage plein ou interdit : le titre sera réappris */
  }
}

export interface Song {
  track: Track;
  duration: number;
}

/** Titres à essayer pour la carte des paroles, avec la durée qui départage les homonymes. */
export function singable(tracks: Track[], limit = 4): Song[] {
  const learned = known();
  const guest = isGuest();
  return tracks
    .map((track) => ({
      track,
      duration: learned[track.id] ?? track.duration,
      ready: parseLyrics(track.lyrics).length > 0,
      heard: Boolean(learned[track.id]),
    }))
    .filter(({ ready, duration }) => ready || (!guest && duration > 0))
    .sort((a, b) => Number(b.ready || b.heard) - Number(a.ready || a.heard))
    .slice(0, limit)
    .map(({ track, duration }) => ({ track, duration }));
}
