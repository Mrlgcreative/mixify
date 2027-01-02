import { CircleCheck, CopyCheck, Database, HardDrive, Mail, RefreshCw, TriangleAlert, type LucideIcon } from 'lucide-react';

import { developerApi, type ServiceStatus } from '../../api/developerApi';
import { Button } from '../../components/ui/ui';
import { intlLocale, t } from '../../i18n';
import { AdminPage, Loaded, Tag, useResource } from '../admin/shared';

const SERVICES: Record<ServiceStatus['id'], { name: string; detail: string; down: string; icon: LucideIcon }> = {
  database: {
    name: 'Base de données',
    detail: 'Comptes, chansons, playlists',
    down: 'La base de données ne répond pas. La lecture passe par la copie de secours, rien ne peut être enregistré.',
    icon: Database,
  },
  backup: {
    name: 'Copie de secours',
    detail: 'Prend le relais si la base tombe',
    down: 'La copie de secours ne répond pas. Tout marche, mais rien ne prendrait le relais en cas de panne.',
    icon: CopyCheck,
  },
  storage: {
    name: 'Fichiers audio',
    detail: 'Les chansons et leurs extraits',
    down: 'Les fichiers audio ne répondent pas. Ni les chansons ni les extraits ne peuvent être écoutés.',
    icon: HardDrive,
  },
  email: {
    name: 'Envoi des e-mails',
    detail: 'Confirmation et mot de passe oublié',
    down: 'L’envoi des e-mails ne répond pas. Les nouveaux comptes ne reçoivent pas leur lien de confirmation.',
    icon: Mail,
  },
};

export function Status() {
  const status = useResource(() => developerApi.status(), []);
  return (
    <AdminPage
      title={t('État des services')}
      tools={
        <Button kind="soft" icon={RefreshCw} busy={status.loading} onClick={status.refresh}>
          {t('Vérifier')}
        </Button>
      }
    >
      <Loaded state={status}>
        {({ services, checked_at }) => {
          const down = services.filter((service) => service.state === 'down');
          const Icon = down.length > 0 ? TriangleAlert : CircleCheck;
          return (
            <div className={status.loading ? 'opacity-60' : ''}>
              <section className="mb-5 flex items-start gap-4 rounded-panel bg-panel p-5 md:p-6">
                <Icon size={28} className={`mt-0.5 shrink-0 ${down.length > 0 ? 'text-danger' : 'text-success'}`} aria-hidden="true" />
                <div>
                  <h2 className="text-xl font-black leading-tight">
                    {down.length === 0
                      ? t('Tout marche')
                      : down.length === 1
                        ? t('Un service est en panne')
                        : t('{n} services sont en panne', { n: down.length })}
                  </h2>
                  {down.map((service) => (
                    <p key={service.id} className="mt-1 text-subtle">
                      {t(SERVICES[service.id].down)}
                    </p>
                  ))}
                  <p className="mt-1 text-sm text-muted">
                    {t('Vérifié à {time}', {
                      time: new Date(checked_at).toLocaleTimeString(intlLocale(), { hour: '2-digit', minute: '2-digit' }),
                    })}
                  </p>
                </div>
              </section>
              <ul>
                {services.map((service) => {
                  const { name, detail, icon: ServiceIcon } = SERVICES[service.id];
                  return (
                    <li key={service.id} className="flex min-h-[78px] items-center gap-4 border-b border-line py-3">
                      <ServiceIcon size={22} className={service.state === 'down' ? 'text-danger' : 'text-subtle'} aria-hidden="true" />
                      <div className="min-w-0 flex-1">
                        <p className="font-bold">{t(name)}</p>
                        <p className="text-sm text-muted">{t(detail)}</p>
                      </div>
                      {service.ms !== null && (
                        <span className="hidden text-sm text-muted c-md:block">
                          {t('{n} s', {
                            n: (service.ms / 1000).toLocaleString(intlLocale(), { maximumFractionDigits: 1, minimumFractionDigits: 1 }),
                          })}
                        </span>
                      )}
                      <span className="w-[104px] text-right">
                        {service.state === 'up' ? (
                          <Tag tone="good">{t('En marche')}</Tag>
                        ) : service.state === 'down' ? (
                          <Tag tone="bad">{t('En panne')}</Tag>
                        ) : (
                          <Tag>{t('Pas réglé')}</Tag>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        }}
      </Loaded>
    </AdminPage>
  );
}
