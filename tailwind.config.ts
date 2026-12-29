import type { Config } from 'tailwindcss';
import plugin from 'tailwindcss/plugin';

/**
 * Les couleurs sont pilotées par des variables CSS (voir src/index.css).
 * src/theme/theme.ts écrit ces variables à l'exécution -> le thème est
 * interchangeable à chaud.
 */
const rgb = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: rgb('primary'),
        'primary-contrast': rgb('primary-contrast'),
        bg: rgb('bg'),
        panel: rgb('panel'),
        card: rgb('card'),
        elevated: rgb('elevated'),
        line: rgb('line'),
        subtle: rgb('subtle'),
        text: rgb('text'),
        muted: rgb('muted'),
        danger: rgb('danger'),
        success: rgb('success'),
        'accent-text': rgb('accent-text'),
        'logo-bg': rgb('logo-bg'),
        'logo-fg': rgb('logo-fg'),
        'avatar-fg': rgb('avatar-fg'),
        'avatar-ring': rgb('avatar-ring'),
        'chip-bg': rgb('chip-bg'),
        'chip-border': rgb('chip-border'),
        'chip-fg': rgb('chip-fg'),
        'chip-active-bg': rgb('chip-active-bg'),
        'chip-active-fg': rgb('chip-active-fg'),
        'chip-active-border': rgb('chip-active-border'),
        'hero-fg': rgb('hero-fg'),
        'play-bg': rgb('play-bg'),
        'play-fg': rgb('play-fg'),
        'tile-bg': rgb('tile-bg'),
        'tile-border': rgb('tile-border'),
        track: rgb('track'),
        bar: rgb('bar'),
        'tab-fg': rgb('tab-fg'),
        'mini-btn-fg': rgb('mini-btn-fg'),
        rings: rgb('rings'),
        'mini-bg': rgb('mini-bg'),
        'mini-border': rgb('mini-border'),
        'tabs-bg': rgb('tabs-bg'),
        'tabs-border': rgb('tabs-border'),
      },
      borderRadius: {
        card: 'var(--radius-card)',
        panel: 'var(--radius-panel)',
        hero: 'var(--hero-radius)',
        tabs: 'var(--tabs-radius)',
      },
      backgroundImage: {
        avatar: 'var(--avatar-bg)',
        hero: 'var(--hero-bg)',
      },
      fontFamily: {
        sans: ['Mixify Nocturne', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        glow: 'none',
        card: 'none',
        logo: 'var(--logo-shadow)',
        hero: 'var(--hero-shadow)',
        play: 'var(--play-shadow)',
        tile: 'var(--tile-shadow)',
        art: 'var(--art-shadow)',
        cover: 'var(--cover-shadow)',
        mini: 'var(--mini-shadow)',
        tabs: 'var(--tabs-shadow)',
      },
      keyframes: {
        'neon-pulse': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.6' },
        },
        'equalizer': {
          '0%, 100%': { transform: 'scaleY(0.35)' },
          '50%': { transform: 'scaleY(1)' },
        },
        'toast-in': {
          '0%': { opacity: '0', transform: 'translateY(-8px) scale(0.98)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'sheet-in': {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'player-in': {
          '0%': { transform: 'translateY(6%)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        'hero-in': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'hero-fade': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
      animation: {
        'neon-pulse': 'neon-pulse 1.8s ease-in-out infinite',
        'equalizer': 'equalizer 0.9s ease-in-out infinite',
        'toast-in': 'toast-in 0.18s ease-out',
        'sheet-in': 'sheet-in 0.22s cubic-bezier(0.2, 0, 0, 1)',
        'player-in': 'player-in 0.28s cubic-bezier(0.05, 0.7, 0.1, 1)',
        'hero-in': 'hero-in 0.45s ease-out',
        'hero-fade': 'hero-fade 0.6s ease-out',
      },
    },
  },
  plugins: [
    // Mise en page selon la largeur du bloc, pas de la fenêtre : la zone
    // centrale change de taille quand les panneaux s'ouvrent.
    plugin(({ addUtilities, addVariant }) => {
      addUtilities({ '.cq': { 'container-type': 'inline-size' } });
      addVariant('c-md', '@container (min-width: 30rem)');
      addVariant('c-lg', '@container (min-width: 38rem)');
      addVariant('c-2xl', '@container (min-width: 46rem)');
    }),
  ],
} satisfies Config;
