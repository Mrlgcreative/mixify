import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { ChevronRight, Code2, Heart, History, Image, Library, ListMusic, LogOut, MicVocal, Play, ShieldCheck } from 'lucide-react';

import { api } from '../api/musicApi';
import { FollowButton } from '../components/Follow/FollowButton';
import { useConfirm } from '../components/common/ConfirmDialog';
import { Cover } from '../components/common/Cover';
import { CardsSkeleton, TracksSkeleton, usePlayList } from '../components/common/Detail';
import { ErrorState } from '../components/common/ErrorState';
import { MediaCard } from '../components/common/MediaCard';
import { useToast } from '../components/common/Toast';
import { TrackList } from '../components/common/TrackList';
import { AppearanceSettings } from '../components/settings/AppearanceSettings';
import { PlaybackSettings } from '../components/settings/PlaybackSettings';
import { Bars, Meter, StatTile, TILES } from '../components/ui/charts';
import {
  Button,
  EmptyState,
  PlayButton,
  SearchField,
  SectionTitle,
  Tabs,
  TextArea,
  TextField,
} from '../components/ui/ui';
import { useHistory, useLibrary, type AsyncState } from '../hooks/useMusicApi';
import { intlLocale, t } from '../i18n';
import { useAuthStore } from '../store/authStore';
import { useFollows } from '../store/followsStore';
import { usePlayer } from '../store/playerStore';
import { useRouter } from '../store/routerStore';
import type { AuthUser } from '../types/auth';
import type { HistoryEntry, Library as LibraryData } from '../types/music';
import { countTracks, formatDate, formatListening, formatNumber } from '../utils/format';
import { computeProfileStats } from '../utils/profileStats';
import { canPublish, isAdmin, isDeveloper } from '../utils/roles';
import { coverOf } from '../utils/track';
import { PairingView } from './Pairing';

type Tab = 'account' | 'playlists' | 'favorites' | 'settings' | 'history' | 'stats' | 'followers' | 'devices';

const TABS: Array<{ value: Tab; label: string }> = [
  { value: 'account', label: 'Compte' },
  { value: 'playlists', label: 'Playlists' },
  { value: 'favorites', label: 'Favoris' },
  { value: 'settings', label: 'Paramètres' },
  { value: 'history', label: 'Historique' },
  { value: 'stats', label: 'Statistiques' },
  { value: 'followers', label: 'Abonnés' },
  { value: 'devices', label: 'Appareils' },
];

const ROLE_LABELS: Record<string, string> = {
  utilisateur: 'Compte auditeur',
  artiste: 'Compte artiste',
  developper: 'Compte développeur',
  admin: 'Administration',
};

const GOLD = { '--tint-base': '#7A5A12', '--tint-light': '#F3DFA6' } as CSSProperties;

const failure = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;

/** Profil du compte : identité, réglages, écoutes et appareils. */
export function Profile({ tab }: { tab?: string }) {
  const user = useAuthStore((s) => s.user);
  const following = useFollows((s) => s.following.length);
  const go = useRouter((s) => s.go);
  const active = TABS.find((item) => item.value === tab)?.value ?? 'account';
  if (!user) return null;

  return (
    <div className="relative pb-12" style={GOLD}>
      <div className="tint-top absolute inset-x-0 top-0 h-[230px]" />
      <div className="relative px-4 md:px-7">
        <header className="flex flex-wrap items-center gap-4 pt-6 md:gap-[22px] md:pt-[30px]">
          <Cover
            imageUrl={user.avatar_url ?? undefined}
            rounded="full"
            fallback="profile"
            className="h-[76px] w-[76px] md:h-[104px] md:w-[104px]"
          />
          <div className="min-w-0 flex-1 basis-[210px]">
            <h1 className="truncate pb-1 text-[34px] font-black leading-none md:text-[46px]">
              {user.name || t('Mon profil')}
            </h1>
            <p className="mt-1 font-medium text-subtle">
              {t(ROLE_LABELS[user.role] ?? user.role)}
              {following > 0 &&
                ` · ${following > 1 ? t('{n} abonnements', { n: following }) : t('{n} abonnement', { n: following })}`}
            </p>
          </div>
          {isDeveloper(user) && (
            <Button kind="soft" icon={Code2} onClick={() => go('developer')}>
              {t('Espace développeur')}
            </Button>
          )}
          {isAdmin(user) && (
            <Button kind="light" icon={ShieldCheck} onClick={() => go('admin')}>
              {t('Administration')}
            </Button>
          )}
        </header>
        <Tabs
          label={t('Sections du profil')}
          options={TABS}
          value={active}
          onChange={(value) => useRouter.getState().replace({ view: 'profile', tab: value })}
          className="mt-4"
        />
        <div className="pt-7">
          {active === 'account' && <AccountTab user={user} />}
          {active === 'playlists' && <PlaylistsTab />}
          {active === 'favorites' && <FavoritesTab />}
          {active === 'settings' && <SettingsTab />}
          {active === 'history' && <HistoryTab />}
          {active === 'stats' && <StatsTab />}
          {active === 'followers' && <FollowersTab />}
          {active === 'devices' && <PairingView />}
        </div>
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-5 border-b border-line py-3.5">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd className="min-w-0 truncate font-bold">{value}</dd>
    </div>
  );
}

function AccountTab({ user }: { user: AuthUser }) {
  const setUser = useAuthStore((s) => s.setUser);
  const toast = useToast();
  const file = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(user.name ?? '');
  const [bio, setBio] = useState(user.bio ?? '');
  const [avatar, setAvatar] = useState(user.avatar_url ?? '');
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Après un enregistrement, le compte à jour revient du serveur.
  useEffect(() => {
    setName(user.name ?? '');
    setBio(user.bio ?? '');
    setAvatar(user.avatar_url ?? '');
  }, [user]);

  const dirty =
    name.trim() !== (user.name ?? '') || bio.trim() !== (user.bio ?? '') || avatar !== (user.avatar_url ?? '');

  const upload = async (picked?: File) => {
    if (!picked) return;
    if (!picked.type.startsWith('image/')) {
      toast.error(t('Seules les images sont acceptées.'));
      return;
    }
    if (picked.size > 5 * 1024 * 1024) {
      toast.error(t('La limite est de 5 Mo par image.'));
      return;
    }
    setUploading(true);
    try {
      setAvatar(await api.uploadImage(picked, 'avatars'));
      toast.success(t('Photo envoyée : enregistre pour la publier.'));
    } catch (error) {
      toast.error(failure(error, t('Envoi impossible.')));
    } finally {
      setUploading(false);
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      setUser(await api.updateProfile({ name: name.trim(), bio: bio.trim(), avatarUrl: avatar }));
      toast.success(t('Profil mis à jour.'));
    } catch (error) {
      toast.error(failure(error, t('Mise à jour impossible.')));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid items-start gap-x-14 gap-y-10 c-2xl:grid-cols-[minmax(0,520px)_minmax(0,1fr)]">
      <form onSubmit={submit}>
        <SectionTitle>{t('Ta fiche')}</SectionTitle>
        <TextField
          label={t('Nom affiché')}
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={80}
          autoComplete="nickname"
          wrapClassName="mt-5"
        />
        <TextArea
          label={t('Bio')}
          value={bio}
          onChange={(event) => setBio(event.target.value)}
          rows={4}
          maxLength={500}
          placeholder={t('Quelques mots sur ce que tu écoutes')}
          hint={`${bio.length}/500`}
          wrapClassName="mt-4"
        />
        <div className="mt-5 flex items-center gap-4">
          <Cover
            imageUrl={avatar || undefined}
            rounded="full"
            fallback="profile"
            className="h-16 w-16"
          />
          <Button kind="soft" icon={Image} busy={uploading} onClick={() => file.current?.click()}>
            {avatar ? t('Changer la photo') : t('Ajouter une photo')}
          </Button>
          {avatar && (
            <button type="button" onClick={() => setAvatar('')} className="font-bold text-danger hover:underline">
              {t('Retirer')}
            </button>
          )}
          <input
            ref={file}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => {
              void upload(event.target.files?.[0]);
              event.target.value = '';
            }}
          />
        </div>
        <Button type="submit" busy={busy} disabled={!dirty || !name.trim() || uploading} className="mt-7">
          {t('Enregistrer')}
        </Button>
      </form>
      <section>
        <SectionTitle>{t('Tes infos')}</SectionTitle>
        <dl className="mt-2">
          <Info label={t('Adresse e-mail')} value={user.email} />
          {user.created_at && <Info label={t('Membre depuis')} value={formatDate(user.created_at)} />}
          {user.birth_date && <Info label={t('Date de naissance')} value={formatDate(user.birth_date)} />}
          <Info label={t('Type de compte')} value={t(ROLE_LABELS[user.role] ?? user.role)} />
        </dl>
      </section>
    </div>
  );
}

function PlaylistsTab() {
  const { data, loading, error, retry } = useLibrary();
  const go = useRouter((s) => s.go);
  if (loading && !data) return <CardsSkeleton />;
  if (!data) return <ErrorState title={t('Playlists indisponibles')} error={error} onRetry={retry} />;
  const { playlists } = data;
  const manage = (
    <Button kind="soft" icon={Library} onClick={() => go('library')}>
      {t('Gérer dans la bibliothèque')}
    </Button>
  );
  if (playlists.length === 0) {
    return (
      <EmptyState icon={ListMusic} title={t('Aucune playlist')} action={manage}>
        {t('Crée une playlist pour regrouper tes morceaux.')}
      </EmptyState>
    );
  }
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[22px] font-black">
          {playlists.length > 1
            ? t('{n} playlists', { n: playlists.length })
            : t('{n} playlist', { n: playlists.length })}
        </h2>
        {manage}
      </div>
      <div className="mt-5 grid grid-cols-2 gap-x-[18px] gap-y-6 c-md:grid-cols-4 c-2xl:grid-cols-6">
        {playlists.map((playlist) => (
          <MediaCard
            key={playlist.id}
            title={playlist.title}
            subtitle={playlist.description}
            imageUrl={playlist.coverUrl}
            onSelect={() => go('playlist', { id: playlist.id })}
            className="w-full"
          />
        ))}
      </div>
    </>
  );
}

function FavoritesTab() {
  const { data, loading, error, retry } = useLibrary();
  const [query, setQuery] = useState('');
  const liked = data?.liked ?? [];
  const { playing, toggle } = usePlayList(liked);
  if (loading && !data) return <TracksSkeleton rows={8} />;
  if (!data) return <ErrorState title={t('Favoris indisponibles')} error={error} onRetry={retry} />;
  if (liked.length === 0) {
    return (
      <EmptyState icon={Heart} title={t('Aucun titre liké')}>
        {t('Touche le cœur d’un morceau pour le garder ici.')}
      </EmptyState>
    );
  }
  const needle = query.trim().toLowerCase();
  const shown = liked.filter((track) => `${track.title} ${track.artist.name}`.toLowerCase().includes(needle));
  return (
    <>
      <div className="flex flex-wrap items-center gap-[18px]">
        <PlayButton size={52} playing={playing} onClick={toggle} />
        <h2 className="flex-1 text-[22px] font-black">{countTracks(liked.length)}</h2>
        <SearchField
          value={query}
          onChange={setQuery}
          placeholder={t('Chercher dans tes favoris')}
          className="w-full sm:w-[260px]"
        />
      </div>
      <TrackList
        tracks={shown}
        context={needle ? undefined : liked}
        numbered
        columns={['album', 'bpm']}
        className="-mx-2 mt-4 md:-mx-3"
      />
      {shown.length === 0 && <p className="py-8 text-center text-muted">{t('Aucun résultat')}</p>}
    </>
  );
}

function SettingsTab() {
  const logout = useAuthStore((s) => s.logout);
  const link = 'flex w-full items-center justify-between gap-4 border-b border-line py-4 text-left font-bold hover:text-accent-text';
  return (
    <div className="grid items-start gap-x-14 gap-y-9 c-2xl:grid-cols-2">
      <section>
        <SectionTitle>{t('Lecture')}</SectionTitle>
        <PlaybackSettings />
      </section>
      <section>
        <SectionTitle>{t('Apparence')}</SectionTitle>
        <AppearanceSettings />
      </section>
      <section>
        <SectionTitle>{t('Confidentialité')}</SectionTitle>
        <a href="/privacy" className={link}>
          {t('Politique de confidentialité')}
          <ChevronRight size={20} className="text-muted" />
        </a>
        <button type="button" onClick={logout} className={link}>
          {t('Se déconnecter de ce navigateur')}
          <LogOut size={20} className="text-muted" />
        </button>
      </section>
    </div>
  );
}

/** « Aujourd'hui », « Hier », puis la date. */
function dayLabel(iso: string): string {
  const date = new Date(iso);
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (date.toDateString() === new Date().toDateString()) return t("Aujourd'hui");
  if (date.toDateString() === yesterday.toDateString()) return t('Hier');
  return formatDate(iso);
}

function HistoryRow({ entry }: { entry: HistoryEntry }) {
  const { track } = entry;
  const time = new Date(entry.playedAt).toLocaleTimeString(intlLocale(), { hour: '2-digit', minute: '2-digit' });
  return (
    <li>
      <button
        type="button"
        disabled={!track}
        onClick={() => track && void usePlayer.getState().playTrack(track)}
        title={track ? undefined : t('Morceau externe : lecture indisponible')}
        className="group flex h-[58px] w-full items-center gap-3.5 rounded-card px-2 text-left enabled:hover:bg-elevated disabled:opacity-60 md:px-3"
      >
        <Cover imageUrl={entry.coverUrl ?? coverOf(track)} className="h-[42px] w-[42px] !rounded-[5px]" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-bold">{entry.title}</span>
          <span className="block truncate text-sm text-muted">{entry.artist}</span>
        </span>
        <Play size={16} fill="currentColor" className="opacity-0 group-enabled:group-hover:opacity-100" />
        <span className="w-12 text-right text-sm tabular-nums text-muted">{time}</span>
      </button>
    </li>
  );
}

function HistoryTab() {
  const [revision, setRevision] = useState(0);
  const { data, loading, error, retry } = useHistory(revision);
  const ask = useConfirm();
  const toast = useToast();
  const [clearing, setClearing] = useState(false);

  const clear = async () => {
    const ok = await ask({
      title: t('Effacer tout ton historique ?'),
      description: t('Cette action est définitive et supprime aussi tes statistiques d’écoute.'),
      confirmLabel: t('Tout effacer'),
      danger: true,
    });
    if (!ok) return;
    setClearing(true);
    try {
      await api.clearHistory();
      setRevision((value) => value + 1);
      toast.success(t('Historique effacé.'));
    } catch (cause) {
      toast.error(failure(cause, t('Suppression impossible')));
    } finally {
      setClearing(false);
    }
  };

  if (loading && !data) return <TracksSkeleton rows={8} />;
  if (error) return <ErrorState title={t('Historique indisponible')} error={error} onRetry={retry} />;
  if (!data || data.length === 0) {
    return (
      <EmptyState icon={History} title={t('Rien écouté pour le moment')}>
        {t('Lance un morceau : il apparaîtra ici.')}
      </EmptyState>
    );
  }
  const days = new Map<string, HistoryEntry[]>();
  for (const entry of data) {
    const label = dayLabel(entry.playedAt);
    days.set(label, [...(days.get(label) ?? []), entry]);
  }
  return (
    <>
      {[...days].map(([label, entries], index) => (
        <section key={label} className={index > 0 ? 'mt-6' : ''}>
          <div className="mb-2 flex items-baseline justify-between gap-4">
            <h2 className="text-xl font-black">{label}</h2>
            {index === 0 && (
              <button
                type="button"
                disabled={clearing}
                onClick={() => void clear()}
                className="font-bold text-danger hover:underline disabled:opacity-45"
              >
                {t('Tout effacer')}
              </button>
            )}
          </div>
          <ul className="-mx-2 md:-mx-3">
            {entries.map((entry) => (
              <HistoryRow key={entry.id} entry={entry} />
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

function StatsTab() {
  const history: AsyncState<HistoryEntry[]> = useHistory();
  const library: AsyncState<LibraryData> = useLibrary();
  const { data, loading, error, retry } = history;
  if (loading && !data) return <CardsSkeleton />;
  if (error) return <ErrorState title={t('Statistiques indisponibles')} error={error} onRetry={retry} />;
  if (!data || data.length === 0) {
    return (
      <EmptyState icon={History} title={t('Pas encore de statistiques')}>
        {t('Elles apparaîtront dès tes premières écoutes.')}
      </EmptyState>
    );
  }
  const stats = computeProfileStats(data);
  // Photo d'un artiste suivi, sinon une pochette écoutée.
  const following = useFollows.getState().following;
  const pictureOf = (name: string) =>
    following.find((artist) => artist.name === name)?.imageUrl ??
    data.find((entry) => entry.artist === name && entry.coverUrl)?.coverUrl;
  const genrePlays = data.filter((entry) => entry.genre).length;
  const liked = library.data?.liked.length ?? 0;

  return (
    <>
      <div className={TILES}>
        <StatTile gold label={t('Écoutes')} value={stats.plays} detail={data.length >= 200 ? t('Les plus récentes') : undefined} />
        <StatTile label={t('Temps d’écoute')} value={formatListening(stats.listeningMs)} />
        <StatTile label={t('Artistes')} value={stats.uniqueArtists} />
        <StatTile
          label={t('Titres différents')}
          value={stats.uniqueTracks}
          detail={liked > 0 ? t('{n} likés', { n: formatNumber(liked) }) : undefined}
        />
      </div>
      <div className="mt-9 grid gap-x-11 gap-y-9 c-2xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <section>
          <SectionTitle className="mb-4">{t('Ta semaine')}</SectionTitle>
          <Bars
            label={t('Écoutes par jour, 7 derniers jours')}
            height={250}
            data={stats.week.map(({ day, plays }) => ({
              value: plays,
              label: new Date(day).toLocaleDateString(intlLocale(), { weekday: 'short' }).replace('.', ''),
            }))}
          />
        </section>
        <section>
          <SectionTitle className="mb-2">{t('Tes artistes')}</SectionTitle>
          <ul>
            {stats.topArtists.map(({ name, plays }) => (
              <li key={name} className="flex items-center gap-3 py-2">
                <Cover imageUrl={pictureOf(name)} rounded="full" fallback="profile" className="h-[46px] w-[46px]" />
                <div className="min-w-0">
                  <p className="truncate font-bold">{name}</p>
                  <p className="text-sm text-muted">
                    {plays > 1 ? t('{n} écoutes', { n: plays }) : t('{n} écoute', { n: plays })}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
        {genrePlays > 0 && (
          <section>
            <SectionTitle className="mb-4">{t('Tes genres')}</SectionTitle>
            <div className="space-y-4">
              {stats.topGenres.map(({ name, plays }, index) => (
                <Meter
                  key={name}
                  label={name}
                  value={`${Math.round((plays / genrePlays) * 100)} %`}
                  ratio={plays / stats.topGenres[0].plays}
                  gold={index === 0}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}

function FollowersTab() {
  const user = useAuthStore((s) => s.user);
  const { following, followers, myArtist, loaded, error } = useFollows();
  const go = useRouter((s) => s.go);
  const toast = useToast();

  useEffect(() => {
    if (error) toast.error(error);
  }, [error, toast]);

  if (!loaded) return <CardsSkeleton />;
  return (
    <>
      <SectionTitle action={t('Découvrir des artistes')} onAction={() => go('search')}>
        {following.length === 0
          ? t('Tu ne suis personne')
          : following.length > 1
            ? t('Tu suis {n} artistes', { n: following.length })
            : t('Tu suis {n} artiste', { n: following.length })}
      </SectionTitle>
      {following.length === 0 ? (
        <p className="mt-2 text-muted">{t('Suis un artiste depuis sa page pour le retrouver ici.')}</p>
      ) : (
        <ul className="mt-5 grid grid-cols-2 gap-x-6 gap-y-8 c-md:grid-cols-4 c-2xl:grid-cols-6">
          {following.map((artist) => (
            <li key={artist.id} className="flex flex-col items-center gap-3 text-center">
              <MediaCard
                title={artist.name}
                shape="circle"
                imageUrl={artist.imageUrl}
                verified={artist.verified}
                onSelect={() => go('artist-page', { id: artist.id })}
                className="w-full"
              />
              <FollowButton artist={artist} />
            </li>
          ))}
        </ul>
      )}

      <SectionTitle className="mt-10">
        {myArtist && followers.length > 0
          ? followers.length > 1
            ? t('Tes {n} abonnés', { n: followers.length })
            : t('Ton premier abonné')
          : t('Tes abonnés')}
      </SectionTitle>
      {!myArtist ? (
        <>
          <p className="mt-2 max-w-xl text-subtle">
            {t('Ils apparaîtront ici quand tu auras un profil artiste.')}
          </p>
          {canPublish(user) && (
            <Button kind="soft" icon={MicVocal} onClick={() => go('artist')} className="mt-4">
              {t("Ouvrir l'espace artiste")}
            </Button>
          )}
        </>
      ) : followers.length === 0 ? (
        <p className="mt-2 text-muted">{t('Personne ne suit encore ton profil artiste.')}</p>
      ) : (
        <ul className="mt-2 grid gap-x-10 c-lg:grid-cols-2">
          {followers.map((follower) => (
            <li key={follower.id} className="flex items-center gap-3.5 border-b border-line py-3">
              <Cover imageUrl={follower.avatarUrl} rounded="full" fallback="profile" className="h-11 w-11" />
              <div className="min-w-0">
                <p className="truncate font-bold">{follower.name}</p>
                {follower.followedAt && (
                  <p className="text-sm text-muted">
                    {t('Depuis le {date}', { date: formatDate(follower.followedAt) })}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
