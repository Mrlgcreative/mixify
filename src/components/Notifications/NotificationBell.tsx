import { useEffect, useRef, useState } from 'react';
import { Bell, Loader2 } from 'lucide-react';

import {
  markAllNotificationsRead,
  markNotificationRead,
  notificationsRequest,
  type AppNotification,
} from '../../api/musicApi';
import { useAuthStore } from '../../store/authStore';
import { t } from '../../i18n';
import { timeAgo } from '../../utils/format';

/** Cloche desktop/mobile : affiche les 20 notifications in-app les plus récentes. */
export function NotificationBell() {
  const user = useAuthStore((s) => s.user);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const page = await notificationsRequest(1);
      setItems(page.notifications);
      setUnreadCount(page.unreadCount);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('Notifications indisponibles'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    void load();
  }, [user]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!user) return null;

  const markOne = async (item: AppNotification) => {
    if (item.read) return;
    setItems((current) =>
      current.map((entry) => (entry.id === item.id ? { ...entry, read: true } : entry)),
    );
    setUnreadCount((count) => Math.max(0, count - 1));
    await markNotificationRead(item.id).catch(() => void load());
  };

  const markAll = async () => {
    setItems((current) => current.map((entry) => ({ ...entry, read: true })));
    setUnreadCount(0);
    await markAllNotificationsRead().catch(() => void load());
  };

  return (
    <div ref={rootRef} className="shrink-0 md:relative">
      <button
        type="button"
        onClick={() => {
          setOpen((value) => !value);
          if (!open) void load();
        }}
        aria-expanded={open}
        aria-label={
          unreadCount > 0
            ? t('Notifications, {n} non lues', { n: unreadCount })
            : t('Notifications')
        }
        title={t('Notifications')}
        className="relative flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-elevated"
      >
        <Bell size={20} />
        {unreadCount > 0 && (
          <span className="absolute right-0.5 top-0.5 min-w-[17px] rounded-full bg-primary px-1 text-center text-[11px] font-bold leading-[17px] text-primary-contrast">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <section
          aria-label={t('Notifications')}
          className="absolute inset-x-3 top-[calc(env(safe-area-inset-top)+60px)] z-[60] rounded-[14px] bg-elevated p-2 text-text shadow-[0_16px_40px_rgba(0,0,0,0.45)] ring-1 ring-line md:inset-x-auto md:right-0 md:top-12 md:w-[390px]"
        >
          <header className="flex items-center justify-between px-2.5 pb-1 pt-2">
            <h2 className="text-xl font-black">{t('Notifications')}</h2>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void markAll()}
                className="rounded text-[13px] font-bold text-accent-text hover:underline"
              >
                {t('Tout marquer lu')}
              </button>
            )}
          </header>
          <div className="scrollbar-thin max-h-[min(440px,60vh)] overflow-y-auto">
            {loading && items.length === 0 ? (
              <p className="flex justify-center p-8 text-muted">
                <Loader2 size={18} className="animate-spin" aria-label={t('Chargement…')} />
              </p>
            ) : error || items.length === 0 ? (
              <p className="px-2.5 pb-5 pt-3 text-[15px] text-muted">
                {error ?? t('Aucune notification pour l’instant.')}
              </p>
            ) : (
              <ul>
                {items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => void markOne(item)}
                      className="flex w-full items-center gap-3 rounded-card px-2.5 py-2.5 text-left transition hover:bg-line"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block font-bold leading-snug">{item.title}</span>
                        {item.body && (
                          <span className="mt-0.5 block text-sm leading-snug text-subtle">{item.body}</span>
                        )}
                        {item.createdAt && (
                          <time className="mt-1 block text-[13px] text-muted">{timeAgo(item.createdAt)}</time>
                        )}
                      </span>
                      {!item.read && (
                        <span className="h-[9px] w-[9px] shrink-0 rounded-full bg-primary" title={t('Non lue')} />
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
