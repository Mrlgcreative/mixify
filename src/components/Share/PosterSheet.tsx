import { useEffect, useMemo, useState } from 'react';
import { CircleDashed, Download, Link as LinkIcon } from 'lucide-react';
import { create } from 'zustand';

import { t } from '../../i18n';
import type { ArtistProfile, Track } from '../../types/music';
import { isUpcoming } from '../../utils/artistStudio';
import { formatDate } from '../../utils/format';
import { releasePosterFile } from '../../utils/releasePoster';
import { artistShareUrl, copyText, saveFile } from '../../utils/share';
import { loadCover } from '../../utils/shareVideo';
import { coverOf } from '../../utils/track';
import { trackLabel } from '../../utils/trackLabel';
import { useToast } from '../common/Toast';
import { Button, Modal } from '../ui/ui';

/** Affiche de la sortie, prête à montrer et à envoyer. */
function usePoster(track: Track, artist: ArtistProfile) {
  const { title, artist: singer } = trackLabel(track);
  const release = isUpcoming(track.releaseAt) ? formatDate(track.releaseAt) : null;
  const cover = coverOf(track);
  const url = artistShareUrl(artist);
  const [file, setFile] = useState<File | null>(null);
  const [failed, setFailed] = useState(false);
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);
  useEffect(() => {
    let active = true;
    void loadCover(cover)
      .then((image) => releasePosterFile({ title, artist: singer, cover: image, release, url }))
      .then((made) => {
        if (active) made ? setFile(made) : setFailed(true);
      })
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, [title, singer, release, cover, url]);
  return { file, failed, preview, title, singer, url };
}

export function Poster({ track, artist }: { track: Track; artist: ArtistProfile }) {
  const { file, failed, preview, title, singer, url } = usePoster(track, artist);
  const toast = useToast();

  const send = async () => {
    if (!file) return;
    if (!navigator.canShare?.({ files: [file] })) {
      saveFile(file);
      toast.success(t('Affiche téléchargée : ajoute-la à ton statut.'));
      return;
    }
    try {
      await navigator.share({ files: [file], text: `${title} • ${singer}\n${url}` });
    } catch (error) {
      if ((error as DOMException).name !== 'AbortError') {
        toast.error(t('Le partage n’a pas abouti. Réessaie.'));
      }
    }
  };

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-stretch">
      <div className="aspect-[9/16] w-[230px] shrink-0 overflow-hidden rounded-[16px] bg-line">
        {preview && (
          <img src={preview} alt={t('Affiche de {title}', { title })} className="h-full w-full" />
        )}
      </div>
      <div className="flex w-full min-w-0 flex-col justify-center gap-3 text-left">
        <p className="leading-relaxed text-subtle">
          {failed
            ? t('L’affiche n’a pas pu être créée sur ce navigateur.')
            : t('Mets-la en statut WhatsApp ou en story. Le code ouvre ta page : on t’y écoute sans compte.')}
        </p>
        <Button icon={CircleDashed} disabled={!file} onClick={() => void send()}>
          {t('Mettre en statut')}
        </Button>
        <Button
          kind="soft"
          icon={Download}
          disabled={!file}
          onClick={() => {
            if (file) saveFile(file);
          }}
          className="!bg-line"
        >
          {t('Télécharger l’affiche')}
        </Button>
        <Button
          kind="soft"
          icon={LinkIcon}
          onClick={async () => {
            if (await copyText(url)) toast.success(t('Lien copié'));
            else toast.error(t('Copie impossible dans ce navigateur'));
          }}
          className="!bg-line"
        >
          {t('Copier mon lien')}
        </Button>
      </div>
    </div>
  );
}

/** Affiche d'un titre déjà publié, ouverte depuis la liste de l'artiste. */
export const usePosterSheet = create<{ shown: { track: Track; artist: ArtistProfile } | null }>(() => ({
  shown: null,
}));

export function PosterSheet() {
  const shown = usePosterSheet((s) => s.shown);
  if (!shown) return null;
  return (
    <Modal title={t('Affiche')} onClose={() => usePosterSheet.setState({ shown: null })} width={600}>
      <Poster {...shown} />
    </Modal>
  );
}
