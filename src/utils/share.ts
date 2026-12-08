import { api } from '../api/musicApi';
import type { Track } from '../types/music';

/**
 * Lien WhatsApp pré-rempli avec le titre et le fichier audio : c'est ainsi que
 * la musique circule localement (le destinataire écoute sans installer l'app).
 * Si l'URL audio n'est pas disponible, on retombe sur le lien du site.
 */
export async function whatsAppShareLink(track: Track): Promise<string> {
  let target = window.location.origin;
  try {
    target = await api.getStreamUrl(track);
  } catch {
    /* flux introuvable : on partage au moins le lien de l'application */
  }
  const text = `${track.title} — ${track.artist.name} sur Mixify\n${target}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/** Lien public du morceau (page de partage web). */
export function trackShareUrl(track: Track): string {
  return `${window.location.origin}/track/${track.id}`;
}

/** Texte de partage commun aux applications : titre, artiste, lien. */
export function trackShareMessage(track: Track): string {
  return `${track.title} • ${track.artist.name} sur Mixify\n${trackShareUrl(track)}`;
}
