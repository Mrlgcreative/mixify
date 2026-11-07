import { useState } from 'react';
import { Loader2, MailCheck, RefreshCw } from 'lucide-react';

import { meRequest, verifyEmailResendRequest } from '../../api/musicApi';
import { useAuthStore } from '../../store/authStore';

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

  if (!user) return null;

  const resend = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const result = await verifyEmailResendRequest(user.email);
      setMessage(result.message);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Renvoi impossible.');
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
      setMessage('Ton adresse n’est pas encore vérifiée. Clique sur le lien de l’email.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Vérification impossible.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-full items-center justify-center px-4 py-10">
      <section className="w-full max-w-md rounded-panel border border-line bg-card p-6 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary/15 text-primary">
          <MailCheck size={26} />
        </span>
        <h1 className="mt-4 text-xl font-extrabold tracking-tight text-white">
          Vérifie ton adresse email
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Nous avons envoyé un lien de confirmation à{' '}
          <span className="font-semibold text-white">{user.email}</span>. Clique dessus, puis
          reviens ici pour continuer.
        </p>

        <button
          type="button"
          disabled={busy}
          onClick={() => void refresh()}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-bold text-black transition enabled:hover:scale-[1.01] disabled:opacity-40"
        >
          {busy ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
          J’ai vérifié, continuer
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => void resend()}
          className="mt-2 w-full rounded-full border border-line px-4 py-3 text-sm font-semibold text-white transition hover:bg-elevated disabled:opacity-40"
        >
          Renvoyer le lien
        </button>

        {message ? <p className="mt-3 text-xs leading-relaxed text-subtle">{message}</p> : null}

        <button
          type="button"
          onClick={logout}
          className="mt-4 text-xs font-semibold text-muted underline-offset-2 transition hover:text-white hover:underline"
        >
          Se déconnecter
        </button>
      </section>
    </div>
  );
}
