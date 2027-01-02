/** Teintes tirées d'une pochette : fond du lecteur, des paroles et du partage. */
export interface CoverPalette {
  /** Fond soutenu, lisible avec un texte crème. */
  base: string;
  mid: string;
  deep: string;
  /** Fond clair, lisible avec un texte encre. */
  light: string;
}

const BUCKETS = 24;
const CREAM = 0.88;

function toHsl(r: number, g: number, b: number): [number, number, number] {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, Math.min(1, s), l];
}

function toRgb(h: number, s: number, l: number): [number, number, number] {
  const channel = (n: number) => {
    const k = (n + h / 30) % 12;
    return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [channel(0), channel(8), channel(4)];
}

const luminance = (rgb: number[]): number =>
  rgb
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);

const hex = (rgb: number[]): string =>
  `#${rgb.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')}`;

/** Couleur la plus présente parmi les pixels colorés (RGBA, 0 à 255). */
export function paletteFromPixels(pixels: ArrayLike<number>): CoverPalette {
  const weight = new Array<number>(BUCKETS).fill(0);
  const saturation = new Array<number>(BUCKETS).fill(0);
  const hues = new Array<number>(BUCKETS).fill(0);
  const count = Math.max(1, Math.floor(pixels.length / 4));
  for (let i = 0; i + 3 < pixels.length; i += 4) {
    const [h, s, l] = toHsl(pixels[i] / 255, pixels[i + 1] / 255, pixels[i + 2] / 255);
    // Le vrai noir et le vrai blanc n'ont pas de teinte exploitable.
    // La peau domine la plupart des portraits : on lui préfère le décor et l'habit.
    const skin = h >= 5 && h <= 45 && s < 0.65;
    // Plafonné : une grande zone pâle compte plus qu'un petit détail vif.
    const w = Math.min(0.16, s * (1 - Math.abs(2 * l - 1))) * (skin ? 0.15 : 1);
    const bucket = Math.min(BUCKETS - 1, Math.floor((h / 360) * BUCKETS));
    weight[bucket] += w;
    saturation[bucket] += w * s;
    hues[bucket] += w * h;
  }
  const best = weight.indexOf(Math.max(...weight));
  const colorful = weight.reduce((sum, w) => sum + w, 0) / count > 0.012;
  const hue = colorful ? hues[best] / weight[best] : 40;
  const s = colorful ? Math.min(0.42, Math.max(0.14, (saturation[best] / weight[best]) * 0.7)) : 0.04;

  let l = 0.36;
  while (l > 0.16 && (CREAM + 0.05) / (luminance(toRgb(hue, s, l)) + 0.05) < 5.2) l -= 0.01;
  // Le bleu paraît sombre même clair : on monte jusqu'à un texte encre bien lisible.
  const lightS = Math.min(0.5, s * 1.15);
  let light = 0.68;
  while (light < 0.9 && (luminance(toRgb(hue, lightS, light)) + 0.05) / 0.053 < 7.4) light += 0.01;
  return {
    base: hex(toRgb(hue, s, l)),
    mid: hex(toRgb(hue, s, l * 0.58)),
    deep: hex(toRgb(hue, s * 0.7, 0.07)),
    light: hex(toRgb(hue, lightS, light)),
  };
}

export const NEUTRAL_PALETTE: CoverPalette = {
  base: '#3F3F46',
  mid: '#27272A',
  deep: '#111113',
  light: '#D4D4D8',
};
