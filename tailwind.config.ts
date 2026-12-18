import type { Config } from 'tailwindcss';

/**
 * Les couleurs sont pilotées par des variables CSS (voir src/index.css).
 * src/theme/theme.ts écrit ces variables à l'exécution -> le thème est
 * interchangeable à chaud (ex. remplacer le vert #1DB954 par une autre couleur).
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
      },
      borderRadius: {
        card: 'var(--radius-card)',
        panel: 'var(--radius-panel)',
      },
      fontFamily: {
        sans: ['Satoshi', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        glow: 'none',
        card: 'none',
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
        'hero-in': 'hero-in 0.45s ease-out',
        'hero-fade': 'hero-fade 0.6s ease-out',
      },
    },
  },
  plugins: [],
} satisfies Config;
