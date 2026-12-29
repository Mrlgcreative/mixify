import { BadgeCheck } from 'lucide-react';

import { adminApi } from '../../api/adminApi';
import { Bars, Meter, StatTile, TILES } from '../../components/ui/charts';
import { SectionTitle } from '../../components/ui/ui';
import { intlLocale, t } from '../../i18n';
import type { Role } from '../../types/auth';
import { formatNumber } from '../../utils/format';
import { AdminPage, Loaded, ROLES, useResource } from './shared';

export function Overview({ pending, onRequests }: { pending: number; onRequests: () => void }) {
  const overview = useResource(() => adminApi.overview(), []);
  return (
    <AdminPage title={t("Vue d'ensemble")}>
      <Loaded state={overview}>
        {({ users, artists, tracks, content }) => {
          const days = Array.from({ length: 7 }, (_, index) => {
            const day = new Date(Date.now() - (6 - index) * 86_400_000).toISOString().slice(0, 10);
            const value = users.signupsByDay[day] ?? 0;
            return {
              label: new Date(`${day}T12:00:00`).toLocaleDateString(intlLocale(), { weekday: 'short' }),
              value,
              title: value > 1 ? t('{n} inscriptions', { n: value }) : t('{n} inscription', { n: value }),
            };
          });
          const signups = days.reduce((total, day) => total + day.value, 0);
          const week =
            signups > 1
              ? t('{n} inscriptions cette semaine', { n: signups })
              : t('{n} inscription cette semaine', { n: signups });
          return (
            <>
              <div className={TILES}>
                <StatTile
                  gold
                  label={t('Utilisateurs')}
                  value={users.total}
                  detail={t('{n} actifs', { n: formatNumber(users.byStatus.active ?? 0) })}
                />
                <StatTile
                  label={t('Artistes')}
                  value={artists.total}
                  detail={t('{n} certifiés', { n: formatNumber(artists.verified) })}
                />
                <StatTile
                  label={t('Morceaux')}
                  value={tracks.total}
                  detail={t('{n} avec audio', { n: formatNumber(tracks.withAudio) })}
                />
                <StatTile
                  label={t('Playlists')}
                  value={content.playlists}
                  detail={t('{n} favoris', { n: formatNumber(content.favorites) })}
                />
              </div>
              <div className="mt-3.5 grid gap-3.5 c-2xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
                <section className="rounded-panel bg-panel p-5">
                  <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
                    <SectionTitle>{t('Nouveaux inscrits')}</SectionTitle>
                    <span className="text-sm text-muted">{week}</span>
                  </div>
                  <Bars data={days} label={week} height={280} />
                </section>
                <section className="rounded-panel bg-panel p-5">
                  <SectionTitle>{t('Qui utilise Mixify')}</SectionTitle>
                  <div className="mt-5 space-y-5">
                    {(Object.keys(ROLES) as Role[]).map((role, index) => (
                      <Meter
                        key={role}
                        gold={index === 0}
                        label={t(ROLES[role])}
                        value={formatNumber(users.byRole[role] ?? 0)}
                        ratio={(users.byRole[role] ?? 0) / Math.max(1, users.total)}
                      />
                    ))}
                  </div>
                  {pending > 0 && (
                    <button
                      type="button"
                      onClick={onRequests}
                      className="mt-6 flex w-full items-center gap-3 rounded-card bg-primary/15 px-4 py-3.5 text-left font-bold transition hover:bg-primary/25"
                    >
                      <BadgeCheck size={20} className="text-accent-text" />
                      <span className="flex-1">
                        {pending > 1
                          ? t('{n} demandes de badge', { n: pending })
                          : t('{n} demande de badge', { n: pending })}
                      </span>
                      <span className="text-accent-text">{t('Voir')}</span>
                    </button>
                  )}
                </section>
              </div>
            </>
          );
        }}
      </Loaded>
    </AdminPage>
  );
}
