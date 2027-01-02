import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';

import { referralCodeFromUrl } from '../components/Auth/authValidation';
import { DEV_SPACE, SESSION_PREFIX } from '../space';
import type { AuthUser, Role } from '../types/auth';
import { codeChallenge, parseMobileAuthUrl, randomVerifier } from '../utils/pkce';
import { t } from '../i18n';
import { forgetSearchPlaylists, useSearchIndex } from '../store/searchIndex';
import type {
  Artist,
  ArtistDashboard,
  ArtistInput,
  ArtistProfile,
  ArtistStats,
  FollowedArtist,
  HistoryEntry,
  HomeFeed,
  Library,
  Mix,
  MixPlan,
  MixTransition,
  Playlist,
  ProfileFollows,
  Shelf,
  Story,
  StoryComment,
  Track,
  TrackInput,
} from '../types/music';

/**
 * Client du backend Mixify (Next.js, routes `/api/...`).
 *
 * Le front ne connaît que les types internes (`src/types/music.ts`) : ce module
 * mappe les réponses brutes (snake_case, durées en ms) vers ces types.
 * Session : token JWT en localStorage, envoyé en `Authorization: Bearer`.
 */

export const BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001').replace(
  /\/$/,
  '',
);

const TOKEN_KEY = `${SESSION_PREFIX}.token`;

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null): void {
  forgetSearchPlaylists();
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* stockage indisponible (mode privé) : session non persistée */
  }
}

/** Nonce à usage unique du retour Google, conservé dans l'onglet qui a lancé la connexion. */
const OAUTH_NONCE_KEY = 'mixify.oauth_nonce';

function randomNonce(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
}

/** URL de départ de la connexion Google (retour sur le front avec #token=…&nonce=…). */
export function googleLoginUrl(role?: Role): string {
  const query = new URLSearchParams();
  if (DEV_SPACE) query.set('space', 'dev');
  if (role === 'artiste') query.set('role', 'artiste');
  // Parrainage : le code voyage dans le state OAuth, jamais dans le jeton.
  const ref = referralCodeFromUrl();
  if (ref) query.set('ref', ref);
  // Un lien #token=… forgé n'a pas ce nonce : il ne peut pas installer de session.
  const nonce = randomNonce();
  try {
    sessionStorage.setItem(OAUTH_NONCE_KEY, nonce);
  } catch {
    /* stockage indisponible : le retour Google sera refusé, pas de session au hasard */
  }
  query.set('nonce', nonce);
  return `${BASE_URL}/api/auth/google?${query.toString()}`;
}

/** Résultat du retour Google (#token=… / #error=…), puis nettoie l'URL. */
export function takeAuthCallback(): { token?: string; error?: string } {
  const params = new URLSearchParams(window.location.hash.slice(1));
  if (!params.has('token') && !params.has('error')) return {};
  window.history.replaceState(
    null,
    '',
    window.location.pathname + window.location.search,
  );
  const token = params.get('token') ?? undefined;
  const error = params.get('error') ?? undefined;
  if (!token) return { error };

  let expected = '';
  try {
    expected = sessionStorage.getItem(OAUTH_NONCE_KEY) ?? '';
    sessionStorage.removeItem(OAUTH_NONCE_KEY);
  } catch {
    expected = '';
  }
  if (!expected || params.get('nonce') !== expected) {
    return { error: t('Lien de connexion invalide, réessayez') };
  }
  return { token };
}

/** PKCE et nonce du retour Google mobile, conservés hors de l'onglet web. */
const MOBILE_OAUTH_KEY = 'mixify.oauth_mobile';
const MOBILE_OAUTH_MAX_AGE = 10 * 60_000;

/** Ouvre Google dans le navigateur système (app) ou redirige la page (web). */
export async function startGoogleLogin(role?: Role): Promise<void> {
  if (!Capacitor.isNativePlatform()) {
    window.location.href = googleLoginUrl(role);
    return;
  }

  const nonce = randomNonce();
  const verifier = randomVerifier();
  const challenge = await codeChallenge(verifier);
  try {
    localStorage.setItem(
      MOBILE_OAUTH_KEY,
      JSON.stringify({ verifier, nonce, at: Date.now() }),
    );
  } catch {
    /* stockage indisponible : le retour sera refusé, pas de session au hasard */
  }

  const query = new URLSearchParams({
    mobile: '1',
    nonce,
    code_challenge: challenge,
  });
  if (role === 'artiste') query.set('role', 'artiste');
  await Browser.open({ url: `${BASE_URL}/api/auth/google?${query.toString()}` });
}

/** Échange le code court du deep link contre une session, via le verifier PKCE. */
export async function completeMobileLogin(
  rawUrl: string,
): Promise<{ token?: string; error?: string }> {
  const params = parseMobileAuthUrl(rawUrl);
  if (!params) return {};

  let stored: { verifier?: unknown; nonce?: unknown; at?: unknown } | null = null;
  try {
    stored = JSON.parse(localStorage.getItem(MOBILE_OAUTH_KEY) || 'null');
    localStorage.removeItem(MOBILE_OAUTH_KEY);
  } catch {
    stored = null;
  }

  if (params.error) return { error: params.error };

  const verifier = typeof stored?.verifier === 'string' ? stored.verifier : '';
  const expectedNonce = typeof stored?.nonce === 'string' ? stored.nonce : '';
  const issuedAt = typeof stored?.at === 'number' ? stored.at : 0;
  if (
    !params.code ||
    !verifier ||
    !params.nonce ||
    params.nonce !== expectedNonce ||
    Date.now() - issuedAt > MOBILE_OAUTH_MAX_AGE
  ) {
    return { error: t('Lien de connexion invalide, réessayez') };
  }

  try {
    const response = await fetch(`${BASE_URL}/api/auth/mobile/exchange`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: params.code, verifier }),
    });
    const data = (await response.json()) as { token?: unknown; error?: unknown };
    if (!response.ok || typeof data.token !== 'string') {
      return {
        error:
          typeof data.error === 'string' ? data.error : t('Connexion Google impossible'),
      };
    }
    return { token: data.token };
  } catch {
    return { error: t('Connexion Google impossible, réessayez') };
  }
}

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (init.body) headers.set('Content-Type', 'application/json');

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, { ...init, headers });
  } catch {
    throw new Error(t('Impossible de joindre le serveur. Vérifiez votre connexion.'));
  }

  const payload = (await response.json().catch(() => null)) as { error?: string; code?: string } | null;
  if (!response.ok) {
    throw new ApiError(payload?.error ?? t('Erreur {status}', { status: response.status }), response.status, payload?.code);
  }
  return payload as T;
}

/** Erreur HTTP du backend (permet de distinguer un jeton invalide d'une panne). */
export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

/**
 * PUT du fichier vers R2 avec progression.
 * `fetch` ne remonte pas l'avancement d'un envoi : XMLHttpRequest le fait.
 */
function putFile(
  url: string,
  file: File,
  headers: Record<string, string>,
  onProgress?: (percent: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', url);
    for (const [name, value] of Object.entries(headers)) {
      xhr.setRequestHeader(name, value);
    }
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress?.(Math.round((event.loaded / event.total) * 100));
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.(100);
        resolve();
      } else {
        reject(new Error(t('Téléversement refusé par R2 ({status})', { status: xhr.status })));
      }
    };
    xhr.onerror = () => reject(new Error(t('Téléversement interrompu — vérifiez la connexion')));
    xhr.onabort = () => reject(new Error(t('Téléversement annulé')));
    xhr.send(file);
  });
}

// ----------------------------------------------------------- formes backend

interface ApiArtist {
  id: string;
  name: string;
  image_url: string | null;
  genres: string | null;
  user_id?: string | null;
  slug?: string | null;
  bio?: string | null;
  banner_url?: string | null;
  country?: string | null;
  website_url?: string | null;
  social_links?: string | null;
  verified?: boolean | null;
  followers_count?: number | null;
}

interface ApiTrack {
  id: string;
  title: string;
  artist_id: string | null;
  artiste: string | null;
  /** Profil complet de l'artiste quand l'API l'enrichit (badge certifié). */
  artiste_info?: ApiArtist | null;
  album: string | null;
  cover_url: string | null;
  release_at?: string | null;
  duration_ms: number | null;
  audio_url: string | null;
  bpm: number | null;
  key: string | null;
  year: number | null;
  genre?: string | null;
  /** Écoutes sur la fenêtre demandée (`?stats=1&period=…`). */
  plays?: number | null;
  /** Ancien nom du compteur 7 jours, gardé pendant le déploiement. */
  plays_7d?: number | null;
  created_at?: string | null;
  lyrics?: string | null;
}

interface ApiPlaylist {
  id: string;
  nom: string;
  nb_morceaux?: number;
}

interface ApiFavorite {
  id: string;
  track_id?: string | null;
  titre: string;
  artiste: string | null;
  track: ApiTrack | null;
}

interface ApiHistoryEntry {
  id: string;
  titre: string;
  artiste: string | null;
  cover: string | null;
  genre: string | null;
  duration_ms: number | null;
  played_at: string;
  track: ApiTrack | null;
}

interface ApiFollowedArtist extends ApiArtist {
  follow_id: string;
}

interface ApiFollower {
  id: string;
  name: string | null;
  avatar_url: string | null;
  followed_at?: string | null;
}

interface ApiFollows {
  following: ApiFollowedArtist[];
  followers: ApiFollower[];
  my_artist: ApiArtist | null;
}

// ---------------------------------------------------------------- mappages

function toGenres(raw: string | null | undefined): string[] | undefined {
  return raw
    ? raw
        .split(',')
        .map((genre) => genre.trim())
        .filter(Boolean)
    : undefined;
}

function toArtist(raw: ApiArtist): Artist {
  return {
    id: raw.id,
    name: raw.name,
    imageUrl: raw.image_url ?? undefined,
    genres: toGenres(raw.genres),
    followers: raw.followers_count ?? undefined,
    country: raw.country ?? undefined,
    verified: raw.verified === true,
  };
}

function toArtistProfile(raw: ApiArtist): ArtistProfile {
  return {
    ...toArtist(raw),
    userId: raw.user_id ?? '',
    slug: raw.slug ?? undefined,
    bio: raw.bio ?? undefined,
    bannerUrl: raw.banner_url ?? undefined,
    country: raw.country ?? undefined,
    websiteUrl: raw.website_url ?? undefined,
    socialLinks: raw.social_links ?? undefined,
    verified: raw.verified === true,
    followers: raw.followers_count ?? 0,
  };
}

interface ApiStoryComment {
  id: string;
  story_id: string;
  user_id: string;
  name: string;
  avatar_url: string | null;
  body: string;
  created_at: string;
}

function toStoryComment(raw: ApiStoryComment): StoryComment {
  return {
    id: raw.id,
    storyId: raw.story_id,
    userId: raw.user_id,
    name: raw.name,
    avatarUrl: raw.avatar_url ?? undefined,
    body: raw.body,
    createdAt: raw.created_at,
  };
}

/**
 * Le lien d'écoute est personnel et expire (12 à 24 h) : un titre gardé en
 * mémoire plus longtemps doit en redemander un.
 */
function streamLinkExpired(url: string): boolean {
  const expires = /\/stream\?(?:.*&)?e=(\d+)/.exec(url)?.[1];
  return expires !== undefined && Number(expires) < Date.now() + 10 * 60_000;
}

function toTrack(raw: ApiTrack): Track {
  const artist: Artist = {
    id: raw.artist_id ?? '',
    name: raw.artiste ?? t('Artiste inconnu'),
    verified: raw.artiste_info?.verified === true,
    genres: toGenres(raw.artiste_info?.genres),
  };
  return {
    id: raw.id,
    title: raw.title,
    artist,
    coverUrl: raw.cover_url ?? undefined,
    album: raw.album
      ? {
          id: `${raw.artist_id ?? 'inconnu'}:${raw.album}`,
          title: raw.album,
          coverUrl: raw.cover_url ?? undefined,
          year: raw.year ?? undefined,
          artist,
        }
      : undefined,
    duration: (raw.duration_ms ?? 0) / 1000,
    releaseAt: raw.release_at ?? undefined,
    streamUrl: raw.audio_url ?? undefined,
    bpm: raw.bpm ?? undefined,
    key: raw.key ?? undefined,
    genre: raw.genre ?? undefined,
    plays: raw.plays ?? raw.plays_7d ?? undefined,
    year: raw.year ?? undefined,
    lyrics: raw.lyrics ?? undefined,
  };
}

function toPlaylist(raw: ApiPlaylist): Playlist {
  return {
    id: raw.id,
    title: raw.nom,
    description: raw.nb_morceaux === undefined ? undefined : t('{n} titres', { n: raw.nb_morceaux }),
    tracks: [],
  };
}

/** Morceau favori : catalogue complet, ou simple cache pour un morceau externe. */
function toLikedTrack(raw: ApiFavorite): Track {
  if (raw.track) return toTrack(raw.track);
  return {
    id: `favori-${raw.id}`,
    title: raw.titre,
    artist: { id: '', name: raw.artiste ?? t('Artiste inconnu') },
    duration: 0,
  };
}

/** Ligne d'historique : le morceau du catalogue prime sur les métadonnées en cache. */
function toHistoryEntry(raw: ApiHistoryEntry): HistoryEntry {
  return {
    id: raw.id,
    title: raw.track?.title ?? raw.titre,
    artist: raw.track?.artiste ?? raw.artiste ?? t('Artiste inconnu'),
    coverUrl: raw.track?.cover_url ?? raw.cover ?? undefined,
    genre: raw.track?.genre ?? raw.genre ?? undefined,
    durationMs: raw.track?.duration_ms ?? raw.duration_ms ?? 0,
    playedAt: raw.played_at,
    track: raw.track ? toTrack(raw.track) : undefined,
  };
}

function toProfileFollows(raw: ApiFollows): ProfileFollows {
  const following: FollowedArtist[] = raw.following.map((artist) => ({
    ...toArtist(artist),
    followId: artist.follow_id,
    followers: artist.followers_count ?? 0,
  }));

  return {
    following,
    followers: raw.followers.map((account) => ({
      id: account.id,
      name: account.name ?? 'Auditeur',
      avatarUrl: account.avatar_url ?? undefined,
      followedAt: account.followed_at ?? undefined,
    })),
    myArtist: raw.my_artist ? toArtistProfile(raw.my_artist) : null,
  };
}

// ------------------------------------------------------------------- client

/** Fenêtre du classement : semaine, mois ou année. */
export type ChartPeriod = 'week' | 'month' | 'year';

export interface MusicApi {
  getHome(): Promise<HomeFeed>;
  /** Mixes personnalisés générés côté serveur (ou mix tendance en anonyme). */
  getMixes(): Promise<Mix[]>;
  /** Classement des titres les plus écoutés sur la période (semaine/mois/année). */
  getChart(period: ChartPeriod): Promise<Track[]>;
  /** Met à jour le catalogue gardé sur l'appareil pour la recherche. */
  refreshSearch(): Promise<void>;
  getPlaylist(id: string): Promise<Playlist>;
  getLibrary(): Promise<Library>;
  getStreamUrl(track: Track): Promise<string>;
  getTracks(): Promise<Track[]>;
  /** Historique d'écoute du compte (200 dernières écoutes). */
  getHistory(): Promise<HistoryEntry[]>;
  /** Enregistre une écoute ; silencieux si le backend est injoignable. */
  recordHistory(track: Track): Promise<void>;
  clearHistory(): Promise<void>;
  /** Abonnements et abonnés du compte. */
  getFollows(): Promise<ProfileFollows>;
  followArtist(artistId: string): Promise<void>;
  unfollowArtist(artistId: string): Promise<void>;
  /** Met à jour le profil public (nom, bio, avatar). */
  updateProfile(input: {
    name?: string;
    bio?: string | null;
    avatarUrl?: string | null;
  }): Promise<AuthUser>;
  /** Favoris de l'utilisateur : `track_id` -> identifiant du favori. */
  getFavoriteIds(): Promise<Record<string, string>>;
  addFavorite(trackId: string): Promise<string>;
  removeFavorite(favoriteId: string): Promise<void>;
  createPlaylist(nom: string): Promise<void>;
  renamePlaylist(id: string, nom: string): Promise<void>;
  deletePlaylist(id: string): Promise<void>;
  addTrackToPlaylist(playlistId: string, trackId: string): Promise<void>;
  removeTrackFromPlaylist(playlistTrackId: string): Promise<void>;
  /** Ordre et transitions d'un mix IA (rejette si l'appel échoue : la lecture continue en local). */
  getMixPlan(trackIds: string[]): Promise<MixPlan>;
  /** Mixe des morceaux (ordre backend renvoyé) : `tempo`, `by_artist`, `random`, `ai`. */
  createMix(trackIds: string[], mixType?: 'tempo' | 'by_artist' | 'random' | 'ai'): Promise<Track[]>;
  /** Téléverse une image (avatar / pochette / bannière) vers R2. */
  uploadImage(file: File, folder?: string): Promise<string>;
  /** Téléverse le fichier vers R2 puis publie le morceau au catalogue. */
  uploadTrack(
    file: File,
    input: PublishInput,
    onStage?: (stage: PublishStage) => void,
    onProgress?: (percent: number) => void,
  ): Promise<Track>;
  /** Stories actives (moins de 24 h), la plus récente d'abord. */
  getStories(): Promise<Story[]>;
  publishStory(input: {
    imageUrl: string;
    trackId: string;
    caption?: string;
    excerptStartMs?: number;
  }): Promise<void>;
  deleteStory(id: string): Promise<void>;
  /** Donne ou retire « la force » d'une story ; renvoie l'état à jour. */
  giveStoryForce(storyId: string): Promise<{ forced: boolean; count: number }>;
  /** Derniers commentaires d'une story active, du plus ancien au plus récent. */
  getStoryComments(storyId: string): Promise<StoryComment[]>;
  addStoryComment(storyId: string, body: string): Promise<StoryComment>;
  /** Profil artiste + catalogue du compte connecté (null s'il n'y a pas encore de profil). */
  getMyArtist(): Promise<ArtistDashboard | null>;
  /** Vue d'ensemble des écoutes du catalogue (null s'il n'y a pas encore de profil). */
  /** Profil public d'un artiste (bio, photo, pays, badge). */
  getArtist(id: string): Promise<ArtistProfile>;
  getArtistStats(): Promise<ArtistStats | null>;
  createArtist(input: ArtistInput): Promise<ArtistProfile>;
  updateArtist(id: string, input: ArtistInput): Promise<ArtistProfile>;
  updateTrack(id: string, input: Partial<TrackInput>): Promise<void>;
  deleteTrack(id: string): Promise<void>;
}

/** Étapes visibles du pipeline de publication. */
export type PublishStage = 'upload' | 'check';

/** Champs saisis lors de la publication d'un morceau. */
export interface PublishInput {
  title: string;
  album?: string;
  genre?: string;
  bpm?: number;
  year?: number;
  /** Durée en secondes, lue par le lecteur avant l'envoi. */
  duration?: number;
  /** Pochette déjà téléversée (`api.uploadImage`). */
  coverUrl?: string;
  /** Artiste invité, affiché « feat. » à côté du nom principal. */
  featArtist?: string;
  /** Paroles : texte simple ou LRC horodaté. */
  lyrics?: string;
  /** Date de sortie annoncée : `AAAA-MM-JJ`. */
  releaseAt?: string;
}

/** Champs artiste au format attendu par le backend (snake_case). */
function toApiArtistFields(input: ArtistInput) {
  return {
    name: input.name,
    bio: input.bio || null,
    image_url: input.imageUrl || null,
    banner_url: input.bannerUrl || null,
    genres: input.genres || null,
    country: input.country || null,
    website_url: input.websiteUrl || null,
    social_links: input.socialLinks || null,
  };
}

class MixifyApi implements MusicApi {
  /** Playlists de l'utilisateur connecté (vide sans session). */
  private async myPlaylists(): Promise<Playlist[]> {
    if (!getToken()) return [];
    const { playlists } = await request<{ playlists: ApiPlaylist[] }>('/api/playlists');
    return playlists.map(toPlaylist);
  }

  async getHome(): Promise<HomeFeed> {
    const [{ tracks }, { tracks: upcomingTracks }, { artists }, playlists] = await Promise.all([
      request<{ tracks: ApiTrack[] }>('/api/tracks?stats=1'),
      request<{ tracks: ApiTrack[] }>('/api/tracks?upcoming=1'),
      request<{ artists: ApiArtist[] }>('/api/artists'),
      this.myPlaylists().catch(() => []),
    ]);

    const mappedTracks = tracks.map(toTrack);
    const mappedUpcoming = upcomingTracks.map(toTrack);
    const mappedArtists = artists.map(toArtist);
    // L'accueil vient de tout lire : la recherche est prête avant la première lettre.
    this.catalogue = { at: Date.now(), tracks: Promise.resolve(mappedTracks) };
    useSearchIndex.getState().feed({ tracks: mappedTracks, artists: mappedArtists, playlists });
    const withTempo = mappedTracks.filter((track) => track.bpm);
    const byPlays = (a: Track, b: Track) => (b.plays ?? 0) - (a.plays ?? 0);
    const hour = new Date().getHours();

    // Scène locale : artistes de Kolwezi / RDC (pays ou genres renseignés).
    const localArtists = mappedArtists.filter((artist) =>
      /kolwezi|rdc|congo|lualaba/i.test(
        `${artist.country ?? ''} ${(artist.genres ?? []).join(' ')}`,
      ),
    );
    const localIds = new Set(localArtists.map((artist) => artist.id));
    const localTracks = mappedTracks.filter((track) => localIds.has(track.artist.id));

    const shelves: Shelf[] = [];
    if (localArtists.length > 0) {
      shelves.push({
        id: 'kolwezi',
        title: t('Scène de Kolwezi'),
        subtitle: t('Les voix et les pochettes de la région'),
        items: [...localTracks, ...localArtists],
      });
    }

    // Ce que la région écoute : classement par écoutes réelles des 7 derniers
    // jours (`plays` fourni par GET /api/tracks?stats=1).
    const localHot = localTracks
      .filter((track) => (track.plays ?? 0) > 0)
      .sort(byPlays)
      .slice(0, 20);
    if (localHot.length >= 2) {
      shelves.push({
        id: 'kolwezi-hot',
        title: t('Ce que Kolwezi écoute'),
        subtitle: t('Les titres les plus joués cette semaine'),
        items: localHot,
      });
    }

    // Genres locaux mis en avant : rumba, ndombolo, gospel, amapiano, rap.
    const localGenres = [
      { id: 'rumba', title: t('Rumba congolaise'), subtitle: t('Guitares et voix de la RDC'), pattern: /rumba/i },
      { id: 'ndombolo', title: t('Ndombolo'), subtitle: t('Le rythme qui fait danser Kolwezi'), pattern: /ndombolo/i },
      { id: 'gospel', title: t('Gospel'), subtitle: t('Louange et espoir'), pattern: /gospel/i },
      { id: 'amapiano', title: t('Amapiano'), subtitle: t('Log drums et nuits chaudes'), pattern: /amapiano/i },
      { id: 'rap', title: t('Rap congolais'), subtitle: t('Les nouvelles plumes de Kolwezi'), pattern: /\brap\b/i },
    ];
    for (const genre of localGenres) {
      const genreTracks = mappedTracks.filter((track) => genre.pattern.test(track.genre ?? ''));
      const genreArtists = mappedArtists.filter((artist) =>
        (artist.genres ?? []).some((value) => genre.pattern.test(value)),
      );
      if (genreTracks.length > 0 || genreArtists.length > 0) {
        shelves.push({
          id: genre.id,
          title: genre.title,
          subtitle: genre.subtitle,
          items: [...genreTracks, ...genreArtists],
        });
      }
    }

    // Émergents : artistes locaux encore peu suivis, du plus petit au plus grand.
    const emerging = localArtists
      .filter((artist) => (artist.followers ?? 0) < 1000)
      .sort((a, b) => (a.followers ?? 0) - (b.followers ?? 0));
    if (emerging.length > 0) {
      shelves.push({
        id: 'emergents',
        title: t('Artistes émergents de Kolwezi'),
        subtitle: t('Les nouveaux talents à suivre'),
        items: emerging,
      });
    }

    // Playlists par ambiance / occasion : remplies par genre, classées par les
    // écoutes récentes (même signal que « Ce que Kolwezi écoute »).
    const occasions = [
      { id: 'mariage', title: t('Mariage'), pattern: /rumba|ndombolo|slow|zouk|love|afro/i },
      { id: 'eglise', title: t('Église'), pattern: /gospel|louange|worship|adoration|chr[eé]tien/i },
      { id: 'soiree', title: t('Soirée'), pattern: /ndombolo|amapiano|rap|dance|afro|électro|electro|coup[ée]/i },
    ];
    const moods: Playlist[] = [];
    for (const occasion of occasions) {
      const picks = mappedTracks
        .filter((track) => occasion.pattern.test(track.genre ?? ''))
        .sort(byPlays)
        .slice(0, 20);
      if (picks.length < 2) continue;
      moods.push({
        id: `ambiance-${occasion.id}`,
        title: occasion.title,
        description: picks.some((track) => (track.plays ?? 0) > 0)
          ? t('{n} titres · les plus écoutés', { n: picks.length })
          : t('{n} titres', { n: picks.length }),
        tracks: picks,
      });
    }
    if (moods.length > 0) {
      shelves.push({
        id: 'ambiances',
        title: t('Ambiances & occasions'),
        subtitle: t('Mariage, église, soirée'),
        items: moods,
      });
    }

    if (mappedUpcoming.length > 0) {
      shelves.push({
        id: 'sort-bientot',
        title: t('Sort bientôt'),
        subtitle: t('Les prochaines sorties du catalogue'),
        items: mappedUpcoming,
      });
    }

    shelves.push(
      {
        id: 'nouveautes',
        title: t('Nouveautés'),
        subtitle: t('Derniers morceaux publiés'),
        items: mappedTracks,
      },
      {
        id: 'tempo',
        title: t('Mix par tempo'),
        subtitle: t('Enchaînement du plus lent au plus rapide'),
        items: [...withTempo].sort((a, b) => (a.bpm ?? 0) - (b.bpm ?? 0)),
      },
      {
        id: 'artistes',
        title: t('Artistes'),
        subtitle: t('Les profils du catalogue'),
        items: mappedArtists,
      },
    );
    if (playlists.length > 0) {
      shelves.push({
        id: 'playlists',
        title: t('Vos playlists'),
        subtitle: t('Votre bibliothèque'),
        items: playlists,
      });
    }

    return {
      greeting: hour < 12 ? 'Bonjour' : hour < 18 ? 'Bon après-midi' : 'Bonsoir',
      shelves: shelves.filter((shelf) => shelf.items.length > 0),
    };
  }

  async refreshSearch(): Promise<void> {
    const [tracks, { artists }, playlists] = await Promise.all([
      this.getTracks(),
      request<{ artists: ApiArtist[] }>('/api/artists'),
      this.myPlaylists().catch(() => []),
    ]);
    useSearchIndex.getState().feed({ tracks, artists: artists.map(toArtist), playlists });
  }

  async getPlaylist(id: string): Promise<Playlist> {
    const { playlist, morceaux } = await request<{
      playlist: ApiPlaylist;
      morceaux: Array<{ id: string; track: ApiTrack | null }>;
    }>(`/api/playlists/${encodeURIComponent(id)}`);

    return {
      ...toPlaylist(playlist),
      tracks: morceaux
        .filter((entry): entry is { id: string; track: ApiTrack } => entry.track !== null)
        .map((entry) => ({
          ...toTrack(entry.track),
          playlistEntryId: entry.id,
        })),
    };
  }

  async getLibrary(): Promise<Library> {
    if (!getToken()) {
      throw new Error(t('Connectez-vous pour accéder à votre bibliothèque'));
    }
    const [{ favorites }, playlists] = await Promise.all([
      request<{ favorites: ApiFavorite[] }>('/api/favorites'),
      this.myPlaylists(),
    ]);

    return {
      playlists,
      liked: (favorites ?? []).map(toLikedTrack),
    };
  }

  async getStreamUrl(track: Track): Promise<string> {
    // Sans compte, le serveur ne donne que les 30 premières secondes.
    if (!getToken()) return `${BASE_URL}/api/tracks/${encodeURIComponent(track.id)}/preview`;
    if (track.streamUrl && !streamLinkExpired(track.streamUrl)) return track.streamUrl;
    const { track: raw } = await request<{ track: ApiTrack }>(
      `/api/tracks/${encodeURIComponent(track.id)}`,
    );
    if (!raw?.audio_url) throw new Error(t('Aucun fichier audio pour « {title} »', { title: track.title }));
    return raw.audio_url;
  }

  /** Catalogue gardé une minute : plusieurs écrans le lisent à la suite. */
  private catalogue: { at: number; tracks: Promise<Track[]> } | null = null;

  async getTracks(): Promise<Track[]> {
    if (!this.catalogue || Date.now() - this.catalogue.at > 60_000) {
      const tracks = request<{ tracks: ApiTrack[] }>('/api/tracks?stats=1').then((page) =>
        page.tracks.map(toTrack),
      );
      this.catalogue = { at: Date.now(), tracks };
      tracks.catch(() => {
        this.catalogue = null;
      });
    }
    return this.catalogue.tracks;
  }

  async getMixes(): Promise<Mix[]> {
    const { mixes } = await request<{
      mixes: Array<{
        id: string;
        title: string;
        subtitle?: string | null;
        cover_url?: string | null;
        estimated_duration_ms?: number | null;
        tracks: ApiTrack[];
      }>;
    }>('/api/mixes');
    return (mixes ?? []).map((mix) => ({
      id: mix.id,
      title: mix.title,
      subtitle: mix.subtitle ?? undefined,
      coverUrl: mix.cover_url ?? undefined,
      tracks: (mix.tracks ?? []).map(toTrack),
      estimatedDurationMs: mix.estimated_duration_ms ?? undefined,
    }));
  }

  async getChart(period: ChartPeriod): Promise<Track[]> {
    const { tracks } = await request<{ tracks: ApiTrack[] }>(
      `/api/tracks?stats=1&period=${period}`,
    );
    return tracks
      .map(toTrack)
      .filter((track) => (track.plays ?? 0) > 0)
      .sort((a, b) => (b.plays ?? 0) - (a.plays ?? 0));
  }

  async getHistory(): Promise<HistoryEntry[]> {
    if (!getToken()) return [];
    const { history } = await request<{ history: ApiHistoryEntry[] }>('/api/history');
    return (history ?? []).map(toHistoryEntry);
  }

  async recordHistory(track: Track): Promise<void> {
    if (!getToken()) return;
    // Les morceaux du catalogue ont un id UUID ; les ids externes (Jamendo…)
    // sont conservés dans external_id pour ne pas casser la clé étrangère.
    const isCatalogId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      track.id,
    );
    try {
      await request('/api/history', {
        method: 'POST',
        body: JSON.stringify({
          track_id: isCatalogId ? track.id : null,
          external_id: isCatalogId ? null : track.id,
          titre: track.title,
          artiste: track.artist.name,
          cover: track.album?.coverUrl ?? track.coverUrl ?? null,
          genre: track.genre ?? null,
          duration_ms: Math.round(track.duration * 1000),
        }),
      });
    } catch {
      /* l'historique ne doit jamais bloquer la lecture */
    }
  }

  async clearHistory(): Promise<void> {
    await request('/api/history', { method: 'DELETE' });
  }

  async getFollows(): Promise<ProfileFollows> {
    if (!getToken()) return { following: [], followers: [], myArtist: null };
    return toProfileFollows(await request<ApiFollows>('/api/follows'));
  }

  async followArtist(artistId: string): Promise<void> {
    await request('/api/follows', {
      method: 'POST',
      body: JSON.stringify({ artist_id: artistId }),
    });
  }

  async unfollowArtist(artistId: string): Promise<void> {
    await request(`/api/follows?artist_id=${encodeURIComponent(artistId)}`, {
      method: 'DELETE',
    });
  }

  async updateProfile(input: {
    name?: string;
    bio?: string | null;
    avatarUrl?: string | null;
  }): Promise<AuthUser> {
    const { user } = await request<{ user: AuthUser }>('/api/auth/me', {
      method: 'PATCH',
      body: JSON.stringify({
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.bio !== undefined ? { bio: input.bio } : {}),
        ...(input.avatarUrl !== undefined ? { avatar_url: input.avatarUrl } : {}),
      }),
    });
    return user;
  }

  async getStories(): Promise<Story[]> {
    const { stories } = await request<{
      stories: Array<{
        id: string;
        artist_id: string;
        artist_name: string;
        artist_image?: string | null;
        image_url: string;
        caption?: string | null;
        excerpt_start_ms?: number | null;
        created_at: string;
        expires_at: string;
        force_count?: number | null;
        forced?: boolean | null;
        track: ApiTrack | null;
      }>;
    }>('/api/stories');
    return (stories ?? []).map((story) => ({
      id: story.id,
      artistId: story.artist_id,
      artistName: story.artist_name,
      artistImage: story.artist_image ?? undefined,
      imageUrl: story.image_url,
      caption: story.caption ?? undefined,
      createdAt: story.created_at,
      expiresAt: story.expires_at,
      excerptStartMs: story.excerpt_start_ms ?? 0,
      forceCount: story.force_count ?? 0,
      forced: story.forced === true,
      track: story.track ? toTrack(story.track) : undefined,
    }));
  }

  async publishStory(input: {
    imageUrl: string;
    trackId: string;
    caption?: string;
    excerptStartMs?: number;
  }): Promise<void> {
    await request('/api/stories', {
      method: 'POST',
      body: JSON.stringify({
        image_url: input.imageUrl,
        track_id: input.trackId,
        caption: input.caption,
        excerpt_start_ms: input.excerptStartMs ?? 0,
      }),
    });
  }

  async deleteStory(id: string): Promise<void> {
    await request(`/api/stories?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
  }

  async giveStoryForce(storyId: string): Promise<{ forced: boolean; count: number }> {
    return request('/api/stories/force', {
      method: 'POST',
      body: JSON.stringify({ story_id: storyId }),
    });
  }

  async getStoryComments(storyId: string): Promise<StoryComment[]> {
    const { comments } = await request<{ comments: ApiStoryComment[] }>(
      `/api/stories/comments?story_id=${encodeURIComponent(storyId)}`,
    );
    return (comments ?? []).map(toStoryComment);
  }

  async addStoryComment(storyId: string, body: string): Promise<StoryComment> {
    const { comment } = await request<{ comment: ApiStoryComment }>(
      '/api/stories/comments',
      { method: 'POST', body: JSON.stringify({ story_id: storyId, body }) },
    );
    return toStoryComment(comment);
  }

  async getMyArtist(): Promise<ArtistDashboard | null> {
    if (!getToken()) return null;
    try {
      const { artiste, morceaux, stats, referral } = await request<{
        artiste: ApiArtist;
        morceaux: ApiTrack[];
        stats?: { total_duration_ms?: number };
        referral?: ArtistDashboard['referral'];
      }>('/api/artists/me');

      const artist = toArtistProfile(artiste);
      // Les morceaux de /artists/me n'incluent pas le nom d'artiste : on le fournit
      const tracks = [...(morceaux ?? [])]
        .sort(
          (a, b) =>
            new Date(b.created_at ?? 0).getTime() -
            new Date(a.created_at ?? 0).getTime(),
        )
        .map((track) => toTrack({ ...track, artiste: artist.name }));

      return {
        artist,
        tracks,
        totalDurationMs:
          stats?.total_duration_ms ??
          tracks.reduce((total, track) => total + track.duration * 1000, 0),
        referral,
      };
    } catch (error) {
      // Pas encore de profil : l'espace artiste propose de le créer
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }
  }

  async getArtist(id: string): Promise<ArtistProfile> {
    const { artiste } = await request<{ artiste: ApiArtist }>(
      `/api/artists/${encodeURIComponent(id)}`,
    );
    return toArtistProfile(artiste);
  }

  async getArtistStats(): Promise<ArtistStats | null> {
    if (!getToken()) return null;
    try {
      const { stats } = await request<{ stats: ArtistStats }>(
        '/api/artists/me/stats',
      );
      return stats;
    } catch (error) {
      // Pas encore de profil : la vue d'ensemble n'affiche rien de plus
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }
  }

  async createArtist(input: ArtistInput): Promise<ArtistProfile> {
    const { artist } = await request<{ artist: ApiArtist }>('/api/artists', {
      method: 'POST',
      body: JSON.stringify(toApiArtistFields(input)),
    });
    return toArtistProfile(artist);
  }

  async updateArtist(id: string, input: ArtistInput): Promise<ArtistProfile> {
    const { artist } = await request<{ artist: ApiArtist }>(
      `/api/artists/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(toApiArtistFields(input)),
      },
    );
    return toArtistProfile(artist);
  }

  /** Modifie seulement les champs fournis ; une valeur vide efface. */
  async updateTrack(id: string, input: Partial<TrackInput>): Promise<void> {
    const { coverUrl, lyrics, ...fields } = input;
    await request(`/api/tracks/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        ...Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, value || null])),
        ...(coverUrl !== undefined ? { cover_url: coverUrl || null } : {}),
        // Le serveur efface les paroles sur une chaîne vide, pas sur `null`.
        ...(lyrics !== undefined ? { lyrics } : {}),
      }),
    });
    this.catalogue = null;
  }

  async deleteTrack(id: string): Promise<void> {
    await request(`/api/tracks/${encodeURIComponent(id)}`, { method: 'DELETE' });
    this.catalogue = null;
  }

  async getFavoriteIds(): Promise<Record<string, string>> {
    const { favorites } = await request<{ favorites: ApiFavorite[] }>('/api/favorites');
    return Object.fromEntries(
      favorites
        .filter((favorite) => favorite.track_id)
        .map((favorite) => [favorite.track_id as string, favorite.id]),
    );
  }

  async addFavorite(trackId: string): Promise<string> {
    const { favorite } = await request<{ favorite: { id: string } }>('/api/favorites', {
      method: 'POST',
      body: JSON.stringify({ track_id: trackId }),
    });
    return favorite.id;
  }

  async removeFavorite(favoriteId: string): Promise<void> {
    await request(`/api/favorites?id=${encodeURIComponent(favoriteId)}`, {
      method: 'DELETE',
    });
  }

  async createPlaylist(nom: string): Promise<void> {
    await request('/api/playlists', {
      method: 'POST',
      body: JSON.stringify({ action: 'create', nom }),
    });
  }

  async renamePlaylist(id: string, nom: string): Promise<void> {
    await request(`/api/playlists/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ nom }),
    });
  }

  async deletePlaylist(id: string): Promise<void> {
    await request(`/api/playlists?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
  }

  async addTrackToPlaylist(playlistId: string, trackId: string): Promise<void> {
    await request('/api/playlists', {
      method: 'POST',
      body: JSON.stringify({ action: 'add_track', playlist_id: playlistId, track_id: trackId }),
    });
  }

  async removeTrackFromPlaylist(playlistTrackId: string): Promise<void> {
    await request(`/api/playlists?type=track&id=${encodeURIComponent(playlistTrackId)}`, {
      method: 'DELETE',
    });
  }

  async getMixPlan(trackIds: string[]): Promise<MixPlan> {
    const { mix } = await request<{
      mix: Array<{
        id: string;
        transition?: {
          style?: MixTransition['style'] | null;
          duration?: number;
          beatSync?: boolean;
          reason?: string | null;
        } | null;
      }>;
    }>('/api/mix', {
      method: 'POST',
      body: JSON.stringify({ trackIds, mixType: 'ai' }),
    });

    const transitions: Record<string, MixTransition> = {};
    mix.forEach((item, index) => {
      const next = mix[index + 1];
      const transition = item.transition;
      if (!next || !transition?.style || typeof transition.duration !== 'number') return;
      transitions[`${item.id}->${next.id}`] = {
        style: transition.style,
        duration: transition.duration,
        tempoSync: transition.beatSync !== false,
        reason: transition.reason ?? null,
      };
    });

    return { order: mix.map((item) => item.id), transitions };
  }

  async createMix(trackIds: string[], mixType: 'tempo' | 'by_artist' | 'random' | 'ai' = 'tempo'): Promise<Track[]> {
    const { mix } = await request<{ mix: ApiTrack[] }>('/api/mix', {
      method: 'POST',
      body: JSON.stringify({ trackIds, mixType, crossfadeDuration: 8 }),
    });
    return (mix ?? []).map(toTrack);
  }

  async uploadImage(file: File, folder = 'images'): Promise<string> {
    const contentType = file.type || 'application/octet-stream';
    const { uploadUrl, publicUrl, headers } = await request<{
      uploadUrl: string;
      publicUrl: string;
      key: string;
      headers?: Record<string, string>;
    }>('/api/upload/image', {
      method: 'POST',
      body: JSON.stringify({ filename: file.name, contentType, size: file.size, folder }),
    });

    await putFile(uploadUrl, file, headers ?? { 'Content-Type': contentType });
    return publicUrl;
  }

  async uploadTrack(
    file: File,
    input: PublishInput,
    onStage?: (stage: PublishStage) => void,
    onProgress?: (percent: number) => void,
  ): Promise<Track> {
    const contentType = file.type || 'audio/mpeg';
    const { uploadUrl, publicUrl, key, headers } = await request<{
      uploadUrl: string;
      publicUrl: string;
      key: string;
      headers?: Record<string, string>;
    }>('/api/tracks/upload-url', {
      method: 'POST',
      body: JSON.stringify({ filename: file.name, contentType, size: file.size }),
    });

    // PUT direct vers R2 : pas de token Mixify dans cet appel (URL présignée).
    onStage?.('upload');
    await putFile(uploadUrl, file, headers ?? { 'Content-Type': contentType }, onProgress);

    // Le serveur contrôle le fichier stocké avant de le rendre public.
    onStage?.('check');
    const { track } = await request<{ track: ApiTrack }>('/api/tracks', {
      method: 'POST',
      body: JSON.stringify({
        title: input.title,
        feat_artist: input.featArtist,
        lyrics: input.lyrics,
        release_at: input.releaseAt,
        album: input.album,
        genre: input.genre,
        bpm: input.bpm,
        year: input.year,
        cover_url: input.coverUrl,
        duration_ms: input.duration ? Math.round(input.duration * 1000) : undefined,
        audio_url: publicUrl,
        audio_key: key,
      }),
    });
    this.catalogue = null;
    return toTrack(track);
  }
}

export const api: MusicApi = new MixifyApi();

// --------------------------------------------------------------------- auth

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export function loginRequest(email: string, password: string, role?: Role): Promise<AuthResponse> {
  return request<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password, role }),
  });
}

export function registerRequest(input: {
  email: string;
  password: string;
  name: string;
  role: string;
  birthDate?: string;
  referralCode?: string;
  artist?: {
    genres?: string;
    bio?: string;
    country?: string;
    websiteUrl?: string;
  };
  /** Inscription depuis l'espace développeur : la demande d'accès. */
  developer?: { app_name: string; purpose: string };
}): Promise<AuthResponse> {
  return request<AuthResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      email: input.email,
      password: input.password,
      name: input.name,
      role: input.role,
      birth_date: input.birthDate,
      referral_code: input.referralCode,
      developer: input.developer,
      artist: input.artist
        ? {
            genres: input.artist.genres,
            bio: input.artist.bio,
            country: input.artist.country,
            website_url: input.artist.websiteUrl,
          }
        : undefined,
    }),
  });
}

export function meRequest(): Promise<{ user: AuthUser }> {
  return request<{ user: AuthUser }>('/api/auth/me');
}

/** Renvoi du lien de vérification d'email (public, sans token). */
export function verifyEmailResendRequest(email: string): Promise<{ message: string }> {
  return request<{ message: string }>('/api/auth/verify-email/request', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

// ------------------------------------------------------------------ pairing

export interface PairingDevice {
  id: string;
  device: string;
  linkedAt: string | null;
}

export function pairingStartRequest(): Promise<{ code: string; qr: string; expiresAt: string | null }> {
  return request<{ code: string; qr: string; expiresAt: string | null }>('/api/pairing/start', {
    method: 'POST',
  });
}

export function pairingListRequest(): Promise<{ pairings: PairingDevice[] }> {
  return request<{ pairings: PairingDevice[] }>('/api/pairing');
}

export function pairingRevokeRequest(id: string): Promise<{ message: string }> {
  return request<{ message: string }>(`/api/pairing/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// -------------------------------------------------- session de lecture partagée

export interface PlaybackSession {
  trackId: string;
  title: string;
  artist: string;
  album: string | null;
  coverUrl: string | null;
  position: number;
  duration: number;
  playing: boolean;
  device: string;
  updatedAt: string;
}

export interface PlaybackCommand {
  action: 'play' | 'pause' | 'next' | 'previous' | 'seek' | 'setOutput';
  by: string;
  at: string;
  target: string | null;
  position: number | null;
}

export interface PlaybackSession {
  trackId: string;
  title: string;
  artist: string;
  album: string | null;
  coverUrl: string | null;
  position: number;
  duration: number;
  playing: boolean;
  output: string;
  device: string;
  command: PlaybackCommand | null;
  updatedAt: string;
}

export function playbackReportRequest(
  session: Omit<PlaybackSession, 'command' | 'output'> & { output?: string },
): Promise<{ ok: true }> {
  return request<{ ok: true }>('/api/playback/report', {
    method: 'POST',
    body: JSON.stringify(session),
  });
}

export function playbackSessionRequest(): Promise<{ session: PlaybackSession | null }> {
  return request<{ session: PlaybackSession | null }>('/api/playback');
}

// -------------------------------------------------- temps réel (long-poll)

export type RealtimeChannels = Array<'playback' | 'login' | 'notifications' | 'subscription'>;

export interface RealtimeEvent {
  changed: string[];
  data: Record<string, unknown>;
}

/** Attend qu'un canal change (25 s côté serveur), puis rend la main. */
export async function realtimeWaitRequest(
  channels: RealtimeChannels,
  extra: { pollToken?: string; orderId?: string } = {},
): Promise<RealtimeEvent> {
  const query = new URLSearchParams({ channels: channels.join(',') });
  if (extra.pollToken) query.set('pollToken', extra.pollToken);
  if (extra.orderId) query.set('orderId', extra.orderId);
  return request<RealtimeEvent>(`/api/realtime?${query.toString()}`);
}

export function playbackCommandRequest(command: {
  action: PlaybackCommand['action'];
  by: 'web' | 'mobile';
  target?: 'web' | 'mobile';
  position?: number;
}): Promise<{ ok: true }> {
  return request<{ ok: true }>('/api/playback', {
    method: 'PUT',
    body: JSON.stringify(command),
  });
}

export interface LyricsResult {
  paroles: string;
  syncedLyrics?: string | null;
}

/** Recherches déjà faites : le panneau, le lecteur et le partage lisent la même chanson. */
const lyricsCache = new Map<string, Promise<LyricsResult | null>>();
const LYRICS_CACHE_SIZE = 50;

/** Paroles trouvées par le serveur (null si la chanson n'en a pas). */
export function lyricsRequest(
  artist: string,
  title: string,
  duration: number,
): Promise<LyricsResult | null> {
  const query = new URLSearchParams({ artist, title, duration: String(duration) }).toString();
  const known = lyricsCache.get(query);
  if (known) return known;

  const search = request<LyricsResult>(`/api/lyrics?${query}`).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 404) return null;
    // Une panne n'est pas retenue : la prochaine demande repart au serveur.
    lyricsCache.delete(query);
    throw error;
  });
  if (lyricsCache.size >= LYRICS_CACHE_SIZE) lyricsCache.delete(lyricsCache.keys().next().value!);
  lyricsCache.set(query, search);
  return search;
}

export interface LyricsTranslation {
  lang: string;
  /** Phrase d'origine et sa traduction ; les phrases déjà comprises sont omises. */
  lines: [string, string][];
}

const translationCache = new Map<string, Promise<LyricsTranslation>>();

/** Paroles traduites par le serveur dans la langue demandée (code court). */
export function lyricsTranslationRequest(
  track: Track,
  duration: number,
  lang: string,
): Promise<LyricsTranslation> {
  const query = new URLSearchParams({
    track: track.id,
    artist: track.artist.name,
    title: track.title,
    duration: String(duration),
    lang,
  }).toString();
  const known = translationCache.get(query);
  if (known) return known;

  const search = request<LyricsTranslation>(`/api/lyrics/translation?${query}`).catch((error: unknown) => {
    // Une panne n'est pas retenue : la prochaine demande repart au serveur.
    translationCache.delete(query);
    throw error;
  });
  translationCache.set(query, search);
  const oldest = translationCache.keys().next().value;
  if (translationCache.size > LYRICS_CACHE_SIZE && oldest !== undefined) translationCache.delete(oldest);
  return search;
}

/** Détail d'un morceau par id (reprise de lecture depuis l'autre appareil). */
export async function getTrackById(id: string): Promise<Track> {
  const { track: raw } = await request<{ track: ApiTrack }>(
    `/api/tracks/${encodeURIComponent(id)}`,
  );
  if (!raw) throw new Error('Ce morceau est introuvable.');
  return toTrack(raw);
}

// -------------------------------------------------- connexion par QR (Spotify)

/** Le web non connecté demande un QR : à approuver depuis l'app mobile connectée. */
export function pairingLoginStartRequest(): Promise<{
  code: string;
  pollToken: string;
  qr: string;
  expiresAt: string | null;
}> {
  return request('/api/pairing/login/start', { method: 'POST' });
}

export type PairingLoginPoll =
  | { status: 'pending' }
  | { status: 'expired' }
  | { status: 'confirmed'; token: string; user: AuthUser };

export function pairingLoginPollRequest(pollToken: string): Promise<PairingLoginPoll> {
  return request<PairingLoginPoll>('/api/pairing/login/poll', {
    method: 'POST',
    body: JSON.stringify({ pollToken }),
  });
}

// ---------------------------------------------------------- notifications

export interface AppNotification {
  id: string;
  type: 'new_track' | 'verification' | 'subscription';
  title: string;
  body: string | null;
  data: Record<string, unknown>;
  read: boolean;
  createdAt: string | null;
}

export interface NotificationsPage {
  notifications: AppNotification[];
  unreadCount: number;
  page: number;
  hasMore: boolean;
}

export function notificationsRequest(page = 1): Promise<NotificationsPage> {
  return request<NotificationsPage>(`/api/notifications?page=${page}`);
}

export function markNotificationRead(id: string): Promise<void> {
  return request<void>('/api/notifications', {
    method: 'PATCH',
    body: JSON.stringify({ id }),
  });
}

export function markAllNotificationsRead(): Promise<void> {
  return request<void>('/api/notifications', {
    method: 'PATCH',
    body: JSON.stringify({ all: true }),
  });
}

// ------------------------------------------------------- badge certifié

/** Demande de badge envoyée par l'artiste. */
export interface BadgeRequest {
  id: string;
  status: 'pending' | 'approved' | 'rejected';
  admin_note?: string | null;
}

export function badgeRequestsRequest(): Promise<{ requests: BadgeRequest[] }> {
  return request('/api/artists/verify');
}

export function askBadgeRequest(input: Record<string, string>): Promise<{ request: BadgeRequest }> {
  return request('/api/artists/verify', { method: 'POST', body: JSON.stringify(input) });
}
