import { useEffect, useState, type CSSProperties } from 'react';

import { NEUTRAL_PALETTE, paletteFromPixels, type CoverPalette } from '../utils/coverPalette';

const cache = new Map<string, Promise<CoverPalette>>();
const SIDE = 24;

/** Teintes d'une pochette ; neutres si l'image ne peut pas être lue. */
export function coverPalette(url: string): Promise<CoverPalette> {
  let pending = cache.get(url);
  if (!pending) {
    pending = new Promise((resolve) => {
      const image = new Image();
      image.crossOrigin = 'anonymous';
      image.onerror = () => resolve(NEUTRAL_PALETTE);
      image.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = SIDE;
          canvas.height = SIDE;
          const context = canvas.getContext('2d');
          if (!context) return resolve(NEUTRAL_PALETTE);
          context.drawImage(image, 0, 0, SIDE, SIDE);
          resolve(paletteFromPixels(context.getImageData(0, 0, SIDE, SIDE).data));
        } catch {
          resolve(NEUTRAL_PALETTE); // Image d'un autre domaine : pixels interdits.
        }
      };
      image.src = url;
    });
    cache.set(url, pending);
  }
  return pending;
}

export function useCoverPalette(url?: string): CoverPalette {
  const [palette, setPalette] = useState(NEUTRAL_PALETTE);
  useEffect(() => {
    let current = true;
    if (!url) setPalette(NEUTRAL_PALETTE);
    else void coverPalette(url).then((next) => current && setPalette(next));
    return () => {
      current = false;
    };
  }, [url]);
  return palette;
}

/** Variables lues par les classes `.tint-*` (voir index.css). */
export function tintStyle(palette: CoverPalette): CSSProperties {
  return {
    '--tint-base': palette.base,
    '--tint-mid': palette.mid,
    '--tint-deep': palette.deep,
    '--tint-light': palette.light,
  } as CSSProperties;
}
