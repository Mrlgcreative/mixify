import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BicepsFlexed,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Pause,
  Play,
  Send,
  X,
} from 'lucide-react';

import { api } from '../../api/musicApi';
import { tintStyle, useCoverPalette } from '../../hooks/useCoverPalette';
import { t } from '../../i18n';
import { useAuthStore } from '../../store/authStore';
import { usePlayer } from '../../store/playerStore';
import type { Story, StoryComment } from '../../types/music';
import { timeAgo } from '../../utils/format';
import { trackLabel } from '../../utils/trackLabel';
import { Cover } from '../common/Cover';
import { LikeButton } from '../common/LikeButton';
import { useToast } from '../common/Toast';
import { IconButton } from '../ui/ui';

/** Une story dure 30 s, puis passe à la suivante. */
const STORY_MS = 30_000;
const PILL =
  'inline-flex h-[50px] items-center justify-center gap-2 rounded-full px-4 font-bold transition active:scale-[0.98]';

const failure = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;

/** Commentaires de la story, rafraîchis tant qu'elle est affichée. */
function useComments(storyId: string) {
  const [comments, setComments] = useState<StoryComment[]>([]);
  useEffect(() => {
    let stopped = false;
    setComments([]);
    const load = () =>
      api
        .getStoryComments(storyId)
        .then((next) => {
          if (!stopped) setComments(next);
        })
        .catch(() => undefined);
    void load();
    const timer = window.setInterval(load, 4000);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [storyId]);
  return { comments, add: (comment: StoryComment) => setComments((list) => [...list, comment]) };
}

function Comments({
  storyId,
  comments,
  onAdd,
  onClose,
}: {
  storyId: string;
  comments: StoryComment[];
  onAdd: (comment: StoryComment) => void;
  onClose: () => void;
}) {
  const toast = useToast();
  const user = useAuthStore((s) => s.user);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [comments]);

  const send = async () => {
    const text = draft.trim();
    if (!text || sending) return;
    if (!user) {
      toast.info(t('Connecte-toi pour commenter.'));
      return;
    }
    setSending(true);
    try {
      onAdd(await api.addStoryComment(storyId, text));
      setDraft('');
    } catch (error) {
      toast.error(failure(error, t('Commentaire impossible.')));
    } finally {
      setSending(false);
    }
  };

  return (
    <section
      aria-label={t('Commentaires')}
      className="absolute inset-x-0 bottom-0 z-20 flex h-[62%] animate-sheet-in flex-col rounded-t-[18px] bg-[#1c1c1f] p-4 pb-[max(16px,env(safe-area-inset-bottom))]"
    >
      <header className="flex items-center justify-between">
        <h2 className="text-lg font-black">{t('Commentaires')}</h2>
        <IconButton icon={X} label={t('Fermer les commentaires')} onClick={onClose} className="-mr-2" />
      </header>
      <ul ref={list} aria-live="polite" className="scrollbar-thin min-h-0 flex-1 space-y-3 overflow-y-auto py-3">
        {comments.map((comment) => (
          <li key={comment.id} className="flex gap-2.5">
            <Cover imageUrl={comment.avatarUrl} rounded="full" fallback="profile" className="h-8 w-8" />
            <p className="min-w-0 break-words text-[15px]">
              <span className="font-bold">{comment.name}</span> {comment.body}
            </p>
          </li>
        ))}
        {comments.length === 0 && (
          <li className="py-8 text-center text-[15px] opacity-70">{t('Sois le premier avis sur cette story.')}</li>
        )}
      </ul>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void send();
        }}
        className="flex gap-2"
      >
        <input
          value={draft}
          autoFocus
          onChange={(event) => setDraft(event.target.value)}
          maxLength={280}
          placeholder={t('Commenter la story…')}
          aria-label={t('Commenter la story')}
          className="h-11 min-w-0 flex-1 rounded-full bg-[#2a2a2e] px-4 text-[15px] placeholder:text-[#a7a39b] focus:outline-none focus:ring-2 focus:ring-[#f5f1e8]"
        />
        <button
          type="submit"
          disabled={!draft.trim() || sending}
          aria-label={t('Envoyer le commentaire')}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-contrast disabled:opacity-40"
        >
          <Send size={18} />
        </button>
      </form>
    </section>
  );
}

interface StoriesViewerProps {
  stories: Story[];
  /** Index de départ dans la liste fournie. */
  start: number;
  onClose: () => void;
}

/** Lecteur de stories : image et extrait de 30 s, puis la suivante. */
export function StoriesViewer({ stories, start, onClose }: StoriesViewerProps) {
  const [index, setIndex] = useState(start);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [talking, setTalking] = useState(false);
  // Forces gardées ici : pas besoin de recharger les stories à chaque clic.
  const [forces, setForces] = useState<Record<string, { forced: boolean; count: number }>>({});
  const [forcing, setForcing] = useState(false);
  const story = stories[Math.min(index, stories.length - 1)];
  const user = useAuthStore((s) => s.user);
  const toast = useToast();
  const palette = useCoverPalette(story.imageUrl);
  const { comments, add } = useComments(story.id);
  const box = useRef<HTMLDivElement>(null);
  /** Pause ou commentaires ouverts : le compte à rebours s'arrête. */
  const held = useRef(false);
  held.current = paused || talking;
  /** La chanson continue après la fermeture (« Écouter en entier »). */
  const keepPlaying = useRef(false);

  const show = (next: number) => {
    setProgress(0);
    setPaused(false);
    setTalking(false);
    if (next >= stories.length) onClose();
    else setIndex(Math.max(0, next));
  };
  const togglePause = () => {
    if (story.track) {
      const player = usePlayer.getState();
      if (paused === player.isPlaying) {
        /* le lecteur est déjà dans l'état voulu */
      } else if (paused) void player.toggle();
      else player.pause();
    }
    setPaused(!paused);
  };

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    box.current?.focus();
    return () => before?.focus();
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (event.key === 'Escape') {
        if (talking) setTalking(false);
        else onClose();
        return;
      }
      if (target?.tagName === 'INPUT') return;
      if (event.key === 'ArrowRight') show(index + 1);
      else if (event.key === 'ArrowLeft') show(index - 1);
      else if (event.key === ' ' && target?.tagName !== 'BUTTON') {
        event.preventDefault();
        togglePause();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  useEffect(() => {
    const { track } = story;
    let left = false;
    keepPlaying.current = false;
    if (track) {
      void (async () => {
        await usePlayer.getState().playTrack(track);
        const player = usePlayer.getState();
        // Story quittée pendant le chargement : l'extrait ne doit pas partir.
        if (left) {
          if (!keepPlaying.current && player.currentTrack?.id === track.id) player.pause();
        } else if (story.excerptStartMs > 0) player.seek(story.excerptStartMs / 1000);
      })();
    }
    let elapsed = 0;
    let previous = Date.now();
    const timer = window.setInterval(() => {
      const now = Date.now();
      if (!held.current) elapsed += now - previous;
      previous = now;
      setProgress(Math.min(1, elapsed / STORY_MS));
      if (elapsed >= STORY_MS) {
        window.clearInterval(timer);
        show(index + 1);
      }
    }, 100);
    return () => {
      left = true;
      window.clearInterval(timer);
      if (track && !keepPlaying.current) usePlayer.getState().pause();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- relancé par story uniquement
  }, [story.id]);

  const force = forces[story.id] ?? { forced: story.forced, count: story.forceCount };
  const giveForce = async () => {
    if (!user) {
      toast.info(t('Connecte-toi pour donner la force.'));
      return;
    }
    setForcing(true);
    try {
      const result = await api.giveStoryForce(story.id);
      setForces((list) => ({ ...list, [story.id]: result }));
    } catch (error) {
      toast.error(failure(error, t('Force impossible.')));
    } finally {
      setForcing(false);
    }
  };

  const listenFully = () => {
    keepPlaying.current = true;
    const player = usePlayer.getState();
    player.seek(0);
    if (!player.isPlaying) void player.toggle();
    onClose();
  };

  const label = story.track && trackLabel(story.track);
  const neighbour = (offset: -1 | 1) => {
    const other = stories[index + offset];
    const Icon = offset < 0 ? ChevronLeft : ChevronRight;
    return (
      <div className="hidden h-[460px] w-[318px] shrink-0 items-center lg:flex">
        {other && (
          <button
            type="button"
            onClick={() => show(index + offset)}
            aria-label={offset < 0 ? t('Story précédente') : t('Story suivante')}
            className={`flex h-full w-full items-center gap-5 ${offset < 0 ? '' : 'flex-row-reverse'}`}
          >
            <img src={other.imageUrl} alt="" className="h-full w-[260px] rounded-[18px] object-cover opacity-45" />
            <Icon size={34} className="shrink-0" />
          </button>
        )}
      </div>
    );
  };

  return createPortal(
    <div
      ref={box}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={t('Story de {name}', { name: story.artistName })}
      style={tintStyle(palette)}
      className="tint-stage on-dark fixed inset-0 z-[80] flex items-center justify-center gap-5 outline-none"
    >
      <IconButton
        icon={X}
        size={28}
        label={t('Fermer')}
        onClick={onClose}
        className="!absolute right-6 top-5 hidden sm:inline-flex"
      />
      {neighbour(-1)}
      <article className="tint-panel relative flex h-full w-full shrink-0 flex-col overflow-hidden sm:h-[min(760px,94dvh)] sm:w-[420px] sm:rounded-[22px]">
        <div className="flex gap-[5px] px-[18px] pb-3 pt-[max(16px,env(safe-area-inset-top))]">
          {stories.map((item, position) => (
            <span key={item.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
              <span
                className="block h-full rounded-full bg-[#f5f1e8]"
                style={{ width: position < index ? '100%' : position === index ? `${progress * 100}%` : 0 }}
              />
            </span>
          ))}
        </div>
        <header className="flex items-center gap-3 px-[18px] pb-3.5">
          <Cover imageUrl={story.artistImage} rounded="full" fallback="profile" className="h-[42px] w-[42px]" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-bold">{story.artistName}</p>
            <p className="text-sm opacity-75">{timeAgo(story.createdAt)}</p>
          </div>
          <IconButton
            icon={paused ? Play : Pause}
            filled
            label={paused ? t('Reprendre la story') : t('Mettre la story en pause')}
            onClick={togglePause}
          />
          <IconButton icon={X} size={24} label={t('Fermer')} onClick={onClose} className="-mr-2 sm:hidden" />
        </header>
        <div className="relative mx-[18px] min-h-0 flex-1 overflow-hidden rounded-[16px] bg-black/25">
          <img src={story.imageUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
          {story.caption && (
            <>
              <span className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-[#0a0a0bd9] to-transparent" />
              <p className="absolute inset-x-[18px] bottom-[18px] break-words text-[19px] font-bold leading-snug">
                {story.caption}
              </p>
            </>
          )}
          <div className="absolute inset-0 flex">
            <button
              type="button"
              onClick={() => show(index - 1)}
              aria-label={t('Story précédente')}
              className="w-1/3"
            />
            <button type="button" onClick={() => show(index + 1)} aria-label={t('Story suivante')} className="flex-1" />
          </div>
        </div>
        {label && story.track && (
          <div className="flex items-center gap-3 px-[18px] pt-4">
            <div className="min-w-0 flex-1">
              <p className="truncate text-xl font-bold">{label.title}</p>
              <p className="truncate opacity-75">{label.artist}</p>
            </div>
            <LikeButton track={story.track} size={24} />
          </div>
        )}
        <div className="flex gap-2.5 px-[18px] pb-[max(18px,env(safe-area-inset-bottom))] pt-4">
          {story.track && (
            <button type="button" onClick={listenFully} className={`${PILL} min-w-0 flex-1 bg-[#f5f1e8] text-[#0a0a0b]`}>
              <Play size={17} fill="currentColor" />
              <span className="truncate">{t('Écouter en entier')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void giveForce()}
            disabled={forcing}
            aria-pressed={force.forced}
            aria-label={force.forced ? t('Retirer la force') : t('Donner la force à cette story')}
            className={`${PILL} ${force.forced ? 'bg-primary text-primary-contrast' : 'bg-white/15 hover:bg-white/25'}`}
          >
            <BicepsFlexed size={20} />
            {force.count > 0 && force.count}
          </button>
          <button
            type="button"
            onClick={() => setTalking(true)}
            aria-label={t('Commentaires')}
            className={`${PILL} bg-white/15 hover:bg-white/25`}
          >
            <MessageCircle size={19} />
            {comments.length > 0 && comments.length}
          </button>
        </div>
        {talking && (
          <Comments storyId={story.id} comments={comments} onAdd={add} onClose={() => setTalking(false)} />
        )}
      </article>
      {neighbour(1)}
    </div>,
    document.body,
  );
}
