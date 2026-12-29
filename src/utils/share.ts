import type { Track } from '../types/music';
import { trackLabel } from './trackLabel';

/**
 * Lien WhatsApp pré-rempli : titre, artiste et page de partage. Jamais le
 * fichier audio : la page fait écouter un extrait, la suite est dans Mixify.
 */
export function whatsAppShareLink(track: Track): string {
  const { title, artist } = trackLabel(track);
  const text = `${title} — ${artist} sur Mixify\n${trackShareUrl(track)}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/** Lien public du morceau (page de partage web). */
export function trackShareUrl(track: Track): string {
  return `${window.location.origin}/track/${track.id}`;
}

/** Texte de partage commun aux applications : titre, artiste, lien. */
export function trackShareMessage(track: Track): string {
  const { title, artist } = trackLabel(track);
  return `${title} • ${artist} sur Mixify\n${trackShareUrl(track)}`;
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
