import { useEffect, useState } from 'react';
import { Activity, Blocks, BookOpen, LogOut, Moon, ScrollText, Sun } from 'lucide-react';

import { Logo } from '../components/Logo/Logo';
import { IconButton, Tabs } from '../components/ui/ui';
import { t, useLocale } from '../i18n';
import { useAuthStore } from '../store/authStore';
import { resolveThemeMode, setThemeMode } from '../theme/theme';
import type { AuthUser } from '../types/auth';
import { isDeveloper } from '../utils/developerAccess';
import { Loading } from './admin/shared';
import { AppDetail } from './developer/AppDetail';
import { Apps } from './developer/Apps';
import { Docs } from './developer/docs/Docs';
import { Entry, NoAccess } from './developer/Entry';
import { Journal } from './developer/Journal';
import { Status } from './developer/Status';
import { AppTile } from './developer/parts';

const TABS = [
  { value: 'apps', label: 'Applications', icon: Blocks },
  { value: 'docs', label: 'Documentation', icon: BookOpen },
  { value: 'logs', label: 'Journal', icon: ScrollText },
  { value: 'status', label: 'État des services', icon: Activity },
] as const;

type Tab = (typeof TABS)[number]['value'];

interface Place {
  tab: Tab;
  /** Application ouverte, dans l'onglet Applications. */
  id?: string;
}

/** Écran lu dans l'adresse : `/developpeur/docs`, `/developpeur/apps/<id>`. */
function readPlace(): Place {
  const [, , name, id] = window.location.pathname.split('/');
  const tab = TABS.find((item) => item.value === name)?.value ?? 'apps';
  return { tab, id: tab === 'apps' && id ? id : undefined };
}

function usePlace() {
  const [place, setPlace] = useState(readPlace);
  useEffect(() => {
    const sync = () => setPlace(readPlace());
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);
  const go = (next: Place) => {
    window.history.pushState(null, '', `/developpeur/${next.tab}${next.id ? `/${next.id}` : ''}`);
    setPlace(next);
  };
  return { ...place, go };
}

/**
 * Espace développeur (`/developpeur`) : séparé de la musique, avec sa connexion,
 * sans lecteur. Le serveur vérifie aussi l'accès à chaque demande.
 */
export function Developer() {
  const user = useAuthStore((state) => state.user);
  const ready = useAuthStore((state) => state.ready);
  useLocale();
  useEffect(() => {
    document.title = t('Mixify pour les développeurs');
    void useAuthStore.getState().init();
  }, []);

  if (!ready) return <Loading />;
  if (!user) return <Entry />;
  if (user.email_verified !== true || !isDeveloper(user)) return <NoAccess user={user} />;
  return <Space key={user.id} user={user} />;
}

/** Clair ou sombre, sans passer par les réglages. */
function ThemeButton({ className = '' }: { className?: string }) {
  const [mode, setMode] = useState(resolveThemeMode);
  const next = mode === 'dark' ? 'light' : 'dark';
  return (
    <IconButton
      icon={mode === 'dark' ? Sun : Moon}
      label={next === 'light' ? t('Passer en mode clair') : t('Passer en mode sombre')}
      onClick={() => {
        setThemeMode(next);
        setMode(next);
      }}
      className={className}
    />
  );
}

function Space({ user }: { user: AuthUser }) {
  const { tab: active, id, go } = usePlace();
  const logout = useAuthStore((state) => state.logout);
  const open = (tab: Tab) => go({ tab });
  const name = user.name || user.email;

  return (
    <div className="flex h-full flex-col overflow-hidden bg-bg pt-[env(safe-area-inset-top)] text-text md:flex-row">
      <aside className="hidden w-[260px] shrink-0 flex-col bg-panel px-3.5 pb-5 pt-6 md:flex">
        <div className="px-2.5">
          <Logo height={40} />
          <p className="mt-1.5 text-[13.5px] text-muted">{t('Développeurs')}</p>
        </div>
        <nav aria-label={t('Espace développeur')} className="scrollbar-thin mt-6 min-h-0 flex-1 space-y-0.5 overflow-y-auto">
          {TABS.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              onClick={() => open(value)}
              aria-current={value === active ? 'page' : undefined}
              className={`flex w-full items-center gap-3.5 rounded-card p-3 text-left font-bold transition ${
                value === active ? 'bg-elevated text-text' : 'text-muted hover:text-text'
              }`}
            >
              <Icon size={20} className={value === active ? 'text-accent-text' : ''} />
              {t(label)}
            </button>
          ))}
        </nav>
        <div className="mt-4 flex items-center gap-3 border-t border-line px-2 pt-4">
          <AppTile name={name} size={38} />
          <div className="min-w-0 flex-1 leading-snug">
            <p className="truncate font-bold">{name}</p>
            <button type="button" onClick={logout} className="text-[13.5px] text-muted hover:text-text">
              {t('Se déconnecter')}
            </button>
          </div>
          <ThemeButton />
        </div>
      </aside>

      <div className="md:hidden">
        <div className="flex h-14 items-center gap-1 pl-4 pr-2">
          <Logo height={28} />
          <span className="ml-2.5 flex-1 truncate text-[15px] text-muted">{t('Développeurs')}</span>
          <ThemeButton />
          <IconButton icon={LogOut} label={t('Se déconnecter')} onClick={logout} />
        </div>
        <Tabs
          label={t('Espace développeur')}
          options={TABS.map(({ value, label }) => ({ value, label }))}
          value={active}
          onChange={open}
          className="px-4"
        />
      </div>

      <main key={`${active}-${id ?? ''}`} className="scrollbar-thin min-h-0 min-w-0 flex-1 overflow-y-auto">
        <div className="cq mx-auto max-w-[1240px] px-4 pb-12 pt-6 md:px-10 md:pt-8">
          {active === 'apps' &&
            (id ? (
              <AppDetail id={id} onBack={() => open('apps')} />
            ) : (
              <Apps onOpen={(app) => go({ tab: 'apps', id: app })} onDocs={() => open('docs')} />
            ))}
          {active === 'docs' && <Docs onApps={() => open('apps')} />}
          {active === 'logs' && <Journal />}
          {active === 'status' && <Status />}
        </div>
      </main>
    </div>
  );
}
