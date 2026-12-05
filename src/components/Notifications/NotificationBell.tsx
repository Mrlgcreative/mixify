import { useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck, Loader2 } from 'lucide-react';

import {
  markAllNotificationsRead,
  markNotificationRead,
  notificationsRequest,
  type AppNotification,
} from '../../api/musicApi';
import { useAuthStore } from '../../store/authStore';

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
      setError(cause instanceof Error ? cause.message : 'Notifications indisponibles');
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
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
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
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => {
          setOpen((value) => !value);
          if (!open) void load();
        }}
        aria-expanded={open}
        aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} non lues` : 'Notifications'}
        className="relative rounded-full p-2 text-muted transition hover:bg-elevated hover:text-white"
      >
        <Bell size={18} />
        {unreadCount > 0 ? (
          <span className="absolute right-0 top-0 min-w-4 rounded-full bg-primary px-1 text-[10px] font-bold leading-4 text-primary-contrast">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 top-12 z-40 w-[min(100vw-2rem,380px)] overflow-hidden rounded-panel border border-line bg-panel shadow-card">
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
            <p className="text-sm font-bold text-white">Notifications</p>
            {unreadCount > 0 ? (
              <button
                type="button"
                onClick={() => void markAll()}
                className="flex items-center gap-1 text-xs font-medium text-subtle hover:text-white"
              >
                <CheckCheck size={14} />
                Tout marquer lu
              </button>
            ) : null}
          </div>

          <div className="max-h-96 overflow-y-auto">
            {loading && items.length === 0 ? (
              <p className="flex items-center justify-center gap-2 p-6 text-sm text-muted">
                <Loader2 size={16} className="animate-spin" />
                Chargement…
              </p>
            ) : error ? (
              <p className="p-4 text-sm text-muted">{error}</p>
            ) : items.length === 0 ? (
              <p className="p-4 text-sm text-muted">Aucune notification pour l’instant.</p>
            ) : (
              <ul className="divide-y divide-line">
                {items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => void markOne(item)}
                      className={`w-full px-4 py-3 text-left transition hover:bg-elevated ${
                        item.read ? '' : 'bg-white/[0.03]'
                      }`}
                    >
                      <span className="flex items-baseline gap-2">
                        {item.read ? (
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-line" aria-hidden="true" />
                        ) : (
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                        )}
                        <span className="min-w-0 flex-1 text-sm font-semibold text-white">{item.title}</span>
                      </span>
                      {item.body ? (
                        <span className="mt-1 block pl-3.5 text-xs leading-5 text-subtle">{item.body}</span>
                      ) : null}
                      {item.createdAt ? (
                        <time className="mt-1.5 block pl-3.5 text-[10px] text-muted">
                          {new Date(item.createdAt).toLocaleString('fr-FR', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </time>
                      ) : null}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
