import { useState } from 'react';
import { Capacitor } from '@capacitor/core';

import { googleLoginUrl, startGoogleLogin } from '../../api/musicApi';
import { t } from '../../i18n';
import { useAuthStore } from '../../store/authStore';

const BUTTON =
  'flex h-[54px] w-full items-center justify-center gap-3 rounded-full px-5 text-base font-bold transition disabled:opacity-60';

/** `soft` : discret, quand un autre bouton est le principal. */
export function GoogleButton({ soft = false }: { soft?: boolean }) {
  const buttonClass = `${BUTTON} ${soft ? 'bg-elevated text-text hover:bg-line' : 'bg-text text-bg hover:opacity-90'}`;
  const [opening, setOpening] = useState(false);

  if (!Capacitor.isNativePlatform()) {
    return (
      <a href={googleLoginUrl()} className={buttonClass}>
        <GoogleIcon />
        {t('Continuer avec Google')}
      </a>
    );
  }

  return (
    <button
      type="button"
      disabled={opening}
      className={buttonClass}
      onClick={async () => {
        setOpening(true);
        try {
          await startGoogleLogin();
        } catch {
          useAuthStore.setState({
            error: t('Impossible d’ouvrir la connexion Google'),
          });
        } finally {
          setOpening(false);
        }
      }}
    >
      <GoogleIcon />
      {t('Continuer avec Google')}
    </button>
  );
}

export function Divider({ children }: { children: string }) {
  return (
    <div className="my-6 flex items-center gap-3.5 text-sm text-muted">
      <span className="h-px flex-1 bg-line" />
      {children}
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}

/** Logo Google officiel (quatre couleurs), sans dépendance externe. */
function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}
