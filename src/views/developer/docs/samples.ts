/**
 * Exemples de la documentation développeur. Fonctions de l'adresse du serveur et
 * de l'identifiant choisi : le code copié marche tel quel.
 */

export interface Sample {
  lang: string;
  code: string;
}

export interface Keys {
  /** Ex. https://serveur/api */
  base: string;
  clientId: string;
}

export const quickStart = ({ base, clientId }: Keys): Sample[] => [
  {
    lang: 'cURL',
    code: `curl "${base}/v1/search?q=amour&limit=5" \\
  -H "X-Mixify-Client: ${clientId}"`,
  },
  {
    lang: 'JavaScript',
    code: `const reponse = await fetch('${base}/v1/search?q=amour&limit=5', {
  headers: { 'X-Mixify-Client': '${clientId}' },
});
const { tracks } = await reponse.json();

// Le premier morceau qui a un extrait
const morceau = tracks.find((track) => track.preview_url);
console.log(morceau.title, '-', morceau.artist.name);`,
  },
  {
    lang: 'Python',
    code: `import requests

reponse = requests.get(
    "${base}/v1/search",
    params={"q": "amour", "limit": 5},
    headers={"X-Mixify-Client": "${clientId}"},
    timeout=10,
)
reponse.raise_for_status()

for track in reponse.json()["tracks"]:
    print(track["title"], "-", track["artist"]["name"], track["preview_url"])`,
  },
  {
    lang: 'PHP',
    code: `<?php
$contexte = stream_context_create(['http' => [
    'header' => 'X-Mixify-Client: ${clientId}',
    'timeout' => 10,
]]);
$reponse = file_get_contents('${base}/v1/search?q=amour&limit=5', false, $contexte);
$tracks = json_decode($reponse, true)['tracks'];

foreach ($tracks as $track) {
    echo $track['title'], ' - ', $track['artist']['name'], PHP_EOL;
}`,
  },
];

export const quickPlay = ({ base, clientId }: Keys) => `<audio controls
  src="${base}/v1/tracks/ID_DU_MORCEAU/preview?client_id=${clientId}">
</audio>`;

export const trackJson = ({ base, clientId }: Keys, site: string) => `{
  "id": "6f1c0b52-0c0e-4a57-9a0e-2f6f6f0f7a11",
  "title": "Mon amour",
  "artist": { "id": "b7d2…", "name": "Nom de l’artiste" },
  "featuring": null,
  "album": "Premier album",
  "genre": "Afrobeat",
  "year": 2026,
  "bpm": 104,
  "isrc": null,
  "duration_ms": 201000,
  "cover_url": "https://…/pochette.jpg",
  "preview_url": "${base}/v1/tracks/6f1c0b52-…/preview?client_id=${clientId}",
  "preview_seconds": 30,
  "url": "${site}/track/6f1c0b52-0c0e-4a57-9a0e-2f6f6f0f7a11"
}`;

export const searchJson = `{
  "tracks": [ { "id": "6f1c0b52-…", "title": "Mon amour", "…": "…" } ],
  "artists": [ { "id": "b7d2…", "name": "Nom de l’artiste", "…": "…" } ],
  "pagination": { "page": 1, "limit": 20, "total": 34, "has_more": true }
}`;

export const browseCalls = ({ base, clientId }: Keys) => `# Les dernières sorties
curl "${base}/v1/tracks?sort=recent&limit=20" -H "X-Mixify-Client: ${clientId}"

# Les plus écoutés des 30 derniers jours
curl "${base}/v1/tracks?sort=popular&limit=10" -H "X-Mixify-Client: ${clientId}"

# Un genre, deuxième page
curl "${base}/v1/tracks?genre=rumba&page=2" -H "X-Mixify-Client: ${clientId}"`;

export const artistJson = (site: string) => `{
  "artist": {
    "id": "b7d2…",
    "name": "Nom de l’artiste",
    "bio": "Quelques lignes sur l’artiste.",
    "genres": ["Afrobeat", "Rumba"],
    "country": "RDC",
    "image_url": "https://…/photo.jpg",
    "verified": true,
    "url": "${site}/nom-de-l-artiste"
  },
  "tracks": [ { "id": "6f1c0b52-…", "title": "Mon amour", "…": "…" } ]
}`;

/** Lire un extrait, dans chaque technologie. */
export const players = ({ base, clientId }: Keys): Sample[] => [
  {
    lang: 'JavaScript',
    code: `// Un seul lecteur pour toute la page : un extrait coupe le précédent.
const lecteur = new Audio();

async function jouer(track) {
  if (!track.preview_url) return;      // ce morceau n’a pas d’extrait
  lecteur.src = track.preview_url;
  try {
    await lecteur.play();              // à appeler depuis un clic
  } catch (erreur) {
    console.error('Lecture impossible', erreur);
  }
}

lecteur.addEventListener('timeupdate', () => {
  const avance = lecteur.currentTime / (lecteur.duration || 30);
  document.querySelector('#barre').style.width = avance * 100 + '%';
});
lecteur.addEventListener('ended', () => console.log('Extrait fini'));`,
  },
  {
    lang: 'React',
    code: `import { useEffect, useRef, useState } from 'react';

export function Extrait({ track }) {
  const audio = useRef(null);
  const [joue, setJoue] = useState(false);

  // On coupe le son quand le composant disparaît.
  useEffect(() => {
    const element = audio.current;
    return () => element?.pause();
  }, []);

  if (!track.preview_url) return null;

  const basculer = () => {
    if (joue) audio.current.pause();
    else audio.current.play().catch(() => setJoue(false));
  };

  return (
    <div>
      <button type="button" onClick={basculer}>
        {joue ? 'Pause' : 'Écouter'} {track.title}
      </button>
      <audio
        ref={audio}
        src={track.preview_url}
        preload="none"
        onPlay={() => setJoue(true)}
        onPause={() => setJoue(false)}
        onEnded={() => setJoue(false)}
      />
      <a href={track.url}>Écouter sur Mixify</a>
    </div>
  );
}`,
  },
  {
    lang: 'React Native',
    code: `// npx expo install expo-audio
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { Linking, Pressable, Text, View } from 'react-native';

export function Extrait({ track }) {
  const lecteur = useAudioPlayer(track.preview_url);
  const etat = useAudioPlayerStatus(lecteur);

  const basculer = () => {
    if (etat.playing) {
      lecteur.pause();
      return;
    }
    if (etat.didJustFinish || etat.currentTime >= etat.duration) lecteur.seekTo(0);
    lecteur.play();
  };

  return (
    <View>
      <Pressable onPress={basculer} accessibilityRole="button">
        <Text>{etat.playing ? 'Pause' : 'Écouter'} {track.title}</Text>
      </Pressable>
      <Pressable onPress={() => Linking.openURL(track.url)} accessibilityRole="link">
        <Text>Écouter sur Mixify</Text>
      </Pressable>
    </View>
  );
}`,
  },
  {
    lang: 'Android (Kotlin)',
    code: `// build.gradle.kts : implementation("androidx.media3:media3-exoplayer:<version>")
// AndroidManifest.xml : <uses-permission android:name="android.permission.INTERNET" />
import android.content.Context
import androidx.media3.common.MediaItem
import androidx.media3.exoplayer.ExoPlayer

class LecteurExtrait(context: Context) {
    private val player = ExoPlayer.Builder(context).build()

    fun jouer(trackId: String) {
        val url = "${base}/v1/tracks/$trackId/preview?client_id=${clientId}"
        player.setMediaItem(MediaItem.fromUri(url))
        player.prepare()
        player.play()
    }

    fun pause() = player.pause()

    // À appeler quand l’écran se ferme
    fun liberer() = player.release()
}`,
  },
  {
    lang: 'iOS (Swift)',
    code: `import AVFoundation

final class LecteurExtrait {
    private var player: AVPlayer?

    func jouer(trackId: String) {
        let adresse = "${base}/v1/tracks/\\(trackId)/preview?client_id=${clientId}"
        guard let url = URL(string: adresse) else { return }

        // Le son sort même si l’interrupteur silencieux est mis.
        try? AVAudioSession.sharedInstance().setCategory(.playback)
        try? AVAudioSession.sharedInstance().setActive(true)

        player = AVPlayer(url: url)
        player?.play()
    }

    func pause() { player?.pause() }
}`,
  },
  {
    lang: 'Flutter',
    code: `// flutter pub add just_audio
import 'package:just_audio/just_audio.dart';

class LecteurExtrait {
  final _player = AudioPlayer();

  Future<void> jouer(String trackId) async {
    await _player.setUrl(
      '${base}/v1/tracks/$trackId/preview?client_id=${clientId}',
    );
    await _player.play();
  }

  Future<void> pause() => _player.pause();

  // À appeler dans dispose()
  Future<void> liberer() => _player.dispose();
}`,
  },
];

/** Page complète : choisir un morceau, le joindre à un message, l'écouter. */
export const shareDemo = ({ base, clientId }: Keys) => `<!doctype html>
<html lang="fr">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Partager un extrait Mixify</title>
<style>
  body { font: 16px/1.5 system-ui, sans-serif; max-width: 460px; margin: 2rem auto; padding: 0 1rem; }
  input { width: 100%; box-sizing: border-box; padding: .7rem; font: inherit; }
  .ligne { display: flex; gap: .8rem; align-items: center; margin: .8rem 0; }
  .ligne img { width: 52px; height: 52px; object-fit: cover; border-radius: 6px; background: #ddd; }
  .ligne div { flex: 1; min-width: 0; }
  button { font: inherit; padding: .4rem .8rem; }
</style>

<h1>Ajouter de la musique</h1>
<label>Chercher un morceau <input id="recherche" type="search"></label>
<div id="resultats"></div>

<h2>Mon statut</h2>
<div id="statut">Choisis un morceau.</div>

<script>
  const API = '${base}/v1';
  const CLIENT = '${clientId}';
  const lecteur = new Audio();
  let demande;

  async function chercher(texte) {
    demande?.abort();                       // la réponse d’avant ne compte plus
    demande = new AbortController();
    const reponse = await fetch(API + '/search?limit=8&q=' + encodeURIComponent(texte), {
      headers: { 'X-Mixify-Client': CLIENT },
      signal: demande.signal,
    });
    const donnees = await reponse.json();
    if (!reponse.ok) throw new Error(donnees.error.message);
    return donnees.tracks;
  }

  // textContent, jamais innerHTML : un titre vient d’ailleurs.
  function carte(track, action, auClic) {
    const ligne = document.createElement('div');
    ligne.className = 'ligne';
    const image = new Image();
    image.alt = '';
    if (track.cover_url) image.src = track.cover_url;
    const texte = document.createElement('div');
    texte.textContent = track.title + ' - ' + track.artist.name;
    const ecouter = document.createElement('button');
    ecouter.textContent = 'Écouter';
    ecouter.disabled = !track.preview_url;
    ecouter.onclick = () => {
      lecteur.src = track.preview_url;
      lecteur.play();
    };
    ligne.append(image, texte, ecouter);
    if (action) {
      const bouton = document.createElement('button');
      bouton.textContent = action;
      bouton.onclick = auClic;
      ligne.append(bouton);
    }
    return ligne;
  }

  function publier(track) {
    lecteur.pause();
    // Ce que tu gardes dans ta base : l’identifiant suffit.
    const message = { type: 'mixify', track_id: track.id };
    console.log('À enregistrer', message);

    const lien = document.createElement('a');
    lien.href = track.url;
    lien.textContent = 'Écouter sur Mixify';
    document.querySelector('#statut').replaceChildren(carte(track), lien);
  }

  let attente;
  document.querySelector('#recherche').addEventListener('input', (event) => {
    clearTimeout(attente);                  // on attend la fin de la frappe
    const texte = event.target.value.trim();
    const zone = document.querySelector('#resultats');
    if (!texte) return zone.replaceChildren();
    attente = setTimeout(async () => {
      try {
        const tracks = await chercher(texte);
        zone.replaceChildren(...tracks.map((t) => carte(t, 'Choisir', () => publier(t))));
        if (!tracks.length) zone.textContent = 'Aucun morceau trouvé.';
      } catch (erreur) {
        if (erreur.name !== 'AbortError') zone.textContent = erreur.message;
      }
    }, 300);
  });
</script>
</html>`;

export const messageJson = `{
  "type": "mixify",
  "track_id": "6f1c0b52-0c0e-4a57-9a0e-2f6f6f0f7a11"
}`;

export const csp = ({ base }: Keys) => {
  const origin = new URL(base).origin;
  return `Content-Security-Policy:
  connect-src 'self' ${origin};
  media-src 'self' ${origin};
  img-src 'self' https: data:;`;
};

export const authorizeUrl = ({ base, clientId }: Keys) => `${base}/oauth/authorize
  ?response_type=code
  &client_id=${clientId}
  &redirect_uri=https%3A%2F%2Fexemple.com%2Fmixify%2Fretour
  &state=UNE_VALEUR_AU_HASARD`;

export const tokenJson = `{
  "access_token": "eyJhbGciOi…",
  "token_type": "Bearer",
  "expires_in": 604800,
  "scope": "read"
}`;

/** Serveur complet du parcours « Se connecter avec Mixify ». */
export const oauthServers = ({ base, clientId }: Keys): Sample[] => [
  {
    lang: 'Node.js',
    code: `// npm install express express-session
// Lancer : MIXIFY_SECRET=mxs_… SESSION_SECRET=… node serveur.mjs
import { randomBytes } from 'node:crypto';
import express from 'express';
import session from 'express-session';

const API = '${base}';
const CLIENT_ID = '${clientId}';
const RETOUR = 'http://localhost:4000/mixify/retour'; // la même que dans ton espace

const app = express();
app.use(session({ secret: process.env.SESSION_SECRET, resave: false, saveUninitialized: false }));

// 1. Le bouton « Se connecter avec Mixify » mène ici.
app.get('/mixify/connexion', (req, res) => {
  req.session.state = randomBytes(16).toString('hex');
  const adresse = new URL(API + '/oauth/authorize');
  adresse.search = new URLSearchParams({
    response_type: 'code',
    client_id: CLIENT_ID,
    redirect_uri: RETOUR,
    state: req.session.state,
  });
  res.redirect(adresse.toString());
});

// 2. Mixify renvoie la personne ici.
app.get('/mixify/retour', async (req, res) => {
  const attendu = req.session.state;
  delete req.session.state;
  if (!attendu || req.query.state !== attendu) return res.status(400).send('Demande inconnue.');
  if (req.query.error) return res.send('Tu as refusé la connexion.');

  // 3. Le code devient un jeton, de serveur à serveur.
  const reponse = await fetch(API + '/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      grant_type: 'authorization_code',
      code: req.query.code,
      client_id: CLIENT_ID,
      client_secret: process.env.MIXIFY_SECRET,
      redirect_uri: RETOUR,
    }),
  });
  const jeton = await reponse.json();
  if (!reponse.ok) return res.status(502).send(jeton.error);
  req.session.mixify = jeton.access_token;

  // 4. On lit le compte.
  const compte = await fetch(API + '/v1/me', {
    headers: { Authorization: 'Bearer ' + jeton.access_token },
  }).then((r) => r.json());
  res.type('text').send('Bonjour ' + (compte.user.name ?? compte.user.email));
});

app.listen(4000);`,
  },
  {
    lang: 'Python',
    code: `# pip install flask requests
# Lancer : MIXIFY_SECRET=mxs_… SESSION_SECRET=… flask --app serveur run --port 4000
import os
import secrets
from urllib.parse import urlencode

import requests
from flask import Flask, redirect, request, session

API = "${base}"
CLIENT_ID = "${clientId}"
RETOUR = "http://localhost:4000/mixify/retour"  # la même que dans ton espace

app = Flask(__name__)
app.secret_key = os.environ["SESSION_SECRET"]


# 1. Le bouton « Se connecter avec Mixify » mène ici.
@app.get("/mixify/connexion")
def connexion():
    session["state"] = secrets.token_hex(16)
    return redirect(API + "/oauth/authorize?" + urlencode({
        "response_type": "code",
        "client_id": CLIENT_ID,
        "redirect_uri": RETOUR,
        "state": session["state"],
    }))


# 2. Mixify renvoie la personne ici.
@app.get("/mixify/retour")
def retour():
    attendu = session.pop("state", None)
    if not attendu or request.args.get("state") != attendu:
        return "Demande inconnue.", 400
    if request.args.get("error"):
        return "Tu as refusé la connexion."

    # 3. Le code devient un jeton, de serveur à serveur.
    reponse = requests.post(API + "/oauth/token", timeout=20, json={
        "grant_type": "authorization_code",
        "code": request.args["code"],
        "client_id": CLIENT_ID,
        "client_secret": os.environ["MIXIFY_SECRET"],
        "redirect_uri": RETOUR,
    })
    if not reponse.ok:
        return reponse.json()["error"], 502
    jeton = reponse.json()["access_token"]

    # Ici, range le jeton dans ta base, avec le compte de la personne.
    # La session de Flask est lisible dans le navigateur : ne l’y mets pas.

    # 4. On lit le compte.
    compte = requests.get(API + "/v1/me", timeout=20, headers={
        "Authorization": "Bearer " + jeton,
    }).json()["user"]
    return "Bonjour " + (compte["name"] or compte["email"]), 200, {"Content-Type": "text/plain; charset=utf-8"}`,
  },
];

export const meJson = `// GET /v1/me
{ "user": { "id": "…", "name": "Grâce", "email": "grace@exemple.com", "avatar_url": null } }

// GET /v1/me/favorites
{
  "favorites": [ { "added_at": "2026-12-30T18:04:00.000Z", "track": { "id": "…", "title": "…" } } ],
  "pagination": { "page": 1, "limit": 20, "total": 12, "has_more": false }
}

// GET /v1/me/playlists
{
  "playlists": [
    { "id": "…", "name": "Pour la route", "created_at": "2026-11-02T09:10:00.000Z", "tracks": [ { "id": "…" } ] }
  ]
}

// GET /v1/me/history
{
  "plays": [ { "played_at": "2027-01-02T07:45:00.000Z", "track": { "id": "…", "title": "…" } } ],
  "pagination": { "page": 1, "limit": 20, "total": 340, "has_more": true }
}`;

export const meCall = ({ base }: Keys) => `curl "${base}/v1/me/favorites?limit=20" \\
  -H "Authorization: Bearer LE_JETON_DE_LA_PERSONNE"`;

export const errorJson = `{
  "error": {
    "code": "not_found",
    "message": "Ce morceau n'existe pas ou n'est plus publié."
  }
}`;

export const retry = ({ base, clientId }: Keys) => `async function mixify(chemin, essais = 3) {
  const reponse = await fetch('${base}/v1' + chemin, {
    headers: { 'X-Mixify-Client': '${clientId}' },
  });
  if (reponse.ok) return reponse.json();

  // Trop d’appels, ou panne passagère : on attend, puis on réessaie.
  if (essais > 1 && (reponse.status === 429 || reponse.status >= 500)) {
    const secondes = Number(reponse.headers.get('Retry-After')) || 2;
    await new Promise((suite) => setTimeout(suite, secondes * 1000));
    return mixify(chemin, essais - 1);
  }

  // Le reste ne s’arrange pas en réessayant.
  const detail = await reponse.json().catch(() => null);
  throw new Error(detail?.error?.message ?? 'Erreur ' + reponse.status);
}

const { tracks } = await mixify('/tracks?sort=popular&limit=10');`;
