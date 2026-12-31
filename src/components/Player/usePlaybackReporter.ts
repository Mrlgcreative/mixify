import { useCallback, useEffect, useRef, useState } from 'react';

import {
  getTrackById,
  playbackCommandRequest,
  playbackReportRequest,
  playbackSessionRequest,
  type PlaybackSession,
} from '../../api/musicApi';
import { usePlayer } from '../../store/playerStore';
import { isGuest } from '../../store/guestStore';
import { useRealtime } from '../Realtime/useRealtime';

const REPORT_MS = 5000;

/**
 * Lecture partagée web ↔ mobile : cette page joue quand elle est la sortie,
 * exécute les commandes de l'autre appareil, et expose la sortie choisie.
 */
export function usePlaybackSync() {
  const [session, setSession] = useState<PlaybackSession | null>(null);
  const lastCommandAt = useRef(0);
  // Un visiteur n'a qu'un appareil : rien à partager avec un autre.
  const guest = isGuest();

  // Session initiale immédiate, le canal temps réel prend le relais.
  useEffect(() => {
    if (guest) return;
    let stopped = false;
    void playbackSessionRequest()
      .then(({ session: fresh }) => {
        if (!stopped) setSession(fresh);
      })
      .catch(() => undefined);
    return () => {
      stopped = true;
    };
  }, [guest]);

  useRealtime(['playback'], (event) => {
    const playback = event.data.playback as PlaybackSession | null;
    setSession(
      playback && playback.updatedAt && Date.now() - Date.parse(playback.updatedAt) < 30_000
        ? playback
        : null,
    );
  }, { enabled: !guest });

  // Exécution des commandes distantes (seule la sortie joue de fait).
  useEffect(() => {
    if (!session || session.output !== 'web') return;
    const store = usePlayer.getState();
    const command = session.command;
    const commandNew = command && command.by !== 'web' && Date.parse(command.at) > lastCommandAt.current;
    const handoff = commandNew && command.action === 'setOutput' && command.target === 'web';
    if (commandNew) {
      lastCommandAt.current = Date.parse(command.at);
      if (command.action === 'play' && !store.isPlaying) void store.toggle();
      else if (command.action === 'pause' && store.isPlaying) void store.toggle();
      else if (command.action === 'next') void store.next(true);
      else if (command.action === 'previous') void store.previous();
      else if (command.action === 'seek' && typeof command.position === 'number') store.seek(command.position);
    }
    // On ne reprend un titre que sur un transfert explicite (ou si rien n'est
    // chargé) : un battement en retard ne doit pas ramener le titre précédent
    // ni annuler une pause.
    if ((handoff || !store.currentTrack) && session.playing && store.currentTrack?.id !== session.trackId) {
      void (async () => {
        try {
          const track = await getTrackById(session.trackId);
          await usePlayer.getState().playTrack(track);
          if (session.position > 1) usePlayer.getState().seek(session.position);
        } catch {
          /* le titre a pu être retiré : la prochaine commande le corrigera */
        }
      })();
    }
  }, [session]);

  // La sortie a basculé sur le mobile : ce navigateur ne doit plus faire de bruit.
  useEffect(() => {
    if (session?.output !== 'mobile') return;
    const store = usePlayer.getState();
    if (store.isPlaying) void store.toggle();
  }, [session?.output]);

  // Battement : seule la sortie écrit la progression.
  const currentTrack = usePlayer((s) => s.currentTrack);
  useEffect(() => {
    if (guest || !currentTrack || (session && session.output !== 'web')) return;
    let stopped = false;
    const report = () => {
      if (stopped) return;
      const { position, duration, isPlaying: playing, currentTrack: track } = usePlayer.getState();
      if (!track) return;
      void playbackReportRequest({
        trackId: track.id,
        title: track.title,
        artist: track.artist.name,
        album: track.album?.title ?? null,
        coverUrl: track.album?.coverUrl ?? track.coverUrl ?? null,
        position,
        duration,
        playing,
        device: 'web',
        updatedAt: new Date().toISOString(),
      }).catch(() => undefined);
    };
    report();
    const timer = window.setInterval(report, REPORT_MS);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [guest, currentTrack, session?.output]);

  const switchOutput = useCallback(async (target: 'web' | 'mobile') => {
    await playbackCommandRequest({ action: 'setOutput', by: 'web', target });
  }, []);

  const sendCommand = useCallback(
    async (command: Parameters<typeof playbackCommandRequest>[0]) => {
      await playbackCommandRequest(command);
    },
    [],
  );

  return { session, switchOutput, sendCommand };
}
