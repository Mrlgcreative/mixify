import { useState } from 'react';
import { Mail } from 'lucide-react';

import { meRequest, verifyEmailResendRequest } from '../../api/musicApi';
import { t } from '../../i18n';
import { useAuthStore } from '../../store/authStore';
import { Button } from '../ui/ui';
import { AuthLayout, AuthTitle, WIDE_BUTTON } from './AuthLayout';
import { useEmailVerified } from './useEmailVerified';

/**
 * Écran bloquant : le compte existe, mais l'adresse n'est pas confirmée.
 * Aucune navigation n'est accessible tant que `email_verified` est faux.
 */
export function VerificationGate() {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const logout = useAuthStore((s) => s.logout);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEmailVerified(user?.id);

  if (!user) return null;

  const resend = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const result = await verifyEmailResendRequest(user.email);
      setMessage(result.message);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t('Renvoi impossible.'));
    } finally {
      setBusy(false);
    }
  };

  const refresh = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const { user: fresh } = await meRequest();
      setUser(fresh);
      if (fresh.email_verified === true) return;
      setMessage(t('Ton adresse n’est pas encore vérifiée. Clique sur le lien de l’email.'));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t('Vérification impossible.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout art="ondes">
      <span className="flex h-[84px] w-[84px] items-center justify-center rounded-full bg-primary text-primary-contrast">
        <Mail size={38} />
      </span>
      <div className="mt-7">
        <AuthTitle>{t('Regarde tes e-mails')}</AuthTitle>
      </div>
      <p className="mt-3.5 text-[17px] leading-relaxed text-subtle">
        {t('On a envoyé un lien à')} <b className="break-all text-text">{user.email}</b>.{' '}
        {t('Ouvre-le ici ou sur ton téléphone : cette page continue toute seule.')}
      </p>
      <div className="mt-7 space-y-3">
        <Button busy={busy} onClick={() => void refresh()} className={WIDE_BUTTON}>
          {t('C’est fait, continuer')}
        </Button>
        <Button kind="soft" disabled={busy} onClick={() => void resend()} className={WIDE_BUTTON}>
          {t('Renvoyer le lien')}
        </Button>
      </div>
      <p role="status" className="mt-4 min-h-6 text-center text-sm leading-relaxed text-subtle">
        {message}
      </p>
      <button
        type="button"
        onClick={logout}
        className="mx-auto mt-2 block font-bold text-muted transition hover:text-text"
      >
        {t('Se déconnecter')}
      </button>
    </AuthLayout>
  );
}
