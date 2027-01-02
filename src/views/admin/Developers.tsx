import { useState } from 'react';
import { Code2 } from 'lucide-react';

import { adminApi, type DeveloperRequest } from '../../api/adminApi';
import { useToast } from '../../components/common/Toast';
import { Button, Chips, EmptyState } from '../../components/ui/ui';
import type { AsyncState } from '../../hooks/useMusicApi';
import { t } from '../../i18n';
import { formatDate } from '../../utils/format';
import { AdminPage, Loaded, useAction } from './shared';

type Status = DeveloperRequest['status'];

const FILTERS: Array<{ value: Status; label: string }> = [
  { value: 'pending', label: 'En attente' },
  { value: 'approved', label: 'Acceptés' },
  { value: 'rejected', label: 'Refusés' },
];

/** Demandes d'accès à l'espace développeur : accepter, refuser, retirer. */
export function Developers({
  requests,
}: {
  requests: AsyncState<DeveloperRequest[]> & { refresh: () => void };
}) {
  const [status, setStatus] = useState<Status>('pending');
  const { busy, run } = useAction();
  const toast = useToast();

  const review = (request: DeveloperRequest, next: 'approved' | 'rejected') => {
    const name = request.name || request.email;
    const removing = request.status === 'approved';
    return run(
      request.user_id,
      next === 'approved'
        ? {
            title: t('Ouvrir l’espace développeur à {name} ?', { name }),
            description: t('Cette personne pourra créer des applications. On la prévient par e-mail.'),
            confirmLabel: t('Accepter'),
          }
        : {
            title: removing
              ? t('Retirer l’accès de {name} ?', { name })
              : t('Refuser la demande de {name} ?', { name }),
            description: removing
              ? t('Son espace se ferme tout de suite. Ses applications continuent de marcher.')
              : t('Elle pourra envoyer une nouvelle demande.'),
            confirmLabel: removing ? t('Retirer l’accès') : t('Refuser'),
            danger: true,
          },
      async () => {
        const { email_sent } = await adminApi.reviewDeveloper(request.user_id, next);
        if (email_sent === false) {
          toast.error(t('L’e-mail n’est pas parti. Préviens {email} toi-même.', { email: request.email }));
        }
      },
      next === 'approved' ? t('Accès ouvert.') : removing ? t('Accès retiré.') : t('Demande refusée.'),
      requests.refresh,
    );
  };

  return (
    <AdminPage
      title={t('Développeurs')}
      tools={<Chips label={t('Développeurs')} options={FILTERS} value={status} onChange={setStatus} />}
    >
      <Loaded state={requests}>
        {(all) => {
          const items = all.filter((request) => request.status === status);
          if (items.length === 0) {
            return <EmptyState icon={Code2} title={t('Aucune demande dans cette catégorie.')} />;
          }
          return (
            <ul className="border-t border-line">
              {items.map((request) => (
                <li
                  key={request.user_id}
                  className="flex flex-col gap-x-7 gap-y-4 border-b border-line py-6 c-2xl:flex-row c-2xl:items-start"
                >
                  <div className="min-w-0 c-2xl:w-[220px] c-2xl:shrink-0">
                    <p className="break-words text-[17px] font-bold">{request.name || t('Sans nom')}</p>
                    <p className="break-all text-sm text-muted">{request.email}</p>
                  </div>
                  <div className="min-w-0 flex-1">
                    {request.app_name && <p className="break-words text-[17px] font-bold">{request.app_name}</p>}
                    {request.purpose && (
                      <p className="mt-0.5 max-w-[520px] whitespace-pre-line break-words text-subtle">{request.purpose}</p>
                    )}
                    <p className="mt-1.5 text-sm text-muted">
                      {request.requested_at
                        ? t('Demandé le {date}', { date: formatDate(request.requested_at) })
                        : t('Accès donné par le rôle')}
                    </p>
                  </div>
                  <div className="flex gap-2.5">
                    {request.status !== 'rejected' && (
                      <Button
                        kind={request.status === 'approved' ? 'danger' : 'soft'}
                        disabled={busy === request.user_id}
                        onClick={() => void review(request, 'rejected')}
                      >
                        {request.status === 'approved' ? t('Retirer l’accès') : t('Refuser')}
                      </Button>
                    )}
                    {request.status !== 'approved' && (
                      <Button disabled={busy === request.user_id} onClick={() => void review(request, 'approved')}>
                        {t('Accepter')}
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          );
        }}
      </Loaded>
    </AdminPage>
  );
}
