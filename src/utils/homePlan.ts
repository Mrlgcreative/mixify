import type { Track } from '../types/music';
import type { ReadyMix } from './homeMix.ts';
import { coverOf } from './track.ts';

/** Même ordre et mêmes textes que l'application : mobile-rn/src/lib/homePlan.ts. */

export type Moment = 'matin' | 'apres-midi' | 'soir' | 'nuit';

export type SectionId =
  | 'stories'
  | 'mix'
  | 'sorties'
  | 'semaine'
  | 'paroles'
  | 'parce-que'
  | 'ambiances'
  | 'artistes'
  | 'radios'
  | 'bilan';

export function momentAt(date: Date): Moment {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return 'matin';
  if (hour >= 12 && hour < 18) return 'apres-midi';
  return hour >= 18 && hour < 23 ? 'soir' : 'nuit';
}

export const MOMENT_TEXTS: Record<Moment, { hello: string; forYou: string; mix: string }> = {
  matin: { hello: 'Bonjour', forYou: 'Pour toi ce matin', mix: 'Ton mix du matin' },
  'apres-midi': {
    hello: 'Bonjour',
    forYou: 'Pour toi cet après-midi',
    mix: 'Ton mix de l’après-midi',
  },
  soir: { hello: 'Bonsoir', forYou: 'Pour toi ce soir', mix: 'Ton mix du soir' },
  nuit: { hello: 'Bonsoir', forYou: 'Pour toi cette nuit', mix: 'Ton mix de la nuit' },
};

/** Le matin, les nouvelles ; la journée, ce qui tourne tout seul ; le soir, chanter et partager. */
const ORDERS: Record<Moment, SectionId[]> = {
  matin: ['stories', 'mix', 'sorties', 'semaine', 'paroles', 'parce-que', 'ambiances', 'artistes', 'radios', 'bilan'],
  'apres-midi': ['mix', 'radios', 'parce-que', 'stories', 'semaine', 'sorties', 'ambiances', 'artistes', 'paroles', 'bilan'],
  soir: ['stories', 'ambiances', 'paroles', 'semaine', 'parce-que', 'mix', 'artistes', 'sorties', 'radios', 'bilan'],
  nuit: ['radios', 'parce-que', 'paroles', 'mix', 'artistes', 'stories', 'ambiances', 'sorties', 'semaine', 'bilan'],
};

export const sectionOrder = (moment: Moment): SectionId[] => ORDERS[moment];

const STYLE_PREFIX = 'style-';

/** Un style n'a sa pastille que s'il remplit une page. */
export function homeFilters(
  mixes: ReadyMix[],
  hasRadios: boolean,
): { value: string; label: string }[] {
  return [
    { value: 'tout', label: 'Tout' },
    { value: 'nouveautes', label: 'Nouveautés' },
    ...(mixes.length > 0 ? [{ value: 'mix', label: 'Mix' }] : []),
    ...(hasRadios ? [{ value: 'radios', label: 'Radios' }] : []),
    ...mixes.map(({ id, title }) => ({ value: `${STYLE_PREFIX}${id}`, label: title.split(' ')[0] })),
  ];
}

/** Identifiant du style choisi, ou `null` pour les autres filtres. */
export const styleOfFilter = (filter: string): string | null =>
  filter.startsWith(STYLE_PREFIX) ? filter.slice(STYLE_PREFIX.length) : null;

/**
 * Une pochette par carte, sans reprendre celles déjà montrées tant qu'il en
 * reste d'autres : le catalogue est petit, l'accueil se répéterait vite.
 */
export function spreadCovers(
  cards: { id: string; tracks: Track[] }[],
  shown: Iterable<string | undefined> = [],
): Map<string, string> {
  const used = new Set(shown);
  const covers = new Map<string, string>();
  for (const { id, tracks } of cards) {
    const urls = tracks.map(coverOf).filter((url): url is string => Boolean(url));
    const url = urls.find((candidate) => !used.has(candidate)) ?? urls[0];
    if (!url) continue;
    used.add(url);
    covers.set(id, url);
  }
  return covers;
}
