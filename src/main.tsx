import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';

import App from './App';
import './index.css';
import { ErrorState } from './components/common/ErrorState';
import { ConfirmProvider } from './components/common/ConfirmDialog';
import { ToastProvider } from './components/common/Toast';
import { applyActiveTheme, applySimpleMode, getSimpleMode } from './theme/theme';
import { applyLocale, t } from './i18n';
import { DEV_SPACE, formerDeveloperPath } from './space';
import { Loading } from './views/admin/shared';

// Chargé à la demande : la documentation ne pèse pas sur la musique.
const Developer = lazy(() =>
  import('./views/Developer').then(
    (module) => ({ default: module.Developer }),
    // Hors connexion, ou site republié depuis l'ouverture de la page.
    () => ({
      default: () => (
        <ErrorState
          error={t('Cette page n’a pas pu s’ouvrir. Vérifie ta connexion puis recharge.')}
          onRetry={() => window.location.reload()}
        />
      ),
    }),
  ),
);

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

const former = formerDeveloperPath(window.location.search);
if (former) window.location.replace(former);

createRoot(container).render(
  <StrictMode>
    <ConfirmProvider>
      <ToastProvider>
        {DEV_SPACE ? (
          <Suspense fallback={<Loading />}>
            <Developer />
          </Suspense>
        ) : (
          <App />
        )}
      </ToastProvider>
    </ConfirmProvider>
  </StrictMode>,
);
