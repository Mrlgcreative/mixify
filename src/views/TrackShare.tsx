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
    <main className="flex min-h-dvh flex-col items-center justify-center bg-bg p-6 text-text">
      {missing ? (
        <p className="text-muted">Ce morceau n’est plus disponible.</p>
      ) : !track ? (
        <Loader2 size={20} className="animate-spin text-muted" />
      ) : (
        <article className="flex w-full max-w-sm flex-col items-center gap-5">
          <div className="relative aspect-square w-full overflow-hidden rounded-panel border border-line bg-card">
            {track.cover_url ? (
              <img
                src={track.cover_url}
                alt={`Pochette de ${track.title}`}
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <img
                src="/icon-512.png"
                alt=""
                aria-hidden="true"
                className="absolute inset-0 h-full w-full object-cover"
              />
            )}

            <div className="absolute inset-x-0 bottom-0 flex flex-col items-start bg-bg p-5 text-left sm:p-6">
              <h1 className="max-w-full break-words text-balance text-3xl font-bold leading-[1.05] tracking-tight text-text">
                {track.title}
              </h1>
              <p className="mt-2 max-w-full text-base font-medium text-subtle">
                {track.artiste ?? 'Artiste Mixify'}
              </p>
              {track.album ? (
                <p className="mt-0.5 max-w-full text-xs font-medium text-muted">{track.album}</p>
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

          <a
            href="/"
            className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-contrast"
          >
            Écouter sur Mixify
          </a>
        </article>
      )}
    </main>
  );
}
