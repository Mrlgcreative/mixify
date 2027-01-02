/**
 * Vrai sur `/developpeur` : un espace à part, avec sa propre session. Être
 * connecté à la musique n'y connecte pas, et l'inverse non plus.
 */
export const DEV_SPACE =
  typeof window !== 'undefined' && /^\/developpeur(\/|$)/.test(window.location?.pathname ?? '');

/** Préfixe des clés de session gardées dans le navigateur. */
export const SESSION_PREFIX = DEV_SPACE ? 'mixify.dev' : 'mixify';

/** Ancienne adresse (`/?developpeur=docs&app=…`) : la nouvelle, ou null. */
export function formerDeveloperPath(search: string): string | null {
  const query = new URLSearchParams(search);
  const tab = query.get('developpeur');
  if (tab === null) return null;
  const app = query.get('app');
  return `/developpeur/${encodeURIComponent(tab || 'apps')}${app ? `/${encodeURIComponent(app)}` : ''}`;
}
