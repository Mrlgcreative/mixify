import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';

import { Logo } from '../components/Logo/Logo';
import { request } from '../api/musicApi';

/** Données publiques renvoyées par `GET /api/tracks/:id`. */
interface ShareTrack {
  title: string;
  artiste: string | null;
  album: string | null;
  cover_url: string | null;
  audio_url: string | null;
}

/** Page publique d'un morceau partagé (`/track/:id`), lisible sans compte. */
export function TrackShareView({ id }: { id: string }) {
  const [track, setTrack] = useState<ShareTrack | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let alive = true;
    request<{ track: ShareTrack }>(`/api/tracks/${encodeURIComponent(id)}`)
      .then((res) => alive && setTrack(res.track))
      .catch(() => alive && setMissing(true));
    return () => {
      alive = false;
    };
  }, [id]);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-bg p-6 text-white">
      {missing ? (
        <p className="text-muted">Ce morceau n’est plus disponible.</p>
      ) : !track ? (
        <Loader2 size={20} className="animate-spin text-muted" />
      ) : (
        <article className="flex w-full max-w-sm flex-col items-center gap-5">
          <div className="pochette relative aspect-square w-full overflow-hidden rounded-panel bg-elevated shadow-card">
            {track.cover_url ? (
              <img
                src={track.cover_url}
                alt={`Pochette de ${track.title}`}
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,rgba(243,194,75,0.35),transparent_45%),linear-gradient(145deg,#2a2417_0%,#141414_100%)]"
              />
            )}

            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[linear-gradient(to_top,rgba(0,0,0,0.97)_0%,rgba(0,0,0,0.59)_22%,rgba(0,0,0,0.16)_45%,transparent_65%)]"
            />

            <div className="absolute inset-x-0 bottom-0 flex flex-col items-start p-5 text-left sm:p-6">
              <h1 className="max-w-full break-words text-balance text-3xl font-extrabold leading-[1.05] tracking-tight text-white drop-shadow-sm">
                {track.title}
              </h1>
              <p className="mt-2 max-w-full text-base font-semibold text-white/80">
                {track.artiste ?? 'Artiste Mixify'}
              </p>
              {track.album ? (
                <p className="mt-0.5 max-w-full text-xs font-medium text-white/50">{track.album}</p>
              ) : null}
              <div className="mt-4">
                <Logo size={18} />
              </div>
            </div>
          </div>

          {track.audio_url ? (
            <audio className="w-full" controls autoPlay preload="metadata" src={track.audio_url} />
          ) : (
            <p className="text-sm text-muted">Aucun fichier audio disponible.</p>
          )}

          <a href="/" className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-contrast">
            Écouter sur Mixify
          </a>
        </article>
      )}
    </main>
  );
}
