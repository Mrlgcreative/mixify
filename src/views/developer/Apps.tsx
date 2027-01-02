import { useState, type FormEvent } from 'react';
import { Blocks, ChevronRight, Plus, Server } from 'lucide-react';

import { developerApi, type AppInput, type DeveloperApp } from '../../api/developerApi';
import { Button, EmptyState, Modal, TextField } from '../../components/ui/ui';
import { t } from '../../i18n';
import { formatNumber, timeAgo } from '../../utils/format';
import { AdminPage, Loaded, ROW, TableHead, useResource } from '../admin/shared';
import { AppState, AppTile, CopyField, DayBars } from './parts';

export interface Secret {
  app: DeveloperApp;
  value: string;
  /** Nouveau secret d'une application existante. */
  renewed?: boolean;
}

export function Apps({ onOpen, onDocs }: { onOpen: (id: string) => void; onDocs: () => void }) {
  const apps = useResource(() => developerApi.apps(), []);
  const stats = useResource(() => developerApi.stats(), []);
  const [creating, setCreating] = useState(false);
  const [secret, setSecret] = useState<Secret | null>(null);
  const previews = stats.data?.previews;

  return (
    <AdminPage
      title={t('Applications')}
      tools={
        <Button icon={Plus} onClick={() => setCreating(true)}>
          {t('Nouvelle application')}
        </Button>
      }
    >
      <Loaded state={apps}>
        {(items) =>
          items.length === 0 ? (
            <EmptyState
              icon={Blocks}
              title={t('Ta première application')}
              action={
                <div className="flex flex-wrap justify-center gap-3">
                  <Button icon={Plus} onClick={() => setCreating(true)}>
                    {t('Nouvelle application')}
                  </Button>
                  <Button kind="soft" onClick={onDocs}>
                    {t('Lire la documentation')}
                  </Button>
                </div>
              }
            >
              {t('Crée-la pour recevoir l’identifiant qui ouvre les extraits de 30 secondes.')}
            </EmptyState>
          ) : (
            <>
              {stats.data && (
                <section className="mb-8 grid gap-3.5 c-2xl:grid-cols-[300px_minmax(0,1fr)]">
                  <div className="flex flex-col justify-between gap-4 rounded-panel bg-panel p-5">
                    <div>
                      <h2 className="text-muted">
                        {previews ? t('Extraits écoutés en 30 jours') : t('Connexions en 30 jours')}
                      </h2>
                      <p className="mt-1 text-[54px] font-black leading-none">
                        {formatNumber(previews ? previews.total : stats.data.connections)}
                      </p>
                    </div>
                    <p className="text-sm text-subtle">
                      {stats.data.people > 1
                        ? t('{n} personnes ont relié leur compte Mixify à tes applications.', {
                            n: formatNumber(stats.data.people),
                          })
                        : stats.data.people === 1
                          ? t('Une personne a relié son compte Mixify à tes applications.')
                          : t('Personne n’a encore relié son compte Mixify à tes applications.')}
                    </p>
                  </div>
                  <div className="rounded-panel bg-panel p-5">
                    <DayBars
                      days={previews ? previews.days : stats.data.days}
                      label={previews ? t('Extraits écoutés par jour') : t('Connexions par jour')}
                    />
                  </div>
                </section>
              )}
              <TableHead
                head={[
                  [t('Application'), 'flex-1'],
                  [t('Extraits, 30 jours'), 'w-[140px]'],
                  [t('Connexions, 30 jours'), 'w-[150px]'],
                  [t('Dernière connexion'), 'w-[140px]'],
                  [t('État'), 'w-[110px]'],
                  ['', 'w-5'],
                ]}
              />
              <ul>
                {items.map((app) => {
                  const use = stats.data?.byApp[app.id];
                  const heard = previews?.byApp[app.id]?.previews ?? 0;
                  return (
                    <li key={app.id}>
                      <button
                        type="button"
                        onClick={() => onOpen(app.id)}
                        className={`${ROW} w-full text-left transition hover:bg-panel`}
                      >
                        <AppTile name={app.name} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-bold">{app.name}</span>
                          <span className="block truncate text-sm text-muted">
                            <span className="c-2xl:hidden">{t('{n} extraits en 30 jours', { n: formatNumber(heard) })}</span>
                            <span className="hidden c-2xl:inline">{app.description ?? app.client_id}</span>
                          </span>
                        </span>
                        <span className="hidden w-[140px] font-bold c-2xl:block">{previews ? formatNumber(heard) : '–'}</span>
                        <span className="hidden w-[150px] font-bold c-2xl:block">{formatNumber(use?.connections ?? 0)}</span>
                        <span className="hidden w-[140px] text-sm text-muted c-2xl:block">
                          {use?.last_at ? timeAgo(use.last_at) : t('jamais')}
                        </span>
                        <span className="c-2xl:w-[110px]">
                          <AppState status={app.status} />
                        </span>
                        <ChevronRight size={20} className="hidden text-muted c-2xl:block" aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )
        }
      </Loaded>
      {creating && (
        <CreateApp
          onClose={() => setCreating(false)}
          onCreated={(created) => {
            setCreating(false);
            setSecret(created);
            apps.refresh();
            stats.refresh();
          }}
        />
      )}
      {secret && <SecretDialog secret={secret} onClose={() => setSecret(null)} />}
    </AdminPage>
  );
}

/** Adresse de retour acceptée par le serveur ; vide : pas de connexion Mixify. */
export function returnAddressError(value: string): string | null {
  if (!value.trim()) return null;
  try {
    const url = new URL(value.trim());
    const local = url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname);
    if (url.protocol === 'https:' || local) return null;
  } catch {
    /* adresse incomplète : même message */
  }
  return t('L’adresse doit commencer par https:// (ou http://localhost pour tes essais).');
}

/** Nom, description et adresse de retour : mêmes champs à la création et après. */
export function AppFields({
  value,
  onChange,
  errors,
}: {
  value: AppInput;
  onChange: (value: AppInput) => void;
  errors: { name?: string | null; redirect_uri?: string | null };
}) {
  return (
    <div className="space-y-4">
      <TextField
        label={t('Nom')}
        value={value.name}
        maxLength={80}
        data-autofocus
        error={errors.name}
        onChange={(event) => onChange({ ...value, name: event.target.value })}
      />
      <TextField
        label={t('Description')}
        hint={t('Les personnes la lisent avant de relier leur compte.')}
        value={value.description}
        maxLength={300}
        onChange={(event) => onChange({ ...value, description: event.target.value })}
      />
      <TextField
        label={t('Adresse de retour (redirect_uri), facultative')}
        hint={t('Seulement pour « Se connecter avec Mixify ». Les extraits marchent sans.')}
        type="url"
        value={value.redirect_uri}
        placeholder="https://exemple.com/mixify/retour"
        error={errors.redirect_uri}
        onChange={(event) => onChange({ ...value, redirect_uri: event.target.value })}
        className="font-mono"
      />
    </div>
  );
}

export const fieldErrors = (input: AppInput) => ({
  name: input.name.trim() ? null : t('Donne un nom à ton application.'),
  redirect_uri: returnAddressError(input.redirect_uri),
});

function CreateApp({ onClose, onCreated }: { onClose: () => void; onCreated: (secret: Secret) => void }) {
  const [value, setValue] = useState<AppInput>({ name: '', description: '', redirect_uri: '' });
  const [errors, setErrors] = useState<ReturnType<typeof fieldErrors> | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const found = fieldErrors(value);
    setErrors(found);
    if (found.name || found.redirect_uri) return;
    setBusy(true);
    setFailure(null);
    try {
      const { app, client_secret } = await developerApi.createApp(value);
      onCreated({ app, value: client_secret });
    } catch (error) {
      setFailure(error instanceof Error ? error.message : t('Action impossible'));
      setBusy(false);
    }
  };

  return (
    <Modal title={t('Nouvelle application')} onClose={onClose} width={560}>
      <form onSubmit={(event) => void submit(event)} noValidate>
        <AppFields value={value} errors={errors ?? {}} onChange={(next) => {
          setValue(next);
          setErrors(null);
        }} />
        {failure && (
          <p role="alert" className="mt-4 text-sm font-medium text-danger">
            {failure}
          </p>
        )}
        <div className="mt-6 flex justify-end">
          <Button type="submit" busy={busy}>
            {t('Créer l’application')}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

/** Seul moment où le secret est lisible : on ne ferme pas par un clic à côté. */
export function SecretDialog({ secret, onClose }: { secret: Secret; onClose: () => void }) {
  return (
    <Modal
      title={secret.renewed ? t('Nouveau secret') : t('{name} est prête', { name: secret.app.name })}
      onClose={onClose}
      locked
      width={600}
    >
      <div className="space-y-5">
        {!secret.renewed && (
          <CopyField
            label={t('Identifiant (client_id)')}
            value={secret.app.client_id}
            hint={t('Il suffit pour les extraits. Tu le retrouveras toujours ici.')}
          />
        )}
        <CopyField
          strong
          label={t('Secret (client_secret)')}
          value={secret.value}
          hint={t('Copie-le maintenant : il ne sera plus jamais affiché, même pour nous.')}
        />
        <p className="flex items-start gap-3 text-sm text-subtle">
          <Server size={18} className="mt-0.5 shrink-0 text-muted" aria-hidden="true" />
          {t('Il ne sert qu’à « Se connecter avec Mixify ». Garde-le sur ton serveur, jamais dans une page web ou une application installée.')}
        </p>
      </div>
      <div className="mt-6 flex justify-end">
        <Button onClick={onClose}>{t('J’ai copié le secret')}</Button>
      </div>
    </Modal>
  );
}
