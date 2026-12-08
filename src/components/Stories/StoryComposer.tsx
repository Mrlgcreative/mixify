import { useState } from 'react';
import { Check, ImagePlus, Loader2, X } from 'lucide-react';

import { api } from '../../api/musicApi';
import { useMyArtist } from '../../hooks/useMusicApi';
import { useToast } from '../common/Toast';
import { Cover } from '../common/Cover';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
/** Durée de l'extrait joué dans une story. */
const EXCERPT_SECONDS = 30;

const mmss = (value: number) =>
  `${Math.floor(value / 60)}:${String(Math.floor(value % 60)).padStart(2, '0')}`;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/** Composition d'une story : une image, un morceau, une légende. */
export function StoryComposer({
  onClose,
  onPublished,
}: {
  onClose: () => void;
  onPublished: () => void;
}) {
  const toast = useToast();
  const { data: dashboard } = useMyArtist();
  const [imageUrl, setImageUrl] = useState('');
  const [trackId, setTrackId] = useState('');
  /** Début de l'extrait, en secondes. */
  const [excerptStart, setExcerptStart] = useState(0);
  const [caption, setCaption] = useState('');
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);

  const tracks = dashboard?.tracks ?? [];
  const selectedTrack = tracks.find((track) => track.id === trackId);
  // Durée absente sur certains morceaux : on laisse quand même choisir,
  // le serveur bornera s'il connaît la durée.
  const knownDuration = (selectedTrack?.duration ?? 0) > 0;
  const maxExcerptStart = knownDuration
    ? Math.max(0, (selectedTrack?.duration ?? 0) - EXCERPT_SECONDS)
    : 600;

  const pickImage = async (file: File | undefined) => {
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) {
      toast.error('Formats acceptés : jpg, png, webp.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error('La limite est de 5 Mo par image.');
      return;
    }
    setUploading(true);
    try {
      setImageUrl(await api.uploadImage(file, 'stories'));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Envoi impossible.');
    } finally {
      setUploading(false);
    }
  };

  const submit = async () => {
    if (!imageUrl || !trackId || busy) return;
    setBusy(true);
    try {
      await api.publishStory({
        imageUrl,
        trackId,
        caption: caption.trim() || undefined,
        excerptStartMs: Math.round(excerptStart * 1000),
      });
      toast.success('Story publiée, visible 24 h.');
      onPublished();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Publication impossible.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Nouvelle story"
    >
      <div className="max-h-full w-full max-w-md overflow-y-auto rounded-panel bg-panel p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-white">Nouvelle story</h2>
            <p className="text-xs text-muted">Visible 24 h · extrait de 30 s</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="rounded-full p-1 text-muted transition hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        <label className="mt-4 block cursor-pointer">
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(event) => void pickImage(event.target.files?.[0])}
          />
          {imageUrl ? (
            <img
              src={imageUrl}
              alt="Aperçu de l’image de la story"
              className="h-48 w-full rounded-card object-cover"
            />
          ) : (
            <span className="flex h-32 flex-col items-center justify-center gap-2 rounded-card border border-dashed border-white/20 text-muted">
              {uploading ? <Loader2 size={22} className="animate-spin text-primary" /> : <ImagePlus size={22} className="text-primary" />}
              {uploading ? 'Envoi de l’image…' : 'Choisir une image'}
            </span>
          )}
        </label>

        <h3 className="mb-2 mt-4 text-sm font-semibold text-white">Morceau</h3>
        {tracks.length === 0 ? (
          <p className="text-sm text-muted">Aucun morceau publié pour l’instant.</p>
        ) : (
          <div className="flex max-h-40 flex-col gap-1 overflow-y-auto">
            {tracks.map((track) => {
              const selected = trackId === track.id;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => {
                    setTrackId(track.id);
                    setExcerptStart(0);
                  }}
                  aria-pressed={selected}
                  className={`flex items-center gap-2 rounded-card p-2 text-left transition ${
                    selected ? 'bg-primary/10' : 'hover:bg-white/5'
                  }`}
                >
                  <Cover
                    seed={track.id}
                    title={track.title}
                    imageUrl={track.coverUrl}
                    className="h-9 w-9 text-xs"
                  />
                  <span className="min-w-0 flex-1 truncate text-sm text-white">{track.title}</span>
                  {selected && <Check size={16} className="text-primary" />}
                </button>
              );
            })}
          </div>
        )}

        {selectedTrack && (
          <>
            <h3 className="mb-2 mt-4 text-sm font-semibold text-white">Séquence de l’extrait</h3>
            <p className="mb-2 text-xs text-muted">
              {!knownDuration
                ? `${mmss(excerptStart)} → ${mmss(excerptStart + EXCERPT_SECONDS)} (durée inconnue)`
                : selectedTrack.duration <= EXCERPT_SECONDS
                  ? 'Morceau de moins de 30 s : extrait complet'
                  : `${mmss(excerptStart)} → ${mmss(excerptStart + EXCERPT_SECONDS)} sur ${mmss(selectedTrack.duration)}`}
            </p>
            {maxExcerptStart > 0 && (
              <input
                type="range"
                min={0}
                max={maxExcerptStart}
                step={1}
                value={excerptStart}
                onChange={(event) => setExcerptStart(Number(event.target.value))}
                aria-label="Début de l’extrait"
                className="w-full accent-primary"
              />
            )}
          </>
        )}

        <h3 className="mb-2 mt-4 text-sm font-semibold text-white">Légende (optionnel)</h3>
        <input
          value={caption}
          onChange={(event) => setCaption(event.target.value)}
          maxLength={200}
          placeholder="Un mot sur cette story…"
          className="w-full rounded-card bg-card px-3 py-2 text-sm text-white placeholder:text-muted focus:outline-none focus:ring-1 focus:ring-primary"
        />

        <button
          type="button"
          onClick={() => void submit()}
          disabled={!imageUrl || !trackId || busy}
          className="mt-5 flex h-11 w-full items-center justify-center rounded-full bg-primary font-bold text-primary-contrast transition enabled:hover:scale-[1.01] disabled:opacity-40"
        >
          {busy ? <Loader2 size={18} className="animate-spin" /> : 'Publier'}
        </button>
      </div>
    </div>
  );
}
