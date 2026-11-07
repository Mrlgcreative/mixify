import { useEffect, useState, type FormEvent } from 'react';
import QRCode from 'qrcode';
import {
  BarChart3,
  Crown,
  Heart,
  History,
  ListMusic,
  Loader2,
  LogOut,
  QrCode,
  Settings,
  ShieldCheck,
  Trash2,
  UserRound,
  Users,
} from 'lucide-react';

import { api, pairingListRequest, pairingRevokeRequest, pairingStartRequest } from '../api/musicApi';
import { useConfirm } from '../components/common/ConfirmDialog';
import { ErrorState } from '../components/common/ErrorState';
import { useToast } from '../components/common/Toast';
import { TransitionSettings } from '../components/AutoMix/TransitionSettings';
import { Cover } from '../components/common/Cover';
import { MediaCard } from '../components/common/MediaCard';
import { TrackList } from '../components/common/TrackList';
import { FollowButton } from '../components/Follow/FollowButton';
import { AccentSettings, SimpleModeToggle } from '../components/settings/AccentSettings';
import { DataSaverSettings } from '../components/settings/DataSaverSettings';
import { useHistory, useLibrary, type AsyncState } from '../hooks/useMusicApi';
import { useAuthStore } from '../store/authStore';
import { useFollows } from '../store/followsStore';
import { usePlayer } from '../store/playerStore';
import { useSubscriptionStore } from '../store/subscriptionStore';
import type { AuthUser } from '../types/auth';
import type { HistoryEntry, Library, ViewName } from '../types/music';
import { computeProfileStats } from '../utils/profileStats';

type Tab = 'account' | 'playlists' | 'favorites' | 'settings' | 'history' | 'stats' | 'followers' | 'pairing';

const TABS: Array<{ id: Tab; label: string; icon: typeof UserRound }> = [
  { id: 'account', label: 'Compte', icon: UserRound },
  { id: 'playlists', label: 'Playlists', icon: ListMusic },
  { id: 'favorites', label: 'Favoris', icon: Heart },
  { id: 'settings', label: 'Paramètres', icon: Settings },
  { id: 'history', label: 'Historique', icon: History },
  { id: 'stats', label: 'Statistiques', icon: BarChart3 },
  { id: 'followers', label: 'Abonnés', icon: Users },
  { id: 'pairing', label: 'Appariement', icon: QrCode },
];

const ROLE_LABELS: Record<string, string> = {
  utilisateur: 'Auditeur',
  artiste: 'Artiste',
  developper: 'Développeur',
  admin: 'Admin',
};

interface ProfileProps {
  onSelectPlaylist: (id: string) => void;
  onNavigate: (view: ViewName) => void;
}

/** Profil du compte : identité, bibliothèque, réglages, historique et abonnements. */
export function Profile({ onSelectPlaylist, onNavigate }: ProfileProps) {
  const user = useAuthStore((s) => s.user);
  const [tab, setTab] = useState<Tab>('account');
  const [historyRevision, setHistoryRevision] = useState(0);
  const library = useLibrary();
  const history = useHistory(historyRevision);
  const premium = useSubscriptionStore((s) => s.entitlement.active);

  if (!user) return null;

  return (
    <div className="px-4 py-6 md:px-6">
      <section className="flex flex-col gap-4 rounded-panel bg-gradient-to-br from-primary/25 via-elevated to-panel p-5 sm:flex-row sm:items-center md:p-6">
        <Avatar user={user} className="h-20 w-20 shrink-0 text-2xl" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-widest text-white/60">Profil</p>
          <h2 className="truncate text-2xl font-extrabold tracking-tight text-white md:text-3xl">
            {user.name || 'Auditeur'}
          </h2>
          <p className="truncate text-sm text-muted">{user.email}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-fit rounded-full bg-black/30 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-subtle">
            {ROLE_LABELS[user.role] ?? user.role}
          </span>
          <button
            type="button"
            onClick={() => onNavigate('subscription')}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition ${
              premium
                ? 'bg-primary text-primary-contrast hover:brightness-110'
                : 'border border-primary/50 text-primary hover:bg-primary/10'
            }`}
          >
            <Crown size={14} /> {premium ? 'Premium actif' : 'Passer Premium'}
          </button>
          {user.role === 'admin' && (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="flex items-center gap-1.5 rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-contrast transition hover:brightness-110"
            >
              <ShieldCheck size={14} /> Administration
            </button>
          )}
        </div>
      </section>

      <div className="scrollbar-thin mt-6 flex gap-1 overflow-x-auto border-b border-line">
        {TABS.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium transition ${
                active
                  ? 'border-primary text-white'
                  : 'border-transparent text-muted hover:text-white'
              }`}
            >
              <Icon size={16} />
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="pt-6">
        {tab === 'account' && <AccountTab user={user} />}
        {tab === 'playlists' && (
          <PlaylistsTab library={library} onSelect={onSelectPlaylist} onNavigate={onNavigate} />
        )}
        {tab === 'favorites' && <FavoritesTab library={library} />}
        {tab === 'settings' && <SettingsTab />}
        {tab === 'history' && (
          <HistoryTab
            history={history}
            onCleared={() => setHistoryRevision((value) => value + 1)}
          />
        )}
        {tab === 'stats' && <StatsTab history={history} library={library} />}
        {tab === 'followers' && <FollowersTab onNavigate={onNavigate} />}
        {tab === 'pairing' && <PairingTab />}
      </div>
    </div>
  );
}

function Avatar({ user, className = '' }: { user: AuthUser; className?: string }) {
  if (user.avatar_url) {
    return (
      <img
        src={user.avatar_url}
        alt=""
        className={`rounded-full border-2 border-white/10 object-cover ${className}`}
      />
    );
  }
  return (
    <Cover
      seed={user.id}
      title={user.name ?? user.email}
      rounded="full"
      className={className}
    />
  );
}

function AccountTab({ user }: { user: AuthUser }) {
  const setUser = useAuthStore((s) => s.setUser);
  const ask = useConfirm();
  const [name, setName] = useState(user.name ?? '');
  const [bio, setBio] = useState(user.bio ?? '');
  const [avatarUrl, setAvatarUrl] = useState(user.avatar_url ?? '');
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  // Après un enregistrement, le store renvoie l'utilisateur à jour.
  useEffect(() => {
    setName(user.name ?? '');
    setBio(user.bio ?? '');
    setAvatarUrl(user.avatar_url ?? '');
  }, [user]);

  const dirty =
    name.trim() !== (user.name ?? '') ||
    bio.trim() !== (user.bio ?? '') ||
    avatarUrl.trim() !== (user.avatar_url ?? '');

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      toast.error('Le nom est requis.');
      return;
    }
    const ok = await ask({
      title: 'Enregistrer les modifications du profil ?',
      description: 'Ton nom, ta bio et ta photo seront visibles par les autres utilisateurs.',
      confirmLabel: 'Enregistrer',
    });
    if (!ok) return;
    setBusy(true);
    try {
      const updated = await api.updateProfile({
        name: name.trim(),
        bio: bio.trim(),
        avatarUrl: avatarUrl.trim(),
      });
      setUser(updated);
      toast.success('Profil mis à jour.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Mise à jour impossible.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <form onSubmit={submit} className="space-y-4">
        <label className="block">
          <span className="mb-1 block text-sm font-semibold text-white">Nom affiché</span>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={80}
            className="w-full rounded-card border border-line bg-elevated px-3 py-2 text-sm text-white placeholder:text-muted focus:border-primary focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-sm font-semibold text-white">Bio</span>
          <textarea
            value={bio}
            onChange={(event) => setBio(event.target.value)}
            rows={4}
            maxLength={500}
            placeholder="Quelques mots sur votre univers musical…"
            className="w-full resize-y rounded-card border border-line bg-elevated px-3 py-2 text-sm text-white placeholder:text-muted focus:border-primary focus:outline-none"
          />
          <span className="mt-1 block text-right text-[11px] text-muted">{bio.length}/500</span>
        </label>

        <label className="block">
          <span className="mb-1 block text-sm font-semibold text-white">Avatar (URL)</span>
          <input
            value={avatarUrl}
            onChange={(event) => setAvatarUrl(event.target.value)}
            placeholder="https://…"
            className="w-full rounded-card border border-line bg-elevated px-3 py-2 text-sm text-white placeholder:text-muted focus:border-primary focus:outline-none"
          />
        </label>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={busy || !dirty || !name.trim()}
            className="rounded-full bg-primary px-5 py-2 text-sm font-bold text-black transition enabled:hover:scale-105 disabled:opacity-40"
          >
            {busy ? 'Enregistrement…' : 'Enregistrer'}
          </button>
        </div>
      </form>

      <aside className="rounded-panel border border-line bg-card p-4">
        <div className="flex items-center gap-3">
          <Avatar user={user} className="h-14 w-14 text-lg" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{user.name || 'Auditeur'}</p>
            <p className="text-xs text-muted">{ROLE_LABELS[user.role] ?? user.role}</p>
          </div>
        </div>
        <dl className="mt-4 space-y-3 text-sm">
          <div>
            <dt className="text-xs text-muted">Adresse e-mail</dt>
            <dd className="truncate text-white">{user.email}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Membre depuis</dt>
            <dd className="text-white">{formatDate(user.created_at)}</dd>
          </div>
          {user.birth_date && (
            <div>
              <dt className="text-xs text-muted">Date de naissance</dt>
              <dd className="text-white">{formatDate(user.birth_date)}</dd>
            </div>
          )}
        </dl>
      </aside>
    </div>
  );
}

function PlaylistsTab({
  library,
  onSelect,
  onNavigate,
}: {
  library: AsyncState<Library>;
  onSelect: (id: string) => void;
  onNavigate: (view: ViewName) => void;
}) {
  if (library.loading && !library.data) return <Loading label="Chargement des playlists…" />;
  if (library.error) {
    return (
      <ErrorState
        title="Playlists indisponibles"
        error={library.error}
        onRetry={library.retry}
      />
    );
  }

  const playlists = library.data?.playlists ?? [];
  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-xl font-bold text-white">Vos playlists</h3>
          <p className="text-sm text-muted">{playlists.length} playlist(s)</p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('library')}
          className="rounded-full bg-elevated px-4 py-2 text-sm font-semibold text-white transition hover:bg-line"
        >
          Gérer dans la bibliothèque
        </button>
      </div>
      {playlists.length === 0 ? (
        <p className="text-sm text-muted">
          Aucune playlist pour l’instant. Créez-en une depuis la bibliothèque.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
          {playlists.map((playlist) => (
            <MediaCard
              key={playlist.id}
              seed={playlist.id}
              title={playlist.title}
              subtitle={playlist.description}
              onSelect={() => onSelect(playlist.id)}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function FavoritesTab({ library }: { library: AsyncState<Library> }) {
  if (library.loading && !library.data) return <Loading label="Chargement des favoris…" />;
  if (library.error) {
    return (
      <ErrorState title="Favoris indisponibles" error={library.error} onRetry={library.retry} />
    );
  }

  const liked = library.data?.liked ?? [];
  return (
    <section>
      <h3 className="text-xl font-bold text-white">Titres likés</h3>
      <p className="mb-4 text-sm text-muted">{liked.length} titre(s)</p>
      {liked.length === 0 ? (
        <p className="text-sm text-muted">
          Aucun favori pour l’instant : cliquez sur le cœur d’un morceau.
        </p>
      ) : (
        <TrackList tracks={liked} />
      )}
    </section>
  );
}

function SettingsTab() {
  const logout = useAuthStore((s) => s.logout);

  return (
    <div className="max-w-2xl space-y-4">
      <section className="overflow-hidden rounded-panel border border-line bg-card">
        <TransitionSettings />
        <div className="border-t border-line">
          <AccentSettings />
        </div>
        <div className="border-t border-line">
          <SimpleModeToggle />
        </div>
        <div className="border-t border-line">
          <DataSaverSettings />
        </div>
      </section>

      <section className="rounded-panel border border-line bg-card px-4 py-4">
        <p className="text-sm font-semibold text-white">Confidentialité</p>
        <p className="mb-3 mt-1 text-xs text-muted">
          Quelles données Mixify traite, pourquoi, et comment les supprimer.
        </p>
        <a
          href="/privacy"
          className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm font-semibold text-white transition hover:border-primary hover:text-primary"
        >
          <ShieldCheck size={16} /> Politique de confidentialité
        </a>
      </section>

      <section className="rounded-panel border border-line bg-card px-4 py-4">
        <p className="text-sm font-semibold text-white">Session</p>
        <p className="mb-3 mt-1 text-xs text-muted">
          Déconnecte ce navigateur. Votre historique et vos abonnements restent liés au compte.
        </p>
        <button
          type="button"
          onClick={logout}
          className="flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm font-semibold text-white transition hover:border-danger hover:text-danger"
        >
          <LogOut size={16} /> Se déconnecter
        </button>
      </section>
    </div>
  );
}

function HistoryTab({
  history,
  onCleared,
}: {
  history: AsyncState<HistoryEntry[]>;
  onCleared: () => void;
}) {
  const playTrack = usePlayer((s) => s.playTrack);
  const ask = useConfirm();
  const toast = useToast();
  const [clearing, setClearing] = useState(false);

  const clear = async () => {
    const ok = await ask({
      title: 'Effacer tout votre historique d’écoute ?',
      description: 'Cette action est définitive et supprime aussi tes statistiques d’écoute.',
      confirmLabel: 'Effacer',
      danger: true,
    });
    if (!ok) return;
    setClearing(true);
    try {
      await api.clearHistory();
      onCleared();
      toast.success('Historique effacé.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Suppression impossible');
    } finally {
      setClearing(false);
    }
  };

  const entries = history.data ?? [];

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="text-xl font-bold text-white">Historique</h3>
          <p className="text-sm text-muted">{entries.length} écoute(s) récente(s)</p>
        </div>
        <button
          type="button"
          onClick={() => void clear()}
          disabled={clearing || entries.length === 0}
          className="flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm font-semibold text-muted transition hover:border-danger hover:text-danger disabled:opacity-40"
        >
          <Trash2 size={16} /> {clearing ? 'Suppression…' : 'Tout effacer'}
        </button>
      </div>

      {history.loading && !history.data ? (
        <Loading label="Chargement de l’historique…" />
      ) : entries.length === 0 ? (
        <p className="text-sm text-muted">
          Votre historique est vide : lancez un morceau pour le remplir.
        </p>
      ) : (
        <ul className="divide-y divide-line">
          {entries.map((entry) => (
            <li key={entry.id}>
              <button
                type="button"
                disabled={!entry.track}
                onClick={() => entry.track && void playTrack(entry.track)}
                title={entry.track ? `Réécouter ${entry.title}` : 'Morceau externe : lecture indisponible'}
                className="flex w-full items-center gap-3 py-3 text-left transition enabled:hover:bg-elevated disabled:cursor-default"
              >
                <Cover
                  seed={entry.track?.id ?? entry.id}
                  title={entry.title}
                  className="h-11 w-11 shrink-0 text-xs"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-white">{entry.title}</p>
                  <p className="truncate text-xs text-muted">{entry.artist}</p>
                </div>
                <span className="shrink-0 text-[11px] text-muted">
                  {formatDate(entry.playedAt)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {history.error && (
        <ErrorState
          title="Historique indisponible"
          error={history.error}
          onRetry={history.retry}
        />
      )}
    </section>
  );
}

function StatsTab({
  history,
  library,
}: {
  history: AsyncState<HistoryEntry[]>;
  library: AsyncState<Library>;
}) {
  if (history.loading && !history.data) return <Loading label="Calcul des statistiques…" />;
  if (history.error) {
    return (
      <ErrorState
        title="Statistiques indisponibles"
        error={history.error}
        onRetry={history.retry}
      />
    );
  }

  const entries = history.data ?? [];
  const stats = computeProfileStats(entries);
  const liked = library.data?.liked.length ?? 0;

  const cards = [
    { label: 'Écoutes', value: String(stats.plays) },
    { label: 'Temps d’écoute', value: formatListening(stats.listeningMs) },
    { label: 'Artistes', value: String(stats.uniqueArtists) },
    { label: 'Titres distincts', value: String(stats.uniqueTracks) },
    { label: '7 derniers jours', value: String(stats.last7Days) },
    { label: 'Favoris', value: String(liked) },
  ];

  return (
    <div className="space-y-8">
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {cards.map((card) => (
          <div key={card.label} className="rounded-panel border border-line bg-card p-4">
            <p className="text-xs text-muted">{card.label}</p>
            <p className="mt-1 text-xl font-extrabold text-white">{card.value}</p>
          </div>
        ))}
      </section>

      {entries.length === 0 ? (
        <p className="text-sm text-muted">
          Les statistiques apparaîtront dès vos premières écoutes.
        </p>
      ) : (
        <div className="grid gap-8 lg:grid-cols-2">
          <TopList title="Artistes les plus écoutés" rows={stats.topArtists} />
          <TopList title="Genres les plus écoutés" rows={stats.topGenres} />
        </div>
      )}
    </div>
  );
}

function TopList({
  title,
  rows,
}: {
  title: string;
  rows: Array<{ name: string; plays: number }>;
}) {
  const max = rows[0]?.plays ?? 1;
  return (
    <section>
      <h3 className="mb-3 text-lg font-bold text-white">{title}</h3>
      {rows.length === 0 ? (
        <p className="text-sm text-muted">Pas encore assez de données.</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((row) => (
            <li key={row.name}>
              <div className="mb-1 flex items-center justify-between gap-3 text-sm">
                <span className="truncate text-white">{row.name}</span>
                <span className="shrink-0 text-xs text-muted">{row.plays} écoute(s)</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-elevated">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${Math.max(4, (row.plays / max) * 100)}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function FollowersTab({ onNavigate }: { onNavigate: (view: ViewName) => void }) {
  const user = useAuthStore((s) => s.user);
  const { following, followers, myArtist, loaded, error } = useFollows();
  const toast = useToast();
  const canPublish =
    user?.role === 'artiste' || user?.role === 'developper' || user?.role === 'admin';

  // Les erreurs d'abonnement viennent du store : on les remonte en notification.
  useEffect(() => {
    if (error) toast.error(error);
  }, [error, toast]);

  if (!loaded) return <Loading label="Chargement des abonnements…" />;

  return (
    <div className="space-y-8">
      <section>
        <h3 className="text-xl font-bold text-white">Vos abonnés</h3>
        {myArtist ? (
          <>
            <p className="mt-1 text-sm text-muted">
              {myArtist.name} · {followers.length} abonné(s)
            </p>
            {followers.length === 0 ? (
              <p className="mt-4 text-sm text-muted">
                Personne ne suit encore votre profil artiste.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-line">
                {followers.map((follower) => (
                  <li key={follower.id} className="flex items-center gap-3 py-3">
                    <Cover
                      seed={follower.id}
                      title={follower.name}
                      rounded="full"
                      className="h-10 w-10 text-xs"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-white">{follower.name}</p>
                      {follower.followedAt && (
                        <p className="text-xs text-muted">
                          Depuis le {formatDate(follower.followedAt)}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : (
          <div className="mt-3 rounded-panel border border-line bg-card p-5">
            <p className="text-sm font-semibold text-white">Pas encore de profil artiste</p>
            <p className="mt-1 text-sm text-muted">
              Vos abonnés apparaîtront ici dès que votre compte aura un profil artiste.
            </p>
            {canPublish && (
              <button
                type="button"
                onClick={() => onNavigate('artist')}
                className="mt-4 rounded-full bg-primary px-4 py-2 text-sm font-bold text-black"
              >
                Ouvrir l’espace artiste
              </button>
            )}
          </div>
        )}
      </section>

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-xl font-bold text-white">Vos abonnements</h3>
            <p className="text-sm text-muted">{following.length} artiste(s) suivi(s)</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('search')}
            className="rounded-full bg-elevated px-4 py-2 text-sm font-semibold text-white transition hover:bg-line"
          >
            Découvrir des artistes
          </button>
        </div>

        {following.length === 0 ? (
          <p className="text-sm text-muted">
            Aucun abonnement. Suivez un artiste depuis les résultats de recherche.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {following.map((artist) => (
              <li key={artist.id} className="flex items-center gap-3 py-3">
                <Cover
                  seed={artist.id}
                  title={artist.name}
                  rounded="full"
                  className="h-11 w-11 shrink-0 text-xs"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-white">{artist.name}</p>
                  <p className="text-xs text-muted">
                    {artist.followers} abonné{artist.followers > 1 ? 's' : ''}
                  </p>
                </div>
                <FollowButton artist={artist} />
              </li>
            ))}
          </ul>
        )}
      </section>

    </div>
  );
}

function Loading({ label }: { label: string }) {
  return (
    <div className="flex h-40 items-center justify-center gap-3 text-muted">
      <Loader2 className="animate-spin" size={18} /> {label}
    </div>
  );
}

function formatDate(value?: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatListening(ms: number): string {
  const minutes = Math.round(ms / 60_000);
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

// ---------------------------------------------------------------- appariement

/** Appariement : QR scannable ou code à 6 caractères vers l'app mobile. */
function PairingTab() {
  const toast = useToast();
  const ask = useConfirm();
  const [pairing, setPairing] = useState<{ code: string; qr: string; expiresAt: string | null } | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [devices, setDevices] = useState<Array<{ id: string; device: string; linkedAt: string | null }>>([]);

  const loadDevices = async () => {
    try {
      const { pairings } = await pairingListRequest();
      setDevices(pairings);
    } catch {
      // La liste est un confort : le code reste génératable sans elle.
    }
  };

  useEffect(() => {
    void loadDevices();
  }, []);

  const generate = async () => {
    setBusy(true);
    try {
      const created = await pairingStartRequest();
      setPairing(created);
      const dataUrl = await QRCode.toDataURL(created.qr, { width: 220, margin: 1 });
      setQrDataUrl(dataUrl);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Génération impossible.');
    } finally {
      setBusy(false);
    }
  };

  const revoke = async (id: string, device: string) => {
    const ok = await ask({
      title: `Détacher « ${device} » ?`,
      description: 'Cet appareil perdra sa session Mixify immédiatement.',
      confirmLabel: 'Détacher',
      danger: true,
    });
    if (!ok) return;
    try {
      await pairingRevokeRequest(id);
      await loadDevices();
      toast.success('Appareil détaché.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Détachage impossible.');
    }
  };

  return (
    <div>
      <h3 className="text-xl font-bold text-white">Apparer un appareil</h3>
      <p className="mt-1 max-w-xl text-sm text-muted">
        Ouvre l’app mobile, scanne le QR ou saisis le code : l’appareil se connecte à ce même compte,
        sans mot de passe à retaper. Valide 10 minutes, usage unique.
      </p>

      <div className="mt-5 flex flex-wrap items-center gap-5">
        <div className="flex h-44 w-44 items-center justify-center rounded-panel border border-line bg-white p-2">
          {qrDataUrl ? (
            <img src={qrDataUrl} alt="QR d’appariement Mixify" className="h-full w-full" />
          ) : (
            <QrCode size={56} className="text-muted" />
          )}
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Ton code</p>
          <p
            className="mt-1 text-3xl font-extrabold tracking-[0.3em] text-white"
            aria-live="polite"
          >
            {pairing?.code ?? '······'}
          </p>
          {pairing?.expiresAt ? (
            <p className="mt-1 text-xs text-muted">
              Expire le {formatDate(pairing.expiresAt)} — régénère un code si besoin.
            </p>
          ) : null}
          <button
            type="button"
            disabled={busy}
            onClick={() => void generate()}
            className="mt-3 flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-black transition enabled:hover:scale-[1.02] disabled:opacity-40"
          >
            {busy ? <Loader2 size={15} className="animate-spin" /> : <QrCode size={15} />}
            {pairing ? 'Régénérer un code' : 'Générer un code'}
          </button>
        </div>
      </div>

      <h4 className="mt-8 text-base font-bold text-white">Appareils liés</h4>
      {devices.length === 0 ? (
        <p className="mt-2 text-sm text-muted">Aucun appareil lié pour l’instant.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {devices.map((device) => (
            <li
              key={device.id}
              className="flex items-center justify-between gap-3 rounded-card border border-line bg-card px-4 py-3"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">{device.device}</p>
                <p className="text-xs text-muted">Lié le {formatDate(device.linkedAt)}</p>
              </div>
              <button
                type="button"
                onClick={() => void revoke(device.id, device.device)}
                className="shrink-0 rounded-full border border-danger/40 px-3 py-1.5 text-xs font-bold text-danger transition hover:bg-danger/10"
              >
                Détacher
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
