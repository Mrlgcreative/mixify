import type { ArtistMetrics, ArtistStats } from '../types/music';

export type Metric = keyof ArtistMetrics;
export type Period = 'week' | 'month';

export const PERIOD_DAYS: Record<Period, number> = { week: 7, month: 30 };

export interface MetricView {
  value: number;
  /** Une valeur par jour de la période. */
  series: number[];
  /** Évolution en % ; `null` quand la période d'avant est vide ou inconnue. */
  change: number | null;
}

/**
 * Chiffre d'une période. Un serveur sans détail par période ne donne que les
 * écoutes par jour : les autres chiffres sont alors `null`.
 */
export function metricView(stats: ArtistStats, metric: Metric, period: Period): MetricView | null {
  const days = PERIOD_DAYS[period];
  if (stats.insights) {
    const { current, previous } = stats.insights.periods[period];
    const before = previous[metric];
    return {
      value: current[metric],
      series: stats.insights.series[metric].slice(-days),
      change: before > 0 ? Math.round(((current[metric] - before) / before) * 100) : null,
    };
  }
  if (metric !== 'plays') return null;
  const series = stats.daily.slice(-days).map((day) => day.plays);
  return { value: series.reduce((sum, plays) => sum + plays, 0), series, change: null };
}

const spaced = (value: string) => value.replace(/_+/g, ' ').replace(/\s+/g, ' ').trim();

/**
 * Titre à enregistrer. Le vrai chanteur s'écrit devant (« Pson_-_Kumbele ») :
 * c'est ce que `trackLabel` et la recherche de paroles savent lire. Inutile
 * quand c'est le compte lui-même qui chante.
 */
export function signedTitle(title: string, singer: string, account: string): string {
  const name = spaced(singer);
  return name && name.toLowerCase() !== spaced(account).toLowerCase()
    ? `${name}_-_${spaced(title)}`
    : spaced(title);
}

const INSTAGRAM = /^https?:\/\/(www\.)?instagram\.com\//i;

const lines = (links?: string) =>
  (links ?? '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

export const instagramOf = (links?: string): string =>
  lines(links).find((line) => INSTAGRAM.test(line)) ?? '';

export const otherLinks = (links?: string): string =>
  lines(links)
    .filter((line) => line !== instagramOf(links))
    .join('\n');

export const joinLinks = (...links: string[]): string =>
  [...new Set(links.flatMap(lines))].join('\n');

/** « monsite.com » → adresse complète ; vide si vide, `null` si illisible. */
export function toUrl(input: string): string | null {
  const value = input.trim();
  if (!value) return '';
  const url = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  return /^https?:\/\/[^/\s.]+(\.[^/\s.]+)+([/?#]\S*)?$/i.test(url) ? url : null;
}

/** « @nom » ou lien Instagram → adresse complète. */
export function toInstagram(input: string): string | null {
  const value = input.trim();
  if (/^@?[\w.]+$/.test(value) && !/\.com$/i.test(value)) {
    return `https://www.instagram.com/${value.replace(/^@/, '')}`;
  }
  const url = toUrl(value);
  return url && !INSTAGRAM.test(url) ? null : url;
}

export function isUpcoming(releaseAt?: string, now = Date.now()): boolean {
  const date = new Date(releaseAt ?? '').getTime();
  return !Number.isNaN(date) && date > now;
}
