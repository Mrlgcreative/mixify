import type { Album, Track } from '../types/music';

/** Pochette d'un titre : la sienne, sinon celle de l'album. */
export const coverOf = (track?: Track | null): string | undefined =>
  track?.coverUrl ?? track?.album?.coverUrl;

/** Vrai artiste du catalogue (les titres externes n'ont pas de fiche). */
export const hasArtistPage = (track: Track): boolean =>
  Boolean(track.artist.id && track.artist.id !== 'inconnu');

/** Albums présents dans une liste de titres, dans l'ordre d'apparition. */
export function albumsOf(tracks: Track[]): Album[] {
  const albums = new Map<string, Album>();
  for (const { album } of tracks) {
    if (!album) continue;
    const known = albums.get(album.id);
    if (known) known.trackCount = (known.trackCount ?? 0) + 1;
    else albums.set(album.id, { ...album, trackCount: 1 });
  }
  return [...albums.values()];
}

/** Titres sans doublon, dans l'ordre. */
export const uniqueTracks = (tracks: Track[]): Track[] => [
  ...new Map(tracks.map((track) => [track.id, track])).values(),
];
