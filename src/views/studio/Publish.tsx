import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Check, FileMusic, Image, Loader2, Pause, Play, Upload } from 'lucide-react';

import { api, type PublishStage } from '../../api/musicApi';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { Poster } from '../../components/Share/PosterSheet';
import { Cover } from '../../components/common/Cover';
import { useToast } from '../../components/common/Toast';
import { Button, TextArea, TextField } from '../../components/ui/ui';
import { t } from '../../i18n';
import { usePlayer } from '../../store/playerStore';
import { useShare } from '../../store/shareStore';
import type { ArtistProfile, Track } from '../../types/music';
import { signedTitle } from '../../utils/artistStudio';
import { formatBytes, formatDate, formatTime } from '../../utils/format';
import { trackLabel } from '../../utils/trackLabel';
import { GENRES } from './genres';

const EXTENSIONS = /\.(mp3|wav|m4a|ogg|flac|aac)$/i;
/** 100 Mo par artiste au total : un morceau ne peut pas être plus gros. */
const MAX_AUDIO_BYTES = 100 * 1024 * 1024;
const EMPTY = {
  title: '',
  singer: '',
  feat: '',
  album: '',
  genre: '',
  year: '',
  bpm: '',
  release: '',
  lyrics: '',
  cover: '',
};

/** Fichier choisi, à réécouter avant la mise en ligne. */
function AudioFile({
  file,
  onChange,
  onDuration,
}: {
  file: File | null;
  onChange: () => void;
  onDuration: (seconds: number) => void;
}) {
  const audio = useRef<HTMLAudioElement>(null);
  const [url, setUrl] = useState('');
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    setPlaying(false);
    setDuration(0);
    if (!file) {
      setUrl('');
      return;
    }
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);

  if (!file) {
    return (
      <button
        type="button"
        onClick={onChange}
        className="mt-4 flex w-full items-center gap-3.5 rounded-panel bg-primary px-4 py-3.5 text-left text-primary-contrast transition hover:brightness-105"
      >
        <FileMusic size={28} className="shrink-0" />
        <span>
          <span className="block font-bold">{t('Choisir le fichier audio')}</span>
          <span className="block text-sm">mp3, wav, m4a, ogg, flac, aac</span>
        </span>
      </button>
    );
  }
  const Icon = playing ? Pause : Play;
  return (
    <>
      <div className="mt-4 flex items-center gap-3.5 rounded-panel bg-primary px-3.5 py-3 text-primary-contrast">
        <button
          type="button"
          aria-label={playing ? t('Pause') : t('Écouter le fichier')}
          onClick={() => {
            if (playing) audio.current?.pause();
            else {
              usePlayer.getState().pause();
              void audio.current?.play().catch(() => setPlaying(false));
            }
          }}
          className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full bg-primary-contrast text-primary"
        >
          <Icon size={18} fill="currentColor" />
        </button>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-bold">{file.name}</span>
          <span className="block text-sm">
            {[duration > 0 && formatTime(duration), formatBytes(file.size)].filter(Boolean).join(' · ')}
          </span>
        </span>
        <button type="button" onClick={onChange} className="font-bold hover:underline">
          {t('Changer')}
        </button>
      </div>
      {url && (
        <audio
          ref={audio}
          src={url}
          preload="metadata"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onLoadedMetadata={(event) => {
            const seconds = event.currentTarget.duration;
            if (!Number.isFinite(seconds)) return;
            setDuration(seconds);
            onDuration(seconds);
          }}
        />
      )}
      <p className="mt-3 text-sm leading-relaxed text-muted">
        {t('Écoute-le une dernière fois avant de le mettre en ligne.')}
      </p>
    </>
  );
}

function Published({
  track,
  artist,
  release,
  onSeeTracks,
  onAgain,
}: {
  track: Track;
  artist: ArtistProfile;
  release: string;
  onSeeTracks: () => void;
  onAgain: () => void;
}) {
  const { title } = trackLabel(track);
  return (
    <div className="flex flex-col items-center px-4 py-12 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-contrast">
        <Check size={28} strokeWidth={3} />
      </span>
      <h1 className="mt-5 max-w-xl text-[34px] font-black leading-tight">
        {release ? t('{title} est annoncé', { title }) : t('{title} est en ligne', { title })}
      </h1>
      <p className="mt-2 text-subtle">
        {release
          ? t('Sortie le {date}', { date: formatDate(release) })
          : t('Tout le monde peut l’écouter maintenant.')}
      </p>
      <div className="mt-8 w-full max-w-[540px]">
        <Poster track={{ ...track, releaseAt: release || undefined }} artist={artist} />
      </div>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {!release && (
          <Button kind="soft" onClick={() => useShare.getState().open(track)}>
            {t('Partager ma chanson')}
          </Button>
        )}
        <Button kind="soft" onClick={onSeeTracks}>
          {t('Voir mes morceaux')}
        </Button>
      </div>
      <button type="button" onClick={onAgain} className="mt-6 font-bold text-muted hover:text-text">
        {t('Publier une autre chanson')}
      </button>
    </div>
  );
}

/** Mise en ligne d'un titre : le fichier, la pochette, puis ses informations. */
export function Publish({
  artist,
  onPublished,
  onSeeTracks,
}: {
  artist: ArtistProfile;
  onPublished: () => void;
  onSeeTracks: () => void;
}) {
  const audioInput = useRef<HTMLInputElement>(null);
  const coverInput = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [duration, setDuration] = useState(0);
  const [form, setForm] = useState(EMPTY);
  const [sendingCover, setSendingCover] = useState(false);
  const [stage, setStage] = useState<PublishStage | null>(null);
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState<{ track: Track; release: string } | null>(null);
  const ask = useConfirm();
  const toast = useToast();
  const busy = stage !== null;
  const bind = (field: keyof typeof EMPTY) => ({
    value: form[field],
    disabled: busy,
    onChange: (event: { target: { value: string } }) =>
      setForm((current) => ({ ...current, [field]: event.target.value })),
  });

  const pickAudio = (next?: File) => {
    if (!next) return;
    if (!next.type.startsWith('audio/') && !EXTENSIONS.test(next.name)) {
      toast.error(t('Choisis un fichier audio (mp3, wav, m4a, ogg, flac).'));
      return;
    }
    if (next.size > MAX_AUDIO_BYTES) {
      toast.error(t('Tu as 100 Mo en tout pour tes chansons : celle-ci les dépasse.'));
      return;
    }
    setFile(next);
    setDuration(0);
    // Le nom du fichier donne souvent le titre et le chanteur ; la saisie déjà faite reste.
    const guess = trackLabel({ title: next.name.replace(/\.[^.]+$/, ''), artist });
    setForm((current) => ({
      ...current,
      title: current.title || guess.title,
      singer: current.singer || (guess.artist === artist.name ? '' : guess.artist),
    }));
  };

  const pickCover = async (next?: File) => {
    if (!next) return;
    if (!next.type.startsWith('image/') || next.size > 5 * 1024 * 1024) {
      toast.error(t('Choisis une image de 5 Mo maximum.'));
      return;
    }
    setSendingCover(true);
    try {
      const cover = await api.uploadImage(next, 'covers');
      setForm((current) => ({ ...current, cover }));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('Envoi impossible.'));
    } finally {
      setSendingCover(false);
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!file) return;
    const title = form.title.trim();
    const ok = await ask({
      title: t('Publier « {name} » ?', { name: title }),
      description: form.release
        ? t('La chanson sera annoncée tout de suite et s’ouvrira le {date}.', { date: formatDate(form.release) })
        : t('Tout le monde pourra l’écouter sur Mixify.'),
      confirmLabel: t('Publier'),
    });
    if (!ok) return;
    setProgress(0);
    setStage('upload');
    try {
      const track = await api.uploadTrack(
        file,
        {
          title: signedTitle(title, form.singer, artist.name),
          featArtist: form.feat.trim() || undefined,
          album: form.album.trim() || undefined,
          genre: form.genre.trim() || undefined,
          bpm: form.bpm ? Number(form.bpm) : undefined,
          year: form.year ? Number(form.year) : undefined,
          duration: duration || undefined,
          coverUrl: form.cover || undefined,
          lyrics: form.lyrics.trim() || undefined,
          releaseAt: form.release || undefined,
        },
        setStage,
        setProgress,
      );
      setDone({
        track: { ...track, artist: { ...artist }, coverUrl: track.coverUrl ?? (form.cover || undefined) },
        release: form.release,
      });
      setForm(EMPTY);
      setFile(null);
      onPublished();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('Publication impossible'));
    } finally {
      setStage(null);
    }
  };

  if (done) {
    return <Published {...done} artist={artist} onSeeTracks={onSeeTracks} onAgain={() => setDone(null)} />;
  }

  const percent = stage === 'check' ? 100 : progress;
  const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);

  return (
    <form onSubmit={submit} className="px-4 pt-6 md:px-7">
      <h1 className="text-[32px] font-black md:text-[36px]">{t('Publier un titre')}</h1>
      <div className="mt-5 grid items-start gap-x-12 gap-y-8 c-lg:grid-cols-[minmax(220px,340px)_minmax(0,1fr)]">
        <div className={busy ? 'pointer-events-none opacity-60' : ''}>
          <div className="relative mx-auto max-w-[240px] c-lg:max-w-[340px]">
            <Cover imageUrl={form.cover || undefined} className="aspect-square w-full !rounded-[14px]" />
            <Button
              kind="soft"
              size="sm"
              icon={Image}
              busy={sendingCover}
              onClick={() => coverInput.current?.click()}
              className="!absolute bottom-4 left-4"
            >
              {form.cover ? t('Changer la pochette') : t('Ajouter une pochette')}
            </Button>
          </div>
          <AudioFile file={file} onChange={() => audioInput.current?.click()} onDuration={setDuration} />
          <input
            ref={audioInput}
            type="file"
            accept="audio/*,.mp3,.wav,.m4a,.ogg,.flac,.aac"
            className="hidden"
            onChange={(event) => {
              pickAudio(event.target.files?.[0]);
              event.target.value = '';
            }}
          />
          <input
            ref={coverInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(event) => {
              void pickCover(event.target.files?.[0]);
              event.target.value = '';
            }}
          />
        </div>

        <div className="space-y-4">
          <TextField label={t('Titre')} required maxLength={150} {...bind('title')} />
          <div className="grid gap-3.5 c-md:grid-cols-2">
            <TextField
              label={t('Qui chante ?')}
              placeholder={artist.name}
              hint={t('Le vrai nom du chanteur sert à retrouver les paroles.')}
              maxLength={80}
              {...bind('singer')}
            />
            <TextField label={t('Avec (facultatif)')} maxLength={80} {...bind('feat')} />
          </div>
          <div className="grid grid-cols-2 gap-3.5 c-md:grid-cols-[2fr_2fr_1fr_1fr]">
            <TextField label={t('Album')} placeholder={t('Facultatif')} maxLength={150} {...bind('album')} />
            <TextField label={t('Genre')} list="genres" maxLength={100} {...bind('genre')} />
            <TextField label={t('Année')} type="number" min={1900} max={2100} {...bind('year')} />
            <TextField label="BPM" type="number" min={1} max={300} {...bind('bpm')} />
          </div>
          <datalist id="genres">
            {GENRES.map((genre) => (
              <option key={genre} value={genre} />
            ))}
          </datalist>
          <TextArea
            label={t('Paroles')}
            rows={5}
            maxLength={20_000}
            placeholder={t('Colle les paroles ici, une ligne par phrase.')}
            {...bind('lyrics')}
          />
          <TextField
            label={t('Date de sortie')}
            type="date"
            min={tomorrow}
            hint={t('Laisse vide pour publier tout de suite.')}
            wrapClassName="max-w-[260px]"
            {...bind('release')}
          />
          {busy ? (
            <div role="status" className="pt-2">
              <div className="mb-2 flex items-center justify-between font-bold">
                <span>{stage === 'check' ? t('Vérification du fichier') : t('Envoi de la chanson')}</span>
                {stage === 'check' ? <Loader2 size={17} className="animate-spin" /> : <span>{progress} %</span>}
              </div>
              <div className="h-[9px] overflow-hidden rounded-full bg-line">
                <div
                  className="h-full rounded-full bg-primary transition-[width] duration-300"
                  style={{ width: `${percent}%` }}
                />
              </div>
              <p className="mt-2 text-sm text-muted">{t('Garde cette page ouverte jusqu’à la fin.')}</p>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-x-[18px] gap-y-3 pt-2">
              <Button type="submit" size="lg" icon={Upload} disabled={!file || !form.title.trim() || sendingCover}>
                {form.release ? t('Programmer la sortie') : t('Publier maintenant')}
              </Button>
              <p className="text-sm text-muted">
                {file ? t('Le titre sera visible par tout le monde.') : t('Choisis d’abord le fichier audio.')}
              </p>
            </div>
          )}
        </div>
      </div>
    </form>
  );
}
