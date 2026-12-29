/**
 * Thème global — c'est le SEUL endroit où les couleurs du produit sont définies.
 * Les valeurs sont converties en variables CSS (`--primary`, `--bg`, ...) puis
 * consommées par Tailwind (voir tailwind.config.ts) et par les composants.
 *
 * Deux thèmes : « Sombre premium » (défaut) et « Clair éditorial », choisis via
 * `mixify.theme-mode` (Système / Clair / Sombre). L'accent reste indépendant.
 */

export type ThemeMode = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

export interface ThemeColors {
  /** Couleur d'accentuation (boutons, barres actives, accent de marque). */
  primary: string;
  /** Couleur de texte posée sur `primary`. */
  primaryContrast: string;
  /** Fond de page (le plus profond). */
  bg: string;
  /** Fond des panneaux (sidebar, zone principale). */
  panel: string;
  /** Fond des cartes. */
  card: string;
  /** Fond survolé / éléments interactifs. */
  elevated: string;
  /** Bordures. */
  line: string;
  /** Texte secondaire. */
  subtle: string;
  /** Texte principal. */
  text: string;
  /** Texte atténué (labels, durées). */
  muted: string;
  /** Erreurs / actions destructrices. */
  danger: string;
  /** Réussite, publication en ligne, hausse. */
  success: string;
  /** Liens « Tout voir » et onglet actif : lisible sur le fond du thème. */
  accentText: string;
  logoBg: string;
  logoFg: string;
  avatarFg: string;
  avatarRing: string;
  chipBg: string;
  chipBorder: string;
  chipFg: string;
  chipActiveBg: string;
  chipActiveFg: string;
  chipActiveBorder: string;
  heroFg: string;
  playBg: string;
  playFg: string;
  tileBg: string;
  tileBorder: string;
  track: string;
  bar: string;
  tabFg: string;
  miniBtnFg: string;
  rings: string;
  miniBg: string;
  miniBorder: string;
  tabsBg: string;
  tabsBorder: string;
}

export interface Theme {
  colors: ThemeColors;
  /** Valeurs CSS brutes (ombres, dégradés, opacités, rayons) : pas des triplets rgb. */
  vars: Record<string, string>;
  radius: { card: number; panel: number };
  fonts: { sans: string };
}

const darkColors: ThemeColors = {
  // Or Congo : accent uniquement, jamais une surface de texte.
  primary: '#F3C24B',
  primaryContrast: '#0A0A0B',
  bg: '#0A0A0B',
  panel: '#111113',
  card: '#111113',
  elevated: '#1C1C1F',
  line: '#2A2A2E',
  subtle: '#C9C5BC',
  text: '#F5F1E8',
  muted: '#A7A39B',
  danger: '#F07A7E',
  success: '#7FD49B',
  accentText: '#F3C24B',
  logoBg: '#F3C24B',
  logoFg: '#0A0A0B',
  avatarFg: '#1A1405',
  avatarRing: '#2A2A2E',
  chipBg: '#151518',
  chipBorder: '#2A2A2E',
  chipFg: '#CFCBC2',
  chipActiveBg: '#F3C24B',
  chipActiveFg: '#0A0A0B',
  chipActiveBorder: '#F3C24B',
  heroFg: '#171204',
  playBg: '#0A0A0B',
  playFg: '#F5F1E8',
  tileBg: '#141417',
  tileBorder: '#26262A',
  track: '#2A2A2F',
  bar: '#F3C24B',
  tabFg: '#8E8A82',
  miniBtnFg: '#F5F1E8',
  rings: '#0A0A0B',
  miniBg: '#17171A',
  miniBorder: '#2A2A2E',
  tabsBg: '#0E0E11',
  tabsBorder: '#1E1E22',
};

const lightColors: ThemeColors = {
  primary: '#F3C24B',
  primaryContrast: '#0A0A0B',
  bg: '#F5F1E8',
  panel: '#FFFDF8',
  card: '#FFFDF8',
  elevated: '#EFE9DD',
  line: '#E3DCCE',
  subtle: '#4B473F',
  text: '#121110',
  muted: '#6B665D',
  danger: '#C22F27',
  success: '#1F7A45',
  accentText: '#9A5E00',
  logoBg: '#121113',
  logoFg: '#F3C24B',
  avatarFg: '#121113',
  avatarRing: '#FFFDF8',
  chipBg: '#FFFDF8',
  chipBorder: '#E3DCCE',
  chipFg: '#4B473F',
  chipActiveBg: '#121113',
  chipActiveFg: '#F5F1E8',
  chipActiveBorder: '#121113',
  heroFg: '#F5F1E8',
  playBg: '#F3C24B',
  playFg: '#171204',
  tileBg: '#FFFDF8',
  tileBorder: '#EAE3D6',
  track: '#E8E1D3',
  bar: '#B37412',
  tabFg: '#6B655A',
  miniBtnFg: '#F5F1E8',
  rings: '#F3C24B',
  miniBg: '#FFFFFF',
  miniBorder: '#EAE3D6',
  tabsBg: '#FFFDF8',
  tabsBorder: '#EAE3D6',
};

const darkVars: Record<string, string> = {
  logoShadow: '0 6px 16px -8px rgb(var(--primary) / 0.6)',
  avatarBg:
    'linear-gradient(145deg, rgba(255,255,255,.18), rgba(0,0,0,.18)), rgb(var(--primary))',
  heroBg: 'linear-gradient(135deg, rgba(255,255,255,.16), rgba(0,0,0,.08)), rgb(var(--primary))',
  heroRadius: '26px',
  heroShadow: '0 16px 32px -16px rgb(var(--primary) / 0.45)',
  ringsOp: '0.95',
  tagOp: '0.72',
  playShadow: '0 6px 14px -6px rgba(0,0,0,.55)',
  tileShadow: 'none',
  artShadow: 'none',
  coverShadow: '0 12px 24px -12px rgba(0,0,0,.85)',
  miniShadow: '0 12px 26px -14px rgba(0,0,0,.9)',
  miniBtnBg: 'rgba(255,255,255,.09)',
  tabsShadow: 'none',
  tabsRadius: '20px',
  tabActiveBg: 'rgb(var(--primary) / 0.14)',
};

const lightVars: Record<string, string> = {
  logoShadow: '0 6px 14px -8px rgba(20,18,14,.4)',
  avatarBg: 'linear-gradient(145deg, #EFE8DA, #E7DFD0)',
  heroBg: 'linear-gradient(135deg, #1B1B1E 0%, #101012 100%)',
  heroRadius: '26px',
  heroShadow: '0 20px 36px -20px rgba(20,18,14,.5)',
  ringsOp: '0.96',
  tagOp: '0.8',
  playShadow: '0 8px 18px -8px rgb(var(--primary) / 0.35)',
  tileShadow: '0 6px 14px -10px rgba(40,32,16,.2)',
  artShadow: '0 4px 8px -4px rgba(0,0,0,.22)',
  coverShadow: '0 12px 22px -14px rgba(40,32,16,.4)',
  miniShadow: '0 12px 26px -16px rgba(40,32,16,.3)',
  miniBtnBg: '#121113',
  tabsShadow: '0 12px 26px -18px rgba(40,32,16,.28)',
  tabsRadius: '22px',
  tabActiveBg: 'rgb(var(--accent-text) / 0.12)',
};

const FONT_SANS = "'Mixify Nocturne', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

/** Assemble un thème complet pour un mode et une couleur d'accent. */
function buildTheme(mode: ResolvedTheme, accent: string): Theme {
  const light = mode === 'light';
  const accentText = light ? mix(accent, '#1F1200', 0.55) : accent;
  const colors: ThemeColors = light
    ? {
        ...lightColors,
        primary: accent,
        accentText,
        logoFg: accent,
        playBg: accent,
        bar: accentText,
        rings: accent,
      }
    : {
        ...darkColors,
        primary: accent,
        accentText,
        logoBg: accent,
        chipActiveBg: accent,
        chipActiveBorder: accent,
        bar: accent,
      };
  return {
    colors,
    vars: light ? { ...lightVars } : { ...darkVars },
    radius: { card: 8, panel: 12 },
    fonts: { sans: FONT_SANS },
  };
}

/** Thème sombre par défaut (accent or Congo). */
export const theme: Theme = buildTheme('dark', '#F3C24B');

/** Palette de couleurs d'accent proposée dans les réglages. */
export const accentPresets: Array<{ name: string; value: string }> = [
  { name: 'Or Congo', value: '#F3C24B' },
  { name: 'Bleu ciel Congo', value: '#38A3E0' },
  { name: 'Rouge Congo', value: '#E5484D' },
  { name: 'Rose Apple Music', value: '#FA243C' },
  { name: 'Vert', value: '#34C759' },
  { name: 'Violet', value: '#AF52DE' },
];

const ACCENT_KEY = 'mixify.accent';
const THEME_KEY = 'mixify.theme-mode';

/** Couleur d'accentuation courante (persistée). */
export function getAccent(): string {
  try {
    return localStorage.getItem(ACCENT_KEY) ?? theme.colors.primary;
  } catch {
    return theme.colors.primary;
  }
}

/** Change la couleur primaire à chaud (ex. remplacer l'or #F3C24B). */
export function setAccent(color: string): void {
  try {
    localStorage.setItem(ACCENT_KEY, color);
  } catch {
    /* stockage indisponible : on ignore */
  }
  applyResolved(resolveThemeMode(), color);
}

/** Mode d'apparence choisi (Système par défaut). */
export function getThemeMode(): ThemeMode {
  try {
    const value = localStorage.getItem(THEME_KEY);
    return value === 'light' || value === 'dark' || value === 'system' ? value : 'system';
  } catch {
    return 'system';
  }
}

/** Thème du système quand le choix est « Système ». */
function systemTheme(): ResolvedTheme {
  try {
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

/** Mode effectif : suit `prefers-color-scheme` quand le choix est « Système ». */
export function resolveThemeMode(): ResolvedTheme {
  const mode = getThemeMode();
  return mode === 'system' ? systemTheme() : mode;
}

/** Change l'apparence (persistée) et l'applique immédiatement. */
export function setThemeMode(mode: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, mode);
  } catch {
    /* stockage indisponible : le choix ne survivra pas au rechargement */
  }
  applyResolved(mode === 'system' ? systemTheme() : mode);
}

/** Applique le thème résolu (mode + accent courant) au document. */
export function applyActiveTheme(root: HTMLElement = document.documentElement): void {
  applyResolved(resolveThemeMode(), getAccent(), root);
}

function applyResolved(
  mode: ResolvedTheme,
  accent: string = getAccent(),
  root: HTMLElement = document.documentElement,
): void {
  root.style.colorScheme = mode;
  root.dataset.theme = mode;
  applyTheme(buildTheme(mode, accent), root);
}

/** #RRGGBB -> canaux [r, g, b]. */
function hexToChannels(hex: string): number[] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
}

/** Mélange deux couleurs (0 = `hex`, 1 = `target`). */
function mix(hex: string, target: string, amount: number): string {
  const from = hexToChannels(hex);
  const to = hexToChannels(target);
  if (from.concat(to).some(Number.isNaN)) return hex;
  const channels = from.map((value, i) => Math.round(value + (to[i] - value) * amount));
  return `#${channels.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

/** #RRGGBB -> "r g b" (format attendu par les variables CSS rgb(var(--x) / a)). */
export function hexToRgbTriplet(hex: string): string {
  const channels = hexToChannels(hex);
  if (channels.some(Number.isNaN)) return '0 0 0';
  return channels.join(' ');
}

/**
 * Écrit le thème dans les variables CSS du document.
 * Les composants ne lisent jamais `theme.colors` directement : ils lisent les
 * classes Tailwind, ce qui garantit que le re-theming est instantané.
 */
export function applyTheme(next: Theme = theme, root: HTMLElement = document.documentElement): void {
  for (const [key, value] of Object.entries(next.colors)) {
    root.style.setProperty(`--${kebab(key)}`, hexToRgbTriplet(value));
  }
  for (const [key, value] of Object.entries(next.vars)) {
    root.style.setProperty(`--${kebab(key)}`, value);
  }
  root.style.setProperty('--radius-card', `${next.radius.card}px`);
  root.style.setProperty('--radius-panel', `${next.radius.panel}px`);
  root.style.setProperty('--font-sans', next.fonts.sans);
}

function kebab(value: string): string {
  return value.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
}

// --------------------------------------------------------------- mode simple

const SIMPLE_KEY = 'mixify.simple';

/**
 * Mode simple : fonds unis, aucun flou ni animation. Pour les téléphones
 * d'entrée de gamme et les connexions lentes (le verre et les animations
 * coûtent cher au GPU).
 */
export function getSimpleMode(): boolean {
  try {
    return localStorage.getItem(SIMPLE_KEY) === '1';
  } catch {
    return false;
  }
}

/** Écrit le mode simple sur <html> : le CSS (`html.simple`) fait le reste. */
export function applySimpleMode(enabled: boolean, root: HTMLElement = document.documentElement): void {
  root.classList.toggle('simple', enabled);
}

/** Active/désactive le mode simple (persisté). */
export function setSimpleMode(enabled: boolean): void {
  try {
    localStorage.setItem(SIMPLE_KEY, enabled ? '1' : '0');
  } catch {
    /* stockage indisponible : le choix ne survivra pas au rechargement */
  }
  applySimpleMode(enabled);
}
