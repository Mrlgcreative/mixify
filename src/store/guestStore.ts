import { create } from 'zustand';

import { getToken } from '../api/musicApi';
import type { Artist, Track } from '../types/music';

/** Ce que la personne voulait faire quand un compte est devenu nécessaire. */
export type Wish =
  | { kind: 'listen'; track: Track }
  | { kind: 'like'; trackId: string }
  | { kind: 'follow'; artist: Artist }
  | { kind: 'account' };

interface GuestStore {
  /** Feuille « La suite est gratuite » ouverte pour cette raison. */
  wish: Wish | null;
  /** Page de connexion ouverte par-dessus le site. */
  auth: 'login' | 'register' | null;
  openAuth: (auth: 'login' | 'register') => void;
  closeAuth: () => void;
  /** Google recharge la page : l'envie doit survivre jusqu'au retour. */
  keepWish: () => void;
}

const WISH_KEY = 'mixify.envie';

export const useGuest = create<GuestStore>((set, get) => ({
  wish: null,
  auth: null,
  openAuth: (auth) => {
    get().keepWish();
    set({ wish: null, auth });
  },
  closeAuth: () => {
    takeWish();
    set({ auth: null });
  },
  keepWish: () => {
    const { wish } = get();
    try {
      if (wish) sessionStorage.setItem(WISH_KEY, JSON.stringify(wish));
      else sessionStorage.removeItem(WISH_KEY);
    } catch {
      /* stockage indisponible : la personne refera son geste */
    }
  },
}));

/** L'envie gardée avant la connexion, une seule fois. */
export function takeWish(): Wish | null {
  try {
    const raw = sessionStorage.getItem(WISH_KEY);
    sessionStorage.removeItem(WISH_KEY);
    return raw ? (JSON.parse(raw) as Wish) : null;
  } catch {
    return null;
  }
}

export const isGuest = () => !getToken();

/** Vrai si un compte est ouvert ; sinon, propose d'en créer un. */
export function needAccount(wish: Wish): boolean {
  if (!isGuest()) return true;
  useGuest.setState({ wish });
  return false;
}

let extracts = 0;

/** À la fin d'un extrait : on propose la suite au premier, puis un sur trois. */
export function offerFullTrack(track: Track): boolean {
  extracts += 1;
  if (extracts % 3 !== 1) return false;
  needAccount({ kind: 'listen', track });
  return true;
}
