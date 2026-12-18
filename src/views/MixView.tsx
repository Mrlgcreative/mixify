import { useMemo, useState } from 'react';
import { Blend, Loader2, Play, Wand2 } from 'lucide-react';

import { api } from '../api/musicApi';
import { useLibrary } from '../hooks/useMusicApi';
import { usePlayer } from '../store/playerStore';
import { Cover } from '../components/common/Cover';
import { ErrorState } from '../components/common/ErrorState';
import { SkeletonCard } from '../components/common/Skeleton';
import type { Playlist, Track } from '../types/music';

type MixMode = 'tempo' | 'ai';

const MODES: Array<{ id: MixMode; label: string; hint: string }> = [
  { id: 'tempo', label: 'Tempo', hint: 'Enchaînement du plus lent au plus rapide, sans IA' },
  { id: 'ai', label: 'IA', hint: 'Ordre et transitions choisis par le modèle (compte requis)' },
];

/** Écran Mix : choisit ses playlists, le serveur les enchaîne, lecture en un tap. */
export function MixView() {
  const { data: library, loading, error, retry } = useLibrary();
  const playTrack = usePlayer((s) => s.playTrack);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [mode, setMode] = useState<MixMode>('tempo');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [preview, setPreview] = useState<Track[]>([]);

  const playlists: Playlist[] = library?.playlists ?? [];

  const toggle = (id: string) =>
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const totalTitles = useMemo(
    () =>
      playlists
        .filter((playlist) => selected.has(playlist.id))
        .reduce((count, playlist) => count + (playlist.description ? Number(playlist.description.match(/\d+/)?.[0] ?? 0) : 0), 0),
    [playlists, selected],
  );

  const startMix = async () => {
    if (selected.size === 0 || busy) return;
    setBusy(true);
    setMessage(null);
    try {
      const details = await Promise.all([...selected].map((id) => api.getPlaylist(id)));
      const seen = new Set<string>();
      const trackIds: string[] = [];
      for (const playlist of details) {
        for (const track of playlist.tracks) {
          if (track.id && !seen.has(track.id)) {
            seen.add(track.id);
            trackIds.push(track.id);
          }
        }
      }
      if (trackIds.length < 2) {
        setMessage('Sélectionne au moins 2 titres au total.');
        return;
      }
      const mixed = await api.createMix(trackIds.slice(0, 50), mode);
      if (mixed.length === 0) {
        setMessage('Aucun titre mixable dans la sélection.');
        return;
      }
      setPreview(mixed);
      void playTrack(mixed[0], mixed);
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : 'Mix impossible.');
    } finally {
      setBusy(false);
    }
  };

  if (loading && !library) {
    return (
      <div className="px-4 pb-10 md:px-6">
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <ErrorState title="Mix indisponible" error={error} onRetry={retry} />
      </div>
    );
  }

  return (
    <div className="px-4 pb-10 md:px-6">
      <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-white md:text-3xl">Mix tes playlists</h1>
      <p className="mt-1 max-w-xl text-sm text-muted">
        Choisis tes playlists : le serveur les fusionne, les trie par tempo et les enchaîne pour la
        lecture.
      </p>

      {playlists.length === 0 ? (
        <p className="mt-8 rounded-panel border border-line bg-card p-5 text-sm text-muted">
          Aucune playlist pour l'instant. Crée-en une dans la bibliothèque, puis reviens ici.
        </p>
      ) : (
        <>
          <ul className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {playlists.map((playlist) => {
              const checked = selected.has(playlist.id);
              return (
                <li key={playlist.id}>
                  <button
                    type="button"
                    onClick={() => toggle(playlist.id)}
                    aria-pressed={checked}
                    className={`flex w-full items-center gap-3 rounded-card border p-3 text-left transition ${
                      checked
                        ? 'border-primary/60 bg-primary/10'
                        : 'border-line bg-card hover:border-line hover:bg-elevated'
                    }`}
                  >
                    <Cover
                      seed={playlist.id}
                      title={playlist.title}
                      imageUrl={playlist.coverUrl}
                      className="h-12 w-12 shrink-0 text-sm"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-white">{playlist.title}</span>
                      <span className="block truncate text-xs text-muted">{playlist.description ?? ''}</span>
                    </span>
                    <span
                      aria-hidden
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                        checked ? 'border-primary bg-primary text-black' : 'border-line text-transparent'
                      }`}
                    >
                      <Blend size={13} />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">Mode de mix</p>
              <div className="flex gap-2" role="radiogroup" aria-label="Mode de mix">
                {MODES.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={mode === option.id}
                    onClick={() => setMode(option.id)}
                    className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                      mode === option.id ? 'bg-primary text-black' : 'bg-elevated text-subtle hover:text-white'
                    }`}
                    title={option.hint}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() => void startMix()}
              disabled={selected.size === 0 || busy}
              className="flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-bold text-black transition enabled:hover:scale-[1.02] disabled:opacity-40"
            >
              {busy ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} fill="currentColor" />}
              Mixer et lire
            </button>
          </div>

          {message ? <p className="mt-4 text-sm text-danger">{message}</p> : null}
          {totalTitles > 0 && selected.size > 0 ? (
            <p className="mt-3 text-xs text-muted">
              {selected.size} playlist(s) sélectionnée(s)
              {mode === 'ai' ? ' · le mode IA est limité aux 50 premiers titres' : ''}.
            </p>
          ) : null}
          {preview.length > 0 ? (
            <p className="mt-3 flex items-center gap-2 text-xs text-subtle">
              <Wand2 size={13} /> {preview.length} titres dans l'ordre du mix — la file de lecture est prête.
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}
