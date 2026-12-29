import { useMemo } from 'react';

import { lyricsRequest } from '../api/musicApi';
import type { Track } from '../types/music';
import { lineIndexAt, parseLyrics, type LyricLine } from '../utils/lyricLines';
import { usePlayer } from '../store/playerStore';
import { useAsync } from './useMusicApi';

export interface Lyrics {
  /** Lignes horodatées ; vide si seules des paroles simples existent. */
  lines: LyricLine[];
  plain: string;
  loading: boolean;
}

/**
 * Paroles d'un titre : celles de l'artiste, sinon la recherche du serveur. La
 * durée retrouve la chanson quand le compte qui publie n'est pas l'interprète.
 */
export function useLyrics(track: Track | null, playingDuration = 0): Lyrics {
  const stored = track?.lyrics?.trim() || null;
  const duration = Math.round(track && track.duration > 0 ? track.duration : playingDuration);
  const wanted = Boolean(track && !stored && duration > 0);
  const { data, loading } = useAsync(
    async () => (track && wanted ? lyricsRequest(track.artist.name, track.title, duration) : null),
    [track?.id, wanted, duration],
  );
  // Pendant le chargement, `data` appartient encore à la chanson d'avant.
  const found = loading ? null : data;
  const source = stored ?? found?.syncedLyrics ?? null;
  const lines = useMemo(() => parseLyrics(source), [source]);
  const plain = (stored ?? found?.paroles ?? '').replace(/\n\n\*{3}.*$/s, '').trim();
  return { lines, plain, loading: wanted && loading };
}

/** Ligne chantée en ce moment ; ne re-rend que lorsqu'elle change. */
export function useCurrentLine(lines: LyricLine[]): number {
  return usePlayer((s) => lineIndexAt(lines, s.position + 0.2));
}
