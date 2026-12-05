import { useEffect, useRef, useState } from 'react';
import { Crown, Play } from 'lucide-react';

import { usePlayer } from '../../store/playerStore';
import { useSubscriptionStore } from '../../store/subscriptionStore';

/** Un spot de 30 s toutes les 4 titres lancés, uniquement sans pass actif. */
const TRACKS_BETWEEN_ADS = 4;
const AD_SECONDS = 30;

interface AdGateProps {
  onSubscribe: () => void;
}

/**
 * Publicité maison : pas de SDK, un panneau qui bloque l'interface 30 s.
 * La musique est coupée pendant la pub et reprend à la fermeture
 * (si elle jouait avant) ; le pass Premium ferme la pub immédiatement.
 */
export function AdGate({ onSubscribe }: AdGateProps) {
  const trackId = usePlayer((s) => s.currentTrack?.id ?? null);
  const premium = useSubscriptionStore((s) => s.entitlement.active);
  const loaded = useSubscriptionStore((s) => s.loaded);
  const [open, setOpen] = useState(false);
  const [remaining, setRemaining] = useState(AD_SECONDS);
  const seenTrack = useRef<string | null>(null);
  const starts = useRef(0);
  const wasPlaying = useRef(false);

  // Coupe la musique à l'ouverture, la reprend à la fermeture si elle jouait.
  useEffect(() => {
    const state = usePlayer.getState();
    if (open) {
      wasPlaying.current = state.isPlaying;
      if (state.isPlaying) void state.toggle();
    } else if (wasPlaying.current) {
      wasPlaying.current = false;
      void usePlayer.getState().toggle();
    }
  }, [open]);

  useEffect(() => {
    if (!trackId || trackId === seenTrack.current) return;
    seenTrack.current = trackId;
    if (!loaded || premium || open) return;

    starts.current += 1;
    if (starts.current >= TRACKS_BETWEEN_ADS) {
      starts.current = 0;
      setRemaining(AD_SECONDS);
      setOpen(true);
    }
  }, [trackId, loaded, premium, open]);

  useEffect(() => {
    if (!open) return;
    const timer = setInterval(() => {
      setRemaining((value) => Math.max(0, value - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [open]);

  // Un paiement validé pendant la pub la referme sans attendre.
  useEffect(() => {
    if (premium && open) setOpen(false);
  }, [premium, open]);

  if (!open) return null;

  const done = remaining === 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ad-title"
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md overflow-hidden rounded-panel border border-line bg-panel shadow-[0_30px_90px_rgba(0,0,0,0.8)]">
        <div className="bg-gradient-to-br from-primary/30 via-elevated to-panel p-6 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-contrast">
            <Crown size={28} />
          </span>
          <p className="mt-4 text-xs font-semibold uppercase tracking-widest text-primary">
            Publicité
          </p>
          <h2 id="ad-title" className="mt-1 text-2xl font-extrabold text-white">
            Mixify Premium
          </h2>
          <p className="mt-2 text-sm text-subtle">
            Coupe les publicités, télécharge tes titres et écoute en haute qualité.
          </p>
        </div>

        <div className="p-5">
          <p className="text-center text-sm text-muted">
            {done ? 'Tu peux reprendre l’écoute.' : `Reprise de l’écoute dans ${remaining} s`}
          </p>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-elevated">
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-1000 ease-linear motion-reduce:transition-none"
              style={{ width: `${((AD_SECONDS - remaining) / AD_SECONDS) * 100}%` }}
            />
          </div>

          <button
            type="button"
            autoFocus
            onClick={() => {
              setOpen(false);
              onSubscribe();
            }}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-contrast transition hover:brightness-110"
          >
            <Crown size={16} /> Passer Premium
          </button>
          <button
            type="button"
            disabled={!done}
            onClick={() => setOpen(false)}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-full border border-line px-5 py-2.5 text-sm font-semibold text-subtle transition enabled:hover:text-white disabled:opacity-40"
          >
            <Play size={15} /> {done ? 'Continuer l’écoute' : `Patiente ${remaining} s`}
          </button>
        </div>
      </div>
    </div>
  );
}
