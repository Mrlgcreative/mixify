import { Code2, Home, LogOut, Mic2, Settings, ShieldCheck, UserRound } from 'lucide-react';

import { t } from '../../i18n';
import { useAuthStore } from '../../store/authStore';
import { useGuest } from '../../store/guestStore';
import { useRouter } from '../../store/routerStore';
import { canPublish, isAdmin, isDeveloper } from '../../utils/roles';
import { Logo } from '../Logo/Logo';
import { NotificationBell } from '../Notifications/NotificationBell';
import { Cover } from '../common/Cover';
import { Menu, type MenuItem } from '../ui/Menu';
import { Button, SearchField } from '../ui/ui';

/** Photo du compte et son menu. */
export function AccountMenu({ size = 38 }: { size?: number }) {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const go = useRouter((s) => s.go);
  if (!user) {
    return (
      <Button
        kind={size < 38 ? 'light' : 'gold'}
        size="sm"
        onClick={() => useGuest.getState().openAuth('login')}
        className="shrink-0"
      >
        {t('Se connecter')}
      </Button>
    );
  }

  const items: MenuItem[] = [
    { label: t('Profil'), icon: UserRound, onSelect: () => go('profile') },
    {
      label: t('Paramètres'),
      icon: Settings,
      onSelect: () => go('profile', { tab: 'settings' }),
    },
  ];
  if (canPublish(user)) {
    items.push({ label: t('Espace artiste'), icon: Mic2, onSelect: () => go('artist') });
  }
  if (isDeveloper(user)) {
    items.push({ label: t('Espace développeur'), icon: Code2, onSelect: () => go('developer') });
  }
  if (isAdmin(user)) {
    items.push({ label: t('Administration'), icon: ShieldCheck, onSelect: () => go('admin') });
  }
  items.push({ label: t('Se déconnecter'), icon: LogOut, onSelect: logout });

  return (
    <Menu
      label={t('Mon compte')}
      items={items}
      header={
        <p className="truncate px-3 pb-2 pt-1.5 text-sm text-muted">{user.name || user.email}</p>
      }
      trigger={
        <span className="block" style={{ width: size, height: size }}>
          <Cover
            imageUrl={user.avatar_url ?? undefined}
            fallback="profile"
            rounded="full"
            className="h-full w-full"
          />
        </span>
      }
      className="shrink-0 rounded-full transition hover:brightness-110"
    />
  );
}

/** Barre du haut (ordinateur et tablette) : logo, accueil, recherche, compte. */
export function TopBar({
  query,
  onQueryChange,
  onOpenQuery,
}: {
  query: string;
  onQueryChange: (query: string) => void;
  onOpenQuery: (query: string) => void;
}) {
  const view = useRouter((s) => s.route.view);
  const go = useRouter((s) => s.go);
  return (
    <header className="hidden h-16 shrink-0 items-center gap-3 px-5 md:flex">
      <button
        type="button"
        onClick={() => go('home')}
        aria-label={t('Mixify, accueil')}
        className="shrink-0 rounded-card lg:w-[262px] lg:text-left"
      >
        <Logo height={40} />
      </button>
      <div className="flex min-w-0 flex-1 items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={() => go('home')}
          aria-label={t('Accueil')}
          title={t('Accueil')}
          aria-current={view === 'home' ? 'page' : undefined}
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-elevated transition hover:bg-line ${
            view === 'home' ? 'text-text' : 'text-muted hover:text-text'
          }`}
        >
          <Home size={21} fill={view === 'home' ? 'currentColor' : 'none'} />
        </button>
        <form
          role="search"
          className="w-full max-w-[440px]"
          onFocus={() => {
            if (view !== 'search') go('search');
          }}
          onSubmit={(event) => {
            event.preventDefault();
            onOpenQuery(query);
          }}
        >
          <SearchField
            tall
            value={query}
            onChange={onQueryChange}
            placeholder={t('Une chanson, un artiste…')}
          />
        </form>
      </div>
      <div className="flex shrink-0 items-center justify-end gap-3 lg:w-[262px]">
        <NotificationBell />
        <AccountMenu />
      </div>
    </header>
  );
}

