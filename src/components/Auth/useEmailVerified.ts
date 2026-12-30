import { useEffect } from 'react';

import { meRequest } from '../../api/musicApi';
import { useAuthStore } from '../../store/authStore';
import { verificationDelay } from '../../utils/verificationDelay';

/**
 * Attend que l'adresse soit confirmée, même depuis un autre appareil, puis met
 * la session à jour : l'écran d'attente laisse alors passer sans rien toucher.
 * Page cachée : aucune requête ; une vérification part dès qu'elle réapparaît.
 */
export function useEmailVerified(userId: string | undefined): void {
  useEffect(() => {
    if (!userId) return;
    const startedAt = Date.now();
    let stopped = false;
    let checking = false;
    let timer: number | undefined;

    const schedule = () => {
      window.clearTimeout(timer);
      if (stopped || document.hidden) return;
      timer = window.setTimeout(() => void check(), verificationDelay(Date.now() - startedAt));
    };

    const check = async () => {
      if (stopped || checking) return;
      checking = true;
      try {
        const { user } = await meRequest();
        if (stopped) return;
        if (user.id === userId && user.email_verified === true) {
          stopped = true;
          useAuthStore.getState().setUser(user);
        }
      } catch {
        /* réseau ou serveur indisponible : on retente au prochain passage */
      } finally {
        checking = false;
        schedule();
      }
    };

    const onVisibility = () => {
      if (document.hidden) window.clearTimeout(timer);
      else void check();
    };

    document.addEventListener('visibilitychange', onVisibility);
    schedule();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [userId]);
}
