import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import App from './App';
import './index.css';
import { ConfirmProvider } from './components/common/ConfirmDialog';
import { ToastProvider } from './components/common/Toast';
import { applyActiveTheme, applySimpleMode, getSimpleMode } from './theme/theme';
import { applyLocale } from './i18n';

const container = document.getElementById('root');
if (!container) throw new Error('Élément #root introuvable');

// Appliqué avant le premier rendu pour éviter un flash d'effets ou de thème.
applySimpleMode(getSimpleMode());
applyActiveTheme();
applyLocale();

// Suit le thème du système tant que le choix reste « Système ».
window
  .matchMedia('(prefers-color-scheme: light)')
  .addEventListener('change', () => applyActiveTheme());
// Idem pour la langue du téléphone tant qu'aucune langue n'est imposée.
window.addEventListener('languagechange', () => applyLocale());

// Rouvre l'application sans réseau (les titres téléchargés restent locaux).
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register('/sw.js');
}

createRoot(container).render(
  <StrictMode>
    <ConfirmProvider>
      <ToastProvider>
        <App />
      </ToastProvider>
    </ConfirmProvider>
  </StrictMode>,
);
