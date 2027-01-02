import { useState, type FormEvent } from 'react';
import {
  BadgeCheck,
  Code2,
  CreditCard,
  Info,
  ScrollText,
  Settings,
  Trash2,
  TriangleAlert,
  Users,
  type LucideIcon,
} from 'lucide-react';

import { adminApi, type AdminConfig, type AdminLog, type AdminSubscription } from '../../api/adminApi';
import { Button, EmptyState, SectionTitle, SettingRow, Switch, TextField } from '../../components/ui/ui';
import { t } from '../../i18n';
import type { Role } from '../../types/auth';
import { formatDate } from '../../utils/format';
import {
  AdminPage,
  Identity,
  Loaded,
  ROLES,
  ROW,
  STATUSES,
  Table,
  TableHead,
  Tag,
  useAction,
  useResource,
} from './shared';

// ------------------------------------------------------------- abonnements

const PLANS: Record<AdminSubscription['plan'], string> = {
  daily: '1 jour',
  weekly: '7 jours',
  monthly: '30 jours',
};

function PassState({ row }: { row: AdminSubscription }) {
  if (row.status === 'pending') return <Tag tone="gold">{t('En attente')}</Tag>;
  if (row.status === 'failed') return <Tag tone="bad">{t('Échoué / révoqué')}</Tag>;
  const ended = row.expires_at && new Date(row.expires_at).getTime() < Date.now();
  return ended ? <Tag>{t('Terminé')}</Tag> : <Tag tone="good">{t('Actif')}</Tag>;
}

export function Subscriptions({ onConfig }: { onConfig: () => void }) {
  const rows = useResource(() => adminApi.subscriptions(), []);
  const config = useResource(() => adminApi.config(), []);
  const { busy, run } = useAction();

  const update = (id: string, action: 'activate' | 'revoke') =>
    run(
      id,
      action === 'activate'
        ? {
            title: t('Activer cet abonnement ?'),
            description: t("La période du pass démarre aujourd'hui, en plus de celle déjà en cours."),
            confirmLabel: t('Activer'),
          }
        : {
            title: t('Révoquer cet abonnement ?'),
            description: t("Le Premium de cet utilisateur s'arrête immédiatement."),
            confirmLabel: t('Révoquer'),
            danger: true,
          },
      () => adminApi.updateSubscription(id, action),
      action === 'activate' ? t('Abonnement activé.') : t('Abonnement révoqué.'),
      rows.refresh,
    );

  return (
    <AdminPage title={t('Abonnements')}>
      {config.data && !config.data.subscriptions_enabled && (
        <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-panel bg-panel px-5 py-4">
          <Info size={20} className="text-accent-text" />
          <div className="min-w-0 flex-1 basis-[200px]">
            <p className="font-bold">{t('Premium est désactivé')}</p>
            <p className="text-sm text-muted">
              {t('Tout le monde a accès à tout. Les anciens pass restent visibles ici.')}
            </p>
          </div>
          <button type="button" onClick={onConfig} className="font-bold text-accent-text hover:underline">
            {t('Configuration')}
          </button>
        </div>
      )}
      <Loaded state={rows}>
        {(items) =>
          items.length === 0 ? (
            <EmptyState icon={CreditCard} title={t("Aucun abonnement pour l'instant.")} />
          ) : (
            <>
              <TableHead
                head={[
                  [t('Personne'), 'flex-1'],
                  [t('Pass'), 'w-[150px]'],
                  [t('État'), 'w-[140px]'],
                  [t("Jusqu'au"), 'w-[140px]'],
                  ['', 'w-[104px]'],
                ]}
              />
              <ul>
                {items.map((row) => (
                  <li key={row.id} className={ROW}>
                    <Identity
                      name={row.user_name ?? row.user_email ?? row.user_id.slice(0, 8)}
                      detail={row.failure_message || row.user_email}
                    />
                    <span className="text-sm c-2xl:w-[150px]">
                      <span className="block font-bold">{t(PLANS[row.plan] ?? row.plan)}</span>
                      <span className="block truncate text-muted">
                        {row.amount} {row.currency} · {row.provider}
                      </span>
                    </span>
                    <span className="c-2xl:w-[140px]">
                      <PassState row={row} />
                    </span>
                    <span className="hidden w-[140px] text-sm text-muted c-2xl:block">
                      {formatDate(row.expires_at)}
                    </span>
                    <span className="flex justify-end c-2xl:w-[104px]">
                      <Button
                        size="sm"
                        kind={row.status === 'active' ? 'danger' : 'outline'}
                        disabled={busy === row.id}
                        onClick={() => void update(row.id, row.status === 'active' ? 'revoke' : 'activate')}
                      >
                        {row.status === 'active' ? t('Révoquer') : t('Activer')}
                      </Button>
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )
        }
      </Loaded>
    </AdminPage>
  );
}

// ----------------------------------------------------------- configuration

type Flag = 'subscriptions_enabled' | 'trial_enabled' | 'welcome_email_enabled' | 'reset_email_enabled';

/** Chaque interrupteur : ce qu'il fait, et ce qui change quand on y touche. */
const FLAGS: Array<{ key: Flag; label: string; on: string; off: string; turnOn: string; turnOff: string }> = [
  {
    key: 'subscriptions_enabled',
    label: 'Vente des pass Premium',
    on: 'Les utilisateurs peuvent acheter des passes Premium.',
    off: 'Les nouveaux achats sont refusés. Les passes déjà actives restent valides.',
    turnOn: 'Les utilisateurs pourront à nouveau acheter des passes.',
    turnOff: 'Les nouveaux achats seront refusés. Les abonnements actifs restent valides.',
  },
  {
    key: 'trial_enabled',
    label: 'Essai gratuit',
    on: 'Les utilisateurs éligibles peuvent réclamer leur mois offert (une fois par compte).',
    off: 'Les nouvelles réclamations d’essai sont refusées. Les essais déjà activés restent valides.',
    turnOn: 'Les utilisateurs éligibles pourront à nouveau réclamer leur mois offert.',
    turnOff: 'Les nouvelles réclamations d’essai seront refusées. Les essais déjà activés restent valides.',
  },
  {
    key: 'welcome_email_enabled',
    label: 'E-mail de bienvenue',
    on: 'Envoyé automatiquement à chaque inscription.',
    off: 'Envoyé automatiquement à chaque inscription.',
    turnOn: 'Un email de bienvenue partira à chaque nouvelle inscription.',
    turnOff: 'Les inscriptions ne recevront plus d’email de bienvenue.',
  },
  {
    key: 'reset_email_enabled',
    label: 'E-mail de mot de passe oublié',
    on: 'Envoyé quand un utilisateur demande un nouveau mot de passe.',
    off: 'Envoyé quand un utilisateur demande un nouveau mot de passe.',
    turnOn: 'Les demandes de lien de réinitialisation enverront un email.',
    turnOff: 'Les liens de réinitialisation ne seront plus envoyés.',
  },
];

function Sender({ config, onSaved }: { config: AdminConfig; onSaved: () => void }) {
  const [email, setEmail] = useState(config.email_from ?? '');
  const [error, setError] = useState<string | null>(null);
  const { busy, run } = useAction();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const value = email.trim().toLowerCase();
    if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setError(t('Adresse expéditrice invalide.'));
      return;
    }
    setError(null);
    void run(
      'email',
      null,
      () => adminApi.updateConfig({ email_from: value }),
      t('Adresse expéditrice enregistrée.'),
      onSaved,
    );
  };
  return (
    <form onSubmit={submit} noValidate className="mt-5">
      <TextField
        type="email"
        label={t('Adresse qui envoie les e-mails')}
        hint={t(
          'L’adresse expéditrice prime sur la configuration serveur (Resend). Elle doit appartenir au domaine vérifié Resend.',
        )}
        error={error}
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        placeholder="noreply@mixify.imasomo.com"
      />
      <Button type="submit" busy={busy !== null} className="mt-4">
        {t('Enregistrer')}
      </Button>
    </form>
  );
}

export function Configuration() {
  const config = useResource(() => adminApi.config(), []);
  const { busy, run } = useAction();

  return (
    <AdminPage title={t('Configuration')}>
      <Loaded state={config}>
        {(data) => (
          <div className="grid items-start gap-3.5 c-2xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <section className="rounded-panel bg-panel p-5">
              <SectionTitle className="mb-2">{t('Interrupteurs')}</SectionTitle>
              {FLAGS.map((flag) => {
                const label = t(flag.label);
                return (
                  <SettingRow key={flag.key} label={label} hint={t(data[flag.key] ? flag.on : flag.off)}>
                    <Switch
                      label={label}
                      checked={data[flag.key]}
                      disabled={busy !== null}
                      onChange={(next) =>
                        void run(
                          flag.key,
                          {
                            title: next ? t('Activer « {name} » ?', { name: label }) : t('Désactiver « {name} » ?', { name: label }),
                            description: t(next ? flag.turnOn : flag.turnOff),
                            confirmLabel: next ? t('Activer') : t('Désactiver'),
                            danger: !next,
                          },
                          () => adminApi.updateConfig({ [flag.key]: next }),
                          next ? t('« {name} » activé.', { name: label }) : t('« {name} » désactivé.', { name: label }),
                          config.refresh,
                        )
                      }
                    />
                  </SettingRow>
                );
              })}
              <Sender config={data} onSaved={config.refresh} />
            </section>
            <section className="rounded-panel bg-panel p-5">
              <SectionTitle className="mb-2">{t('Pass et opérateurs')}</SectionTitle>
              <ul>
                {data.plans.map((plan) => (
                  <li key={plan.id} className="flex items-center justify-between gap-4 border-b border-line py-3.5">
                    <span className="min-w-0">
                      <span className="block font-bold">{plan.label}</span>
                      <span className="block text-sm text-muted">{plan.note}</span>
                    </span>
                    <span className="shrink-0 text-right text-sm">
                      <span className="block font-bold">
                        {plan.price} {data.currency}
                      </span>
                      <span className="block text-muted">{t('{n} j', { n: plan.days })}</span>
                    </span>
                  </li>
                ))}
              </ul>
              {data.providers.length > 0 && (
                <p className="mt-4 text-sm text-subtle">{data.providers.map(({ label }) => label).join(', ')}</p>
              )}
              {!data.paymentsConfigured && (
                <p className="mt-4 flex items-center gap-3 font-bold">
                  <TriangleAlert size={19} className="text-accent-text" />
                  {t('Paiement pas encore branché')}
                </p>
              )}
              <p className="mt-4 text-sm text-muted">
                {t('Définis dans le code du backend : modifiable en redéploiement, pas depuis cette page.')}
              </p>
            </section>
          </div>
        )}
      </Loaded>
    </AdminPage>
  );
}

// ----------------------------------------------------------------- journal

const EVENTS: Record<string, { text: string; icon: LucideIcon; tone?: string }> = {
  verify_artist: { text: 'Badge accordé à {name}', icon: BadgeCheck, tone: 'text-accent-text' },
  unverify_artist: { text: 'Badge retiré à {name}', icon: BadgeCheck, tone: 'text-danger' },
  approve_verification: { text: 'Demande de badge acceptée', icon: BadgeCheck, tone: 'text-accent-text' },
  reject_verification: { text: 'Demande de badge refusée', icon: BadgeCheck, tone: 'text-danger' },
  approve_developer: { text: 'Accès développeur accordé', icon: Code2, tone: 'text-accent-text' },
  reject_developer: { text: 'Accès développeur refusé ou retiré', icon: Code2, tone: 'text-danger' },
  delete_artist: { text: 'Profil artiste supprimé', icon: Trash2, tone: 'text-danger' },
  delete_track: { text: 'Morceau supprimé', icon: Trash2, tone: 'text-danger' },
  delete_user: { text: 'Compte supprimé', icon: Trash2, tone: 'text-danger' },
  update_user: { text: 'Compte modifié', icon: Users },
  update_app_status: { text: 'État d’une application modifié', icon: Settings },
};

/** Ce qui a changé, lu dans les détails enregistrés par le serveur. */
function changeOf(log: AdminLog): string | null {
  if (!log.details) return null;
  try {
    const { role, status, name } = JSON.parse(log.details) as Record<string, string | undefined>;
    const parts = [
      role && t(ROLES[role as Role] ?? role),
      status && t(STATUSES[status] ?? status),
      name,
    ].filter(Boolean);
    return parts.length > 0 ? parts.join(' · ') : null;
  } catch {
    return log.details;
  }
}

export function Logs() {
  const [page, setPage] = useState(1);
  const logs = useResource(() => adminApi.logs({ page }), [page]);
  const artists = useResource(() => adminApi.artists({ limit: 200 }), []);
  return (
    <AdminPage title={t('Journal')}>
      <Table state={logs} onPage={setPage} head={[[t('Actions récentes des administrateurs.'), 'flex-1']]}>
        {(log) => {
          const event = EVENTS[log.action];
          const Icon = event?.icon ?? ScrollText;
          const id = log.target_id?.slice(0, 8) ?? '';
          const name = artists.data?.items.find((artist) => artist.id === log.target_id)?.name ?? id;
          const change = changeOf(log);
          return (
            <li key={log.id} className="flex min-h-[64px] items-center gap-4 border-b border-line py-2.5">
              <span className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full bg-elevated">
                <Icon size={19} className={event?.tone} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-bold">
                  {event ? t(event.text, { name }) : log.action.replaceAll('_', ' ')}
                  {change && <span className="font-medium text-subtle"> · {change}</span>}
                </p>
                <p className="truncate text-sm text-muted">
                  {t('par {admin}, réf. {id}', { admin: log.admin_user_id?.slice(0, 8) ?? '–', id })}
                </p>
              </div>
              <span className="shrink-0 text-sm text-muted">{formatDate(log.created_at)}</span>
            </li>
          );
        }}
      </Table>
    </AdminPage>
  );
}
