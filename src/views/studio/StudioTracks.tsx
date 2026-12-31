import { useRef, useState, type FormEvent } from 'react';
import { Image as ImageIcon, Loader2, Music2, Pencil, Play, Plus, Trash2 } from 'lucide-react';

import { api } from '../../api/musicApi';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { Cover } from '../../components/common/Cover';
import { ImageUpload } from '../../components/common/ImageUpload';
import { usePosterSheet } from '../../components/Share/PosterSheet';
import { useToast } from '../../components/common/Toast';
import {
  Button,
  EmptyState,
  Equalizer,
  IconButton,
  Modal,
  PageTitle,
  SearchField,
  TextArea,
  TextField,
} from '../../components/ui/ui';
import { t } from '../../i18n';
import { usePlayer } from '../../store/playerStore';
import type { ArtistProfile, ArtistStats, Track } from '../../types/music';
import { isUpcoming } from '../../utils/artistStudio';
import { countTracks, formatDate, formatNumber, timeAgo } from '../../utils/format';
import { coverOf } from '../../utils/track';
import { trackLabel } from '../../utils/trackLabel';
import { GENRES } from './genres';

const failure = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;

/** Catalogue de l'artiste, avec les chiffres de chaque titre. */
export function StudioTracks({
  artist,
  tracks,
  stats,
  onPublish,
  onChanged,
}: {
  artist: ArtistProfile;
  tracks: Track[];
  stats: ArtistStats | null;
  onPublish: () => void;
  onChanged: () => void;
}) {
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Track | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const currentId = usePlayer((s) => s.currentTrack?.id);
  const isPlaying = usePlayer((s) => s.isPlaying);
  const ask = useConfirm();
  const toast = useToast();

  const needle = query.trim().toLowerCase();
  const rows = tracks
    .map((track) => ({
      track,
      label: trackLabel(track),
      figures: stats?.tracks.find((item) => item.id === track.id),
    }))
    .filter(({ track, label }) =>
      `${label.title} ${label.artist} ${track.album?.title ?? ''} ${track.genre ?? ''}`
        .toLowerCase()
        .includes(needle),
    )
    .sort((a, b) => (b.figures?.plays ?? 0) - (a.figures?.plays ?? 0));

  const remove = async (track: Track, title: string) => {
    const ok = await ask({
      title: t('Supprimer « {title} » ?', { title }),
      description: t(
        'Le fichier audio sera aussi supprimé du stockage. Les écoutes, favoris et playlists liés à ce morceau seront retirés.',
      ),
      confirmLabel: t('Supprimer'),
      danger: true,
    });
    if (!ok) return;
    setRemoving(track.id);
    try {
      await api.deleteTrack(track.id);
      onChanged();
      toast.success(t('« {title} » supprimé.', { title }));
    } catch (error) {
      toast.error(failure(error, t('Suppression impossible')));
    } finally {
      setRemoving(null);
    }
  };

  const figure = (value?: number) => (value === undefined ? '–' : formatNumber(value));

  return (
    <div className="px-4 pt-6 md:px-7">
      <PageTitle
        action={
          <div className="flex w-full flex-wrap gap-3 c-lg:w-auto">
            <SearchField
              value={query}
              onChange={setQuery}
              placeholder={t('Chercher dans tes {tracks}', { tracks: countTracks(tracks.length) })}
              className="min-w-0 flex-1 c-lg:w-[280px]"
            />
            <Button icon={Plus} onClick={onPublish}>
              {t('Publier')}
            </Button>
          </div>
        }
      >
        {t('Morceaux')}
      </PageTitle>

      {rows.length === 0 ? (
        <EmptyState icon={Music2} title={tracks.length === 0 ? t('Ton catalogue est vide.') : t('Aucun résultat')}>
          {tracks.length === 0
            ? t('Tes chansons publiées apparaîtront ici.')
            : t('Aucun morceau ne correspond au filtre.')}
        </EmptyState>
      ) : (
        <>
          <div className="mt-6 hidden items-center gap-3.5 border-b border-line px-3 pb-2.5 text-[13px] text-muted c-lg:flex">
            <span className="flex-1">{t('Titre')}</span>
            <span className="w-[84px]">{t('Écoutes')}</span>
            <span className="hidden w-[84px] c-2xl:block">{t('Auditeurs')}</span>
            <span className="hidden w-[72px] c-2xl:block">{t('Favoris')}</span>
            <span className="w-[124px]">{t('Dernière écoute')}</span>
            <span className="w-[120px]" />
          </div>
          <ul className="-mx-2 mt-2 md:mx-0">
            {rows.map(({ track, label, figures }) => {
              const current = currentId === track.id;
              return (
                <li
                  key={track.id}
                  className="group relative flex h-[62px] items-center gap-3.5 rounded-card px-2 hover:bg-elevated/60 md:px-3"
                >
                  <button
                    type="button"
                    aria-label={t('Lire {title}', { title: label.title })}
                    onClick={() => {
                      const player = usePlayer.getState();
                      void (current ? player.toggle() : player.playTrack(track, rows.map((row) => row.track)));
                    }}
                    className="absolute inset-0 rounded-card"
                  />
                  <span className="pointer-events-none relative">
                    <Cover imageUrl={coverOf(track)} className="h-[42px] w-[42px] !rounded-[5px]" />
                    <span
                      className={`absolute inset-0 flex items-center justify-center rounded-[5px] bg-black/60 text-white ${current ? '' : 'opacity-0 group-hover:opacity-100'}`}
                    >
                      {current ? <Equalizer playing={isPlaying} /> : <Play size={16} fill="currentColor" />}
                    </span>
                  </span>
                  <div className="pointer-events-none min-w-0 flex-1">
                    <p className={`truncate text-[15px] font-bold ${current ? 'text-accent-text' : ''}`}>
                      {label.title}
                    </p>
                    <p className="truncate text-sm text-muted">
                      {isUpcoming(track.releaseAt)
                        ? t('Sortie le {date}', { date: formatDate(track.releaseAt) })
                        : label.artist}
                    </p>
                  </div>
                  <span className="pointer-events-none text-[15px] font-bold tabular-nums c-lg:w-[84px]">
                    {figure(figures?.plays)}
                  </span>
                  <span className="pointer-events-none hidden w-[84px] text-sm tabular-nums text-muted c-2xl:block">
                    {figure(figures?.uniqueListeners)}
                  </span>
                  <span className="pointer-events-none hidden w-[72px] text-sm tabular-nums text-muted c-2xl:block">
                    {figure(figures?.favorites)}
                  </span>
                  <span className="pointer-events-none hidden w-[124px] truncate text-sm text-muted c-lg:block">
                    {figures?.lastPlayedAt ? timeAgo(figures.lastPlayedAt) : '–'}
                  </span>
                  <span className="relative flex w-[120px] shrink-0 justify-end">
                    <IconButton
                      icon={ImageIcon}
                      size={18}
                      label={t('Affiche de {title}', { title: label.title })}
                      onClick={() => usePosterSheet.setState({ shown: { track, artist } })}
                    />
                    <IconButton
                      icon={Pencil}
                      size={18}
                      label={t('Modifier {name}', { name: label.title })}
                      onClick={() => setEditing(track)}
                    />
                    <IconButton
                      icon={removing === track.id ? Loader2 : Trash2}
                      size={18}
                      label={t('Supprimer {name}', { name: label.title })}
                      disabled={removing !== null}
                      onClick={() => void remove(track, label.title)}
                      className={`text-danger ${removing === track.id ? 'animate-spin' : ''}`}
                    />
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      )}
      {editing && (
        <EditTrack
          key={editing.id}
          track={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            onChanged();
          }}
        />
      )}
    </div>
  );
}

function EditTrack({
  track,
  onClose,
  onSaved,
}: {
  track: Track;
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const [form, setForm] = useState({
    title: track.title,
    album: track.album?.title ?? '',
    genre: track.genre ?? '',
    key: track.key ?? '',
    bpm: track.bpm ? String(Math.round(track.bpm)) : '',
    year: track.year ? String(track.year) : '',
    lyrics: track.lyrics ?? '',
    cover: coverOf(track) ?? '',
  });
  const first = useRef(form);
  const [busy, setBusy] = useState(false);
  const bind = (field: keyof typeof form) => ({
    value: form[field],
    onChange: (event: { target: { value: string } }) =>
      setForm((current) => ({ ...current, [field]: event.target.value })),
  });

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      await api.updateTrack(track.id, {
        title: form.title.trim(),
        album: form.album.trim() || undefined,
        genre: form.genre.trim() || undefined,
        key: form.key.trim() || undefined,
        bpm: form.bpm ? Number(form.bpm) : undefined,
        year: form.year ? Number(form.year) : undefined,
        // Envoyés seulement s'ils changent : la liste n'a pas toujours les paroles.
        lyrics: form.lyrics === first.current.lyrics ? undefined : form.lyrics.trim(),
        coverUrl: form.cover === first.current.cover ? undefined : form.cover,
      });
      toast.success(t('Morceau mis à jour.'));
      onSaved();
    } catch (error) {
      toast.error(failure(error, t('Enregistrement impossible')));
      setBusy(false);
    }
  };

  return (
    <Modal title={t('Modifier le titre')} onClose={onClose} width={680}>
      <form onSubmit={submit}>
        <div className="flex flex-col gap-5 sm:flex-row sm:gap-6">
          <ImageUpload
            value={form.cover}
            onChange={(cover) => setForm((current) => ({ ...current, cover }))}
            folder="covers"
            size={158}
            label={t('Changer la pochette')}
          />
          <div className="min-w-0 flex-1 space-y-3.5">
            <TextField label={t('Titre')} required maxLength={150} {...bind('title')} />
            <TextField label={t('Album')} placeholder={t('Facultatif')} maxLength={150} {...bind('album')} />
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3.5 sm:grid-cols-[2fr_2fr_1fr_1fr]">
          <TextField label={t('Genre')} list="genres" maxLength={100} {...bind('genre')} />
          <TextField label={t('Tonalité')} placeholder="Am, C#" maxLength={20} {...bind('key')} />
          <TextField label="BPM" type="number" min={1} max={300} {...bind('bpm')} />
          <TextField label={t('Année')} type="number" min={1900} max={2100} {...bind('year')} />
        </div>
        <datalist id="genres">
          {GENRES.map((genre) => (
            <option key={genre} value={genre} />
          ))}
        </datalist>
        <TextArea
          label={t('Paroles')}
          rows={4}
          maxLength={20_000}
          placeholder={t('Colle les paroles ici, une ligne par phrase.')}
          wrapClassName="mt-4"
          {...bind('lyrics')}
        />
        <div className="mt-6 flex justify-end gap-3">
          <Button kind="outline" onClick={onClose}>
            {t('Annuler')}
          </Button>
          <Button type="submit" busy={busy} disabled={!form.title.trim()}>
            {t('Enregistrer')}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
