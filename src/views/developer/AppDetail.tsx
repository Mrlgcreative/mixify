import { useState, type FormEvent } from 'react';
import { ArrowLeft, RefreshCw, SearchX, Trash2 } from 'lucide-react';

import { developerApi, type AppInput, type DeveloperApp } from '../../api/developerApi';
import { Button, EmptyState, IconButton } from '../../components/ui/ui';
import { t } from '../../i18n';
import { formatDate, formatNumber } from '../../utils/format';
import { Loaded, useAction, useResource } from '../admin/shared';
import { AppFields, fieldErrors, SecretDialog, type Secret } from './Apps';
import { AppState, AppTile, CopyField } from './parts';

export function AppDetail({ id, onBack }: { id: string; onBack: () => void }) {
  const apps = useResource(() => developerApi.apps(), []);
  return (
    <Loaded state={apps}>
      {(items) => {
        const app = items.find((item) => item.id === id);
        return app ? (
          <Detail key={app.id} app={app} onBack={onBack} onSaved={apps.refresh} />
        ) : (
          <EmptyState
            icon={SearchX}
            title={t('Cette application n’existe plus')}
            action={<Button onClick={onBack}>{t('Voir mes applications')}</Button>}
          />
        );
      }}
    </Loaded>
  );
}

function Detail({ app, onBack, onSaved }: { app: DeveloperApp; onBack: () => void; onSaved: () => void }) {
  const stats = useResource(() => developerApi.stats(), []);
  const { busy, run } = useAction();
  const [secret, setSecret] = useState<Secret | null>(null);
  const [errors, setErrors] = useState<ReturnType<typeof fieldErrors> | null>(null);
  const [value, setValue] = useState<AppInput>({
    name: app.name,
    description: app.description ?? '',
    redirect_uri: app.redirect_uri ?? '',
  });

  const save = (event: FormEvent) => {
    event.preventDefault();
    const found = fieldErrors(value);
    setErrors(found);
    if (found.name || found.redirect_uri) return;
    void run('save', null, () => developerApi.updateApp(app.id, value), t('Application enregistrée.'), onSaved);
  };

  const use = stats.data?.previews?.byApp[app.id];
  const figures: Array<[string, number | undefined]> = [
    [t('Extraits écoutés'), stats.data?.previews ? (use?.previews ?? 0) : undefined],
    [t('Autres appels'), stats.data?.previews ? (use?.requests ?? 0) : undefined],
    [t('Connexions'), stats.data ? (stats.data.byApp[app.id]?.connections ?? 0) : undefined],
  ];

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <IconButton icon={ArrowLeft} size={22} label={t('Retour')} onClick={onBack} className="-ml-2" />
        <AppTile name={app.name} size={58} />
        <div className="min-w-0 flex-1 basis-[180px]">
          <h1 className="truncate text-[30px] font-black leading-tight md:text-[36px]">{app.name}</h1>
          <p className="text-muted">{t('Créée le {date}', { date: formatDate(app.created_at) })}</p>
        </div>
        <AppState status={app.status} />
      </div>

      {app.status !== 'active' && (
        <p className="mb-3.5 rounded-panel bg-primary/15 px-5 py-4 font-medium">
          {t('Mixify a bloqué cette application : elle ne reçoit plus ni extraits ni données. Écris-nous pour en parler.')}
        </p>
      )}

      <div className="grid items-start gap-3.5 c-2xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <form onSubmit={save} noValidate className="rounded-panel bg-panel p-5">
          <h2 className="mb-4 text-lg font-bold">{t('Réglages')}</h2>
          <AppFields
            value={value}
            errors={errors ?? {}}
            onChange={(next) => {
              setValue(next);
              setErrors(null);
            }}
          />
          <Button type="submit" busy={busy === 'save'} className="mt-5">
            {t('Enregistrer')}
          </Button>
        </form>

        <div className="grid gap-3.5">
          <section className="rounded-panel bg-panel p-5">
            <h2 className="text-lg font-bold">{t('Les 30 derniers jours')}</h2>
            <dl className="mt-2">
              {figures.map(([label, count]) => (
                <div key={label} className="flex items-baseline justify-between gap-4 border-b border-line py-2.5 last:border-0 last:pb-0">
                  <dt className="text-subtle">{label}</dt>
                  <dd className="text-xl font-black">{count === undefined ? '–' : formatNumber(count)}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="rounded-panel bg-panel p-5">
            <h2 className="mb-4 text-lg font-bold">{t('Clés')}</h2>
            <CopyField label={t('Identifiant (client_id)')} value={app.client_id} />
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3">
              <div className="min-w-0 flex-1 basis-[180px]">
                <p className="text-sm font-bold">{t('Secret')}</p>
                <p className="text-sm text-muted">{t('Perdu ou vu par quelqu’un ? L’ancien cessera de marcher.')}</p>
              </div>
              <Button
                kind="soft"
                size="sm"
                icon={RefreshCw}
                busy={busy === 'secret'}
                onClick={() =>
                  void run(
                    'secret',
                    {
                      title: t('Changer le secret ?'),
                      description: t('L’ancien cesse de marcher tout de suite. Les extraits continuent, ils n’en ont pas besoin.'),
                      confirmLabel: t('Changer'),
                      danger: true,
                    },
                    async () => setSecret({ app, value: await developerApi.regenerate(app.id), renewed: true }),
                    t('Secret changé.'),
                    () => undefined,
                  )
                }
              >
                {t('Changer')}
              </Button>
            </div>
          </section>

          <section className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-panel bg-panel p-5">
            <div className="min-w-0 flex-1 basis-[180px]">
              <h2 className="font-bold">{t('Supprimer l’application')}</h2>
              <p className="text-sm text-muted">{t('Ses extraits et ses connexions s’arrêtent.')}</p>
            </div>
            <Button
              kind="danger"
              size="sm"
              icon={Trash2}
              busy={busy === 'delete'}
              onClick={() =>
                void run(
                  'delete',
                  {
                    title: t('Supprimer « {name} » ?', { name: app.name }),
                    description: t('Son identifiant ne marchera plus jamais. Partout où elle est installée, les extraits s’arrêtent.'),
                    confirmLabel: t('Supprimer'),
                    danger: true,
                  },
                  () => developerApi.deleteApp(app.id),
                  t('Application supprimée.'),
                  onBack,
                )
              }
            >
              {t('Supprimer')}
            </Button>
          </section>
        </div>
      </div>
      {secret && <SecretDialog secret={secret} onClose={() => setSecret(null)} />}
    </>
  );
}
