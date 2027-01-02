import { create } from 'zustand';

import type { ConsentRequest } from '../api/developerApi';

const KEY = 'mixify.accord';

/**
 * Demande d'accord d'une application (`/?autoriser=<client_id>&redirect_uri=…`).
 * Gardée dans l'onglet : la connexion par Google recharge la page.
 */
function read(): ConsentRequest | null {
  const params = new URLSearchParams(window.location.search);
  const clientId = params.get('autoriser');
  try {
    if (clientId) {
      const consent: ConsentRequest = {
        client_id: clientId,
        redirect_uri: params.get('redirect_uri') ?? '',
        ...(params.get('state') ? { state: params.get('state')! } : {}),
      };
      sessionStorage.setItem(KEY, JSON.stringify(consent));
      // L'adresse redevient propre : recharger plus tard n'ouvre pas une vieille demande.
      window.history.replaceState(null, '', '/');
      return consent;
    }
    const kept = sessionStorage.getItem(KEY);
    return kept ? (JSON.parse(kept) as ConsentRequest) : null;
  } catch {
    return null;
  }
}

export const useConsent = create<{ consent: ConsentRequest | null; clear: () => void }>((set) => ({
  consent: read(),
  clear() {
    try {
      sessionStorage.removeItem(KEY);
    } catch {
      /* stockage indisponible : rien n'était gardé */
    }
    set({ consent: null });
  },
}));
