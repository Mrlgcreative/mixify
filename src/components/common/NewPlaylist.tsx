import { useState, type FormEvent } from 'react';

import { api } from '../../api/musicApi';
import { t } from '../../i18n';
import { useLibraryStore } from '../../store/libraryStore';
import { Button, Modal, TextField } from '../ui/ui';
import { useToast } from './Toast';

export function NewPlaylistForm({ onDone }: { onDone: () => void }) {
  const playlistsChanged = useLibraryStore((s) => s.playlistsChanged);
  const toast = useToast();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const clean = name.trim();
    if (!clean || busy) return;
    setBusy(true);
    try {
      await api.createPlaylist(clean);
      playlistsChanged();
      toast.success(t('Playlist « {name} » créée.', { name: clean }));
      onDone();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('Création impossible'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit}>
      <TextField
        label={t('Nom de la playlist')}
        value={name}
        onChange={(event) => setName(event.target.value)}
        maxLength={80}
        data-autofocus
      />
      <div className="mt-5 flex justify-end gap-2">
        <Button kind="outline" onClick={onDone}>
          {t('Annuler')}
        </Button>
        <Button type="submit" busy={busy} disabled={!name.trim()}>
          {t('Créer')}
        </Button>
      </div>
    </form>
  );
}

export function NewPlaylistModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal title={t('Nouvelle playlist')} onClose={onClose} width={420}>
      <NewPlaylistForm onDone={onClose} />
    </Modal>
  );
}
