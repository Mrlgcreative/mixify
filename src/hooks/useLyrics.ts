import { useEffect, useMemo } from 'react';

import { lyricsRequest, lyricsTranslationRequest } from '../api/musicApi';
import { readingLanguage } from '../i18n';
import type { Track } from '../types/music';
import { lineIndexAt, parseLyrics, type LyricLine } from '../utils/lyricLines';
import { isMostlyIn, lineKey } from '../utils/lyricsLanguage';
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

export interface Translation {
  language: string;
  /** Faux sans paroles, ou quand elles sont déjà dans la langue de l'appareil. */
  offered: boolean;
  /** Traduction par phrase d'origine ; null tant qu'elle n'est pas là. */
  lines: Map<string, string> | null;
  loading: boolean;
  error: string | null;
  retry: () => void;
}

/** Traduction des paroles affichées ; demandée au serveur seulement si `wanted`. */
export function useTranslation(track: Track, lyrics: Lyrics, wanted: boolean): Translation {
  const language = readingLanguage();
  const duration = Math.round(useTrackDuration(track));
  const { lines: synced, plain } = lyrics;
  const offered = useMemo(() => {
    const text = synced.length > 0 ? synced.map((line) => line.text).join('\n') : plain;
    // La traduction demande un compte, même pour les paroles écrites par l'artiste.
    return !isGuest() && text.trim().length > 0 && !isMostlyIn(text, language);
  }, [synced, plain, language]);
  const enabled = wanted && offered;
  const { data, loading, error, retry } = useAsync(
    async () => (enabled ? lyricsTranslationRequest(track, duration, language) : null),
    [track.id, enabled, duration, language],
  );
  // Pendant le chargement, `data` appartient encore à la chanson d'avant.
  const found = enabled && !loading ? data : null;
  const lines = useMemo(
    () => (found ? new Map(found.lines.map(([line, text]) => [lineKey(line), text])) : null),
    [found],
  );
  return { language, offered, lines, loading: enabled && loading, error: enabled ? error : null, retry };
}

/** Ligne chantée en ce moment ; ne re-rend que lorsqu'elle change. */
export function useCurrentLine(lines: LyricLine[]): number {
  return usePlayer((s) => lineIndexAt(lines, s.position + 0.2));
}
