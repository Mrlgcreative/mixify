import { useMemo, useState } from 'react';
import { Blend, Check, ListMusic, Sparkles } from 'lucide-react';

import { api } from '../api/musicApi';
import { Cover } from '../components/common/Cover';
import { BackButton, TracksSkeleton } from '../components/common/Detail';
import { ErrorState } from '../components/common/ErrorState';
import { NewPlaylistModal } from '../components/common/NewPlaylist';
import { Button, Chips, EmptyState, Equalizer, Page, PageTitle, SectionTitle } from '../components/ui/ui';
import { useLibrary } from '../hooks/useMusicApi';
import { t } from '../i18n';
import { usePlayer } from '../store/playerStore';
import type { MixTransition, Track } from '../types/music';
import { countTracks } from '../utils/format';
import { coverOf } from '../utils/track';
import { trackLabel } from '../utils/trackLabel';

type MixMode = 'tempo' | 'ai';

const MODES: Array<{ value: MixMode; label: string }> = [
  { value: 'tempo', label: 'Tempo' },
  { value: 'ai', label: 'IA' },
];

const HINTS: Record<MixMode, string> = {
  tempo: 'Du plus lent au plus rapide.',
  ai: 'L’ordre et les passages sont choisis pour toi.',
};

const PASSAGES: Record<MixTransition['style'], string> = {
  blend: 'Fondu',
  bass_swap: 'Échange de basses',
  filter_sweep: 'Montée',
  echo_out: 'Écho',
  cut: 'Coupe nette',
};

/** Passage entre deux titres : celui du plan, sinon réglé pendant la lecture. */
function Passage({ transition, active }: { transition?: MixTransition; active: boolean }) {
  const seconds = Math.round(transition?.duration ?? 0);
  return (
    <div
      className={`ml-[21px] flex h-[30px] items-center border-l-[3px] pl-[18px] ${active ? 'border-primary' : 'border-line'}`}
    >
      <span
        title={transition?.reason ?? undefined}
        className={`inline-flex h-[25px] items-center gap-1.5 rounded-full px-[11px] text-xs font-bold ${
          active ? 'bg-primary text-primary-contrast' : 'bg-elevated text-subtle'
        }`}
      >
        <Sparkles size={12} className={active ? '' : 'text-accent-text'} />
        {transition ? t(PASSAGES[transition.style]) : t('Auto')}
        {seconds > 0 && ` · ${seconds} s`}
      </span>
    </div>
  );
}

/** L'ordre du mix, suivi en direct pendant la lecture. */
function Order({ tracks }: { tracks: Track[] }) {
  const currentId = usePlayer((s) => s.currentTrack?.id);
  const playing = usePlayer((s) => s.isPlaying);
  const mixing = usePlayer((s) => s.mixing);
  const plan = usePlayer((s) => s.mixPlan);
  const playTrack = usePlayer((s) => s.playTrack);
  return (
    <ol>
      {tracks.map((track, index) => {
        const { title, artist } = trackLabel(track);
        const current = currentId === track.id;
        const next = tracks[index + 1];
        return (
          <li key={track.id}>
            <button
              type="button"
              onClick={() => void playTrack(track, tracks)}
              className="flex h-[54px] w-full items-center gap-3 rounded-card pr-2 text-left hover:bg-elevated/60"
            >
              <Cover imageUrl={coverOf(track)} className="h-11 w-11 !rounded-md" />
              <span className="min-w-0 flex-1">
                <span className={`block truncate text-[15px] font-bold ${current ? 'text-accent-text' : ''}`}>
                  {title}
                </span>
                <span className="block truncate text-sm text-muted">{artist}</span>
              </span>
              {current && <Equalizer playing={playing} />}
              {track.bpm && (
                <span className="text-sm font-bold tabular-nums text-muted" title="BPM">
                  {Math.round(track.bpm)}
                </span>
              )}
            </button>
            {next && (
              <Passage transition={plan?.transitions[`${track.id}->${next.id}`]} active={current && mixing} />
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** Écran Mix : plusieurs playlists enchaînées sans coupure. */
export function MixView() {
  const { data, loading, error, retry } = useLibrary();
  const [selected, setSelected] = useState<string[]>([]);
  const [mode, setMode] = useState<MixMode>('tempo');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [mixIds, setMixIds] = useState<string[]>([]);
  const queue = usePlayer((s) => s.queue);
  // La file fait foi : rangée ailleurs, l'ordre affiché ici suit.
  const order = useMemo(() => queue.filter((track) => mixIds.includes(track.id)), [queue, mixIds]);

  const toggle = (id: string) =>
    setSelected((list) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]));

  const start = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const lists = await Promise.all(selected.map((id) => api.getPlaylist(id)));
      const ids = [...new Set(lists.flatMap((list) => list.tracks.map((track) => track.id)))];
      if (ids.length < 2) {
        setMessage(t('Sélectionne au moins 2 titres au total.'));
        return;
      }
      const mixed = await api.createMix(ids.slice(0, 50), mode);
      if (mixed.length === 0) {
        setMessage(t('Aucun titre mixable dans la sélection.'));
        return;
      }
      setMixIds(mixed.map((track) => track.id));
      const player = usePlayer.getState();
      player.setTransitionStyle('automix');
      await player.playTrack(mixed[0], mixed);
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : t('Mix impossible.'));
    } finally {
      setBusy(false);
    }
  };

  if (error && !data) return <ErrorState title={t('Mix indisponible')} error={error} onRetry={retry} />;
  const playlists = data?.playlists ?? [];

  return (
    <Page>
      <BackButton />
      <PageTitle>{t('Mix')}</PageTitle>
      <p className="mt-2 font-medium text-subtle">
        {t('Choisis des playlists, Mixify les enchaîne sans coupure.')}
      </p>
      {loading && !data ? (
        <TracksSkeleton className="mt-8" />
      ) : playlists.length === 0 ? (
        <EmptyState
          icon={ListMusic}
          title={t('Aucune playlist')}
          action={<Button onClick={() => setCreating(true)}>{t('Nouvelle playlist')}</Button>}
        >
          {t('Crée une playlist et ajoute-lui des titres, puis reviens ici.')}
        </EmptyState>
      ) : (
        <div className="mt-7 grid gap-x-7 gap-y-10 c-lg:grid-cols-2">
          <section>
            <SectionTitle>{t('Tes playlists')}</SectionTitle>
            <ul className="-mx-2 mt-3 space-y-1.5">
              {playlists.map((playlist) => {
                const checked = selected.includes(playlist.id);
                return (
                  <li key={playlist.id}>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      onClick={() => toggle(playlist.id)}
                      className={`flex w-full items-center gap-3.5 rounded-[10px] px-2.5 py-2 text-left transition ${
                        checked ? 'bg-elevated' : 'hover:bg-elevated/60'
                      }`}
                    >
                      <Cover imageUrl={playlist.coverUrl} className="h-[52px] w-[52px] !rounded-md" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-bold">{playlist.title}</span>
                        <span className="block truncate text-sm text-muted">{playlist.description}</span>
                      </span>
                      <span
                        className={`flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full ${
                          checked ? 'bg-primary text-primary-contrast' : 'border-2 border-muted/60'
                        }`}
                      >
                        {checked && <Check size={15} strokeWidth={3} />}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="mt-5 flex items-center gap-3">
              <span className="font-bold">{t('Ranger par')}</span>
              <Chips label={t('Ranger par')} options={MODES} value={mode} onChange={setMode} />
            </div>
            <p className="mt-2 text-sm text-muted">{t(HINTS[mode])}</p>
            <Button
              size="lg"
              icon={Blend}
              busy={busy}
              disabled={selected.length === 0}
              onClick={() => void start()}
              className="mt-5 max-md:w-full"
            >
              {t('Mixer et lire')}
            </Button>
            {message && (
              <p role="alert" className="mt-3 text-sm text-danger">
                {message}
              </p>
            )}
          </section>
          <section className="min-w-0">
            <div className="mb-3 flex items-baseline justify-between">
              <SectionTitle>{t('L’ordre du mix')}</SectionTitle>
              {order.length > 0 && <span className="text-sm text-muted">{countTracks(order.length)}</span>}
            </div>
            {order.length > 0 ? (
              <Order tracks={order} />
            ) : (
              <p className="rounded-panel bg-elevated p-5 leading-relaxed text-subtle">
                {t('Ton mix s’affichera ici, titre par titre, avec le passage prévu entre chacun.')}
              </p>
            )}
          </section>
        </div>
      )}
      {creating && <NewPlaylistModal onClose={() => setCreating(false)} />}
    </Page>
  );
}
