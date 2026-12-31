import type { ArtistProfile, Track } from '../types/music';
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

/** Adresse du site à diffuser, même depuis une version de travail. */
function publicOrigin(): string {
  const { hostname, origin } = window.location;
  return /^(localhost|127\.0\.0\.1)$/i.test(hostname) ? 'https://mixify.imasomo.com' : origin;
}

/** Page publique de l'artiste ; une inscription qui en vient compte pour lui. */
export function artistShareUrl({ slug }: Pick<ArtistProfile, 'slug'>): string {
  return slug ? `${publicOrigin()}/${slug}` : publicOrigin();
}

/** Enregistre un fichier fabriqué dans le navigateur. */
export function saveFile(file: File): void {
  const href = URL.createObjectURL(file);
  const anchor = document.createElement('a');
  anchor.href = href;
  anchor.download = file.name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(href), 10_000);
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
