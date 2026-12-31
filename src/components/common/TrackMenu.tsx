import {
  Disc3,
  Download,
  Ellipsis,
  ListEnd,
  ListPlus,
  MicVocal,
  Share2,
  Trash2,
} from 'lucide-react';

import { t } from '../../i18n';
import { useDownloads, useToggleDownload } from '../../store/downloadStore';
import { needAccount } from '../../store/guestStore';
import { usePlayer } from '../../store/playerStore';
import { useRouter } from '../../store/routerStore';
import { useShare } from '../../store/shareStore';
import type { Track } from '../../types/music';
import { hasArtistPage } from '../../utils/track';
import { trackLabel } from '../../utils/trackLabel';
import { Menu, type MenuItem } from '../ui/Menu';
import { usePlaylistPicker } from './AddToPlaylist';
import { useToast } from './Toast';

/** « … » d'un titre : file, playlist, partage, hors ligne, album, artiste. */
export function TrackMenu({
  track,
  onRemove,
  size = 20,
  className = '',
}: {
  track: Track;
  onRemove?: () => void;
  size?: number;
  className?: string;
}) {
  const saved = useDownloads((s) => s.ids.has(track.id));
  const toggleDownload = useToggleDownload();
  const toast = useToast();
  const go = useRouter((s) => s.go);
  const { title } = trackLabel(track);

  const items: MenuItem[] = [
    {
      label: t("Ajouter à la file d'attente"),
      icon: ListEnd,
      onSelect: () => {
        usePlayer.getState().addToQueue(track);
        toast.success(t('Ajouté à la file d’attente.'));
      },
    },
    {
      label: t('Ajouter à une playlist'),
      icon: ListPlus,
      onSelect: () => {
        if (needAccount({ kind: 'account' })) usePlaylistPicker.setState({ track });
      },
    },
    { label: t('Partager'), icon: Share2, onSelect: () => useShare.getState().open(track) },
    {
      label: saved ? t('Supprimer le téléchargement') : t('Écouter hors ligne'),
      icon: Download,
      onSelect: () => void toggleDownload(track),
    },
  ];
  if (track.album) {
    items.push({
      label: t("Voir l'album"),
      icon: Disc3,
      onSelect: () => go('album', { id: track.album?.id }),
    });
  }
  if (hasArtistPage(track)) {
    items.push({
      label: t("Voir l'artiste"),
      icon: MicVocal,
      onSelect: () => go('artist-page', { id: track.artist.id }),
    });
  }
  if (onRemove) {
    items.push({
      label: t('Retirer de la playlist'),
      icon: Trash2,
      onSelect: onRemove,
      danger: true,
    });
  }

  return (
    <Menu
      label={t('Actions pour {title}', { title })}
      items={items}
      trigger={<Ellipsis size={size} />}
      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition ${className}`}
    />
  );
}
