import { useSyncExternalStore } from 'react';

import { shortLanguage } from '../utils/lyricsLanguage';
import { en } from './en';

/**
 * Internationalisation légère : la chaîne française sert de clé (comme
 * gettext), l'anglais vit dans `en.ts`. Une chaîne non traduite reste en
 * français, ce qui rend la migration incrémentale sans jamais casser l'UI.
 */

export type Locale = 'fr' | 'en';
export type LocaleMode = 'system' | Locale;

/** Langues supportées : l'app est née en français, l'anglais est la traduction. */
const SUPPORTED: Locale[] = ['fr', 'en'];
const LOCALE_KEY = 'mixify.locale';
const INTL: Record<Locale, string> = { fr: 'fr-FR', en: 'en-US' };

let mode: LocaleMode = readMode();
let current: Locale = resolveMode(mode);
const listeners = new Set<() => void>();

function readMode(): LocaleMode {
  try {
    const value = localStorage.getItem(LOCALE_KEY);
    if (value === 'fr' || value === 'en' || value === 'system') return value;
  } catch {
    /* stockage indisponible : on suit le téléphone */
  }
  return 'system';
}

/** Langue du téléphone (WebView Capacitor = même `navigator.language`). */
function deviceLocale(): Locale {
  const candidates =
    typeof navigator === 'undefined'
      ? []
      : navigator.languages?.length
        ? navigator.languages
        : [navigator.language];
  for (const raw of candidates) {
    const lang = String(raw ?? '').toLowerCase();
    const match = SUPPORTED.find((supported) => lang.startsWith(supported));
    if (match) return match;
  }
  // Langue non supportée : repli sur le français, langue d'origine de l'app.
  return 'fr';
}

function resolveMode(value: LocaleMode): Locale {
  return value === 'system' ? deviceLocale() : value;
}

export function getLocaleMode(): LocaleMode {
  return mode;
}

export function getLocale(): Locale {
  return current;
}

/** Balise Intl (`fr-FR` / `en-US`) pour les dates, nombres et durées. */
export function intlLocale(): string {
  return INTL[current];
}

/**
 * Langue où traduire les paroles : celle choisie dans les réglages, sinon celle
 * de l'appareil, même si l'interface n'existe pas dans cette langue.
 */
export function readingLanguage(): string {
  if (mode !== 'system' || typeof navigator === 'undefined') return current;
  return shortLanguage(navigator.language);
}

/** Nom d'une langue écrit dans celle de l'interface (« anglais », « English »). */
export function languageLabel(code: string): string {
  try {
    return new Intl.DisplayNames([intlLocale()], { type: 'language' }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** Résout la langue (mode + téléphone) et l'applique au document. */
export function applyLocale(): void {
  current = resolveMode(mode);
  if (typeof document !== 'undefined') document.documentElement.lang = current;
  listeners.forEach((listener) => listener());
}

/** Change la langue (persistée) et l'applique immédiatement. */
export function setLocaleMode(next: LocaleMode): void {
  mode = next;
  try {
    localStorage.setItem(LOCALE_KEY, next);
  } catch {
    /* stockage indisponible : le choix ne survivra pas au rechargement */
  }
  applyLocale();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** S'abonne aux changements de langue (re-rend l'arbre appelant). */
export function useLocale(): Locale {
  return useSyncExternalStore(subscribe, getLocale, getLocale);
}

/** Apostrophes typographiques et espaces insécables : mêmes clés quel que soit l'éditeur. */
function normalize(value: string): string {
  return value.replace(/[’‘]/g, "'").replace(/\u00a0/g, ' ');
}

const EN = new Map(
  Object.entries(en).map(([source, translation]) => [normalize(source), translation]),
);

/**
 * Traduit une chaîne française (`t('Bonjour')`) en interpolant `{nom}`.
 * Langue non traduite ou clé absente : la chaîne française est rendue telle quelle.
 */
export function t(source: string, vars?: Record<string, string | number>): string {
  const template = (current === 'en' ? EN.get(normalize(source)) : undefined) ?? source;
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}
