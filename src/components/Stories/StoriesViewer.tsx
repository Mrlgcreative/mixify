import { useEffect, useMemo, useRef, useState } from 'react';
import { BicepsFlexed, Music2, Send, X } from 'lucide-react';

import { api } from '../../api/musicApi';
import type { Story, StoryComment } from '../../types/music';
import { Cover } from '../common/Cover';
import { useToast } from '../common/Toast';
import { useAuthStore } from '../../store/authStore';
import { usePlayer } from '../../store/playerStore';

/** Une story dure 30 s, puis passe à la suivante. */
const STORY_MS = 30_000;

function age(iso: string): string {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (minutes < 1) return "à l'instant";
  if (minutes < 60) return `il y a ${minutes} min`;
  return `il y a ${Math.floor(minutes / 60)} h`;
}

interface StoriesViewerProps {
  stories: Story[];
  /** Index de départ dans la liste fournie. */
  start: number;
  onClose: () => void;
}

/** Lecteur plein écran : image + extrait 30 s, puis story suivante. */
export function StoriesViewer({ stories, start, onClose }: StoriesViewerProps) {
  const [index, setIndex] = useState(start);
  const [progress, setProgress] = useState(0);
  // État local des forces : évite de recharger les stories après chaque clic.
  const [forces, setForces] = useState<Record<string, { forced: boolean; count: number }>>({});
  const [forcing, setForcing] = useState(false);
  const [comments, setComments] = useState<StoryComment[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  // La saisie met la story en pause : on ne perd pas son commentaire.
  const typingRef = useRef(false);
  const commentsRef = useRef<HTMLDivElement>(null);
  const user = useAuthStore((s) => s.user);
  const toast = useToast();
  const playTrack = usePlayer((s) => s.playTrack);
  const pause = usePlayer((s) => s.pause);

  const story = stories[index] ?? stories[stories.length - 1];

  const advance = () => {
    setProgress(0);
    setDraft('');
    if (index + 1 < stories.length) setIndex(index + 1);
    else onClose();
  };
  const back = () => {
    setProgress(0);
    setDraft('');
    setIndex((current) => Math.max(0, current - 1));
  };

  // Échap ferme, flèches naviguent.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      else if (event.key === 'ArrowRight') advance();
      else if (event.key === 'ArrowLeft') back();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  useEffect(() => {
    if (!story) return;
    const track = story.track;
    if (track) {
      // L'extrait démarre à la séquence choisie par l'artiste.
      void (async () => {
        await playTrack(track);
        if (story.excerptStartMs > 0) {
          usePlayer.getState().seek(story.excerptStartMs / 1000);
        }
      })();
    }
    // Temps accumulé : la saisie d'un commentaire suspend le compte à rebours.
    let elapsed = 0;
    let last = Date.now();
    const timer = window.setInterval(() => {
      const now = Date.now();
      if (typingRef.current) {
        last = now;
        return;
      }
      elapsed += now - last;
      last = now;
      setProgress(Math.min(1, elapsed / STORY_MS));
      if (elapsed >= STORY_MS) {
        window.clearInterval(timer);
        advance();
      }
    }, 100);
    return () => {
      window.clearInterval(timer);
      // Coupe l'extrait en quittant ou en passant à la story suivante,
      // même si la lecture était encore en train de charger.
      if (track) pause();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- relancé par story uniquement
  }, [story?.id]);

  // Commentaires de la story affichée, rafraîchis comme un chat de live.
  useEffect(() => {
    if (!story) return;
    let stopped = false;
    const load = () => {
      api
        .getStoryComments(story.id)
        .then((next) => {
          if (!stopped) setComments(next);
        })
        .catch(() => undefined);
    };
    load();
    const timer = window.setInterval(load, 4000);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- relancé par story
  }, [story?.id]);

  // Le chat colle en bas à mesure que les commentaires arrivent.
  useEffect(() => {
    const el = commentsRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [comments]);

  const segments = useMemo(
    () =>
      stories.map((item, i) => (
        <div key={item.id} className="h-1 flex-1 overflow-hidden rounded-full bg-white/30">
          <div
            className="h-full bg-white"
            style={{ width: i < index ? '100%' : i === index ? `${progress * 100}%` : '0%' }}
          />
        </div>
      )),
    [stories, index, progress],
  );

  if (!story) return null;

  const force = forces[story.id] ?? { forced: story.forced, count: story.forceCount };
  const sendComment = async () => {
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    try {
      const comment = await api.addStoryComment(story.id, text);
      setComments((prev) => [...prev, comment]);
      setDraft('');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Commentaire impossible.');
    } finally {
      setSending(false);
    }
  };

  const giveForce = async () => {
    if (forcing) return;
    if (!user) {
      toast.info('Connecte-toi pour donner la force.');
      return;
    }
    setForcing(true);
    try {
      const result = await api.giveStoryForce(story.id);
      setForces((prev) => ({ ...prev, [story.id]: result }));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Force impossible.');
    } finally {
      setForcing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-black"
      role="dialog"
      aria-modal="true"
      aria-label={`Story de ${story.artistName}`}
    >
      <img src={story.imageUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/70 via-transparent to-black/80" />

      <div className="relative flex flex-col gap-3 p-4">
        <div className="flex gap-1">{segments}</div>
        <div className="flex items-center gap-3">
          <Cover
            seed={story.artistId}
            title={story.artistName}
            imageUrl={story.artistImage}
            rounded="full"
            className="h-9 w-9 text-xs"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{story.artistName}</p>
            <p className="text-xs text-white/70">{age(story.createdAt)}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="rounded-full p-2 text-white transition hover:bg-white/10"
          >
            <X size={20} />
          </button>
        </div>
      </div>

      {/* Zones de tap gauche/droite, sous les contrôles du haut et du bas. */}
      <div className="relative flex flex-1">
        <button type="button" onClick={back} aria-label="Story précédente" className="flex-1" />
        <button type="button" onClick={advance} aria-label="Story suivante" className="flex-1" />
      </div>

      <div className="relative flex flex-col gap-2 p-4 pb-6">
        {story.caption && <p className="text-sm font-medium text-white">{story.caption}</p>}
        {comments.length > 0 && (
          <div
            ref={commentsRef}
            className="flex max-h-[150px] flex-col gap-1.5 overflow-y-auto"
            aria-live="polite"
          >
            {comments.map((comment) => (
              <p
                key={comment.id}
                className="max-w-full self-start rounded-2xl bg-black/45 px-2.5 py-1 text-xs text-white"
              >
                <span className="font-semibold">{comment.name}</span> {comment.body}
              </p>
            ))}
          </div>
        )}
        <div className="flex items-center justify-between gap-3">
          {story.track ? (
            <div className="flex min-w-0 items-center gap-2 rounded-full bg-black/50 px-3 py-1.5">
              <Music2 size={14} className="flex-none text-primary" />
              <span className="truncate text-xs text-white">{story.track.title}</span>
            </div>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={() => void giveForce()}
            disabled={forcing}
            aria-pressed={force.forced}
            aria-label={force.forced ? 'Retirer la force' : 'Donner la force à cette story'}
            className={`flex flex-none items-center gap-1.5 rounded-full border px-3 py-1.5 transition disabled:opacity-60 ${
              force.forced
                ? 'border-primary bg-primary text-primary-contrast'
                : 'border-primary/55 bg-black/45 text-primary hover:bg-black/60'
            }`}
          >
            <BicepsFlexed size={17} strokeWidth={2.4} />
            <span className="text-[13px] font-bold">{force.count}</span>
          </button>
        </div>
        <div className="flex items-center gap-2">
          <input
            key={story.id}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onFocus={() => {
              typingRef.current = true;
            }}
            onBlur={() => {
              typingRef.current = false;
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') void sendComment();
            }}
            maxLength={280}
            placeholder="Commenter la story…"
            aria-label="Commenter la story"
            className="h-10 min-w-0 flex-1 rounded-full border border-white/20 bg-black/50 px-3.5 text-[13px] text-white placeholder:text-white/55 focus:outline-none focus:ring-1 focus:ring-primary"
          />
          <button
            type="button"
            onClick={() => void sendComment()}
            disabled={!draft.trim() || sending}
            aria-label="Envoyer le commentaire"
            className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-primary text-primary-contrast transition disabled:opacity-40"
          >
            <Send size={17} />
          </button>
        </div>
      </div>
    </div>
  );
}
