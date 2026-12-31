import { useEffect, useState } from 'react';
import { create } from 'zustand';

import { downloadTrack, listDownloads, onDownloadsChange, removeDownload } from '../audio/offline';
import { useConfirm } from '../components/common/ConfirmDialog';
import { useToast } from '../components/common/Toast';
import { t } from '../i18n';
import { needAccount } from './guestStore';
import type { Track } from '../types/music';
import { trackLabel } from '../utils/trackLabel';

interface DownloadStore {
  tracks: Track[];
  ids: Set<string>;
  busyId: string | null;
  refresh: () => void;
}

const read = () => {
  const tracks = listDownloads().map((entry) => entry.track);
  return { tracks, ids: new Set(tracks.map((track) => track.id)) };
};

export const useDownloads = create<DownloadStore>((set) => ({
  ...read(),
  busyId: null,
  refresh: () => set(read()),
}));

/** À monter une fois : suit les téléchargements faits partout dans le site. */
export function useDownloadsSync() {
  useEffect(() => onDownloadsChange(useDownloads.getState().refresh), []);
}

/** Télécharge un titre, ou le retire après confirmation. */
export function useToggleDownload(): (track: Track) => Promise<void> {
  const ask = useConfirm();
  const toast = useToast();
  return async (track) => {
    if (!needAccount({ kind: 'account' })) return;
    const { title } = trackLabel(track);
    const saved = useDownloads.getState().ids.has(track.id);
    if (saved) {
      const ok = await ask({
        title: t('Supprimer le téléchargement de « {title} » ?', { title }),
        description: t('Le morceau ne sera plus disponible hors ligne.'),
        confirmLabel: t('Supprimer'),
        danger: true,
      });
      if (!ok) return;
    }
    useDownloads.setState({ busyId: track.id });
    try {
      if (saved) {
        await removeDownload(track.id);
        toast.success(t('Téléchargement supprimé.'));
      } else {
        await downloadTrack(track);
        toast.success(t('« {title} » disponible hors ligne.', { title }));
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('Téléchargement impossible.'));
    } finally {
      useDownloads.setState({ busyId: null });
      useDownloads.getState().refresh();
    }
  };
}

/** Télécharge plusieurs titres à la suite ; `left` compte ceux qui restent. */
export function useDownloadAll() {
  const toast = useToast();
  const [left, setLeft] = useState(0);
  const start = async (tracks: Track[]) => {
    let failed = 0;
    for (let index = 0; index < tracks.length; index += 1) {
      setLeft(tracks.length - index);
      try {
        await downloadTrack(tracks[index]);
      } catch {
        failed += 1;
      }
    }
    setLeft(0);
    useDownloads.getState().refresh();
    if (failed > 0) toast.error(t('{n} titre(s) non téléchargé(s).', { n: failed }));
    else toast.success(t('Tout est disponible hors ligne.'));
  };
  return { left, start };
}
