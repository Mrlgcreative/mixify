import { useEffect, useState } from 'react';
import {
  Camera,
  Check,
  Copy,
  Ghost,
  Instagram,
  Link2,
  Loader2,
  MessageCircle,
  MessageSquare,
  Music2,
  Video,
  X,
} from 'lucide-react';

import { Cover } from '../common/Cover';
import { useToast } from '../common/Toast';
import { Logo } from '../Logo/Logo';
import { useShare } from '../../store/shareStore';
import {
  trackShareMessage,
  trackShareUrl,
  whatsAppShareLink,
} from '../../utils/share';
import { generateShareVideo, shareVideoFile } from '../../utils/shareVideo';
import type { Track } from '../../types/music';

type ShareTarget =
  | 'copy'
  | 'whatsapp'
  | 'status'
  | 'sms'
  | 'tiktok'
  | 'snapchat'
  | 'instagram'
  | 'story'
  | 'video';

/** Mêmes options que la feuille de partage mobile. */
const TILES: Array<{ id: ShareTarget; label: string; icon: typeof Link2 }> = [
  { id: 'copy', label: 'Copier le lien', icon: Link2 },
  { id: 'whatsapp', label: 'WhatsApp', icon: MessageCircle },
  { id: 'status', label: 'Statut WhatsApp', icon: MessageCircle },
  { id: 'sms', label: 'SMS', icon: MessageSquare },
  { id: 'tiktok', label: 'TikTok', icon: Music2 },
  { id: 'snapchat', label: 'Snapchat', icon: Ghost },
  { id: 'instagram', label: 'Instagram', icon: Instagram },
  { id: 'story', label: 'Story Instagram', icon: Camera },
  { id: 'video', label: 'Extrait vidéo', icon: Video },
];

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** Partage système (feuille du téléphone) avec le texte du morceau. */
async function shareSystem(track: Track): Promise<boolean> {
  if (!navigator.share) return false;
  try {
    await navigator.share({
      title: track.title,
      text: trackShareMessage(track),
      url: trackShareUrl(track),
    });
    return true;
  } catch (error) {
    // Annulation par l'utilisateur : rien à faire, pas de repli.
    return (error as DOMException)?.name === 'AbortError';
  }
}

/** Story : image de pochette + texte si le navigateur accepte les fichiers. */
async function shareStory(track: Track): Promise<boolean> {
  const coverUrl = track.album?.coverUrl ?? track.coverUrl;
  if (navigator.share && navigator.canShare && coverUrl) {
    try {
      const response = await fetch(coverUrl);
      if (response.ok) {
        const blob = await response.blob();
        const ext = (blob.type.split('/')[1] || 'jpg').split('+')[0];
        const file = new File([blob], `mixify-${track.id}.${ext}`, {
          type: blob.type || 'image/jpeg',
        });
        const data = {
          files: [file],
          title: track.title,
          text: trackShareMessage(track),
        };
        if (navigator.canShare(data)) {
          await navigator.share(data);
          return true;
        }
      }
    } catch {
      /* repli sur le partage texte */
    }
  }
  return shareSystem(track);
}

/** Feuille de partage web : aperçu du morceau + les options de l'app mobile. */
export function ShareSheet() {
  const track = useShare((s) => s.track);
  const close = useShare((s) => s.close);
  const toast = useToast();
  const [busy, setBusy] = useState<ShareTarget | null>(null);
  const [progress, setProgress] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
    setBusy(null);
    setProgress(0);
    if (!track) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [track, close]);

  if (!track) return null;

  const url = trackShareUrl(track);

  const copyLink = async (): Promise<boolean> => {
    const ok = await copyText(url);
    if (ok) setCopied(true);
    return ok;
  };

  const run = async (target: ShareTarget) => {
    if (busy) return;
    setBusy(target);
    try {
      switch (target) {
        case 'copy':
          if (await copyLink()) toast.success('Lien copié');
          else toast.error('Copie impossible dans ce navigateur');
          break;
        case 'whatsapp':
        case 'status': {
          const link = await whatsAppShareLink(track);
          window.open(link, '_blank', 'noopener,noreferrer');
          break;
        }
        case 'sms':
          window.location.href = `sms:?body=${encodeURIComponent(trackShareMessage(track))}`;
          break;
        case 'story':
          if (!(await shareStory(track))) {
            if (await copyLink()) toast.info('Lien copié : colle-le dans ta story');
            else toast.error('Copie impossible dans ce navigateur');
          }
          break;
        case 'video': {
          setProgress(0);
          const video = await generateShareVideo(track, setProgress);
          if (!video) {
            toast.error('Extrait vidéo impossible sur ce navigateur');
            return;
          }
          const outcome = await shareVideoFile(track, video);
          if (outcome === 'downloaded') toast.success('Vidéo téléchargée');
          else if (outcome === 'shared') toast.success('Vidéo partagée');
          break;
        }
        default: {
          // TikTok, Snapchat, Instagram : la feuille système du téléphone si
          // elle existe, sinon on copie le lien à coller dans l'app.
          if (!(await shareSystem(track))) {
            if (await copyLink()) toast.info('Lien copié : colle-le dans l’application');
            else toast.error('Copie impossible dans ce navigateur');
          }
        }
      }
      if (target !== 'copy') close();
    } finally {
      setBusy(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[110] flex items-end justify-center sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label="Partager le morceau"
    >
      <button
        type="button"
        aria-label="Fermer le partage"
        onClick={close}
        className="absolute inset-0 cursor-default bg-black/60 backdrop-blur-sm"
      />

      <div className="glass relative w-full max-w-md rounded-t-[24px] p-4 pb-[calc(16px+env(safe-area-inset-bottom))] sm:m-4 sm:rounded-[24px] sm:pb-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">Partager</h2>
          <button
            type="button"
            onClick={close}
            aria-label="Fermer"
            className="rounded-full p-1 text-muted transition hover:text-white"
          >
            <X size={16} />
          </button>
        </div>

        {/* Aperçu : même composition que la carte de partage (pochette, textes, marque). */}
        <div className="flex items-center gap-3">
          <Cover
            seed={track.id}
            title={track.title}
            imageUrl={track.album?.coverUrl ?? track.coverUrl}
            className="h-14 w-14 shrink-0 rounded-card"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{track.title}</p>
            <p className="truncate text-xs text-muted">{track.artist.name}</p>
            {track.album?.title ? (
              <p className="truncate text-[11px] text-subtle/60">{track.album.title}</p>
            ) : null}
          </div>
          <Logo size={16} withWordmark={false} />
        </div>

        <div className="mt-3 flex items-center gap-2 rounded-full border border-line bg-elevated px-3 py-2">
          <Link2 size={13} className="shrink-0 text-muted" />
          <span className="min-w-0 flex-1 truncate text-[11px] text-subtle">{url}</span>
          <button
            type="button"
            onClick={() => void copyLink()}
            aria-label="Copier le lien du morceau"
            className="text-muted transition hover:text-white"
          >
            {copied ? <Check size={14} className="text-primary" /> : <Copy size={14} />}
          </button>
        </div>

        <div className="mt-3 grid grid-cols-4 gap-1">
          {TILES.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => void run(id)}
              disabled={busy !== null}
              className="group flex flex-col items-center gap-1.5 rounded-card px-1 py-2 text-center transition hover:bg-white/5 disabled:opacity-60"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/5 text-subtle transition group-hover:text-white">
                {busy === id ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Icon size={18} />
                )}
              </span>
              <span className="text-[10px] leading-tight text-muted transition group-hover:text-white">
                {label}
              </span>
            </button>
          ))}
        </div>

        {busy === 'video' && (
          <p className="mt-2 flex items-center gap-2 text-[11px] text-muted" aria-live="polite">
            <Loader2 size={12} className="animate-spin" />
            Génération de l’extrait vidéo… {Math.round(progress * 100)}%
          </p>
        )}
      </div>
    </div>
  );
}
