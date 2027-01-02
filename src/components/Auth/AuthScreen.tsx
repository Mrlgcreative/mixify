import { useState, type FormEvent } from 'react';
import { QrCode } from 'lucide-react';

import { verifyEmailResendRequest } from '../../api/musicApi';
import { t } from '../../i18n';
import { useAuthStore } from '../../store/authStore';
import { Button, TextField } from '../ui/ui';
import { AuthError, AuthLayout, AuthTitle, WIDE_BUTTON } from './AuthLayout';
import { EMAIL_PATTERN } from './authValidation';
import { Divider, GoogleButton } from './GoogleButton';
import { QrLogin } from './QrLogin';
import { Register } from './Register';

type Step = 'login' | 'register' | 'qr';

/** Entrée du site : connexion, inscription ou code à scanner. */
export function AuthScreen({
  initialMode = 'login',
  onClose,
}: {
  initialMode?: 'login' | 'register';
  /** Retour au site, sans compte. */
  onClose: () => void;
}) {
  const [step, setStep] = useState<Step>(initialMode);
  const open = (next: Step) => {
    useAuthStore.getState().clearError();
    setStep(next);
  };
  if (step === 'qr') return <QrLogin onBack={() => open('login')} />;
  if (step === 'register') return <Register onLogin={() => open('login')} onClose={onClose} />;
  return <Login onClose={onClose} onQr={() => open('qr')} onRegister={() => open('register')} />;
}

function Login({
  onQr,
  onRegister,
  onClose,
}: {
  onQr: () => void;
  onRegister: () => void;
  onClose: () => void;
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const busy = useAuthStore((s) => s.busy);
  const error = useAuthStore((s) => s.error);
  const unverified = useAuthStore((s) => s.unverifiedEmail);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const found = {
      ...(!EMAIL_PATTERN.test(email.trim()) && { email: t("Format d'email invalide.") }),
      ...(!password && { password: t('Écris ton mot de passe.') }),
    };
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    useAuthStore.getState().login(email.trim(), password).catch(() => undefined);
  };

  return (
    <AuthLayout art="palmier" onBack={onClose}>
      <AuthTitle>{t('Bon retour')}</AuthTitle>
      <div className="mt-7 space-y-3">
        <GoogleButton />
        <Button kind="soft" icon={QrCode} onClick={onQr} className={WIDE_BUTTON}>
          {t('Se connecter avec mon téléphone')}
        </Button>
      </div>
      <Divider>{t('ou avec ton e-mail')}</Divider>
      <form onSubmit={submit} noValidate className="space-y-4">
        <TextField
          label={t('E-mail')}
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder={t('toi@exemple.com')}
          autoComplete="email"
          error={errors.email}
        />
        <TextField
          label={t('Mot de passe')}
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
          error={errors.password}
        />
        <AuthError>{error}</AuthError>
        {unverified && <ResendLink key={unverified} email={unverified} />}
        <Button type="submit" busy={busy} className={`mt-2 ${WIDE_BUTTON}`}>
          {t('Se connecter')}
        </Button>
      </form>
      <p className="mt-6 text-center text-subtle">
        {t('Pas encore de compte ?')}{' '}
        <button type="button" onClick={onRegister} className="font-bold text-accent-text hover:underline">
          {t('Créer un compte')}
        </button>
      </p>
      <p className="mt-3 text-center">
        <button type="button" onClick={onClose} className="py-2 font-bold text-muted hover:text-text">
          {t('Continuer sans compte')}
        </button>
      </p>
      <p className="mt-6 text-center text-[13px] text-muted">
        {t("En continuant, tu acceptes les conditions d'utilisation de Mixify.")}{' '}
        <a href="/privacy" className="underline hover:text-text">
          {t('Politique de confidentialité')}
        </a>
      </p>
    </AuthLayout>
  );
}

/** Adresse jamais confirmée : on propose de renvoyer le lien. */
export function ResendLink({ email }: { email: string }) {
  const [state, setState] = useState<'idle' | 'busy' | 'sent' | 'failed'>('idle');
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-card bg-elevated p-4">
      <p role="status" className="min-w-0 flex-1 basis-[200px] text-sm leading-relaxed text-subtle">
        {state === 'sent'
          ? t('Un nouveau lien vient d’être envoyé.')
          : state === 'failed'
            ? t('Renvoi impossible. Réessaie plus tard.')
            : t('Renvoie-toi le lien et clique dessus, puis réessaie.')}
      </p>
      {state !== 'sent' && (
        <Button
          kind="light"
          size="sm"
          busy={state === 'busy'}
          onClick={() => {
            setState('busy');
            verifyEmailResendRequest(email)
              .then(() => setState('sent'))
              .catch(() => setState('failed'));
          }}
        >
          {t('Renvoyer le lien')}
        </Button>
      )}
    </div>
  );
}
