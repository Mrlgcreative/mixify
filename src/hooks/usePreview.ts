import { create } from 'zustand';

import { api } from '../api/musicApi';
import { t } from '../i18n';
import { isGuest } from '../store/guestStore';
import { usePlayer } from '../store/playerStore';
import type { Track } from '../types/music';
import { defaultClipStart } from '../utils/lyricLines';

const LENGTH = 20;
/** Durée inconnue : on saute quand même l'introduction. */
const USUAL_START = 40;
const FADE_MS = 600;

let audio: HTMLAudioElement | null = null;
let request = 0;
let timer: number | undefined;
/** La musique jouait avant l'extrait : elle reprend après. */
let resumeAfter = false;

interface PreviewStore {
  id: string | null;
  toggle: (track: Track) => void;
  stop: (resume?: boolean) => void;
}

/** Quelques secondes d'un titre, sans toucher à la file du lecteur. */
export const usePreview = create<PreviewStore>((set, get) => ({
  id: null,

  stop(resume = true) {
    if (get().id === null) return;
    request += 1;
    window.clearInterval(timer);
    audio?.pause();
    audio?.removeAttribute('src');
    set({ id: null });
    const player = usePlayer.getState();
    if (resume && resumeAfter && !player.isPlaying) void player.toggle();
    resumeAfter = false;
  },

  toggle(track) {
    if (get().id === track.id) {
      get().stop();
      return;
    }
    const player = usePlayer.getState();
    const interrupted = resumeAfter || player.isPlaying;
    get().stop(false);
    if (player.isPlaying) player.pause();
    resumeAfter = interrupted;
    const mine = ++request;
    set({ id: track.id });
    const sound = (audio ??= new Audio());
    const { volume, muted } = player;
    sound.volume = volume;
    sound.muted = muted;
    // Sans compte, seul le début de la chanson est servi.
    const start = isGuest()
      ? 0
      : track.duration > 0
        ? defaultClipStart(0, track.duration, LENGTH)
        : USUAL_START;

    void (async () => {
      try {
        const url = await api.getStreamUrl(track);
        if (mine !== request) return;
        sound.src = url;
        sound.currentTime = start;
        sound.onended = () => get().stop();
        await sound.play();
        if (mine !== request) return;
        timer = window.setInterval(() => {
          const left = (start + LENGTH - sound.currentTime) * 1000;
          if (left <= 0) get().stop();
          else sound.volume = volume * Math.min(1, left / FADE_MS);
        }, 50);
      } catch {
        if (mine !== request) return;
        get().stop();
        usePlayer.setState({ notice: t('Lecture impossible. Vérifie ta connexion puis réessaie.') });
      }
    })();
  },
}));

// Un vrai choix d'écoute remplace l'extrait.
usePlayer.subscribe((state, before) => {
  if (state.currentTrack !== before.currentTrack || (state.isPlaying && !before.isPlaying)) {
    usePreview.getState().stop(false);
  }
});
