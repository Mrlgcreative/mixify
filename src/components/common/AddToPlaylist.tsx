import { useState } from 'react';
import { create } from 'zustand';
import { Check, Plus } from 'lucide-react';

import { api } from '../../api/musicApi';
import { useLibrary } from '../../hooks/useMusicApi';
import { t } from '../../i18n';
import { useLibraryStore } from '../../store/libraryStore';
import type { Track } from '../../types/music';
import { trackLabel } from '../../utils/trackLabel';
import { Button, Modal } from '../ui/ui';
import { NewPlaylistForm } from './NewPlaylist';
import { Skeleton } from './Skeleton';
import { useToast } from './Toast';

/** Titre à ranger : n'importe quelle liste peut ouvrir la fenêtre. */
export const usePlaylistPicker = create<{ track: Track | null }>(() => ({ track: null }));

export function AddToPlaylist() {
  const track = usePlaylistPicker((s) => s.track);
  return track ? <Picker track={track} /> : null;
}

function Picker({ track }: { track: Track }) {
  const { data, loading } = useLibrary();
  const playlistsChanged = useLibraryStore((s) => s.playlistsChanged);
  const toast = useToast();
  const [added, setAdded] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const close = () => {
    usePlaylistPicker.setState({ track: null });
    if (added.length > 0) playlistsChanged();
  };

  const add = async (id: string) => {
    setBusy(id);
    try {
      await api.addTrackToPlaylist(id, track.id);
      setAdded((list) => [...list, id]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('Ajout impossible'));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Modal title={t('Ajouter à une playlist')} onClose={close} width={440}>
      <p className="-mt-2 mb-4 truncate text-sm text-muted">{trackLabel(track).title}</p>
      {loading && !data ? (
        <div className="space-y-2">
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
        </div>
      ) : (
        <ul className="space-y-1">
          {(data?.playlists ?? []).map((playlist) => {
            const done = added.includes(playlist.id);
            return (
              <li key={playlist.id} className="flex items-center gap-3 rounded-card py-1.5">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{playlist.title}</span>
                  <span className="text-sm text-muted">{playlist.description}</span>
                </span>
                <Button
                  size="sm"
                  kind={done ? 'gold' : 'outline'}
                  icon={done ? Check : undefined}
                  busy={busy === playlist.id}
                  disabled={done || busy !== null}
                  onClick={() => void add(playlist.id)}
                >
                  {done ? t('Ajouté') : t('Ajouter')}
                </Button>
              </li>
            );
          })}
        </ul>
      )}
      <div className="mt-4">
        {creating ? (
          <NewPlaylistForm onDone={() => setCreating(false)} />
        ) : (
          <Button kind="soft" icon={Plus} onClick={() => setCreating(true)} className="bg-line">
            {t('Nouvelle playlist')}
          </Button>
        )}
      </div>
    </Modal>
  );
}
