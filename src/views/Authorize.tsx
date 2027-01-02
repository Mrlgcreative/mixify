import { useState } from 'react';
import { ArrowRight, Check, ShieldAlert, X, type LucideIcon } from 'lucide-react';

import { developerApi, type ConsentRequest } from '../api/developerApi';
import { Logo, LogoMark } from '../components/Logo/Logo';
import { Button, EmptyState } from '../components/ui/ui';
import { useAsync } from '../hooks/useMusicApi';
import { t } from '../i18n';
import { useAuthStore } from '../store/authStore';
import { useConsent } from '../store/consentStore';
import { Loading } from './admin/shared';
import { AppTile } from './developer/parts';

/** Une application demande à lire le compte : la personne accepte ou refuse. */
export function Authorize({ consent }: { consent: ConsentRequest }) {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const clear = useConsent((s) => s.clear);
  const app = useAsync(() => developerApi.consentApp(consent), [consent]);
  const [busy, setBusy] = useState<'yes' | 'no' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const answer = async (approve: boolean) => {
    setBusy(approve ? 'yes' : 'no');
    setError(null);
    try {
      const redirect = await developerApi.answerConsent(consent, approve);
      clear();
      window.location.assign(redirect);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : t('Action impossible'));
      setBusy(null);
    }
  };

  return (
    <div className="scrollbar-thin flex h-full flex-col overflow-y-auto bg-bg text-text">
      <div className="px-5 pt-[calc(20px+env(safe-area-inset-top))] md:px-10 md:pt-7">
        <Logo height={40} />
      </div>
      <main className="m-auto w-full max-w-[500px] px-5 py-8">
        {app.data ? (
          <>
            <div className="flex items-center justify-center gap-4">
              <AppTile name={app.data.name} size={68} />
              <ArrowRight size={24} className="text-muted" aria-hidden="true" />
              <span className="flex h-[68px] w-[68px] items-center justify-center rounded-[16px] border border-line bg-[#0a0a0b] text-[#F3C24B]">
                <LogoMark className="w-10" />
              </span>
            </div>
            <h1 className="mt-6 text-balance text-center text-[30px] font-black leading-tight">
              {t('{name} veut lire ton compte Mixify', { name: app.data.name })}
            </h1>
            {app.data.description && (
              <p className="mt-2.5 text-center text-subtle">{app.data.description}</p>
            )}
            <div className="mt-6 rounded-panel bg-panel px-5 py-4">
              <Rights title={t('{name} pourra', { name: app.data.name })} icon={Check} tone="text-success" items={[t('Voir ton nom, ton e-mail et ta photo'), t('Voir tes favoris, tes playlists et tes écoutes')]} />
              <Rights title={t('{name} ne pourra pas', { name: app.data.name })} icon={X} tone="text-danger" items={[t('Changer ou publier quoi que ce soit'), t('Connaître ton mot de passe')]} />
            </div>
            <p className="my-5 text-center text-sm text-muted">
              {t('L’accès dure 7 jours. Tu iras ensuite sur')} <b className="text-text">{app.data.host}</b>.
            </p>
            {error && (
              <p role="alert" className="mb-4 text-center text-sm font-medium text-danger">
                {error}
              </p>
            )}
            <div className="grid grid-cols-2 gap-3">
              <Button kind="soft" size="lg" disabled={busy !== null} busy={busy === 'no'} onClick={() => void answer(false)}>
                {t('Refuser')}
              </Button>
              <Button size="lg" disabled={busy !== null} busy={busy === 'yes'} onClick={() => void answer(true)}>
                {t('Autoriser')}
              </Button>
            </div>
            <p className="mt-5 text-center text-sm text-muted">
              {t('Connecté avec le compte de {name}.', { name: user?.name || user?.email || '' })}{' '}
              <button type="button" onClick={logout} className="font-bold text-text hover:underline">
                {t('Changer de compte')}
              </button>
            </p>
          </>
        ) : app.error ? (
          <EmptyState
            icon={ShieldAlert}
            title={t('Cette demande ne peut pas aboutir')}
            action={<Button onClick={clear}>{t('Revenir à Mixify')}</Button>}
          >
            {app.error}
          </EmptyState>
        ) : (
          <Loading />
        )}
      </main>
    </div>
  );
}

function Rights({
  title,
  icon: Icon,
  tone,
  items,
}: {
  title: string;
  icon: LucideIcon;
  tone: string;
  items: string[];
}) {
  return (
    <section className="[&+&]:mt-3">
      <h2 className="text-sm text-muted">{title}</h2>
      <ul>
        {items.map((line) => (
          <li key={line} className="flex items-center gap-3.5 py-2">
            <Icon size={20} className={`shrink-0 ${tone}`} aria-hidden="true" />
            {line}
          </li>
        ))}
      </ul>
    </section>
  );
}
