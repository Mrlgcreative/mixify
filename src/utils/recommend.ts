import type { Track } from '../types/music';

/**
 * Titres à proposer : même artiste (2 points) ou même genre (1 point) qu'un
 * titre liké, hors titres déjà likés, les plus écoutés d'abord.
 *
 * shortcut: le pool est la liste fournie (les rayons de l'accueil), pas tout le
 * catalogue ; passer par une route serveur si le catalogue devient trop grand.
 */
export function recommendTracks(
  tracks: Track[],
  favoriteIds: Record<string, string>,
  limit = 10,
): Track[] {
  const liked = tracks.filter((track) => favoriteIds[track.id]);
  if (liked.length === 0) return [];

  const artists = new Set(liked.map((track) => track.artist.id));
  const genres = new Set(
    liked.map((track) => track.genre).filter((genre): genre is string => Boolean(genre)),
  );

  return tracks
    .filter((track) => !favoriteIds[track.id])
    .map((track) => ({
      track,
      score:
        (artists.has(track.artist.id) ? 2 : 0) +
        (track.genre && genres.has(track.genre) ? 1 : 0),
    }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || (b.track.plays ?? 0) - (a.track.plays ?? 0))
    .slice(0, limit)
    .map((entry) => entry.track);
}
