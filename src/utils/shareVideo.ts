import { api } from '../api/musicApi';
import type { Track } from '../types/music';
import { ellipsizeText, wrapTextLines } from './shareCardText';
import { trackShareMessage } from './share';

/** Dimensions de la carte partagée (mêmes repères que la carte mobile). */
const W = 1080;
const H = 1920;
const FPS = 30;
const MAX_SECONDS = 24;

const INK = '#0A0A0B';
const PAPER = '#F5F1E8';
const GOLD = '#F3C24B';
const LINE = '#2A2A2E';
const MUTED = '#8E8B84';
const SANS = "Satoshi, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
/** Échelle des planches de marque (600) vers la carte 1080. */
const U = 1.8;

/** Codecs acceptés par MediaRecorder, du plus compatible au plus sûr. */
const MIME_CANDIDATES = [
  'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
  'video/mp4',
  'video/webm;codecs=vp9,opus',
  'video/webm;codecs=vp8,opus',
  'video/webm',
];

type CoverImage = ImageBitmap | HTMLImageElement;

export interface ShareVideoResult {
  blob: Blob;
  mime: string;
  extension: 'mp4' | 'webm';
}

/** Codec vidéo le plus compatible avec les applications de partage. */
function videoMime(): string | null {
  if (typeof MediaRecorder === 'undefined') return null;
  return MIME_CANDIDATES.find((mime) => MediaRecorder.isTypeSupported(mime)) ?? null;
}

/** Vrai si le navigateur sait produire un extrait vidéo. */
export function canGenerateShareVideo(): boolean {
  return (
    typeof document !== 'undefined' &&
    typeof HTMLCanvasElement !== 'undefined' &&
    typeof HTMLCanvasElement.prototype.captureStream === 'function' &&
    videoMime() !== null
  );
}

async function loadCover(url?: string): Promise<CoverImage | null> {
  if (!url) return null;
  try {
    const response = await fetch(url, { mode: 'cors' });
    if (!response.ok) return null;
    const blob = await response.blob();
    // Blob same-origin : le canvas reste non entaché, captureStream fonctionne.
    if (typeof createImageBitmap === 'function') return await createImageBitmap(blob);
    const objectUrl = URL.createObjectURL(blob);
    const image = new Image();
    image.src = objectUrl;
    await image.decode();
    return image;
  } catch {
    return null;
  }
}

function imageSize(image: CoverImage): { width: number; height: number } {
  return 'naturalWidth' in image
    ? { width: image.naturalWidth, height: image.naturalHeight }
    : { width: image.width, height: image.height };
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
  ctx.fill();
}

/** Trois capsules de « La Mesure », sur une grille de 100. */
function drawMark(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
) {
  const capsules = [
    { x: 0, y: 20, height: 60 },
    { x: 40, y: 0, height: 100 },
    { x: 80, y: 10, height: 80 },
  ];
  ctx.fillStyle = color;
  for (const capsule of capsules) {
    roundRect(
      ctx,
      x + (capsule.x / 100) * size,
      y + (capsule.y / 100) * size,
      size * 0.2,
      (capsule.height / 100) * size,
      size * 0.1,
    );
  }
}

/** Mot-symbole `mixify` : le « x » est le seul or. */
function drawWordmark(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseline: number,
  size: number,
  color: string,
) {
  const spacing = size * -0.045;
  ctx.font = `700 ${size}px ${SANS}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = color;
  ctx.fillText('mi', x, baseline);
  const afterMi = x + ctx.measureText('mi').width + spacing * 2;
  ctx.fillStyle = GOLD;
  ctx.fillText('x', afterMi, baseline);
  ctx.fillStyle = color;
  ctx.fillText('ify', afterMi + ctx.measureText('x').width + spacing, baseline);
}

function formatTime(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/** Carte 9:16 « écoute » : encre, or en accent, pochette, titres et signature. */
function drawPoster(ctx: CanvasRenderingContext2D, track: Track, cover: CoverImage | null) {
  const pad = 26 * U;
  const maxTextWidth = W - pad * 2;

  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, W - 2, H - 2);

  // Barre haute : marque or, nom, face.
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const topSize = 24 * U;
  drawMark(ctx, pad, pad, topSize, GOLD);
  ctx.fillStyle = PAPER;
  ctx.font = `500 ${11 * U}px ${SANS}`;
  ctx.fillText('MIXIFY', pad + topSize + 10 * U, pad + topSize / 2);
  ctx.fillStyle = MUTED;
  ctx.textAlign = 'right';
  ctx.fillText('FACE A', W - pad, pad + topSize / 2);

  // Pochette, ou champ or avec la marque encre à 42 %.
  const coverY = pad + topSize + 22 * U;
  const coverW = maxTextWidth;
  const coverH = 368 * U;
  if (cover) {
    const { width, height } = imageSize(cover);
    const dstRatio = coverW / coverH;
    let sx = 0;
    let sy = 0;
    let sw = width;
    let sh = height;
    if (width / height > dstRatio) {
      sw = height * dstRatio;
      sx = (width - sw) / 2;
    } else {
      sh = width / dstRatio;
      sy = (height - sh) / 2;
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(pad, coverY, coverW, coverH);
    ctx.clip();
    ctx.drawImage(cover, sx, sy, sw, sh, pad, coverY, coverW, coverH);
    ctx.restore();
  } else {
    ctx.fillStyle = GOLD;
    ctx.fillRect(pad, coverY, coverW, coverH);
    const mark = Math.min(coverW, coverH) * 0.42;
    drawMark(ctx, pad + (coverW - mark) / 2, coverY + (coverH - mark) / 2, mark, INK);
  }

  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  const measure = (text: string) => ctx.measureText(text).width;

  // Titre : 2 lignes max, la seconde finit par « … » si ça dépasse.
  const titleSize = 34 * U;
  ctx.fillStyle = PAPER;
  ctx.font = `700 ${titleSize}px ${SANS}`;
  const wrapped = wrapTextLines(measure, track.title, maxTextWidth);
  const titleLines = wrapped.slice(0, 2);
  if (wrapped.length > 2) titleLines[1] = `${titleLines[1]}…`;
  let baseline = coverY + coverH + 24 * U + titleSize * 0.8;
  for (const line of titleLines) {
    ctx.fillText(ellipsizeText(measure, line, maxTextWidth), pad, baseline);
    baseline += titleSize * 1.05;
  }

  // Artiste puis album.
  ctx.fillStyle = MUTED;
  ctx.font = `400 ${17 * U}px ${SANS}`;
  ctx.fillText(ellipsizeText(measure, track.artist.name, maxTextWidth), pad, baseline + 8 * U);
  baseline += 8 * U + 17 * U;
  if (track.album?.title) {
    ctx.font = `400 ${13 * U}px ${SANS}`;
    ctx.fillText(ellipsizeText(measure, track.album.title, maxTextWidth), pad, baseline + 10 * U);
  }

  // Progression : piste ligne, remplissage or à 40 %, temps.
  const footerSize = 34 * U;
  const footerBaseline = H - pad - 4;
  const footerLine = footerBaseline - footerSize * 0.8;
  const barY = footerLine - 90;
  ctx.fillStyle = LINE;
  ctx.fillRect(pad, barY, maxTextWidth, 2);
  ctx.fillStyle = GOLD;
  ctx.fillRect(pad, barY, maxTextWidth * 0.4, 2);
  ctx.fillStyle = MUTED;
  ctx.font = `400 ${12 * U}px ${SANS}`;
  ctx.fillText('0:00', pad, barY + 30);
  ctx.textAlign = 'right';
  ctx.fillText(formatTime(track.duration), W - pad, barY + 30);

  // Pied : filet, mot-symbole, face.
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad, footerLine);
  ctx.lineTo(W - pad, footerLine);
  ctx.stroke();

  drawWordmark(ctx, pad, footerBaseline, footerSize, PAPER);
  ctx.textAlign = 'right';
  ctx.fillStyle = MUTED;
  ctx.font = `400 ${12 * U}px ${SANS}`;
  ctx.fillText('33⅓ tours', W - pad, footerBaseline);
}

async function decodeAudio(track: Track, ctx: AudioContext): Promise<AudioBuffer | null> {
  try {
    const url = await api.getStreamUrl(track);
    const response = await fetch(url);
    if (!response.ok) return null;
    return await ctx.decodeAudioData(await response.arrayBuffer());
  } catch {
    return null;
  }
}

/**
 * Extrait vidéo 9:16 (carte + audio) enregistré dans le navigateur.
 * `null` si le navigateur ne sait pas encoder ou si l'audio est introuvable.
 */
export async function generateShareVideo(
  track: Track,
  onProgress?: (ratio: number) => void,
): Promise<ShareVideoResult | null> {
  const mime = videoMime();
  if (!mime || !canGenerateShareVideo()) return null;

  // Contexte créé pendant le geste utilisateur : la politique autoplay
  // n'autorise le son qu'à ce moment-là.
  const audioCtx = new AudioContext();
  void audioCtx.resume();

  try {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx2d = canvas.getContext('2d');
    if (!ctx2d) return null;

    const [cover, audio] = await Promise.all([
      loadCover(track.album?.coverUrl ?? track.coverUrl),
      decodeAudio(track, audioCtx),
    ]);
    if (!audio) return null;
    drawPoster(ctx2d, track, cover);

    const stream = canvas.captureStream(FPS);
    const destination = audioCtx.createMediaStreamDestination();
    const source = audioCtx.createBufferSource();
    source.buffer = audio;
    source.connect(destination);
    const [audioTrack] = destination.stream.getAudioTracks();
    if (audioTrack) stream.addTrack(audioTrack);

    const seconds = Math.min(MAX_SECONDS, audio.duration);
    const recorder = new MediaRecorder(stream, {
      mimeType: mime,
      videoBitsPerSecond: 5_000_000,
    });
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.push(event.data);
    };
    const stopped = new Promise<void>((resolve) => {
      recorder.onstop = () => resolve();
    });

    recorder.start(250);
    source.start();
    const startedAt = performance.now();
    let lastPercent = -1;
    await new Promise<void>((resolve) => {
      const tick = () => {
        const elapsed = (performance.now() - startedAt) / 1000;
        const percent = Math.round(Math.min(1, elapsed / seconds) * 100);
        if (percent !== lastPercent) {
          lastPercent = percent;
          onProgress?.(percent / 100);
        }
        if (elapsed >= seconds) resolve();
        else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    try {
      source.stop();
    } catch {
      /* source déjà terminée */
    }
    recorder.stop();
    await stopped;
    stream.getTracks().forEach((streamTrack) => streamTrack.stop());

    const type = mime.split(';')[0];
    return {
      blob: new Blob(chunks, { type }),
      mime: type,
      extension: type === 'video/mp4' ? 'mp4' : 'webm',
    };
  } finally {
    void audioCtx.close();
  }
}

/** Partage la vidéo via la feuille système, sinon la télécharge. */
export async function shareVideoFile(
  track: Track,
  video: ShareVideoResult,
): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const file = new File([video.blob], `mixify-${track.id}.${video.extension}`, {
    type: video.mime,
  });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({
        files: [file],
        title: track.title,
        text: trackShareMessage(track),
      });
      return 'shared';
    } catch (error) {
      if ((error as DOMException)?.name === 'AbortError') return 'cancelled';
    }
  }
  const url = URL.createObjectURL(video.blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = file.name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return 'downloaded';
}
