import { useState, type ReactNode } from 'react';
import { BarChart2, Blend, Heart, Library, MicVocal, Plus, type LucideIcon } from 'lucide-react';

import { useLibrary } from '../../hooks/useMusicApi';
import { t } from '../../i18n';
import { useAuthStore } from '../../store/authStore';
import { useFollows } from '../../store/followsStore';
import { useGuest } from '../../store/guestStore';
import { useRouter } from '../../store/routerStore';
import type { ViewName } from '../../types/music';
import { canPublish } from '../../utils/roles';
import { Cover } from '../common/Cover';
import { NewPlaylistModal } from '../common/NewPlaylist';
import { Skeleton } from '../common/Skeleton';
import { Button, IconButton } from '../ui/ui';

const NAV: Array<{ view: ViewName; label: string; icon: LucideIcon }> = [
  { view: 'charts', label: 'Classement', icon: BarChart2 },
  { view: 'library', label: 'Bibliothèque', icon: Library },
  { view: 'mix', label: 'Mix', icon: Blend },
];

function Entry({
  active,
  onClick,
  cover,
  title,
  detail,
}: {
  active: boolean;
  onClick: () => void;
  cover: ReactNode;
  title: string;
  detail: string;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        title={title}
        aria-current={active ? 'page' : undefined}
        className={`flex w-full items-center gap-3 rounded-card px-2.5 py-1.5 text-left transition max-lg:justify-center ${
          active ? 'bg-elevated' : 'hover:bg-elevated/60'
        }`}
      >
        {cover}
        <span className="min-w-0 max-lg:sr-only">
          <span className="block truncate text-[15px] font-bold text-text">{title}</span>
          <span className="block truncate text-[13px] text-muted">{detail}</span>
        </span>
      </button>
    </li>
  );
}

/** Panneau de gauche : écrans principaux, puis playlists et artistes suivis. */
export function LeftPanel() {
  const route = useRouter((s) => s.route);
  const go = useRouter((s) => s.go);
  const user = useAuthStore((s) => s.user);
  const following = useFollows((s) => s.following);
  const { data, loading } = useLibrary();
  const [creating, setCreating] = useState(false);
  const items = canPublish(user)
    ? [...NAV, { view: 'artist' as const, label: 'Espace artiste', icon: MicVocal }]
    : NAV;

  return (
    <aside className="hidden w-[76px] shrink-0 flex-col overflow-hidden rounded-panel bg-panel px-2 py-3.5 md:flex lg:w-[270px] lg:px-3">
      <nav aria-label={t('Navigation principale')} className="space-y-0.5">
        {items.map(({ view, label, icon: Icon }) => {
          const active = route.view === view;
          return (
            <button
              key={view}
              type="button"
              title={t(label)}
              onClick={() => go(view)}
              aria-current={active ? 'page' : undefined}
              className={`flex h-10 w-full items-center gap-3.5 rounded-card px-2.5 text-[15px] font-bold transition max-lg:justify-center ${
                active ? 'bg-elevated text-text' : 'text-muted hover:text-text'
              }`}
            >
              <Icon size={21} className={active ? 'text-accent-text' : ''} />
              <span className="max-lg:sr-only">{t(label)}</span>
            </button>
          );
        })}
      </nav>

      {!user ? (
        <div className="mt-4 rounded-card bg-elevated p-4 max-lg:hidden">
          <h2 className="text-[17px] font-black">{t('Garde tes chansons')}</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-subtle">
            {t('Avec un compte gratuit, tu écoutes en entier et tu fais tes playlists.')}
          </p>
          <Button size="sm" onClick={() => useGuest.getState().openAuth('register')} className="mt-4">
            {t('Créer un compte')}
          </Button>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between pb-1 pl-2.5 pt-3 max-lg:justify-center max-lg:pl-0">
            <h2 className="text-[15px] font-bold tracking-normal text-text max-lg:sr-only">
              {t('Tes listes')}
            </h2>
            <IconButton icon={Plus} label={t('Nouvelle playlist')} onClick={() => setCreating(true)} />
          </div>

          <ul className="scrollbar-thin -mr-1 min-h-0 flex-1 space-y-0.5 overflow-y-auto pr-1">
            <Entry
              active={route.view === 'liked'}
              onClick={() => go('liked')}
              title={t('Titres likés')}
              detail={
                data ? t('Playlist · {n} titres', { n: data.liked.length }) : t('Playlist')
              }
              cover={
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-primary text-primary-contrast">
                  <Heart size={21} fill="currentColor" />
                </span>
              }
            />
            {(data?.playlists ?? []).map((playlist) => (
              <Entry
                key={playlist.id}
                active={route.view === 'playlist' && route.id === playlist.id}
                onClick={() => go('playlist', { id: playlist.id })}
                title={playlist.title}
                detail={playlist.description ? `${t('Playlist')} · ${playlist.description}` : t('Playlist')}
                cover={<Cover imageUrl={playlist.coverUrl} className="h-11 w-11 !rounded-md" />}
              />
            ))}
            {following.map((artist) => (
              <Entry
                key={artist.id}
                active={route.view === 'artist-page' && route.id === artist.id}
                onClick={() => go('artist-page', { id: artist.id })}
                title={artist.name}
                detail={t('Artiste')}
                cover={
                  <Cover
                    imageUrl={artist.imageUrl}
                    fallback="profile"
                    rounded="full"
                    className="h-11 w-11"
                  />
                }
              />
            ))}
            {loading &&
              !data &&
              [0, 1, 2].map((row) => (
                <li key={row} className="flex items-center gap-3 px-2.5 py-1.5" aria-hidden="true">
                  <Skeleton className="h-11 w-11 shrink-0" />
                  <Skeleton className="h-4 w-28 max-lg:hidden" />
                </li>
              ))}
          </ul>
        </>
      )}
      {creating && <NewPlaylistModal onClose={() => setCreating(false)} />}
    </aside>
  );
}
