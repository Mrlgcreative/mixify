import type { Track } from '../types/music';

/** Marques laissées par les convertisseurs : « (MP3_160K) », « (256k) ». */
const ENCODING_RE = /\s*\((?:mp3[_\s]?)?\d{2,3}k\)\s*$/i;

/**
 * Titre et artiste à afficher. Les fichiers importés s'appellent souvent
 * « Fally_Ipupa_-_Lost » : le nom avant « _-_ » est alors le véritable artiste.
 * Affichage seulement, les données du morceau ne changent pas.
 */
export function trackLabel(track: Pick<Track, 'title' | 'artist'>): {
  title: string;
  artist: string;
} {
  const clean = (value: string) => value.replace(/_+/g, ' ').replace(/\s+/g, ' ').trim();
  const raw = track.title.replace(ENCODING_RE, '');
  const imported = raw !== track.title;
  const match = /^(.+?)_-_(.+)$/.exec(raw) ?? (imported ? /^(.+?)\s-\s(.+)$/.exec(raw) : null);
  if (match) return { artist: clean(match[1]), title: clean(match[2]) };
  return { title: clean(raw) || track.title, artist: clean(track.artist.name) };
}
