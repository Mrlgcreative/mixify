import { api } from '../api/musicApi';
import { LOGO, MARK } from '../components/Logo/shapes';
import type { Track } from '../types/music';
import type { CoverPalette } from './coverPalette';
import type { ClipLine } from './lyricLines';
import { ellipsizeText, wrapTextLines } from './shareCardText';
import { trackLabel } from './trackLabel';

/** Dimensions de la carte partagée, au format des stories. */
export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1920;
/** Durée du passage partagé, en secondes. */
export const CLIP_SECONDS = 30;
const FPS = 30;

const PAPER = '#F5F1E8';
const GOLD = '#F3C24B';
const SOFT = 'rgba(245, 241, 232, 0.78)';
export const SANS = "'Mixify Nocturne', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

/** Charge les fontes de la carte : le canvas ne les demande pas lui-même. */
export async function loadShareFonts(): Promise<void> {
  const fonts = [`500 58px ${SANS}`, `700 58px ${SANS}`, `900 58px ${SANS}`];
  await Promise.allSettled(fonts.map((font) => document.fonts?.load(font)));
}
const PAD = 95;

/** Codecs acceptés par MediaRecorder, du plus compatible au plus sûr. */
const MIME_CANDIDATES = [
  'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
  'video/mp4',
  'video/webm;codecs=vp9,opus',
  'video/webm;codecs=vp8,opus',
  'video/webm',
];

export type CoverImage = ImageBitmap | HTMLImageElement;

/** Vidéo et image montrent la pochette ; paroles laisse toute la place au texte. */
export type ShareFormat = 'video' | 'image' | 'lyrics';

export interface ShareCard {
  track: Track;
  cover: CoverImage | null;
  palette: CoverPalette;
  /** Paroles chantées pendant le passage. */
  lines: ClipLine[];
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

export async function loadCover(url?: string): Promise<CoverImage | null> {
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

/** Le « m » seul, centré dans un carré. */
export function drawMark(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
) {
  const scale = size / Math.max(MARK.width, MARK.height);
  ctx.save();
  ctx.translate(x + (size - MARK.width * scale) / 2, y + (size - MARK.height * scale) / 2);
  ctx.scale(scale, scale);
  ctx.translate(-MARK.x, -MARK.y);
  ctx.fillStyle = color;
  ctx.fill(new Path2D(MARK.path));
  ctx.restore();
}

/** Logo complet : le « x » et son point sont en or. */
function drawLogo(ctx: CanvasRenderingContext2D, x: number, y: number, height: number) {
  const scale = height / LOGO.height;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.translate(-LOGO.x, -LOGO.y);
  ctx.fillStyle = PAPER;
  ctx.fill(new Path2D(LOGO.letters));
  ctx.fillStyle = GOLD;
  ctx.fill(new Path2D(LOGO.dancer));
  ctx.beginPath();
  ctx.arc(LOGO.dot.cx, LOGO.dot.cy, LOGO.dot.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawCover(
  ctx: CanvasRenderingContext2D,
  cover: CoverImage | null,
  x: number,
  y: number,
  size: number,
  radius: number,
) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 10, 11, 0.35)';
  roundRect(ctx, x, y, size, size, radius);
  ctx.clip();
  if (cover) {
    const { width, height } = imageSize(cover);
    const side = Math.min(width, height);
    ctx.drawImage(cover, (width - side) / 2, (height - side) / 2, side, side, x, y, size, size);
  } else {
    ctx.fillStyle = '#242427';
    ctx.fillRect(x, y, size, size);
    drawMark(ctx, x + size * 0.25, y + size * 0.25, size * 0.5, GOLD);
  }
  ctx.restore();
}

/** Texte sur plusieurs lignes ; rend l'ordonnée de la ligne suivante. */
function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  y: number,
  size: number,
  weight: number,
  maxLines: number,
  x = PAD,
  leading = 1.12,
): number {
  ctx.font = `${weight} ${size}px ${SANS}`;
  const width = CARD_WIDTH - PAD - x;
  const measure = (value: string) => ctx.measureText(value).width;
  const all = wrapTextLines(measure, text, width);
  const shown = all.slice(0, maxLines);
  if (all.length > maxLines) shown[maxLines - 1] += ' …';
  let baseline = y + size * 0.8;
  for (const line of shown) {
    ctx.fillText(ellipsizeText(measure, line, width), x, baseline);
    baseline += size * leading;
  }
  return y + shown.length * size * leading;
}

/** Dessine la carte 9:16 à un instant du passage. */
export function drawShareCard(
  ctx: CanvasRenderingContext2D,
  { track, cover, palette, lines }: ShareCard,
  format: ShareFormat,
  time: number,
) {
  const { title, artist } = trackLabel(track);
  const inner = CARD_WIDTH - PAD * 2;
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = palette.base;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  if (format === 'lyrics') {
    drawCover(ctx, cover, PAD, PAD, 170, 24);
    ctx.fillStyle = PAPER;
    drawText(ctx, title, PAD + 26, 58, 700, 1, PAD + 206);
    ctx.fillStyle = SOFT;
    drawText(ctx, artist, PAD + 98, 46, 500, 1, PAD + 206);
    ctx.fillStyle = PAPER;
    let y = 420;
    for (const line of lines) {
      ctx.font = `900 104px ${SANS}`;
      const rows = wrapTextLines((value) => ctx.measureText(value).width, line.text, inner).length;
      if (y + rows * 114 > 1650) break;
      y = drawText(ctx, line.text, y, 104, 900, 4, PAD, 1.1) + 34;
    }
  } else {
    const lyric = format === 'video' && lines.length > 0;
    const top = lyric ? PAD : 300;
    drawCover(ctx, cover, PAD, top, inner, 43);
    ctx.fillStyle = PAPER;
    let y = drawText(ctx, title, top + inner + 62, 76, 700, lyric ? 1 : 2);
    ctx.fillStyle = SOFT;
    y = drawText(ctx, artist, y + 10, 58, 500, 1);
    const line = lyric ? lines.find((item) => time >= item.from && time < item.to) : undefined;
    if (line) {
      // La ligne monte en apparaissant, puis s'efface avant la suivante.
      const enter = Math.min(1, (time - line.from) / 0.35);
      const eased = line.from === 0 ? 1 : 1 - (1 - enter) ** 3;
      ctx.globalAlpha = Math.min(eased, Math.max(0, (line.to - time) / 0.2));
      ctx.fillStyle = PAPER;
      drawText(ctx, line.text, y + 60 + (1 - eased) * 36, 108, 900, 3);
      ctx.globalAlpha = 1;
    }
  }

  drawLogo(ctx, PAD, CARD_HEIGHT - PAD - 108, 108);
}

/** Image PNG de la carte. */
export async function generateShareImage(card: ShareCard, format: ShareFormat): Promise<Blob | null> {
  const canvas = document.createElement('canvas');
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  await loadShareFonts();
  drawShareCard(ctx, card, format, 0);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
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
  card: ShareCard,
  start: number,
  onProgress?: (ratio: number) => void,
): Promise<Blob | null> {
  const mime = videoMime();
  if (!mime || !canGenerateShareVideo()) return null;

  // Contexte créé pendant le geste utilisateur : la politique autoplay
  // n'autorise le son qu'à ce moment-là.
  const audioCtx = new AudioContext();
  void audioCtx.resume();

  try {
    const canvas = document.createElement('canvas');
    canvas.width = CARD_WIDTH;
    canvas.height = CARD_HEIGHT;
    const ctx2d = canvas.getContext('2d');
    if (!ctx2d) return null;

    const [audio] = await Promise.all([decodeAudio(card.track, audioCtx), loadShareFonts()]);
    if (!audio) return null;
    drawShareCard(ctx2d, card, 'video', 0);

    const stream = canvas.captureStream(FPS);
    const destination = audioCtx.createMediaStreamDestination();
    const source = audioCtx.createBufferSource();
    source.buffer = audio;
    source.connect(destination);
    const [audioTrack] = destination.stream.getAudioTracks();
    if (audioTrack) stream.addTrack(audioTrack);

    const from = Math.min(start, Math.max(0, audio.duration - CLIP_SECONDS));
    const seconds = Math.min(CLIP_SECONDS, audio.duration);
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
    source.start(0, from, seconds);
    const startedAt = performance.now();
    let lastPercent = -1;
    await new Promise<void>((resolve) => {
      const tick = () => {
        const elapsed = (performance.now() - startedAt) / 1000;
        drawShareCard(ctx2d, card, 'video', elapsed);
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

    return new Blob(chunks, { type: mime.split(';')[0] });
  } finally {
    void audioCtx.close();
  }
}
