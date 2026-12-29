import { useState, type FormEvent } from 'react';
import { Blend, Check, Download, Ellipsis, Heart, ListMusic, Pencil, Plus, Trash2 } from 'lucide-react';

import { api } from '../api/musicApi';
import { useConfirm } from '../components/common/ConfirmDialog';
import { Cover } from '../components/common/Cover';
import { DetailHeader, DetailSkeleton, DetailTools } from '../components/common/Detail';
import { ErrorState } from '../components/common/ErrorState';
import { useToast } from '../components/common/Toast';
import { TrackList } from '../components/common/TrackList';
import { Menu } from '../components/ui/Menu';
import { Button, EmptyState, IconButton, Modal, SearchField, TextField } from '../components/ui/ui';
import { useLibrary, usePlaylist, useTracks } from '../hooks/useMusicApi';
import { t } from '../i18n';
import { useDownloads, useDownloadAll } from '../store/downloadStore';
import { useLibraryStore } from '../store/libraryStore';
import { usePlayer } from '../store/playerStore';
import { useRouter } from '../store/routerStore';
import type { Playlist, Track } from '../types/music';
import { countTracks, formatLength } from '../utils/format';
import { coverOf } from '../utils/track';
import { trackLabel } from '../utils/trackLabel';

const failure = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;

export function lengthOf(tracks: Track[]): string {
  const seconds = tracks.reduce((sum, track) => sum + track.duration, 0);
  return [countTracks(tracks.length), seconds > 0 ? formatLength(seconds) : '']
    .filter(Boolean)
    .join(' · ');
}

/** Range les titres par tempo et lance la lecture en AutoMix. */
export function MixButton({ tracks }: { tracks: Track[] }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const start = async () => {
    setBusy(true);
    try {
      const mixed = await api.createMix(tracks.slice(0, 50).map((track) => track.id), 'tempo');
      const player = usePlayer.getState();
      player.setTransitionStyle('automix');
      if (mixed[0]) await player.playTrack(mixed[0], mixed);
    } catch (error) {
      toast.error(failure(error, t('Mix impossible.')));
    } finally {
      setBusy(false);
    }
  };
  return (
    <IconButton
      icon={Blend}
      size={24}
      label={t('Lancer en mix')}
      disabled={busy || tracks.length < 2}
      active
      onClick={() => void start()}
      className={busy ? 'animate-pulse' : ''}
    />
  );
}

/** Télécharge toute la liste pour l'écouter sans connexion. */
export function DownloadAll({ tracks }: { tracks: Track[] }) {
  const ids = useDownloads((s) => s.ids);
  const { left, start } = useDownloadAll();
  const missing = tracks.filter((track) => !ids.has(track.id));
  const done = tracks.length > 0 && missing.length === 0;
  return (
    <>
      <IconButton
        icon={done ? Check : Download}
        size={23}
        active={done}
        label={done ? t('Disponible hors ligne') : t('Tout télécharger')}
        disabled={tracks.length === 0 || done || left > 0}
        onClick={() => void start(missing)}
      />
      {left > 0 && (
        <span role="status" className="text-sm font-bold">
          {t('Encore {n}', { n: left })}
        </span>
      )}
    </>
  );
}

export function LikedView() {
  const { data, loading, error, retry } = useLibrary();
  if (loading && !data) return <DetailSkeleton />;
  if (error || !data) {
    return <ErrorState title={t('Bibliothèque indisponible')} error={error} onRetry={retry} />;
  }
  const tracks = data.liked;
  return (
    <div className="pb-10">
      <DetailHeader
        tint="#7A5A12"
        kind={t('Playlist')}
        title={t('Titres likés')}
        meta={lengthOf(tracks)}
        cover={
          <span className="flex h-full w-full items-center justify-center rounded-[10px] bg-primary text-primary-contrast">
            <Heart size={84} fill="currentColor" />
          </span>
        }
      >
        <DetailTools tracks={tracks}>
          <MixButton tracks={tracks} />
          <DownloadAll tracks={tracks} />
        </DetailTools>
      </DetailHeader>
      <div className="relative mt-6 px-2 md:px-4">
        {tracks.length > 0 ? (
          <TrackList tracks={tracks} header numbered columns={['album', 'bpm']} />
        ) : (
          <EmptyState icon={Heart} title={t('Aucun titre liké')}>
            {t('Touche le cœur d’un morceau pour le garder ici.')}
          </EmptyState>
        )}
      </div>
    </div>
  );
}

function RenameModal({ playlist, onClose }: { playlist: Playlist; onClose: () => void }) {
  const playlistsChanged = useLibraryStore((s) => s.playlistsChanged);
  const toast = useToast();
  const [name, setName] = useState(playlist.title);
  const [busy, setBusy] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim() || busy) return;
    setBusy(true);
    try {
      await api.renamePlaylist(playlist.id, name.trim());
      playlistsChanged();
      toast.success(t('Playlist renommée.'));
      onClose();
    } catch (error) {
      toast.error(failure(error, t('Renommage impossible')));
      setBusy(false);
    }
  };
  return (
    <Modal title={t('Renommer la playlist')} onClose={onClose} width={420}>
      <form onSubmit={submit}>
        <TextField
          label={t('Nom de la playlist')}
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={80}
          data-autofocus
        />
        <div className="mt-5 flex justify-end gap-2">
          <Button kind="outline" onClick={onClose}>
            {t('Annuler')}
          </Button>
          <Button type="submit" busy={busy} disabled={!name.trim()}>
            {t('Enregistrer')}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

/** Ajout de titres du catalogue à la playlist ouverte. */
function AddTracksModal({ playlist, onClose }: { playlist: Playlist; onClose: () => void }) {
  const { data: catalogue, loading } = useTracks();
  const playlistsChanged = useLibraryStore((s) => s.playlistsChanged);
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [added, setAdded] = useState(() => new Set(playlist.tracks.map((track) => track.id)));
  const [busy, setBusy] = useState<string | null>(null);
  const needle = query.trim().toLowerCase();
  const found = (catalogue ?? [])
    .filter((track) => `${track.title} ${track.artist.name}`.toLowerCase().includes(needle))
    .slice(0, 60);
  const close = () => {
    onClose();
    if (added.size > playlist.tracks.length) playlistsChanged();
  };
  const add = async (track: Track) => {
    setBusy(track.id);
    try {
      await api.addTrackToPlaylist(playlist.id, track.id);
      setAdded((ids) => new Set(ids).add(track.id));
    } catch (error) {
      toast.error(failure(error, t('Ajout impossible')));
    } finally {
      setBusy(null);
    }
  };
  return (
    <Modal title={t('Ajouter des titres')} onClose={close} width={520}>
      <SearchField
        value={query}
        onChange={setQuery}
        placeholder={t('Une chanson, un artiste…')}
        className="!bg-line"
      />
      <ul className="mt-3 h-[min(420px,50dvh)]">
        {found.map((track) => {
          const done = added.has(track.id);
          const label = trackLabel(track);
          return (
            <li key={track.id} className="flex items-center gap-3 py-1.5">
              <Cover imageUrl={coverOf(track)} className="h-[42px] w-[42px]" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold">{label.title}</span>
                <span className="block truncate text-sm text-muted">{label.artist}</span>
              </span>
              <Button
                size="sm"
                kind={done ? 'gold' : 'outline'}
                icon={done ? Check : undefined}
                busy={busy === track.id}
                disabled={done || busy !== null}
                onClick={() => void add(track)}
              >
                {done ? t('Ajouté') : t('Ajouter')}
              </Button>
            </li>
          );
        })}
        {!loading && found.length === 0 && (
          <li className="py-8 text-center text-muted">{t('Aucun résultat')}</li>
        )}
      </ul>
    </Modal>
  );
}

export function PlaylistDetail({ id }: { id: string }) {
  const { data: playlist, loading, error, notFound, retry } = usePlaylist(id);
  const playlistsChanged = useLibraryStore((s) => s.playlistsChanged);
  const ask = useConfirm();
  const toast = useToast();
  const [dialog, setDialog] = useState<'rename' | 'add' | null>(null);

  if (loading && !playlist) return <DetailSkeleton />;
  if (error || !playlist) {
    return (
      <ErrorState
        title={t('Playlist indisponible')}
        error={error}
        notFound={notFound || !error}
        onRetry={retry}
      />
    );
  }
  const { tracks } = playlist;
  const cover = playlist.coverUrl ?? coverOf(tracks.find((track) => coverOf(track)));

  const remove = async () => {
    const ok = await ask({
      title: t('Supprimer « {title} » ?', { title: playlist.title }),
      description: t(
        'La playlist sera définitivement supprimée. Les morceaux restent dans le catalogue.',
      ),
      confirmLabel: t('Supprimer'),
      danger: true,
    });
    if (!ok) return;
    try {
      await api.deletePlaylist(id);
      useRouter.getState().replace({ view: 'library' });
      playlistsChanged();
      toast.success(t('Playlist supprimée.'));
    } catch (cause) {
      toast.error(failure(cause, t('Suppression impossible')));
    }
  };

  const removeTrack = async (track: Track) => {
    if (!track.playlistEntryId) return;
    const ok = await ask({
      title: t('Retirer « {title} » ?', { title: trackLabel(track).title }),
      description: t('Le morceau quitte cette playlist mais reste dans le catalogue.'),
      confirmLabel: t('Retirer'),
      danger: true,
    });
    if (!ok) return;
    try {
      await api.removeTrackFromPlaylist(track.playlistEntryId);
      playlistsChanged();
      toast.success(t('Morceau retiré de la playlist.'));
    } catch (cause) {
      toast.error(failure(cause, t('Retrait impossible')));
    }
  };

  return (
    <div className="pb-10">
      <DetailHeader
        coverUrl={cover}
        kind={t('Playlist')}
        title={playlist.title}
        meta={lengthOf(tracks)}
        cover={<Cover imageUrl={cover} className="h-full w-full !rounded-[10px]" />}
      >
        <DetailTools tracks={tracks}>
          <MixButton tracks={tracks} />
          <DownloadAll tracks={tracks} />
          <IconButton icon={Plus} size={24} label={t('Ajouter des titres')} onClick={() => setDialog('add')} />
          <Menu
            label={t('Actions pour {title}', { title: playlist.title })}
            trigger={<Ellipsis size={24} />}
            className="flex h-10 w-10 items-center justify-center rounded-full opacity-75 hover:opacity-100"
            items={[
              { label: t('Renommer la playlist'), icon: Pencil, onSelect: () => setDialog('rename') },
              {
                label: t('Supprimer la playlist'),
                icon: Trash2,
                danger: true,
                onSelect: () => void remove(),
              },
            ]}
          />
        </DetailTools>
      </DetailHeader>
      <div className="relative mt-6 px-2 md:px-4">
        {tracks.length > 0 ? (
          <TrackList
            tracks={tracks}
            header
            numbered
            columns={['album', 'bpm']}
            onRemove={(track) => void removeTrack(track)}
          />
        ) : (
          <EmptyState
            icon={ListMusic}
            title={t('Playlist vide')}
            action={
              <Button icon={Plus} onClick={() => setDialog('add')}>
                {t('Ajouter des titres')}
              </Button>
            }
          />
        )}
      </div>
      {dialog === 'rename' && <RenameModal playlist={playlist} onClose={() => setDialog(null)} />}
      {dialog === 'add' && <AddTracksModal playlist={playlist} onClose={() => setDialog(null)} />}
    </div>
  );
}
