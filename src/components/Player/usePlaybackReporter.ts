import { useEffect } from 'react';

import { playbackReportRequest } from '../../api/musicApi';
import { usePlayer } from '../../store/playerStore';

const REPORT_MS = 5000;

/** Signale la lecture courante au backend : l'autre appareil (mobile) voit le même titre. */
export function usePlaybackReporter() {
  const currentTrack = usePlayer((s) => s.currentTrack);
  const isPlaying = usePlayer((s) => s.isPlaying);

  useEffect(() => {
    if (!currentTrack) return;
    let stopped = false;
    const report = () => {
      if (stopped) return;
      const { position, duration } = usePlayer.getState();
      void playbackReportRequest({
        trackId: currentTrack.id,
        title: currentTrack.title,
        artist: currentTrack.artist.name,
        album: currentTrack.album?.title ?? null,
        coverUrl: currentTrack.album?.coverUrl ?? currentTrack.coverUrl ?? null,
        position: latest.current.position,
        duration: latest.current.duration,
        playing: isPlaying,
        device: 'web',
        updatedAt: new Date().toISOString(),
      }).catch(() => {
        /* offline : la session expirera toute seule côté serveur */
      });
    };
    report();
    const timer = window.setInterval(report, REPORT_MS);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [currentTrack, isPlaying]);
}
