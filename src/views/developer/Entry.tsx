import { useEffect, useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from 'react';
import { Eye, EyeOff, LogOut, Mail, MailCheck, MailX, Pause, type LucideIcon } from 'lucide-react';

import { developerApi } from '../../api/developerApi';
import { ApiError, meRequest, verifyEmailResendRequest } from '../../api/musicApi';
import { AuthError, AuthTitle, WIDE_BUTTON } from '../../components/Auth/AuthLayout';
import { ResendLink } from '../../components/Auth/AuthScreen';
import { EMAIL_PATTERN } from '../../components/Auth/authValidation';
import { Divider, GoogleButton } from '../../components/Auth/GoogleButton';
import { useEmailVerified } from '../../components/Auth/useEmailVerified';
import { Logo } from '../../components/Logo/Logo';
import { Button, TextArea, TextField } from '../../components/ui/ui';
import { t } from '../../i18n';
import { useAuthStore } from '../../store/authStore';
import type { AuthUser } from '../../types/auth';
import { developerAccess } from '../../utils/developerAccess';
import { formatDate } from '../../utils/format';

/** Entrée de l'espace développeur : connexion, demande d'accès, attente. */

function Brand({ height = 38 }: { height?: number }) {
  return (
    <div className="flex items-center gap-3.5">
      <Logo height={height} />
      <span className="border-l-[1.5px] border-text/25 pl-3.5 text-lg font-medium">{t('Développeurs')}</span>
    </div>
  );
}

/** Panneau doré à côté du formulaire ; bandeau au-dessus sur téléphone. */
function SplitLayout({
  aside,
  wide = false,
  children,
}: {
  aside: ReactNode;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="scrollbar-thin h-full overflow-y-auto bg-bg text-text lg:grid lg:grid-cols-[46fr_54fr] lg:overflow-hidden">
      <div className="on-gold flex flex-col bg-primary px-5 pb-6 pt-[calc(24px+env(safe-area-inset-top))] text-text lg:h-full lg:overflow-hidden lg:px-14 lg:py-11">
        <Brand />
        {aside}
      </div>
      <main className="scrollbar-thin flex lg:h-full lg:overflow-y-auto">
        <div className={`m-auto w-full px-5 pb-12 pt-7 lg:py-10 ${wide ? 'max-w-[560px]' : 'max-w-[480px]'}`}>
          {children}
        </div>
      </main>
    </div>
  );
}

/** Ce qu'un développeur obtient : l'appel, puis l'extrait dans son application. */
function Sample() {
  const key = 'text-[#a7a39b]';
  return (
    <div aria-hidden="true" className="mt-6 lg:my-auto">
      <p className="mb-6 hidden max-w-[480px] text-balance text-[32px] font-black leading-[1.15] lg:block">
        {t('Fais écouter la musique congolaise dans ton application')}
      </p>
      <pre className="hidden overflow-hidden rounded-panel bg-[#0a0a0b] px-6 pb-9 pt-5 font-mono text-sm leading-[1.7] text-[#f5f1e8] lg:block">
        <span className="text-[#f3c24b]">GET</span>
        {' /api/v1/search?q=soleil\nX-Mixify-Client: mxf_4b7e0c92d1a8…\n\n{ '}
        <span className={key}>"tracks":</span>
        {' [{\n    '}
        <span className={key}>"title":</span>
        {' "Soleil de Boma",\n    '}
        <span className={key}>"artist":</span>
        {' { "name": "Samba Moke" },\n    '}
        <span className={key}>"preview_url":</span>
        {' "…/preview",\n    '}
        <span className={key}>"preview_seconds":</span> <span className="text-[#f3c24b]">30</span>
        {'\n}] }'}
      </pre>
      <div className="relative w-full max-w-[400px] rounded-[18px] rounded-bl bg-white p-3 lg:-mt-5 lg:ml-auto lg:mr-5">
        <p className="px-1.5 pb-2.5">{t('Écoute ça, c’est pour samedi !')}</p>
        <div className="flex items-center gap-3 rounded-[10px] bg-[#f2f2f3] p-2.5">
          <img src="/art/soleil.svg" alt="" className="h-16 w-16 shrink-0 rounded-md object-cover" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-bold leading-snug">Soleil de Boma</p>
            <p className="text-sm text-subtle">Samba Moke</p>
            <div className="mt-1.5 flex items-center gap-2 text-xs text-subtle">
              <span className="h-1 flex-1 rounded-full bg-[#d4d4d8]">
                <span className="block h-full w-2/5 rounded-full bg-[#0a0a0b]" />
              </span>
              0:12 / 0:30
            </div>
          </div>
          <span className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full bg-[#0a0a0b] text-[#f5f1e8]">
            <Pause size={17} fill="currentColor" />
          </span>
        </div>
      </div>
    </div>
  );
}

const STEPS = [
  ['Tu envoies ta demande', 'Dis-nous ce que tu veux construire.'],
  ['On la lit', 'La réponse arrive par e-mail.'],
  ['Tu crées ton application', 'Tu reçois un identifiant et tu commences.'],
] as const;

function Steps() {
  return (
    <ol className="my-auto hidden gap-8 lg:grid">
      {STEPS.map(([title, text], index) => (
        <li key={title} className="flex gap-6">
          <span aria-hidden="true" className="w-11 text-[54px] font-black leading-[0.9]">
            {index + 1}
          </span>
          <div>
            <p className="text-[25px] font-black leading-tight">{t(title)}</p>
            <p className="mt-1 text-[17px]">{t(text)}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function PasswordField(props: InputHTMLAttributes<HTMLInputElement> & { error?: string }) {
  const [shown, setShown] = useState(false);
  const Icon = shown ? EyeOff : Eye;
  return (
    <div className="relative">
      <TextField label={t('Mot de passe')} type={shown ? 'text' : 'password'} className="pr-12" {...props} />
      <button
        type="button"
        aria-label={shown ? t('Cacher le mot de passe') : t('Voir le mot de passe')}
        onClick={() => setShown(!shown)}
        className="absolute right-1 top-[29px] flex h-10 w-10 items-center justify-center text-muted hover:text-text"
      >
        <Icon size={19} />
      </button>
    </div>
  );
}

function Switcher({ question, action, onClick }: { question: string; action: string; onClick: () => void }) {
  return (
    <p className="mt-6 text-center text-subtle">
      {question}{' '}
      <button type="button" onClick={onClick} className="font-bold text-accent-text hover:underline">
        {action}
      </button>
    </p>
  );
}

/** Personne n'est connecté : entrer, ou demander l'accès. */
export function Entry() {
  const [asking, setAsking] = useState(false);
  const [email, setEmail] = useState('');
  const show = (next: boolean) => {
    useAuthStore.getState().clearError();
    setAsking(next);
  };
  return asking ? (
    <NewAccount email={email} onEmail={setEmail} onLogin={() => show(false)} />
  ) : (
    <Login email={email} onEmail={setEmail} onAsk={() => show(true)} />
  );
}

interface EmailProps {
  email: string;
  onEmail: (email: string) => void;
}

function Login({ email, onEmail, onAsk }: EmailProps & { onAsk: () => void }) {
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const { busy, error, unverifiedEmail } = useAuthStore();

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
    <SplitLayout aside={<Sample />}>
      <AuthTitle>{t('Connexion développeur')}</AuthTitle>
      <div className="mt-7">
        <GoogleButton soft />
      </div>
      <Divider>{t('ou avec ton e-mail')}</Divider>
      <form onSubmit={submit} noValidate className="space-y-4">
        <TextField
          label={t('E-mail')}
          type="email"
          value={email}
          onChange={(event) => onEmail(event.target.value)}
          placeholder={t('toi@exemple.com')}
          autoComplete="email"
          error={errors.email}
        />
        <PasswordField
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
          error={errors.password}
        />
        <AuthError>{error}</AuthError>
        {unverifiedEmail && <ResendLink key={unverifiedEmail} email={unverifiedEmail} />}
        <Button type="submit" kind="light" busy={busy} className={`mt-2 ${WIDE_BUTTON}`}>
          {t('Se connecter')}
        </Button>
      </form>
      <Switcher question={t('Pas encore d’accès ?')} action={t('Demander l’accès')} onClick={onAsk} />
    </SplitLayout>
  );
}

const PURPOSE_MIN = 10;

/** Le projet : son nom et ce qu'il fera de Mixify. */
function useProject() {
  const [appName, setAppName] = useState('');
  const [purpose, setPurpose] = useState('');
  const [errors, setErrors] = useState<{ appName?: string; purpose?: string }>({});
  return {
    value: { app_name: appName.trim(), purpose: purpose.trim() },
    check: () => {
      const found = {
        ...(!appName.trim() && { appName: t('Donne un nom à ton application.') }),
        ...(purpose.trim().length < PURPOSE_MIN && { purpose: t('Explique ton projet en quelques mots.') }),
      };
      setErrors(found);
      return Object.keys(found).length === 0;
    },
    nameField: (
      <TextField
        label={t('Ton application')}
        value={appName}
        maxLength={80}
        onChange={(event) => setAppName(event.target.value)}
        error={errors.appName}
      />
    ),
    purposeField: (
      <TextArea
        label={t('Que veux-tu faire avec Mixify ?')}
        value={purpose}
        rows={4}
        maxLength={1000}
        onChange={(event) => setPurpose(event.target.value)}
        error={errors.purpose}
      />
    ),
  };
}

/** Compte et demande d'accès en une seule fois. */
function NewAccount({ email, onEmail, onLogin }: EmailProps & { onLogin: () => void }) {
  const project = useProject();
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string }>({});
  const [known, setKnown] = useState(false);
  const { busy, error } = useAuthStore();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const found = {
      ...(!name.trim() && { name: t('Écris ton nom.') }),
      ...(!EMAIL_PATTERN.test(email.trim()) && { email: t("Format d'email invalide.") }),
      ...(password.length < 6 && { password: t('6 caractères minimum') }),
    };
    setErrors(found);
    setKnown(false);
    useAuthStore.getState().clearError();
    if (!project.check() || Object.keys(found).length > 0) return;
    useAuthStore
      .getState()
      .register({ email: email.trim(), password, name: name.trim(), role: 'utilisateur', developer: project.value })
      .catch((failure) => setKnown(failure instanceof ApiError && failure.status === 409));
  };

  return (
    <SplitLayout aside={<Steps />} wide>
      <AuthTitle>{t('Demander l’accès')}</AuthTitle>
      <form onSubmit={submit} noValidate className="mt-7 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label={t('Ton nom')}
            value={name}
            maxLength={80}
            onChange={(event) => setName(event.target.value)}
            autoComplete="name"
            error={errors.name}
          />
          {project.nameField}
        </div>
        <TextField
          label={t('E-mail')}
          type="email"
          value={email}
          onChange={(event) => onEmail(event.target.value)}
          placeholder={t('toi@exemple.com')}
          autoComplete="email"
          error={errors.email}
        />
        <PasswordField
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="new-password"
          error={errors.password}
        />
        {project.purposeField}
        <AuthError>
          {known
            ? t('Cette adresse a déjà un compte Mixify. Connecte-toi avec, puis envoie ta demande.')
            : error}
        </AuthError>
        <Button type="submit" kind="light" busy={busy} className={`mt-2 ${WIDE_BUTTON}`}>
          {t('Envoyer ma demande')}
        </Button>
      </form>
      <Switcher question={t('Tu as déjà un compte Mixify ?')} action={t('Se connecter')} onClick={onLogin} />
    </SplitLayout>
  );
}

/** Compte Mixify déjà ouvert, sans accès : il ne manque que le projet. */
function AskAccess({ user, onCancel }: { user: AuthUser; onCancel?: () => void }) {
  const project = useProject();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!project.check()) return;
    setBusy(true);
    setError(null);
    try {
      useAuthStore.getState().setUser(await developerApi.requestAccess(project.value));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : t('Action impossible'));
      setBusy(false);
    }
  };

  return (
    <SplitLayout aside={<Steps />} wide>
      <AuthTitle>{t('Demander l’accès')}</AuthTitle>
      <p className="mt-3 text-subtle">{t('Connecté avec le compte de {name}.', { name: user.email })}</p>
      <form onSubmit={(event) => void submit(event)} noValidate className="mt-7 space-y-4">
        {project.nameField}
        {project.purposeField}
        <AuthError>{error}</AuthError>
        <Button type="submit" kind="light" busy={busy} className={`mt-2 ${WIDE_BUTTON}`}>
          {t('Envoyer ma demande')}
        </Button>
      </form>
      <p className="mt-6 text-center">
        <button
          type="button"
          onClick={onCancel ?? useAuthStore.getState().logout}
          className="py-2 font-bold text-muted hover:text-text"
        >
          {onCancel ? t('Annuler') : t('Changer de compte')}
        </button>
      </p>
    </SplitLayout>
  );
}

function Message({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: ReactNode }) {
  return (
    <div className="scrollbar-thin flex h-full flex-col overflow-y-auto bg-bg text-text">
      <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-5 pt-[calc(20px+env(safe-area-inset-top))] md:px-12">
        <Brand height={34} />
        <Button kind="soft" size="sm" icon={LogOut} onClick={useAuthStore.getState().logout} aria-label={t('Se déconnecter')}>
          <span className="hidden sm:inline">{t('Se déconnecter')}</span>
        </Button>
      </header>
      <main className="m-auto w-full max-w-[600px] px-5 py-10">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-contrast">
          <Icon size={30} aria-hidden="true" />
        </span>
        <div className="mt-6">
          <AuthTitle>{title}</AuthTitle>
        </div>
        {children}
      </main>
    </div>
  );
}

function ConfirmEmail({ user }: { user: AuthUser }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  useEmailVerified(user.id);

  const resend = async () => {
    setBusy(true);
    try {
      setMessage((await verifyEmailResendRequest(user.email)).message);
    } catch (failure) {
      setMessage(failure instanceof Error ? failure.message : t('Renvoi impossible.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Message icon={Mail} title={t('Confirme ton e-mail')}>
      <p className="mt-3.5 text-lg leading-relaxed text-subtle">
        {t('On a envoyé un lien à')} <b className="break-all text-text">{user.email}</b>.{' '}
        {developerAccess(user)
          ? t('Ouvre-le pour que ta demande nous arrive. Cette page continue toute seule.')
          : t('Ouvre-le ici ou sur ton téléphone : cette page continue toute seule.')}
      </p>
      <Button kind="soft" size="lg" busy={busy} onClick={() => void resend()} className="mt-7">
        {t('Renvoyer le lien')}
      </Button>
      <p role="status" className="mt-4 min-h-6 text-sm text-subtle">
        {message}
      </p>
    </Message>
  );
}

const CHECK_MS = 30_000;

/** La réponse de Mixify ouvre l'espace sans recharger la page. */
function useAnswer(): void {
  useEffect(() => {
    const check = () => {
      if (document.hidden) return;
      meRequest()
        .then(({ user }) => {
          if (useAuthStore.getState().user?.id === user.id) useAuthStore.getState().setUser(user);
        })
        .catch(() => undefined);
    };
    const timer = window.setInterval(check, CHECK_MS);
    document.addEventListener('visibilitychange', check);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);
}

function Waiting({ user }: { user: AuthUser }) {
  const access = developerAccess(user)!;
  useAnswer();
  const rows = [
    [t('Application'), access.app_name],
    [t('Envoyée le'), access.requested_at ? formatDate(access.requested_at) : '…'],
    [t('Réponse'), t('En attente')],
  ];
  return (
    <Message icon={MailCheck} title={t('Demande envoyée')}>
      <p className="mt-3 text-lg leading-relaxed text-subtle">
        {t('On te répond à')} <b className="break-all text-text">{user.email}</b>.{' '}
        {t('Dès que c’est accepté, ton espace s’ouvre ici.')}
      </p>
      <dl className="mt-8 border-t border-line">
        {rows.map(([label, value]) => (
          <div key={label} className="flex min-h-14 items-center justify-between gap-6 border-b border-line py-3">
            <dt className="shrink-0 text-muted">{label}</dt>
            <dd className="min-w-0 break-words text-right font-bold">{value}</dd>
          </div>
        ))}
      </dl>
    </Message>
  );
}

function Refused({ user }: { user: AuthUser }) {
  const [again, setAgain] = useState(false);
  if (again) return <AskAccess user={user} onCancel={() => setAgain(false)} />;
  return (
    <Message icon={MailX} title={t('Accès non accordé')}>
      <p className="mt-3 text-lg leading-relaxed text-subtle">
        {t('Tu peux envoyer une nouvelle demande, avec plus de détails sur ton projet.')}
      </p>
      <Button kind="light" size="lg" onClick={() => setAgain(true)} className="mt-7">
        {t('Nouvelle demande')}
      </Button>
    </Message>
  );
}

/** Connecté, mais l'espace n'est pas (encore) ouvert à ce compte. */
export function NoAccess({ user }: { user: AuthUser }) {
  if (user.email_verified !== true) return <ConfirmEmail user={user} />;
  const status = developerAccess(user)?.status;
  if (status === 'pending') return <Waiting user={user} />;
  if (status === 'rejected') return <Refused user={user} />;
  return <AskAccess user={user} />;
}
