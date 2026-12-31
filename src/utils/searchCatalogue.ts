import type { Artist, Playlist, SearchResults, Track } from '../types/music';
import { albumsOf } from './track.ts';
import { trackLabel } from './trackLabel.ts';

/*
 * Recherche faite sur l'appareil, à chaque lettre, sans attendre le serveur.
 * Copie jumelle : mobile-rn/src/lib/searchCatalogue.ts.
 */

export interface SearchIndex {
  tracks: Track[];
  artists: Artist[];
  playlists: Playlist[];
}

/** Sans accents, majuscules ni ponctuation : « Mélo_Décalé » → « melo decale ». */
export function fold(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/['’.]/g, '')
    .replace(/[^\p{L}\p{N}&]+/gu, ' ')
    .trim();
}

/** Un texte où chercher, et son importance. */
interface Field {
  text: string;
  words: string[];
  weight: number;
}

const prepared = new WeakMap<object, Field[]>();

function fieldsOf(item: object, build: () => Array<[string | undefined, number]>): Field[] {
  let fields = prepared.get(item);
  if (!fields) {
    fields = build().flatMap(([value, weight]) => {
      const text = fold(value ?? '');
      return text ? [{ text, words: text.split(' '), weight }] : [];
    });
    prepared.set(item, fields);
  }
  return fields;
}

const trackFields = (track: Track) =>
  fieldsOf(track, () => {
    const label = trackLabel(track);
    return [
      [label.title, 10],
      [label.artist, 9],
      [track.artist.name, 5],
      [track.album?.title, 5],
      [track.genre, 3],
    ];
  });

const artistFields = (artist: Artist) =>
  fieldsOf(artist, () => [
    [artist.name, 10],
    [artist.genres?.join(' '), 3],
  ]);

const playlistFields = (playlist: Playlist) => fieldsOf(playlist, () => [[playlist.title, 10]]);

/** Vrai si `word` commence comme `typed`, à une ou deux fautes de frappe près. */
function nearly(typed: string, word: string): boolean {
  const allowed = typed.length >= 8 ? 2 : 1;
  if (typed.length < 4 || word.length < typed.length - allowed) return false;
  let before: number[] = [];
  let previous = Array.from({ length: word.length + 1 }, (_, i) => i);
  for (let i = 1; i <= typed.length; i += 1) {
    const row = [i];
    for (let j = 1; j <= word.length; j += 1) {
      const same = typed[i - 1] === word[j - 1];
      row[j] = Math.min(previous[j] + 1, row[j - 1] + 1, previous[j - 1] + (same ? 0 : 1));
      // Deux lettres inversées ne comptent que pour une faute.
      if (i > 1 && j > 1 && typed[i - 1] === word[j - 2] && typed[i - 2] === word[j - 1]) {
        row[j] = Math.min(row[j], before[j - 2] + 1);
      }
    }
    if (Math.min(...row) > allowed) return false;
    before = previous;
    previous = row;
  }
  // La fin du mot n'est pas encore tapée : seul le début est comparé.
  return Math.min(...previous) <= allowed;
}

/** Chaque mot tapé doit se retrouver quelque part ; 0 sinon. */
function score(fields: Field[], typed: string, tokens: string[], tolerant: boolean): number {
  let total = 0;
  for (const token of tokens) {
    let best = 0;
    for (const { text, words, weight } of fields) {
      let match = 0;
      if (words.includes(token)) match = 1;
      else if (words.some((word) => word.startsWith(token))) match = 0.8;
      else if (token.length >= 3 && text.includes(token)) match = 0.4;
      else if (tolerant && words.some((word) => nearly(token, word))) match = 0.3;
      best = Math.max(best, match * weight);
    }
    if (best === 0) return 0;
    total += best;
  }
  for (const { text, weight } of fields) {
    if (text === typed) total += weight * 2;
    else if (text.startsWith(typed)) total += weight;
  }
  return total;
}

function rank<Item extends object>(
  items: Item[],
  fields: (item: Item) => Field[],
  typed: string,
  tolerant: boolean,
  popularity: (item: Item) => number = () => 0,
): Item[] {
  const tokens = typed.split(' ');
  return items
    .map((item) => ({ item, points: score(fields(item), typed, tokens, tolerant) }))
    .filter(({ points }) => points > 0)
    .sort((a, b) => b.points - a.points || popularity(b.item) - popularity(a.item))
    .map(({ item }) => item);
}

/** Résultats du plus proche au moins proche ; les fautes de frappe en dernier recours. */
export function searchCatalogue(index: SearchIndex, query: string): SearchResults {
  const typed = fold(query);
  if (!typed) return { tracks: [], albums: [], artists: [], playlists: [] };

  const run = (tolerant: boolean): SearchResults => {
    const tracks = rank(index.tracks, trackFields, typed, tolerant, (track) => track.plays ?? 0);
    return {
      tracks,
      albums: albumsOf(tracks),
      artists: rank(index.artists, artistFields, typed, tolerant, (artist) => artist.followers ?? 0),
      playlists: rank(index.playlists, playlistFields, typed, tolerant),
    };
  };
  const exact = run(false);
  return exact.tracks.length + exact.artists.length + exact.playlists.length > 0 ? exact : run(true);
}

/** Morceaux de texte proposés pendant la frappe, sans doublon, du plus au moins probable. */
export function suggestWords(index: SearchIndex, query: string, limit = 3): string[] {
  const typed = fold(query);
  if (!typed) return [];
  const { tracks, artists } = searchCatalogue(index, query);
  const labels = tracks.slice(0, 40).map((track) => ({ ...trackLabel(track), track }));
  const names = artists.map(({ name }) => name);
  const phrases = [
    ...names,
    ...labels.flatMap(({ artist, title, track }) => [
      artist,
      title,
      track.album?.title ?? '',
      track.genre ?? '',
    ]),
  ];
  const starts = (text: string) => fold(text).startsWith(typed);
  const candidates = [
    ...phrases.filter(starts),
    ...labels.map(({ artist, title }) =>
      starts(title) ? `${title} ${artist}` : `${artist} ${title}`,
    ).filter(starts),
    ...phrases.filter((text) => ` ${fold(text)}`.includes(` ${typed}`)),
  ];
  // Faute de frappe : on propose le mot bien écrit.
  if (candidates.length === 0) {
    candidates.push(
      ...phrases.filter((text) =>
        fold(text).split(' ').some((word) => nearly(typed.split(' ')[0], word)),
      ),
    );
  }

  const seen = new Set([typed]);
  const words: string[] = [];
  for (const text of candidates) {
    const key = fold(text);
    if (seen.has(key)) continue;
    seen.add(key);
    words.push(text.toLowerCase());
    if (words.length === limit) break;
  }
  return words;
}

/** Longueur du début de `text` déjà tapé : le reste s'affiche en gras. */
export function typedLength(text: string, query: string): number {
  const typed = fold(query);
  for (let length = 1; length <= text.length; length += 1) {
    if (fold(text.slice(0, length)) === typed) return length;
  }
  return 0;
}
