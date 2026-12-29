/** Ligne de paroles horodatée, en secondes. */
export interface LyricLine {
  at: number;
  text: string;
}

const STAMP = /\[(\d{1,3}):(\d{2}(?:[.:]\d{1,3})?)\]/g;

/** Lignes d'un LRC, triées ; vide si le texte n'est pas horodaté. */
export function parseLyrics(lrc: string | null | undefined): LyricLine[] {
  if (!lrc) return [];
  const lines: LyricLine[] = [];
  for (const raw of lrc.split(/\r?\n/)) {
    const stamps = [...raw.matchAll(STAMP)];
    if (stamps.length === 0) continue;
    const text = raw.replace(STAMP, '').trim();
    for (const [, minutes, seconds] of stamps) {
      lines.push({ at: Number(minutes) * 60 + Number(seconds.replace(':', '.')), text });
    }
  }
  return lines.sort((a, b) => a.at - b.at);
}

/** Dernière ligne commencée à cet instant, -1 avant la première. */
export function lineIndexAt(lines: LyricLine[], position: number): number {
  let index = -1;
  for (let i = 0; i < lines.length && lines[i].at <= position; i += 1) index = i;
  return index;
}

export interface ClipLine {
  text: string;
  /** Début et fin dans l'extrait, en secondes. */
  from: number;
  to: number;
}

/** Paroles chantées pendant l'extrait, recalées sur son début. */
export function clipLines(lines: LyricLine[], start: number, length: number): ClipLine[] {
  const clip: ClipLine[] = [];
  lines.forEach((line, index) => {
    const end = lines[index + 1]?.at ?? line.at + 6;
    const from = Math.max(0, line.at - start);
    const to = Math.min(length, end - start);
    // Un bout de ligne trop court ne ferait que clignoter.
    if (line.text && line.at < start + length && to - from >= 0.6) {
      clip.push({ text: line.text, from, to });
    }
  });
  return clip;
}

/** Début d'extrait proposé : là où on écoute, sinon après l'introduction. */
export function defaultClipStart(position: number, duration: number, length: number): number {
  const last = Math.max(0, duration - length);
  return Math.floor(Math.min(last, position > 3 ? position : duration * 0.25));
}

/** Début du refrain : la phrase la plus répétée, sinon la première chantée. */
export function chorusStart(lines: LyricLine[]): number {
  const seen = new Map<string, { at: number; count: number }>();
  for (const { at, text } of lines) {
    const key = text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    if (key.length < 4) continue;
    const entry = seen.get(key);
    if (entry) entry.count += 1;
    else seen.set(key, { at, count: 1 });
  }
  let best: { at: number; count: number } | null = null;
  for (const entry of seen.values()) if (!best || entry.count > best.count) best = entry;
  return best?.at ?? lines[0]?.at ?? 0;
}
