import type { Mix } from '../types/music';
import { useRouter } from './routerStore';

/** Mix déjà affichés : ceux composés ici n'existent pas côté serveur. */
const known = new Map<string, Mix>();

export const knownMix = (id: string): Mix | undefined => known.get(id);

export function openMix(mix: Mix): void {
  known.set(mix.id, mix);
  useRouter.getState().go('mix-page', { id: mix.id });
}
