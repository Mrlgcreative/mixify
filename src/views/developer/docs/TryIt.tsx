import { useEffect, useRef, useState, type FormEvent } from 'react';

import { Cover } from '../../../components/common/Cover';
import { Button, PlayButton, TextField } from '../../../components/ui/ui';
import { t } from '../../../i18n';
import { usePlayer } from '../../../store/playerStore';
import { Code } from './kit';

interface ApiTrack {
  id: string;
  title: string;
  artist: { name: string };
  cover_url: string | null;
  preview_url: string | null;
}

/** Vrai appel à l'API publique, avec l'identifiant de l'application choisie. */
export function TryIt({ base, clientId }: { base: string; clientId: string | null }) {
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ status: number; ms: number; body: string; tracks: ApiTrack[] } | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const audio = useRef<HTMLAudioElement>(null);

  // La musique de Mixify et un extrait ne jouent pas ensemble.
  const mixifyPlays = usePlayer((state) => state.isPlaying);
  useEffect(() => {
    if (mixifyPlays) audio.current?.pause();
  }, [mixifyPlays]);

  const toggle = (track: ApiTrack) => {
    const sound = audio.current;
    if (!sound || !track.preview_url) return;
    if (playing === track.id) {
      sound.pause();
      return;
    }
    const player = usePlayer.getState();
    if (player.isPlaying) player.pause();
    sound.src = track.preview_url;
    setPlaying(track.id);
    sound.play().catch((error: unknown) => {
      // Un autre extrait a pris la place : ce n'est pas une panne.
      if (error instanceof DOMException && error.name === 'AbortError') return;
      setPlaying(null);
      setFailure(t('Lecture impossible. Vérifie ta connexion puis réessaie.'));
    });
  };

  const search = async (event: FormEvent) => {
    event.preventDefault();
    if (!clientId || !query.trim()) return;
    setBusy(true);
    setFailure(null);
    audio.current?.pause();
    const started = performance.now();
    try {
      const response = await fetch(`${base}/v1/search?limit=4&q=${encodeURIComponent(query.trim())}`, {
        headers: { 'X-Mixify-Client': clientId },
      });
      const body = (await response.json()) as { tracks?: ApiTrack[] };
      setResult({
        status: response.status,
        ms: Math.round(performance.now() - started),
        body: JSON.stringify(body, null, 2),
        tracks: body.tracks ?? [],
      });
    } catch {
      setResult(null);
      setFailure(t('Le serveur ne répond pas. Vérifie ta connexion puis réessaie.'));
    } finally {
      setBusy(false);
    }
  };

  if (!clientId) {
    return <p className="rounded-panel bg-panel p-5 text-subtle">{t('Crée une application pour essayer ici.')}</p>;
  }

  return (
    <div className="space-y-4">
      <form onSubmit={(event) => void search(event)} className="flex flex-wrap items-end gap-3">
        <TextField
          label={t('Chercher un morceau')}
          type="search"
          value={query}
          maxLength={100}
          onChange={(event) => setQuery(event.target.value)}
          wrapClassName="min-w-0 flex-1 basis-[220px]"
        />
        <Button type="submit" size="lg" busy={busy}>
          {t('Envoyer')}
        </Button>
      </form>
      {failure && (
        <p role="alert" className="text-sm font-medium text-danger">
          {failure}
        </p>
      )}
      <audio
        ref={audio}
        onPause={() => setPlaying(null)}
        onEnded={() => setPlaying(null)}
        className="hidden"
      />
      {result && (
        <div aria-live="polite" className="space-y-4">
          {result.status === 200 && result.tracks.length === 0 && (
            <p className="text-subtle">{t('Aucun morceau trouvé. Essaie un autre mot.')}</p>
          )}
          {result.tracks.length > 0 && (
            <ul>
              {result.tracks.map((track) => (
                <li key={track.id} className="flex items-center gap-3.5 border-b border-line py-2.5">
                  <Cover imageUrl={track.cover_url ?? undefined} className="h-12 w-12 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold">{track.title}</p>
                    <p className="truncate text-sm text-muted">{track.artist.name}</p>
                  </div>
                  {track.preview_url ? (
                    <PlayButton
                      size={40}
                      playing={playing === track.id}
                      label={
                        playing === track.id
                          ? t('Pause')
                          : t('Écouter l’extrait de {title}', { title: track.title })
                      }
                      onClick={() => toggle(track)}
                    />
                  ) : (
                    <span className="text-sm text-muted">{t('Pas d’extrait')}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
          <Code title={t('Réponse {status}, {ms} ms', { status: result.status, ms: result.ms })} code={result.body} />
        </div>
      )}
    </div>
  );
}
