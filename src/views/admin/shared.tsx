import { useEffect, useState, type ReactNode } from 'react';
import { Loader2, SearchX, Trash2 } from 'lucide-react';

import type { Page } from '../../api/adminApi';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { Cover } from '../../components/common/Cover';
import { ErrorState } from '../../components/common/ErrorState';
import { useToast } from '../../components/common/Toast';
import { Button, EmptyState, IconButton, SearchField } from '../../components/ui/ui';
import { useAsync, type AsyncState } from '../../hooks/useMusicApi';
import { t } from '../../i18n';
import type { Role } from '../../types/auth';

export const ROLES: Record<Role, string> = {
  utilisateur: 'Utilisateur',
  artiste: 'Artiste',
  developper: 'Développeur',
  admin: 'Admin',
};

export const STATUSES: Record<string, string> = {
  active: 'Actif',
  suspended: 'Suspendu',
  banned: 'Banni',
};

/** Ressource d'administration, rechargée après une action. */
export function useResource<T>(load: () => Promise<T>, deps: unknown[]) {
  const [revision, setRevision] = useState(0);
  const state = useAsync(load, [...deps, revision]);
  return { ...state, refresh: () => setRevision((value) => value + 1) };
}

type Question = Parameters<ReturnType<typeof useConfirm>>[0];

/** Demande confirmation, lance l'action, prévient du résultat. `busy` : la ligne en cours. */
export function useAction() {
  const ask = useConfirm();
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const run = async (
    id: string,
    question: Question | null,
    action: () => Promise<unknown>,
    success: string,
    after: () => void,
  ) => {
    if (question && !(await ask(question))) return;
    setBusy(id);
    try {
      await action();
      after();
      toast.success(success);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('Action impossible'));
    } finally {
      setBusy(null);
    }
  };
  return { busy, run };
}

/** Titre de la page, filtres à droite (dessous sur téléphone). */
export function AdminPage({
  title,
  tools,
  children,
}: {
  title: string;
  tools?: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[32px] font-black leading-tight md:text-[36px]">{title}</h1>
        {tools && <div className="flex w-full flex-wrap gap-3 c-2xl:w-auto">{tools}</div>}
      </div>
      {children}
    </>
  );
}

/** Recherche envoyée au serveur après une courte pause de frappe. */
export function AdminSearch({
  placeholder,
  onSearch,
}: {
  placeholder: string;
  onSearch: (value: string) => void;
}) {
  const [draft, setDraft] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => onSearch(draft.trim()), 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- seule la frappe relance la recherche
  }, [draft]);
  return (
    <SearchField
      value={draft}
      onChange={setDraft}
      placeholder={placeholder}
      className="w-full c-lg:w-[280px]"
    />
  );
}

export function Loading() {
  return (
    <div role="status" className="flex h-40 items-center justify-center gap-2.5 text-muted">
      <Loader2 size={18} className="animate-spin" /> {t('Chargement…')}
    </div>
  );
}

/** Attente, erreur ou contenu. */
export function Loaded<T>({
  state,
  children,
}: {
  state: AsyncState<T>;
  children: (data: T) => ReactNode;
}) {
  if (state.data) return <>{children(state.data)}</>;
  if (state.error) {
    return <ErrorState error={state.error} notFound={state.notFound} onRetry={state.retry} />;
  }
  return <Loading />;
}

/** Tableau paginé : en-têtes sur grand écran, lignes empilées sur téléphone. */
export function Table<T>({
  state,
  head,
  children,
  onPage,
}: {
  state: AsyncState<Page<T>>;
  /** Libellé et largeur de chaque colonne. */
  head: Array<[label: string, className: string]>;
  children: (item: T) => ReactNode;
  onPage: (page: number) => void;
}) {
  return (
    <Loaded state={state}>
      {(data) =>
        data.items.length === 0 ? (
          <EmptyState icon={SearchX} title={t('Aucun résultat')} />
        ) : (
          <div className={state.loading ? 'opacity-60' : ''}>
            <TableHead head={head} />
            <ul>{data.items.map(children)}</ul>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <span className="flex-1 text-sm text-muted">
                {data.total > 1
                  ? t('{n} résultats', { n: data.total })
                  : t('{n} résultat', { n: data.total })}
              </span>
              {(data.page > 1 || data.hasMore) && (
                <>
                  <Button kind="soft" size="sm" disabled={data.page <= 1} onClick={() => onPage(data.page - 1)}>
                    {t('Précédent')}
                  </Button>
                  <span className="text-sm font-bold">{t('Page {page}', { page: data.page })}</span>
                  <Button kind="soft" size="sm" disabled={!data.hasMore} onClick={() => onPage(data.page + 1)}>
                    {t('Suivant')}
                  </Button>
                </>
              )}
            </div>
          </div>
        )
      }
    </Loaded>
  );
}

export function TableHead({ head }: { head: Array<[label: string, className: string]> }) {
  return (
    <div className="hidden items-center gap-4 border-b border-line pb-2.5 text-[13px] text-muted c-2xl:flex">
      {head.map(([label, className], index) => (
        <span key={index} className={className}>
          {label}
        </span>
      ))}
    </div>
  );
}

export const ROW =
  'flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-line py-3 c-2xl:min-h-[70px] c-2xl:flex-nowrap c-2xl:py-2';

/** Première colonne : image, nom, détail. */
export function Identity({
  image,
  name,
  detail,
  square = false,
  wide = false,
}: {
  image?: string | null;
  name: ReactNode;
  detail?: ReactNode;
  square?: boolean;
  /** Sur téléphone, garde la première ligne pour le nom. */
  wide?: boolean;
}) {
  return (
    <div
      className={`flex min-w-0 flex-1 items-center gap-3 ${wide ? 'basis-[calc(100%-56px)] c-2xl:basis-0' : 'basis-[130px]'}`}
    >
      <Cover
        imageUrl={image ?? undefined}
        fallback={square ? 'logo' : 'profile'}
        rounded={square ? 'card' : 'full'}
        className="h-[42px] w-[42px]"
      />
      <div className="min-w-0">
        <p className="truncate font-bold">{name}</p>
        {detail && <p className="truncate text-sm text-muted">{detail}</p>}
      </div>
    </div>
  );
}

const TONES = {
  good: 'bg-success/15 text-success',
  gold: 'bg-primary/15 text-accent-text',
  bad: 'bg-danger/15 text-danger',
  plain: 'bg-elevated text-subtle',
};

export function Tag({ tone = 'plain', children }: { tone?: keyof typeof TONES; children: ReactNode }) {
  return (
    <span className={`inline-flex h-7 items-center whitespace-nowrap rounded-full px-3 text-[13px] font-bold ${TONES[tone]}`}>
      {children}
    </span>
  );
}

export function RemoveButton({
  name,
  busy,
  onClick,
}: {
  name: string;
  busy: boolean;
  onClick: () => void;
}) {
  return (
    <IconButton
      icon={busy ? Loader2 : Trash2}
      size={18}
      label={t('Supprimer {name}', { name })}
      disabled={busy}
      onClick={onClick}
      className={`text-danger ${busy ? 'animate-spin' : ''}`}
    />
  );
}
