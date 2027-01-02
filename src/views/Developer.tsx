import { useState } from 'react';
import { Activity, ArrowLeft, Blocks, BookOpen, Moon, ScrollText, ShieldAlert, Sun } from 'lucide-react';

import { Logo } from '../components/Logo/Logo';
import { Button, EmptyState, IconButton, Tabs } from '../components/ui/ui';
import { t } from '../i18n';
import { useAuthStore } from '../store/authStore';
import { usePlayer } from '../store/playerStore';
import { useRouter } from '../store/routerStore';
import { resolveThemeMode, setThemeMode } from '../theme/theme';
import { isDeveloper } from '../utils/roles';
import { AppDetail } from './developer/AppDetail';
import { Apps } from './developer/Apps';
import { Docs } from './developer/docs/Docs';
import { Journal } from './developer/Journal';
import { Status } from './developer/Status';

const TABS = [
  { value: 'apps', label: 'Applications', icon: Blocks },
  { value: 'docs', label: 'Documentation', icon: BookOpen },
  { value: 'logs', label: 'Journal', icon: ScrollText },
  { value: 'status', label: 'État des services', icon: Activity },
] as const;

type Tab = (typeof TABS)[number]['value'];

const leave = () => useRouter.getState().go('home');

/** Espace développeur : page à part, réservée au rôle (le serveur le vérifie aussi). */
export function Developer({ tab, id }: { tab?: string; id?: string }) {
  const allowed = useAuthStore((state) => isDeveloper(state.user));
  if (!allowed) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <EmptyState
          icon={ShieldAlert}
          title={t('Espace réservé aux développeurs')}
          action={<Button onClick={leave}>{t('Revenir à Mixify')}</Button>}
        >
          {t('Demande l’accès à un administrateur de Mixify. Il te donnera le rôle depuis l’administration.')}
        </EmptyState>
      </div>
    );
  }
  return <Space active={TABS.find((item) => item.value === tab)?.value ?? 'apps'} id={id} />;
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

function Space({ active, id }: { active: Tab; id?: string }) {
  const hasTrack = usePlayer((s) => Boolean(s.currentTrack));
  const { go, replace } = useRouter.getState();
  const open = (value: Tab) => replace({ view: 'developer', tab: value });

  return (
    <div className="flex min-h-0 flex-1 flex-col md:flex-row">
      <aside className="hidden w-[250px] shrink-0 flex-col bg-panel px-3.5 py-6 md:flex">
        <div className="px-2.5">
          <Logo height={40} />
          <p className="mt-1.5 text-[13.5px] text-muted">{t('Espace développeur')}</p>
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
        <div className="mt-4 flex items-center justify-between">
          <button
            type="button"
            onClick={leave}
            className="flex items-center gap-3 px-3 py-2 font-bold transition hover:text-accent-text"
          >
            <ArrowLeft size={20} /> {t('Revenir à Mixify')}
          </button>
          <ThemeButton />
        </div>
      </aside>

      <div className="md:hidden">
        <div className="flex h-14 items-center gap-2 px-2">
          <IconButton icon={ArrowLeft} label={t('Revenir à Mixify')} onClick={leave} />
          <span className="flex-1 text-lg font-black">{t('Espace développeur')}</span>
          <ThemeButton />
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
        <div className={`cq mx-auto max-w-[1240px] px-4 pt-6 md:px-10 md:pt-8 ${hasTrack ? 'pb-40 md:pb-12' : 'pb-12'}`}>
          {active === 'apps' &&
            (id ? (
              <AppDetail id={id} onBack={() => open('apps')} />
            ) : (
              <Apps onOpen={(app) => go('developer', { tab: 'apps', id: app })} onDocs={() => open('docs')} />
            ))}
          {active === 'docs' && <Docs onApps={() => open('apps')} />}
          {active === 'logs' && <Journal />}
          {active === 'status' && <Status />}
        </div>
      </main>
    </div>
  );
}
