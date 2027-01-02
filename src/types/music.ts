/**
 * Modèle de données musical — mirrors the shape of a typical REST API payload.
 * Every field the UI needs is optional so that a real backend can evolve
 * independently from the frontend (partial payloads are tolerated).
 */

export interface Artist {
  id: string;
  name: string;
  imageUrl?: string;
  genres?: string[];
  followers?: number;
  /** Pays ou ville déclarés (ex. « Kolwezi, RDC »). */
  country?: string;
  /** Badge certifié (profils vérifiés). */
  verified?: boolean;
}

/** Profil artiste complet (espace artiste : édition, bannière, bio…). */
export interface ArtistProfile extends Artist {
  userId: string;
  slug?: string;
  bio?: string;
  bannerUrl?: string;
  country?: string;
  websiteUrl?: string;
  socialLinks?: string;
  verified?: boolean;
  followers: number;
}

/** Données de l'espace artiste : profil + catalogue personnel. */
export interface ArtistDashboard {
  artist: ArtistProfile;
  tracks: Track[];
  totalDurationMs: number;
  /** Parrainage : code public, filleuls comptés et seuil de certification. */
  referral?: {
    code: string | null;
    count: number;
    required: number;
  };
}

/** Chiffres d'une période. */
export interface ArtistMetrics {
  plays: number;
  listeners: number;
  listeningMs: number;
  favorites: number;
}

/** Détail par période ; absent tant que le serveur n'est pas à jour. */
export interface ArtistInsights {
  /** 30 valeurs, une par jour, de la plus ancienne à la plus récente. */
  series: Record<keyof ArtistMetrics, number[]>;
  periods: Record<'week' | 'month', { current: ArtistMetrics; previous: ArtistMetrics }>;
}

/** Statistiques d'écoute d'un artiste (miroir de `GET /api/artists/me/stats`). */
export interface ArtistStats {
  followers: number;
  totals: {
    tracks: number;
    published: number;
    plays: number;
    uniqueListeners: number;
    favorites: number;
    playlistAdds: number;
    listeningMs: number;
  };
  /** 30 jours UTC glissants, du plus ancien au plus récent. */
  daily: Array<{ date: string; plays: number }>;
  insights?: ArtistInsights;
  tracks: Array<{
    id: string;
    title: string;
    status: string | null;
    plays: number;
    uniqueListeners: number;
    favorites: number;
    playlistAdds: number;
    lastPlayedAt: string | null;
  }>;
}

/** Transition recommandée par l'IA pour une paire de morceaux consécutifs. */
export interface MixTransition {
  style: 'blend' | 'bass_swap' | 'filter_sweep' | 'echo_out' | 'cut';
  /** Durée du fondu en secondes (1–16 côté backend, ~0,08 pour un cut). */
  duration: number;
  tempoSync: boolean;
  reason: string | null;
}

/** Plan de mix : ordre de passage + transition indexée par `from->to`. */
export interface MixPlan {
  order: string[];
  transitions: Record<string, MixTransition>;
}

/** Champs modifiables du profil artiste. */
export interface ArtistInput {
  name: string;
  bio?: string;
  imageUrl?: string;
  bannerUrl?: string;
  /** Genres séparés par des virgules (format stocké par le backend). */
  genres?: string;
  country?: string;
  websiteUrl?: string;
  socialLinks?: string;
}

/** Champs modifiables d'un morceau. */
export interface TrackInput {
  title: string;
  album?: string;
  genre?: string;
  bpm?: number;
  key?: string;
  year?: number;
  coverUrl?: string;
  /** Paroles : texte simple ou LRC horodaté ; vide pour les effacer. */
  lyrics?: string;
}

export interface Album {
  id: string;
  title: string;
  coverUrl?: string;
  year?: number;
  artist?: Artist;
  trackCount?: number;
}

export interface Track {
  id: string;
  title: string;
  artist: Artist;
  album?: Album;
  /** Pochette propre au morceau (prime sur celle de l'album). */
  coverUrl?: string;
  /** Durée en secondes. */
  duration: number;
  /** Date de sortie annoncée (ISO) : annonce seulement avant la date. */
  releaseAt?: string;
  /** URL de streaming déjà résolue (l'API peut aussi l'exposer via getStreamUrl). */
  streamUrl?: string;
  /** BPM : utilisé par l'Auto-Mix pour synchroniser le tempo (beat-sync). */
  bpm?: number;
  /** Tonalité, affichée dans le panneau latéral. */
  key?: string;
  /** Genre musical (texte libre). */
  genre?: string;
  /** Écoutes des 7 derniers jours (tous comptes), quand l'API les fournit. */
  plays?: number;
  year?: number;
  explicit?: boolean;
  /** Identifiant de l'entrée dans une playlist (`playlist_tracks`). */
  playlistEntryId?: string;
  /** Paroles données par l'artiste (LRC ou texte simple). */
  lyrics?: string;
}

export interface Playlist {
  id: string;
  title: string;
  description?: string;
  coverUrl?: string;
  owner?: string;
  tracks: Track[];
}

/** Élément d'un rayon (caroussel) de la page d'accueil. */
export interface Shelf {
  id: string;
  title: string;
  subtitle?: string;
  items: Array<Track | Album | Artist | Playlist>;
}

/** Mix généré côté serveur (« Tes favoris en mix », etc.). */
export interface Mix {
  id: string;
  title: string;
  subtitle?: string;
  coverUrl?: string;
  tracks: Track[];
  estimatedDurationMs?: number;
}

export interface HomeFeed {
  greeting: string;
  shelves: Shelf[];
}

export interface SearchResults {
  tracks: Track[];
  albums: Album[];
  artists: Artist[];
  playlists: Playlist[];
}

/** Contenu de la bibliothèque de l'utilisateur. */
export interface Library {
  playlists: Playlist[];
  liked: Track[];
}

/** Entrée de l'historique d'écoute (module profil). */
export interface HistoryEntry {
  id: string;
  title: string;
  artist: string;
  coverUrl?: string;
  genre?: string;
  durationMs: number;
  playedAt: string;
  /** Morceau du catalogue (absent pour un morceau externe). */
  track?: Track;
}

/** Compte qui suit le profil artiste de l'utilisateur. */
export interface Follower {
  id: string;
  name: string;
  avatarUrl?: string;
  followedAt?: string;
}

/** Artiste suivi par l'utilisateur. */
export interface FollowedArtist extends Artist {
  followId: string;
  followers: number;
}

/** Abonnements et abonnés du compte connecté. */
export interface ProfileFollows {
  following: FollowedArtist[];
  followers: Follower[];
  /** Profil artiste du compte, s'il existe. */
  myArtist: ArtistProfile | null;
}

/** Story d'artiste : une image + un extrait de morceau, visible 24 h. */
export interface Story {
  id: string;
  artistId: string;
  artistName: string;
  artistImage?: string;
  imageUrl: string;
  caption?: string;
  createdAt: string;
  expiresAt: string;
  /** Début de l'extrait de 30 s dans le morceau. */
  excerptStartMs: number;
  /** Nombre de « forces » (likes) reçues. */
  forceCount: number;
  /** Vrai si le compte connecté a déjà donné sa force. */
  forced: boolean;
  track?: Track;
}

/** Commentaire d'un auditeur sous une story. */
export interface StoryComment {
  id: string;
  storyId: string;
  userId: string;
  name: string;
  avatarUrl?: string;
  body: string;
  createdAt: string;
}

export type RepeatMode = 'off' | 'all' | 'one';

/** Mode de transition entre titres, calqué sur les réglages d'Apple Music. */
export type TransitionMode = 'off' | 'automix' | 'crossfade';

/** Vue de l'application (pas de router : navigation locale pilotée par l'état). */
export type ViewName =
  | 'home'
  | 'search'
  | 'charts'
  | 'library'
  | 'liked'
  | 'playlist'
  | 'album'
  | 'artist-page'
  | 'station'
  | 'mix-page'
  | 'story-new'
  | 'mix'
  | 'artist'
  | 'profile'
  | 'admin'
  | 'developer';

/** État du lecteur — miroir du store Zustand. */
export interface PlayerState {
  queue: Track[];
  currentIndex: number;
  isPlaying: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  volume: number;
  muted: boolean;
  /** Position courante en secondes. */
  position: number;
  /** Durée du titre courant en secondes. */
  duration: number;
  transitionStyle: TransitionMode;
  /** Durée fixe du fondu enchaîné (utilisée seulement en mode `crossfade`). */
  crossfadeSeconds: number;
  /** Un fondu AutoMix/Crossfade est en cours (indicateur « Mixage »). */
  mixing: boolean;
}
