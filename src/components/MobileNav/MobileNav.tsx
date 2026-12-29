import { BarChart2, Home, Library, MicVocal, Search, type LucideIcon } from 'lucide-react';

import { t } from '../../i18n';
import { useAuthStore } from '../../store/authStore';
import { useRouter } from '../../store/routerStore';
import type { ViewName } from '../../types/music';
import { canPublish } from '../../utils/roles';

const TABS: Array<{ view: ViewName; label: string; icon: LucideIcon; also?: ViewName[] }> = [
  { view: 'home', label: 'Accueil', icon: Home },
  { view: 'search', label: 'Rechercher', icon: Search },
  { view: 'charts', label: 'Classement', icon: BarChart2 },
  { view: 'library', label: 'Bibliothèque', icon: Library, also: ['liked', 'playlist', 'mix'] },
];

/** Onglets du bas sur téléphone. */
export function MobileNav() {
  const view = useRouter((s) => s.route.view);
  const go = useRouter((s) => s.go);
  const user = useAuthStore((s) => s.user);
  const tabs = canPublish(user)
    ? [...TABS, { view: 'artist' as const, label: 'Artiste', icon: MicVocal, also: undefined }]
    : TABS;
  return (
    <nav
      aria-label={t('Navigation principale')}
      className="fixed inset-x-0 bottom-0 z-40 flex bg-bg px-1 pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {tabs.map(({ view: target, label, icon: Icon, also }) => {
        const active = view === target || also?.includes(view);
        return (
          <button
            key={target}
            type="button"
            onClick={() => go(target)}
            aria-current={active ? 'page' : undefined}
            className={`flex h-[58px] min-w-0 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium transition ${
              active ? 'text-text' : 'text-muted'
            }`}
          >
            <Icon size={23} fill={active && target === 'home' ? 'currentColor' : 'none'} strokeWidth={active ? 2.4 : 2} />
            <span className="max-w-full truncate">{t(label)}</span>
          </button>
        );
      })}
    </nav>
  );
}
