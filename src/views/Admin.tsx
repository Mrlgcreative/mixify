import {
  ArrowLeft,
  BadgeCheck,
  Code2,
  CreditCard,
  LayoutDashboard,
  MicVocal,
  Music2,
  ScrollText,
  Settings,
  ShieldAlert,
  Users,
} from 'lucide-react';

import { adminApi } from '../api/adminApi';
import { Logo } from '../components/Logo/Logo';
import { Button, EmptyState, IconButton, Tabs } from '../components/ui/ui';
import { t } from '../i18n';
import { useAuthStore } from '../store/authStore';
import { usePlayer } from '../store/playerStore';
import { useRouter } from '../store/routerStore';
import { Developers } from './admin/Developers';
import { ArtistsList, TracksList, UsersList } from './admin/Lists';
import { Overview } from './admin/Overview';
import { useResource } from './admin/shared';
import { Configuration, Logs, Subscriptions } from './admin/System';
import { Verifications } from './admin/Verifications';

const TABS = [
  { value: 'overview', label: "Vue d'ensemble", icon: LayoutDashboard },
  { value: 'verifications', label: 'Vérifications', icon: BadgeCheck },
  { value: 'users', label: 'Utilisateurs', icon: Users },
  { value: 'developers', label: 'Développeurs', icon: Code2 },
  { value: 'artists', label: 'Artistes', icon: MicVocal },
  { value: 'tracks', label: 'Morceaux', icon: Music2 },
  { value: 'subscriptions', label: 'Abonnements', icon: CreditCard },
  { value: 'config', label: 'Configuration', icon: Settings },
  { value: 'logs', label: 'Journal', icon: ScrollText },
] as const;

type Tab = (typeof TABS)[number]['value'];

const leave = () => useRouter.getState().go('home');

/** Administration : une page à part, avec son propre menu. */
export function Admin({ tab }: { tab?: string }) {
  const allowed = useAuthStore((state) => state.user?.role === 'admin');
  if (!allowed) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <EmptyState
          icon={ShieldAlert}
          title={t('Accès réservé aux administrateurs.')}
          action={<Button onClick={leave}>{t('Revenir à Mixify')}</Button>}
        />
      </div>
    );
  }
  return <Dashboard active={TABS.find((item) => item.value === tab)?.value ?? 'overview'} />;
}

function Dashboard({ active }: { active: Tab }) {
  const hasTrack = usePlayer((s) => Boolean(s.currentTrack));
  const requests = useResource(() => adminApi.verificationRequests('pending'), []);
  const developers = useResource(() => adminApi.developers(), []);
  const pending = requests.data?.length ?? 0;
  const waiting: Partial<Record<Tab, number>> = {
    verifications: pending,
    developers: developers.data?.filter((request) => request.status === 'pending').length ?? 0,
  };
  const open = (value: Tab) => useRouter.getState().replace({ view: 'admin', tab: value });

  return (
    <div className="flex min-h-0 flex-1 flex-col md:flex-row">
      <aside className="hidden w-[250px] shrink-0 flex-col bg-panel px-3.5 py-6 md:flex">
        <div className="px-2.5">
          <Logo height={40} />
          <p className="mt-1.5 text-[13.5px] text-muted">{t('Administration')}</p>
        </div>
        <nav aria-label={t('Administration')} className="scrollbar-thin mt-6 min-h-0 flex-1 space-y-0.5 overflow-y-auto">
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
              <span className="flex-1">{t(label)}</span>
              {Boolean(waiting[value]) && (
                <span className="rounded-full bg-primary px-2.5 py-0.5 text-[13px] text-primary-contrast">
                  {waiting[value]}
                </span>
              )}
            </button>
          ))}
        </nav>
        <button
          type="button"
          onClick={leave}
          className="mt-4 flex items-center gap-3 px-3 py-2 font-bold transition hover:text-accent-text"
        >
          <ArrowLeft size={20} /> {t('Revenir à Mixify')}
        </button>
      </aside>

      <div className="md:hidden">
        <div className="flex h-14 items-center gap-2 px-2">
          <IconButton icon={ArrowLeft} label={t('Revenir à Mixify')} onClick={leave} />
          <span className="text-lg font-black">{t('Administration')}</span>
        </div>
        <Tabs
          label={t('Administration')}
          options={TABS.map(({ value, label }) => ({ value, label }))}
          value={active}
          onChange={open}
          className="px-4"
        />
      </div>

      <main key={active} className="scrollbar-thin min-h-0 min-w-0 flex-1 overflow-y-auto">
        <div className={`cq mx-auto max-w-[1240px] px-4 pt-6 md:px-10 md:pb-12 md:pt-8 ${hasTrack ? 'pb-40' : 'pb-12'}`}>
          {active === 'overview' && (
            <Overview pending={pending} onRequests={() => open('verifications')} />
          )}
          {active === 'verifications' && <Verifications onReviewed={requests.refresh} />}
          {active === 'users' && <UsersList />}
          {active === 'developers' && <Developers requests={developers} />}
          {active === 'artists' && <ArtistsList />}
          {active === 'tracks' && <TracksList />}
          {active === 'subscriptions' && <Subscriptions onConfig={() => open('config')} />}
          {active === 'config' && <Configuration />}
          {active === 'logs' && <Logs />}
        </div>
      </main>
    </div>
  );
}
