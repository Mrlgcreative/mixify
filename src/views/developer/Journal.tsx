import { useState } from 'react';
import { LogIn, Pencil, Plus, RefreshCw, ScrollText, ShieldAlert, Trash2, type LucideIcon } from 'lucide-react';

import { developerApi } from '../../api/developerApi';
import { t } from '../../i18n';
import { timeAgo } from '../../utils/format';
import { AdminPage, Table, useResource } from '../admin/shared';

const EVENTS: Record<string, { text: string; icon: LucideIcon; tone?: string }> = {
  token_issued: { text: 'Une personne s’est connectée à {name}', icon: LogIn },
  create_app: { text: 'Application créée : {name}', icon: Plus, tone: 'text-success' },
  update_app: { text: 'Application modifiée : {name}', icon: Pencil },
  delete_app: { text: 'Application supprimée : {name}', icon: Trash2, tone: 'text-danger' },
  regenerate_secret: { text: 'Secret changé pour {name}', icon: RefreshCw },
};

const STATES: Record<string, string> = {
  active: 'Mixify a réactivé {name}',
  suspended: 'Mixify a suspendu {name}',
  revoked: 'Mixify a révoqué {name}',
};

export function Journal() {
  const [page, setPage] = useState(1);
  const logs = useResource(() => developerApi.logs(page), [page]);
  return (
    <AdminPage title={t('Journal')}>
      <Table state={logs} onPage={setPage} head={[[t('Ce qui s’est passé sur tes applications'), 'flex-1']]}>
        {(log) => {
          const event = EVENTS[log.action];
          const state = STATES[log.status ?? ''];
          const Icon = event?.icon ?? (state ? ShieldAlert : ScrollText);
          return (
            <li key={log.id} className="flex min-h-[64px] items-center gap-4 border-b border-line py-2.5">
              <span className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full bg-elevated">
                <Icon size={19} className={event?.tone ?? (state ? 'text-accent-text' : '')} aria-hidden="true" />
              </span>
              <p className="min-w-0 flex-1 font-bold">
                {t(event?.text ?? state ?? log.action, { name: log.name ?? t('une application') })}
              </p>
              <span className="shrink-0 text-sm text-muted">{timeAgo(log.timestamp)}</span>
            </li>
          );
        }}
      </Table>
    </AdminPage>
  );
}
