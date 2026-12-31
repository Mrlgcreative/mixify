import { create } from 'zustand';

import { api } from '../api/musicApi';
import { t } from '../i18n';
import { needAccount } from './guestStore';
import type { Artist, ArtistProfile, Follower, FollowedArtist } from '../types/music';

interface FollowsStore {
  following: FollowedArtist[];
  followers: Follower[];
  myArtist: ArtistProfile | null;
  loaded: boolean;
  busyId: string | null;
  error: string | null;
  load: () => Promise<void>;
  toggle: (artist: Artist) => Promise<void>;
  reset: () => void;
}

/** Abonnements partagés entre la recherche, le profil et l'espace artiste. */
export const useFollows = create<FollowsStore>((set, get) => ({
  following: [],
  followers: [],
  myArtist: null,
  loaded: false,
  busyId: null,
  error: null,

  async load() {
    try {
      const data = await api.getFollows();
      set({ ...data, loaded: true, error: null });
    } catch (error) {
      set({
        loaded: true,
        error: error instanceof Error ? error.message : t('Abonnements indisponibles'),
      });
    }
  },

  async toggle(artist) {
    const artistId = artist?.id;
    if (!artistId || artistId === 'inconnu' || artistId.trim() === '') {
      set({ error: t("Impossible de suivre cet artiste"), busyId: null });
      return;
    }
    if (!needAccount({ kind: 'follow', artist })) return;
    const following = get().following.some((item) => item.id === artistId);
    set({ busyId: artistId, error: null });
    try {
      if (following) await api.unfollowArtist(artistId);
      else await api.followArtist(artistId);
      await get().load();
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Action impossible',
      });
    } finally {
      set({ busyId: null });
    }
  },

  reset() {
    set({
      following: [],
      followers: [],
      myArtist: null,
      loaded: false,
      busyId: null,
      error: null,
    });
  },
}));
