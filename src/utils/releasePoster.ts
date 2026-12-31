import QRCode from 'qrcode';

import { MARK } from '../components/Logo/shapes';
import { t } from '../i18n';
import { ellipsizeText, wrapTextLines } from './shareCardText';
import { CARD_HEIGHT, CARD_WIDTH, SANS, drawCover, drawMark, loadShareFonts, type CoverImage } from './shareVideo';

export interface ReleasePoster {
  title: string;
  artist: string;
  cover: CoverImage | null;
  /** Date déjà écrite, pour un titre seulement annoncé. */
  release: string | null;
  /** Lien ouvert par le code, affiché sans « https:// ». */
  url: string;
}

const PAPER = '#F5F1E8';
const INK = '#0A0A0B';
const GOLD = '#F3C24B';
const COVER = 780;
const CODE = 220;

/** Pochette très floutée : dessinée minuscule, puis agrandie en trois fois. */
function drawBackdrop(ctx: CanvasRenderingContext2D, cover: CoverImage | null) {
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  if (cover) {
    let source: CanvasImageSource = cover;
    for (const side of [8, 40, 200]) {
      const canvas = document.createElement('canvas');
      canvas.width = side;
      canvas.height = side;
      const small = canvas.getContext('2d');
      if (!small) return;
      small.imageSmoothingQuality = 'high';
      small.drawImage(source, 0, 0, side, side);
      source = canvas;
    }
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, (CARD_WIDTH - CARD_HEIGHT) / 2, 0, CARD_HEIGHT, CARD_HEIGHT);
  }
  const shade = ctx.createLinearGradient(0, 0, 0, CARD_HEIGHT);
  shade.addColorStop(0, 'rgba(10, 10, 11, 0.62)');
  shade.addColorStop(0.6, 'rgba(10, 10, 11, 0.7)');
  shade.addColorStop(1, 'rgba(10, 10, 11, 0.9)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
}

function drawCode(ctx: CanvasRenderingContext2D, url: string, x: number, y: number) {
  const { modules } = QRCode.create(url, { errorCorrectionLevel: 'M' });
  const quiet = 3;
  const cell = CODE / (modules.size + quiet * 2);
  ctx.fillStyle = PAPER;
  ctx.beginPath();
  ctx.roundRect(x, y, CODE, CODE, 20);
  ctx.fill();
  ctx.fillStyle = INK;
  for (let row = 0; row < modules.size; row += 1) {
    for (let column = 0; column < modules.size; column += 1) {
      if (!modules.get(row, column)) continue;
      // Un léger chevauchement évite les filets clairs entre deux cases.
      ctx.fillRect(x + (column + quiet) * cell, y + (row + quiet) * cell, cell + 0.4, cell + 0.4);
    }
  }
}

/** Affiche 9:16 d'une sortie : pochette, titre, artiste et code à scanner. */
export function drawReleasePoster(ctx: CanvasRenderingContext2D, poster: ReleasePoster) {
  drawBackdrop(ctx, poster.cover);
  const center = CARD_WIDTH / 2;
  const measure = (value: string) => ctx.measureText(value).width;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'center';

  ctx.fillStyle = GOLD;
  ctx.font = `700 46px ${SANS}`;
  ctx.fillText(poster.release ? t('Sortie le {date}', { date: poster.release }) : t('Nouveau titre'), center, 238);
  drawCover(ctx, poster.cover, (CARD_WIDTH - COVER) / 2, 300, COVER, 32);

  // Le titre tient sur deux lignes au plus, aussi grand que possible.
  const width = CARD_WIDTH - 150;
  let size = 132;
  let lines: string[] = [];
  for (; ; size -= 8) {
    ctx.font = `900 ${size}px ${SANS}`;
    lines = wrapTextLines(measure, poster.title, width);
    // Sur deux lignes, un titre plus grand descendrait jusqu'au code.
    const fits = lines.length === 1 || (lines.length === 2 && size <= 100);
    if ((fits && lines.every((line) => measure(line) <= width)) || size <= 68) break;
  }
  if (lines.length > 2) lines = [lines[0], `${lines.slice(1).join(' ')}`];
  ctx.fillStyle = PAPER;
  let y = 1122 + size * 0.84;
  for (const line of lines) {
    ctx.fillText(ellipsizeText(measure, line, width), center, y);
    y += size * 1.02;
  }
  ctx.font = `500 56px ${SANS}`;
  ctx.fillText(ellipsizeText(measure, poster.artist, width), center, y - size * 1.02 + 84);

  // Code et lien, centrés ensemble.
  const call = poster.release ? t('Suis l’artiste') : t('Écoute-la maintenant');
  const link = poster.url.replace(/^https?:\/\//, '');
  const room = CARD_WIDTH - 120 - CODE - 40;
  ctx.font = `700 44px ${SANS}`;
  const callWidth = measure(call);
  let linkSize = 40;
  for (; linkSize > 26; linkSize -= 2) {
    ctx.font = `500 ${linkSize}px ${SANS}`;
    if (measure(link) <= room) break;
  }
  const shown = ellipsizeText(measure, link, room);
  const textWidth = Math.max(callWidth, measure(shown));
  const left = (CARD_WIDTH - CODE - 40 - textWidth) / 2;
  const top = 1446;
  drawCode(ctx, poster.url, left, top);
  ctx.textAlign = 'left';
  ctx.fillStyle = PAPER;
  ctx.fillText(shown, left + CODE + 40, top + CODE / 2 + 48);
  ctx.font = `700 44px ${SANS}`;
  ctx.fillText(call, left + CODE + 40, top + CODE / 2 - 8);

  const mark = 104;
  drawMark(ctx, center - mark / 2, 1738, (mark * Math.max(MARK.width, MARK.height)) / MARK.width, GOLD);
}

export async function releasePosterFile(poster: ReleasePoster): Promise<File | null> {
  const canvas = document.createElement('canvas');
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  await loadShareFonts();
  drawReleasePoster(ctx, poster);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
  return blob && new File([blob], 'mixify-affiche.jpg', { type: blob.type });
}
