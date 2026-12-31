import { useEffect, useMemo } from 'react';

import { lyricsRequest } from '../api/musicApi';
import type { Track } from '../types/music';
import { lineIndexAt, parseLyrics, type LyricLine } from '../utils/lyricLines';
import { isGuest } from '../store/guestStore';
import { usePlayer } from '../store/playerStore';
import { rememberSingable } from '../utils/singable';
import { useAsync } from './useMusicApi';

export interface Lyrics {
  /** Lignes horodatées ; vide si seules des paroles simples existent. */
  lines: LyricLine[];
  plain: string;
  loading: boolean;
  /** La recherche a échoué : on ne sait pas si la chanson a des paroles. */
  failed: boolean;
  retry: () => void;
}

/**
 * Durée du titre en secondes. Beaucoup de morceaux n'en ont pas au catalogue :
 * le lecteur la connaît dès que la chanson est chargée.
 */
export function useTrackDuration(track: Track | null): number {
  return usePlayer((s) => {
    if (!track) return 0;
    if (track.duration > 0) return track.duration;
    return s.currentTrack?.id === track.id ? s.duration : 0;
  });
}

/**
 * Paroles d'un titre : celles de l'artiste, sinon la recherche du serveur. La
 * durée retrouve la chanson quand le compte qui publie n'est pas l'interprète.
 */
export function useLyrics(track: Track | null, known = 0): Lyrics {
  const stored = track?.lyrics?.trim() || null;
  const measured = useTrackDuration(track);
  // Une durée déjà connue ne change pas quand la chanson démarre.
  const duration = Math.round(known || measured);
  // La chanson démarre : sa durée arrive dans un instant.
  const starting = usePlayer(
    (s) => Boolean(track) && !stored && duration === 0 && s.isPlaying && s.currentTrack?.id === track?.id,
  );
  // La recherche de paroles demande un compte.
  const wanted = Boolean(track && !stored && duration > 0 && !isGuest());
  const { data, loading, error, retry } = useAsync(
    async () => (track && wanted ? lyricsRequest(track.artist.name, track.title, duration) : null),
    [track?.id, wanted, duration],
  );
  // Pendant le chargement, `data` appartient encore à la chanson d'avant.
  const found = loading ? null : data;
  const source = stored ?? found?.syncedLyrics ?? null;
  const lines = useMemo(() => parseLyrics(source), [source]);
  const id = track?.id;
  useEffect(() => {
    if (id && !stored && lines.length > 0) rememberSingable(id, duration);
  }, [duration, id, lines, stored]);
  const plain = (stored ?? found?.paroles ?? '').replace(/\n\n\*{3}.*$/s, '').trim();
  return {
    lines,
    plain,
    loading: starting || (wanted && loading),
    failed: wanted && !loading && error !== null,
    retry,
  };
}

/** Ligne chantée en ce moment ; ne re-rend que lorsqu'elle change. */
export function useCurrentLine(lines: LyricLine[]): number {
  return usePlayer((s) => lineIndexAt(lines, s.position + 0.2));
}
