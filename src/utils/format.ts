import { intlLocale, t } from '../i18n';

/** Formatage temporel partagé (mm:ss). */
export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/** Taille lisible : « 850 Ko », « 4,2 Mo » (unités et séparateur localisés). */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return t('0 Ko');
  if (bytes < 1024 * 1024) return t('{n} Ko', { n: Math.max(1, Math.round(bytes / 1024)) });
  const value = new Intl.NumberFormat(intlLocale(), { maximumFractionDigits: 1 }).format(
    bytes / (1024 * 1024),
  );
  return t('{n} Mo', { n: value });
}

/**
 * Estimation avant téléchargement (128 kbit/s, débit le plus courant).
 * shortcut: l'API ne publie pas la taille réelle des fichiers ; la remplacer
 * par un HEAD (Content-Length) quand elle l'exposera.
 */
export function estimateAudioBytes(durationSeconds: number, kbps = 128): number {
  return Math.max(0, durationSeconds) * ((kbps * 1000) / 8);
}

/** Durée d'une liste : « 34 min », « 1 h 32 ». */
export function formatLength(seconds: number): string {
  const minutes = Math.max(1, Math.round(seconds / 60));
  if (minutes < 60) return t('{n} min', { n: minutes });
  return t('{h} h {m}', {
    h: Math.floor(minutes / 60),
    m: String(minutes % 60).padStart(2, '0'),
  });
}

/** « 1 titre », « 12 titres ». */
export const countTracks = (n: number): string =>
  n > 1 ? t('{n} titres', { n }) : t('{n} titre', { n });

export const formatNumber = (n: number): string => n.toLocaleString(intlLocale());

/** « il y a 5 min », « il y a 2 h », puis la date. */
export function timeAgo(iso: string): string {
  const date = new Date(iso);
  const minutes = Math.max(0, Math.round((Date.now() - date.getTime()) / 60_000));
  if (Number.isNaN(minutes)) return '';
  if (minutes < 1) return t("à l'instant");
  if (minutes < 60) return t('il y a {minutes} min', { minutes });
  if (minutes < 1440) return t('il y a {hours} h', { hours: Math.floor(minutes / 60) });
  return date.toLocaleDateString(intlLocale(), { day: 'numeric', month: 'long' });
}

/** « 12 mars 2026 » ; tiret si la date manque. */
export function formatDate(value?: string | null): string {
  const date = new Date(value ?? '');
  if (Number.isNaN(date.getTime())) return '–';
  return date.toLocaleDateString(intlLocale(), { day: 'numeric', month: 'long', year: 'numeric' });
}

/** Temps d'écoute cumulé : « 12 min », « 27 h ». */
export function formatListening(ms: number): string {
  const minutes = Math.round(ms / 60_000);
  if (minutes < 60) return t('{n} min', { n: minutes });
  return t('{n} h', { n: formatNumber(Math.round(minutes / 60)) });
}
