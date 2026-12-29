import { useRef, useState } from 'react';
import { Check, ImagePlus, Loader2, Music2, Send } from 'lucide-react';

import { api } from '../api/musicApi';
import { ClipRange } from '../components/common/ClipRange';
import { Cover } from '../components/common/Cover';
import { BackButton, TracksSkeleton } from '../components/common/Detail';
import { ErrorState } from '../components/common/ErrorState';
import { useToast } from '../components/common/Toast';
import { Button, EmptyState, Page, PageTitle, SearchField, SectionTitle } from '../components/ui/ui';
import { useMyArtist } from '../hooks/useMusicApi';
import { t } from '../i18n';
import { useRouter } from '../store/routerStore';
import { formatTime } from '../utils/format';
import { coverOf } from '../utils/track';
import { trackLabel } from '../utils/trackLabel';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
/** Durée de l'extrait joué dans une story. */
const EXCERPT_SECONDS = 30;
/** Durée inconnue : on laisse choisir, le serveur bornera. */
const UNKNOWN_LENGTH = 630;

/** Composition d'une story : une chanson, 30 secondes, une image et un mot. */
export function StoryNew() {
  const { data: dashboard, loading, error, retry } = useMyArtist();
  const toast = useToast();
  const file = useRef<HTMLInputElement>(null);
  const [imageUrl, setImageUrl] = useState('');
  const [trackId, setTrackId] = useState('');
  const [start, setStart] = useState(0);
  const [caption, setCaption] = useState('');
  const [query, setQuery] = useState('');
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);

  if (loading && !dashboard) {
    return (
      <Page>
        <TracksSkeleton rows={6} />
      </Page>
    );
  }
  if (!dashboard) return <ErrorState title={t('Espace artiste indisponible')} error={error} onRetry={retry} />;

  const { tracks } = dashboard;
  const track = tracks.find((item) => item.id === trackId);
  const label = track && trackLabel(track);
  const known = Boolean(track && track.duration > 0);
  const duration = track && known ? track.duration : UNKNOWN_LENGTH;
  const needle = query.trim().toLowerCase();
  const found = tracks.filter((item) => item.title.toLowerCase().includes(needle));

  const pickImage = async (picked?: File) => {
    if (!picked) return;
    if (!IMAGE_TYPES.includes(picked.type)) {
      toast.error(t('Formats acceptés : jpg, png, webp.'));
      return;
    }
    if (picked.size > MAX_IMAGE_BYTES) {
      toast.error(t('La limite est de 5 Mo par image.'));
      return;
    }
    setUploading(true);
    try {
      setImageUrl(await api.uploadImage(picked, 'stories'));
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : t('Envoi impossible.'));
    } finally {
      setUploading(false);
    }
  };

  const publish = async () => {
    setBusy(true);
    try {
      await api.publishStory({
        imageUrl,
        trackId,
        caption: caption.trim() || undefined,
        excerptStartMs: Math.round(start * 1000),
      });
      toast.success(t('Story publiée, visible 24 h.'));
      useRouter.getState().replace({ view: 'home' });
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : t('Publication impossible.'));
      setBusy(false);
    }
  };

  const publishButton = (
    <Button icon={Send} busy={busy} disabled={!imageUrl || !trackId || uploading} onClick={() => void publish()}>
      {t('Publier')}
    </Button>
  );

  if (tracks.length === 0) {
    return (
      <Page>
        <BackButton />
        <PageTitle>{t('Nouvelle story')}</PageTitle>
        <EmptyState
          icon={Music2}
          title={t('Aucun morceau publié pour l’instant.')}
          action={
            <Button onClick={() => useRouter.getState().go('artist', { tab: 'publish' })}>
              {t('Publier un morceau')}
            </Button>
          }
        >
          {t('Une story fait écouter 30 secondes d’une de tes chansons.')}
        </EmptyState>
      </Page>
    );
  }

  return (
    <Page>
      <BackButton />
      <PageTitle action={publishButton}>{t('Nouvelle story')}</PageTitle>
      <div className="mt-7 grid gap-x-11 gap-y-8 c-lg:grid-cols-[minmax(220px,330px)_minmax(0,1fr)]">
        <div className="on-dark relative mx-auto aspect-[9/16] w-full max-w-[260px] self-start overflow-hidden rounded-[18px] bg-[#1c1c1f] c-lg:max-w-none">
          {imageUrl ? (
            <img src={imageUrl} alt={t('Aperçu de l’image de la story')} className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <button
              type="button"
              onClick={() => file.current?.click()}
              disabled={uploading}
              className="absolute inset-0 flex flex-col items-center justify-center gap-3 font-bold transition hover:bg-white/5"
            >
              {uploading ? <Loader2 size={28} className="animate-spin" /> : <ImagePlus size={28} />}
              {uploading ? t('Envoi de l’image…') : t('Choisir une image')}
            </button>
          )}
          <span className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-[#0a0a0bd9] to-transparent" />
          <div className="pointer-events-none absolute inset-x-5 bottom-5">
            {caption && <p className="mb-4 line-clamp-4 break-words text-xl font-bold leading-snug">{caption}</p>}
            {label && (
              <div className="flex items-center gap-3">
                <Cover imageUrl={coverOf(track)} className="h-[46px] w-[46px] !rounded-md" />
                <div className="min-w-0">
                  <p className="truncate font-bold">{label.title}</p>
                  <p className="truncate text-sm opacity-80">{label.artist}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="min-w-0">
          <SectionTitle>{t('1. Ta chanson')}</SectionTitle>
          {tracks.length > 6 && (
            <SearchField value={query} onChange={setQuery} placeholder={t('Chercher un morceau')} className="mt-3" />
          )}
          <ul className="scrollbar-thin mt-3 max-h-[232px] overflow-y-auto rounded-panel bg-elevated py-1.5">
            {found.map((item) => {
              const active = item.id === trackId;
              const text = trackLabel(item);
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setTrackId(item.id);
                      setStart(0);
                    }}
                    className="flex w-full items-center gap-3 px-3.5 py-2 text-left hover:bg-line"
                  >
                    <Cover imageUrl={coverOf(item)} className="h-[42px] w-[42px] !rounded-md" />
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate font-bold ${active ? 'text-accent-text' : ''}`}>{text.title}</span>
                      <span className="block truncate text-sm text-muted">{text.artist}</span>
                    </span>
                    {active && <Check size={20} className="text-accent-text" />}
                  </button>
                </li>
              );
            })}
          </ul>

          <SectionTitle className="mt-7">{t('2. Les 30 secondes')}</SectionTitle>
          {track ? (
            <>
              <div className="mt-3">
                <ClipRange
                  duration={duration}
                  length={EXCERPT_SECONDS}
                  start={start}
                  onChange={setStart}
                  label={t('Début de l’extrait')}
                />
              </div>
              <p className="mt-2 text-sm tabular-nums text-muted">
                {known && duration <= EXCERPT_SECONDS
                  ? t('Morceau de moins de 30 s : extrait complet')
                  : known
                    ? t('{start} à {end} sur {duration}', {
                        start: formatTime(start),
                        end: formatTime(start + EXCERPT_SECONDS),
                        duration: formatTime(duration),
                      })
                    : t('{start} à {end}', {
                        start: formatTime(start),
                        end: formatTime(start + EXCERPT_SECONDS),
                      })}
              </p>
            </>
          ) : (
            <p className="mt-2 text-muted">{t('Choisis d’abord une chanson.')}</p>
          )}

          <SectionTitle className="mt-7">{t('3. Ton image et ton mot')}</SectionTitle>
          <div className="mt-3 flex items-stretch gap-3">
            <textarea
              value={caption}
              onChange={(event) => setCaption(event.target.value)}
              maxLength={200}
              rows={3}
              placeholder={t('Un mot sur cette story…')}
              aria-label={t('Légende (optionnel)')}
              className="min-h-[96px] min-w-0 flex-1 resize-none rounded-panel border-[1.5px] border-line bg-transparent p-3.5 font-medium placeholder:text-muted focus:border-text focus:outline-none"
            />
            <button
              type="button"
              onClick={() => file.current?.click()}
              disabled={uploading}
              className="flex w-[120px] shrink-0 flex-col items-center justify-center gap-2 rounded-panel bg-elevated px-2 text-center text-sm font-bold transition hover:bg-line c-md:w-[170px]"
            >
              {uploading ? <Loader2 size={22} className="animate-spin" /> : <ImagePlus size={22} />}
              {imageUrl ? t('Changer l’image') : t('Choisir une image')}
            </button>
            <input
              ref={file}
              type="file"
              accept={IMAGE_TYPES.join(',')}
              className="hidden"
              onChange={(event) => {
                void pickImage(event.target.files?.[0]);
                event.target.value = '';
              }}
            />
          </div>
          <p className="mt-3.5 text-sm text-muted">{t('Visible pendant 24 h.')}</p>
        </div>
      </div>
    </Page>
  );
}
