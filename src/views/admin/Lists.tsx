import { useState } from 'react';
import { BadgeCheck } from 'lucide-react';

import { adminApi, type AdminArtist, type AdminTrack, type AdminUser } from '../../api/adminApi';
import { Button, Select } from '../../components/ui/ui';
import { t } from '../../i18n';
import { useAuthStore } from '../../store/authStore';
import type { Role } from '../../types/auth';
import { formatDate, formatTime } from '../../utils/format';
import {
  AdminPage,
  AdminSearch,
  Identity,
  RemoveButton,
  ROLES,
  ROW,
  STATUSES,
  Table,
  Tag,
  useAction,
  useResource,
} from './shared';

const options = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => (
    <option key={value} value={value}>
      {t(label)}
    </option>
  ));

/** Filtres d'une liste ; en changer un ramène à la première page. */
function useFilters<F extends Record<string, string>>(initial: F) {
  const [filters, setFilters] = useState({ ...initial, page: 1 });
  return {
    filters,
    filter: (next: Partial<F>) =>
      setFilters((current) =>
        Object.entries(next).every(([key, value]) => current[key] === value)
          ? current
          : { ...current, ...next, page: 1 },
      ),
    setPage: (page: number) => setFilters((current) => ({ ...current, page })),
  };
}

// ------------------------------------------------------------ utilisateurs

export function UsersList() {
  const me = useAuthStore((state) => state.user?.id);
  const { filters, filter, setPage } = useFilters({ search: '', role: '', status: '' });
  const users = useResource(() => adminApi.users(filters), [filters]);
  const { busy, run } = useAction();

  const change = (user: AdminUser, input: { role?: Role; status?: string }) => {
    const name = user.name || user.email;
    return run(
      user.id,
      {
        title: input.role
          ? t('Donner le rôle « {role} » à {name} ?', { role: t(ROLES[input.role]), name })
          : t('Passer {name} en « {status} » ?', { name, status: t(STATUSES[input.status ?? ''] ?? '') }),
        description:
          input.status === 'banned'
            ? t("Le compte sera banni : l'utilisateur perd immédiatement l'accès.")
            : input.status === 'suspended'
              ? t("Le compte sera suspendu : l'utilisateur perd immédiatement l'accès.")
              : t('Les droits du compte seront mis à jour.'),
        confirmLabel: t('Confirmer'),
        danger: Boolean(input.status && input.status !== 'active'),
      },
      () => adminApi.updateUser({ userId: user.id, ...input }),
      t('Compte mis à jour.'),
      users.refresh,
    );
  };

  const remove = (user: AdminUser) =>
    run(
      user.id,
      {
        title: t('Supprimer le compte de {name} ?', { name: user.name || user.email }),
        description: t(
          'Le compte sera définitivement supprimé. Ses playlists, favoris et écoutes restent en base.',
        ),
        confirmLabel: t('Supprimer'),
        danger: true,
      },
      () => adminApi.deleteUser(user.id),
      t('Compte supprimé.'),
      users.refresh,
    );

  return (
    <AdminPage
      title={t('Utilisateurs')}
      tools={
        <>
          <AdminSearch placeholder={t('Nom ou e-mail')} onSearch={(search) => filter({ search })} />
          <Select
            compact
            wrapClassName="flex-1 c-2xl:flex-none"
            label={t('Filtrer par rôle')}
            value={filters.role}
            onChange={(event) => filter({ role: event.target.value })}
          >
            <option value="">{t('Tous les rôles')}</option>
            {options(ROLES)}
          </Select>
          <Select
            compact
            wrapClassName="flex-1 c-2xl:flex-none"
            label={t('Filtrer par statut')}
            value={filters.status}
            onChange={(event) => filter({ status: event.target.value })}
          >
            <option value="">{t('Tous les statuts')}</option>
            {options(STATUSES)}
          </Select>
        </>
      }
    >
      <Table
        state={users}
        onPage={setPage}
        head={[
          [t('Personne'), 'flex-1'],
          [t('Rôle'), 'w-[150px]'],
          [t('État'), 'w-[130px]'],
          [t('Inscription'), 'w-[130px]'],
          ['', 'w-10'],
        ]}
      >
        {(user) => {
          const self = user.id === me;
          const locked = self || busy === user.id;
          const status = user.status ?? 'active';
          return (
            <li key={user.id} className={ROW}>
              <Identity
                wide
                image={user.avatar_url}
                name={
                  <>
                    {user.name || t('Sans nom')} {self && <span className="text-muted">{t('(toi)')}</span>}
                  </>
                }
                detail={user.email}
              />
              <Select
                compact
                disabled={locked}
                wrapClassName="order-1 min-w-[40%] flex-1 c-2xl:order-none c-2xl:min-w-0 c-2xl:w-[150px] c-2xl:flex-none"
                label={t('Rôle de {email}', { email: user.email })}
                value={user.role}
                onChange={(event) => void change(user, { role: event.target.value as Role })}
              >
                {options(ROLES)}
              </Select>
              <Select
                compact
                disabled={locked}
                wrapClassName="order-1 min-w-[40%] flex-1 c-2xl:order-none c-2xl:min-w-0 c-2xl:w-[130px] c-2xl:flex-none"
                className={status === 'banned' ? '!text-danger' : status === 'suspended' ? '!text-accent-text' : ''}
                label={t('Statut de {email}', { email: user.email })}
                value={status}
                onChange={(event) => void change(user, { status: event.target.value })}
              >
                {options(STATUSES)}
              </Select>
              <span className="hidden w-[130px] text-sm text-muted c-2xl:block">{formatDate(user.created_at)}</span>
              <span className="w-10">
                {!self && (
                  <RemoveButton name={user.email} busy={busy === user.id} onClick={() => void remove(user)} />
                )}
              </span>
            </li>
          );
        }}
      </Table>
    </AdminPage>
  );
}

// ---------------------------------------------------------------- artistes

export function ArtistsList() {
  const { filters, filter, setPage } = useFilters({ search: '', verified: '' });
  const artists = useResource(() => adminApi.artists(filters), [filters]);
  const { busy, run } = useAction();

  const setBadge = (artist: AdminArtist) => {
    const { name } = artist;
    const next = !artist.verified;
    return run(
      artist.id,
      {
        title: next ? t('Certifier {name} ?', { name }) : t('Retirer le badge de {name} ?', { name }),
        description: next
          ? t('Le badge certifié apparaîtra sur son profil et ses morceaux.')
          : t("L'artiste perdra son badge certifié."),
        confirmLabel: next ? t('Certifier') : t('Retirer'),
        danger: !next,
      },
      () => adminApi.setArtistVerified(artist.id, next),
      next ? t('Badge certifié accordé.') : t('Badge retiré.'),
      artists.refresh,
    );
  };

  const remove = (artist: AdminArtist) =>
    run(
      artist.id,
      {
        title: t('Supprimer le profil de {name} ?', { name: artist.name }),
        description: t(
          'Le profil artiste sera supprimé. Ses morceaux resteront dans le catalogue, rattachés à un artiste inexistant.',
        ),
        confirmLabel: t('Supprimer'),
        danger: true,
      },
      () => adminApi.deleteArtist(artist.id),
      t('Profil artiste supprimé.'),
      artists.refresh,
    );

  return (
    <AdminPage
      title={t('Artistes')}
      tools={
        <>
          <AdminSearch placeholder={t("Nom d'artiste")} onSearch={(search) => filter({ search })} />
          <Select
            compact
            label={t('Filtrer par certification')}
            value={filters.verified}
            onChange={(event) => filter({ verified: event.target.value })}
          >
            <option value="">{t('Tous')}</option>
            <option value="true">{t('Certifiés')}</option>
            <option value="false">{t('Non certifiés')}</option>
          </Select>
        </>
      }
    >
      <Table
        state={artists}
        onPage={setPage}
        head={[
          [t('Artiste'), 'flex-1'],
          [t('Pays'), 'w-[100px]'],
          [t('Genres'), 'w-[130px]'],
          [t('Badge'), 'w-[100px]'],
          ['', 'w-[206px]'],
        ]}
      >
        {(artist) => (
          <li key={artist.id} className={ROW}>
            <Identity
              image={artist.image_url}
              name={
                <span className="flex items-center gap-1.5">
                  <span className="truncate">{artist.name}</span>
                  {artist.verified && <BadgeCheck size={16} className="shrink-0 text-accent-text c-2xl:hidden" />}
                </span>
              }
              detail={artist.created_at && t('Inscrit le {date}', { date: formatDate(artist.created_at) })}
            />
            <span className="hidden w-[100px] truncate text-sm c-2xl:block">{artist.country || '–'}</span>
            <span className="hidden w-[130px] truncate text-sm text-muted c-2xl:block">{artist.genres || '–'}</span>
            <span className="hidden w-[100px] c-2xl:block">
              <Tag tone={artist.verified ? 'gold' : 'plain'}>
                {artist.verified ? t('Certifié') : t('Sans badge')}
              </Tag>
            </span>
            <span className="flex items-center justify-end gap-2 c-2xl:w-[206px]">
              <Button
                size="sm"
                kind={artist.verified ? 'soft' : 'outline'}
                disabled={busy === artist.id}
                onClick={() => void setBadge(artist)}
              >
                {artist.verified ? t('Retirer le badge') : t('Certifier')}
              </Button>
              <RemoveButton name={artist.name} busy={busy === artist.id} onClick={() => void remove(artist)} />
            </span>
          </li>
        )}
      </Table>
    </AdminPage>
  );
}

// ---------------------------------------------------------------- morceaux

const DRAFTS = ['draft', 'pending', 'brouillon'];

export function TracksList() {
  const { filters, filter, setPage } = useFilters({ search: '' });
  const tracks = useResource(() => adminApi.tracks(filters), [filters]);
  const artists = useResource(() => adminApi.artists({ limit: 200 }), []);
  const { busy, run } = useAction();

  const remove = (track: AdminTrack) =>
    run(
      track.id,
      {
        title: t('Supprimer « {title} » ?', { title: track.title }),
        description: t(
          'Le fichier audio sera supprimé du stockage, ainsi que ses écoutes, favoris et entrées de playlists.',
        ),
        confirmLabel: t('Supprimer'),
        danger: true,
      },
      () => adminApi.deleteTrack(track.id),
      t('Morceau supprimé.'),
      tracks.refresh,
    );

  return (
    <AdminPage
      title={t('Morceaux')}
      tools={<AdminSearch placeholder={t('Titre du morceau')} onSearch={(search) => filter({ search })} />}
    >
      <Table
        state={tracks}
        onPage={setPage}
        head={[
          [t('Titre'), 'flex-1'],
          [t('État'), 'w-[110px]'],
          [t('Durée'), 'w-[70px]'],
          [t('Ajout'), 'w-[140px]'],
          ['', 'w-10'],
        ]}
      >
        {(track) => {
          const draft = !track.status || DRAFTS.includes(track.status);
          return (
            <li key={track.id} className={ROW}>
              <Identity
                square
                image={track.cover_url}
                name={track.title}
                detail={
                  artists.data?.items.find(({ id }) => id === track.artist_id)?.name ??
                  t('Artiste {id}', { id: track.artist_id?.slice(0, 8) ?? t('inconnu') })
                }
              />
              <span className="c-2xl:w-[110px]">
                {!track.audio_url ? (
                  <Tag tone="bad">{t('Sans audio')}</Tag>
                ) : draft ? (
                  <Tag tone="gold">{t('Brouillon')}</Tag>
                ) : (
                  <Tag tone="good">{t('Publié')}</Tag>
                )}
              </span>
              <span className="hidden w-[70px] text-sm tabular-nums c-2xl:block">
                {track.duration_ms ? formatTime(track.duration_ms / 1000) : '–'}
              </span>
              <span className="hidden w-[140px] text-sm text-muted c-2xl:block">{formatDate(track.created_at)}</span>
              <RemoveButton name={track.title} busy={busy === track.id} onClick={() => void remove(track)} />
            </li>
          );
        }}
      </Table>
    </AdminPage>
  );
}
