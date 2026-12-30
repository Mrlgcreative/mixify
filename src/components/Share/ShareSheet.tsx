import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  CircleDashed,
  Download,
  Ghost,
  Headphones,
  Link as LinkIcon,
  MessageCircle,
  MessageSquare,
  Music2,
  type LucideIcon,
} from 'lucide-react';

import { useCoverPalette } from '../../hooks/useCoverPalette';
import { useLyrics, useTrackDuration } from '../../hooks/useLyrics';
import { t } from '../../i18n';
import { usePlayer } from '../../store/playerStore';
import { useShare } from '../../store/shareStore';
import type { Track } from '../../types/music';
import { formatTime } from '../../utils/format';
import { chorusStart, clipLines, defaultClipStart } from '../../utils/lyricLines';
import { copyText, trackShareMessage, trackShareUrl, whatsAppShareLink } from '../../utils/share';
import {
  CARD_HEIGHT,
  CARD_WIDTH,
  CLIP_SECONDS,
  canGenerateShareVideo,
  drawShareCard,
  generateShareImage,
  generateShareVideo,
  loadCover,
  loadShareFonts,
  type CoverImage,
  type ShareCard,
  type ShareFormat,
} from '../../utils/shareVideo';
import { coverOf } from '../../utils/track';
import { trackLabel } from '../../utils/trackLabel';
import { ClipRange } from '../common/ClipRange';
import { useToast } from '../common/Toast';
import { Button, Chips, Modal } from '../ui/ui';

const FORMATS: Array<{ value: ShareFormat; label: string }> = [
  { value: 'video', label: 'Vidéo' },
  { value: 'image', label: 'Image' },
  { value: 'lyrics', label: 'Paroles' },
];

/** Applications qui reçoivent la carte elle-même, pas un lien. */
const APPS: Array<{ name: string; color: string; icon: LucideIcon; dark?: boolean }> = [
  { name: 'Statut', color: '#128C5E', icon: CircleDashed },
  { name: 'Instagram', color: '#C13584', icon: Camera },
  { name: 'TikTok', color: '#000000', icon: Music2 },
  { name: 'Snapchat', color: '#FFFC00', icon: Ghost, dark: true },
];

function Target({
  name,
  color,
  icon: Icon,
  dark,
  ...rest
}: {
  name: string;
  color: string;
  icon: LucideIcon;
  dark?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      className="flex flex-col items-center gap-2 rounded-card text-[13px] font-bold transition enabled:hover:brightness-110 disabled:opacity-45"
      {...rest}
    >
      <span
        className="flex h-[58px] w-[58px] items-center justify-center rounded-full"
        style={{ background: color, color: dark ? '#0a0a0b' : '#fff' }}
      >
        <Icon size={26} />
      </span>
      {t(name)}
    </button>
  );
}

/** Aperçu dessiné par le même code que le fichier envoyé. */
function Preview({ card, format }: { card: ShareCard; format: ShareFormat }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const draw = () => {
      const context = canvas.current?.getContext('2d');
      if (!context) return;
      context.setTransform(0.5, 0, 0, 0.5, 0, 0);
      // L'aperçu fixe montre la première phrase du passage.
      drawShareCard(context, card, format, (card.lines[0]?.from ?? 0) + 0.4);
    };
    draw();
    void loadShareFonts().then(draw);
  }, [card, format]);
  return (
    <canvas
      ref={canvas}
      width={CARD_WIDTH / 2}
      height={CARD_HEIGHT / 2}
      role="img"
      aria-label={t('Aperçu de la carte')}
      className="mx-auto aspect-[9/16] w-[190px] rounded-[16px] sm:w-[250px]"
    />
  );
}

export function ShareSheet() {
  const track = useShare((s) => s.track);
  return track ? <Sheet key={track.id} track={track} /> : null;
}

function Sheet({ track }: { track: Track }) {
  const close = useShare((s) => s.close);
  const toast = useToast();
  const url = coverOf(track);
  const palette = useCoverPalette(url);
  const { lines } = useLyrics(track);
  const [cover, setCover] = useState<CoverImage | null>(null);
  const [format, setFormat] = useState<ShareFormat>(canGenerateShareVideo() ? 'video' : 'image');
  const [picked, setPicked] = useState<number | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  /** Dernier fichier fabriqué : une autre application le reprend tel quel. */
  const [ready, setReady] = useState<{ key: string; file: File } | null>(null);
  const alive = useRef(true);

  const duration = useTrackDuration(track);
  // Passage proposé : là où on écoute, sinon le refrain.
  const [proposed] = useState(() => {
    const player = usePlayer.getState();
    return player.currentTrack?.id === track.id && player.position > 3 ? player.position : null;
  });
  const last = Math.max(0, duration - CLIP_SECONDS);
  const start =
    picked ??
    (proposed === null && lines.length > 0
      ? Math.floor(Math.min(last, Math.max(0, chorusStart(lines) - 1)))
      : defaultClipStart(proposed ?? 0, duration, CLIP_SECONDS));
  const clip = useMemo(() => clipLines(lines, start, CLIP_SECONDS), [lines, start]);
  const card = useMemo<ShareCard>(
    () => ({ track, cover, palette, lines: clip }),
    [track, cover, palette, clip],
  );

  useEffect(() => {
    alive.current = true;
    void loadCover(url).then((image) => alive.current && setCover(image));
    return () => {
      alive.current = false;
    };
  }, [track, url]);

  const busy = progress !== null;
  const key = `${format}-${format === 'image' ? '' : start}`;

  const prepare = async (): Promise<File | null> => {
    if (ready?.key === key) return ready.file;
    setProgress(0);
    try {
      const blob =
        format === 'video'
          ? await generateShareVideo(card, start, setProgress)
          : await generateShareImage(card, format);
      if (!blob) throw new Error();
      const extension = blob.type.split('/')[1] ?? 'png';
      const file = new File([blob], `mixify-${track.id}.${extension}`, { type: blob.type });
      if (alive.current) setReady({ key, file });
      return file;
    } catch {
      if (alive.current) {
        toast.error(
          format === 'video'
            ? t('Vidéo impossible sur ce navigateur. Essaie « Image ».')
            : t('Image impossible sur ce navigateur.'),
        );
      }
      return null;
    } finally {
      if (alive.current) setProgress(null);
    }
  };

  const save = (file: File) => {
    const href = URL.createObjectURL(file);
    const anchor = document.createElement('a');
    anchor.href = href;
    anchor.download = file.name;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(href), 10_000);
  };

  const download = async () => {
    const file = await prepare();
    if (!file || !alive.current) return;
    save(file);
    toast.success(format === 'video' ? t('Vidéo téléchargée') : t('Image téléchargée'));
  };

  const sendTo = async (name: string) => {
    const file = await prepare();
    if (!file || !alive.current) return;
    if (!navigator.canShare?.({ files: [file] })) {
      save(file);
      toast.success(t('Fichier téléchargé : ajoute-le dans {app}.', { app: t(name) }));
      return;
    }
    try {
      await navigator.share({ files: [file], text: trackShareMessage(track) });
      close();
    } catch (error) {
      // Fabrication trop longue : le navigateur exige un nouveau geste.
      if ((error as DOMException).name !== 'AbortError') {
        toast.info(t('C’est prêt : touche encore {app} pour l’envoyer.', { app: t(name) }));
      }
    }
  };

  const copy = async () => {
    if (await copyText(trackShareUrl(track))) {
      setCopied(true);
      toast.success(t('Lien copié'));
    } else {
      toast.error(t('Copie impossible dans ce navigateur'));
    }
  };

  const listen = async () => {
    const player = usePlayer.getState();
    if (player.currentTrack?.id !== track.id) await player.playTrack(track);
    else if (!player.isPlaying) await player.toggle();
    usePlayer.getState().seek(start);
  };

  const chips = (
    <Chips
      label={t('Format du partage')}
      options={FORMATS.filter(
        ({ value }) => value === 'image' || (value === 'video' ? canGenerateShareVideo() : lines.length > 0),
      )}
      value={format}
      onChange={setFormat}
      className={busy ? 'pointer-events-none opacity-50' : ''}
    />
  );

  return (
    <Modal
      title={t('Partager')}
      onClose={close}
      width={720}
      header={<div className="hidden sm:block">{chips}</div>}
    >
      <div className="mb-4 flex justify-center sm:hidden">{chips}</div>
      <div className="grid gap-6 sm:grid-cols-[250px_minmax(0,1fr)] sm:gap-[30px]">
        <Preview card={card} format={format} />
        <div className="flex min-w-0 flex-col">
          {format !== 'image' && duration > CLIP_SECONDS && (
            <div className="mb-6">
              <div className="mb-3 flex items-baseline justify-between gap-3">
                <span className="font-bold">{t('Passage partagé')}</span>
                <span className="text-sm tabular-nums text-muted">
                  {t('{start} à {end}', {
                    start: formatTime(start),
                    end: formatTime(start + CLIP_SECONDS),
                  })}
                </span>
              </div>
              <div className={busy ? 'pointer-events-none opacity-50' : ''}>
                <ClipRange
                  duration={duration}
                  length={CLIP_SECONDS}
                  start={start}
                  onChange={setPicked}
                  label={t('Début du passage')}
                />
              </div>
              <button
                type="button"
                onClick={() => void listen()}
                disabled={busy}
                className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-muted transition hover:text-text disabled:opacity-45"
              >
                <Headphones size={16} />
                {t('Écouter ce passage')}
              </button>
            </div>
          )}
          <div className="grid grid-cols-3 gap-x-2.5 gap-y-5">
            <Target
              name="WhatsApp"
              color="#25D366"
              icon={MessageCircle}
              disabled={busy}
              onClick={() => {
                window.open(whatsAppShareLink(track), '_blank', 'noopener,noreferrer');
              }}
            />
            {APPS.map((app) => (
              <Target key={app.name} {...app} disabled={busy} onClick={() => void sendTo(app.name)} />
            ))}
            <Target
              name="SMS"
              color="#2F6BF0"
              icon={MessageSquare}
              disabled={busy}
              onClick={() => {
                window.location.href = `sms:?body=${encodeURIComponent(trackShareMessage(track))}`;
              }}
            />
          </div>
          <div className="mt-6 flex flex-wrap gap-2.5 sm:mt-auto sm:pt-6">
            <Button
              kind="soft"
              icon={copied ? Check : LinkIcon}
              onClick={() => void copy()}
              className="flex-1 !bg-line"
            >
              {t('Copier le lien')}
            </Button>
            <Button icon={Download} busy={busy} onClick={() => void download()} className="flex-1">
              {t('Télécharger')}
            </Button>
          </div>
          <p role="status" className="mt-3 min-h-[20px] text-sm text-muted">
            {busy &&
              (format === 'video'
                ? t('Création de la vidéo… {progress} %', { progress: Math.round(progress * 100) })
                : t('Création de l’image…'))}
          </p>
        </div>
      </div>
      <span className="sr-only">{trackLabel(track).title}</span>
    </Modal>
  );
}
