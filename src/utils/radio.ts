import type { Track } from '../types/music';
import { trackLabel } from './trackLabel.ts';

const tidy = (value: string) => value.replace(/_+/g, ' ').replace(/\s+/g, ' ').trim();
const SEPARATOR = /\s*[,&]\s*|\s+x\s+|\s+(?:feat|ft)\.?\s+/i;

/** Tous les chanteurs reconnus d'un titre, sans le compte qui publie. */
export function singersOf(track: Track): string[] {
  const label = trackLabel(track);
  const [publisher, guest] = track.artist.name.split(/\sfeat\.?\s+/i);
  const named = label.artist !== tidy(track.artist.name);
  const inTitle =
    /\((?:feat|ft)\.?\s+([^)]+)\)/i.exec(label.title)?.[1] ??
    // Sans parenthèses, la fin n'est sûre que si le chanteur est séparé du titre.
    (named ? /\s(?:feat|ft)\.?\s+([^()]+)$/i.exec(label.title)?.[1] : undefined);
  const names = new Map<string, string>();
  for (const part of [named ? label.artist : '', guest ?? '', inTitle ?? '']) {
    for (const name of tidy(part).split(SEPARATOR)) {
      const key = name.toLowerCase();
      if (name && key !== tidy(publisher).toLowerCase() && !names.has(key)) names.set(key, name);
    }
  }
  return [...names.values()];
}

export interface Voice {
  name: string;
  tracks: Track[];
}

/** Chanteurs du catalogue, les plus présents d'abord. */
export function voices(catalogue: Track[], limit = 12): Voice[] {
  const found = new Map<string, Voice>();
  for (const track of catalogue) {
    for (const name of singersOf(track)) {
      const entry = found.get(name.toLowerCase());
      if (entry) entry.tracks.push(track);
      else found.set(name.toLowerCase(), { name, tracks: [track] });
    }
  }
  const plays = ({ tracks }: Voice) => tracks.reduce((sum, track) => sum + (track.plays ?? 0), 0);
  return [...found.values()]
    .sort((a, b) => b.tracks.length - a.tracks.length || plays(b) - plays(a))
    .slice(0, limit);
}

export interface Station {
  id: string;
  name: string;
  /** Fond de la carte et de l'écran, le même partout. */
  color: string;
  tracks: Track[];
  /** Premiers titres à garder en tête : ceux du chanteur de la radio. */
  lead: number;
}

/** Une couleur par style connu ; les autres et les chanteurs prennent la suite. */
const STYLE_COLORS: Record<string, string> = {
  Rumba: '#E3B04B',
  Gospel: '#8CC0AE',
  Rap: '#C9A9A0',
  Ndombolo: '#E08E6D',
  Amapiano: '#A9B8DC',
  Afrobeat: '#D98C5F',
  'R&B': '#B9A3D0',
};
const OTHER_COLORS = ['#A9B8DC', '#D9A0A8', '#9DBF8B', '#E08E6D', '#8FB9C9', '#D6BE8A'];
const otherColor = (index: number) => OTHER_COLORS[index % OTHER_COLORS.length];

/** Écritures d'un même style réunies ; un style inconnu garde son propre nom. */
const STYLES: [RegExp, string][] = [
  [/\brap\b|hip[\s-]?hop|drill|trap/i, 'Rap'],
  [/afro/i, 'Afrobeat'],
  [/gospel|louange|worship|adoration/i, 'Gospel'],
  [/r\s?(?:&|n|and)\s?b\b/i, 'R&B'],
  [/rumba/i, 'Rumba'],
];
const MIN_STYLE_TRACKS = 2;
const MIN_VOICE_TRACKS = 3;
const MAX_VOICE_STATIONS = 8;

export const styleOf = (track: Track): string | null => {
  const genre = track.genre?.trim();
  if (!genre) return null;
  return STYLES.find(([pattern]) => pattern.test(genre))?.[1] ?? genre;
};

export const slug = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-');

/** Radios tirées du catalogue : chaque style présent, puis chaque chanteur bien fourni. */
export function radioStations(catalogue: Track[]): { styles: Station[]; singers: Station[] } {
  const styles = new Map<string, Omit<Station, 'color'>>();
  for (const track of catalogue) {
    const name = styleOf(track);
    if (!name) continue;
    const id = `radio-${slug(name)}`;
    const entry = styles.get(id);
    if (entry) entry.tracks.push(track);
    else styles.set(id, { id, name, tracks: [track], lead: 0 });
  }
  const singers = voices(catalogue, catalogue.length)
    .filter(({ tracks }) => tracks.length >= MIN_VOICE_TRACKS)
    .slice(0, MAX_VOICE_STATIONS)
    .map(({ name, tracks }, index) => {
      // Ses titres, puis ceux du même style : la radio ne s'arrête pas à lui.
      const own = new Set(tracks.map(({ id }) => id));
      const wanted = new Set(tracks.map(styleOf));
      const close = catalogue.filter((track) => {
        const style = styleOf(track);
        return style && wanted.has(style) && !own.has(track.id);
      });
      return {
        id: `radio-voix-${slug(name)}`,
        name,
        color: otherColor(index),
        tracks: [...tracks, ...close],
        lead: tracks.length,
      };
    });
  return {
    styles: [...styles.values()]
      .filter(({ tracks }) => tracks.length >= MIN_STYLE_TRACKS)
      .sort((a, b) => b.tracks.length - a.tracks.length)
      .map((station, index) => ({
        ...station,
        color: STYLE_COLORS[station.name] ?? otherColor(index),
      })),
    singers,
  };
}

/** Rang tiré d'un mot : toujours le même pour le même tirage. */
function rankOf(text: string): number {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash = Math.imul(hash ^ text.charCodeAt(index), 16777619);
  }
  hash = Math.imul(hash ^ (hash >>> 15), 2246822507);
  return (hash ^ (hash >>> 13)) >>> 0;
}

/** Programme d'une radio : mélangé, mais stable tant que le tirage ne change pas. */
export function stationProgram({ tracks, lead }: Station, draw: number): Track[] {
  const mixed = (part: Track[]) =>
    part
      .map((track) => ({ track, rank: rankOf(`${track.id}:${draw}`) }))
      .sort((a, b) => a.rank - b.rank)
      .map(({ track }) => track);
  return [...mixed(tracks.slice(0, lead)), ...mixed(tracks.slice(lead))];
}
