import type { ReactNode } from 'react';

import { Bullets, C, Chapter, Code, CodeTabs, Endpoint, Fields, Go, H, Note, P, Question } from './kit';
import {
  artistJson,
  authorizeUrl,
  browseCalls,
  csp,
  errorJson,
  meCall,
  meJson,
  messageJson,
  oauthServers,
  players,
  quickPlay,
  quickStart,
  retry,
  searchJson,
  shareDemo,
  tokenJson,
  trackJson,
  type Keys,
} from './samples';
import { TryIt } from './TryIt';

/** Sommaire, dans l'ordre de la page. */
export const CONTENTS: Array<{ group: string; items: Array<[id: string, title: string]> }> = [
  {
    group: 'Commencer',
    items: [
      ['presentation', 'Ce que tu peux faire'],
      ['demarrer', 'Démarrer en 5 minutes'],
      ['essai', 'Essayer ici'],
      ['cles', 'Identifiant et secret'],
    ],
  },
  {
    group: 'Le catalogue',
    items: [
      ['morceau', 'L’objet morceau'],
      ['chercher', 'Chercher'],
      ['parcourir', 'Parcourir'],
      ['fiches', 'Un morceau, un artiste'],
    ],
  },
  {
    group: 'Les extraits',
    items: [
      ['extrait', 'L’extrait de 30 secondes'],
      ['lecteurs', 'Le lire dans ton application'],
      ['partage', 'Musique dans un statut'],
      ['ouvrir', 'Ouvrir dans Mixify'],
    ],
  },
  {
    group: 'Se connecter avec Mixify',
    items: [
      ['oauth', 'Comment ça marche'],
      ['oauth-etapes', 'Étape par étape'],
      ['oauth-code', 'Le serveur complet'],
      ['compte', 'Lire le compte'],
    ],
  },
  {
    group: 'Référence',
    items: [
      ['erreurs', 'Erreurs'],
      ['limites', 'Limites'],
      ['securite', 'Sécurité'],
      ['regles', 'Règles d’utilisation'],
      ['questions', 'Questions fréquentes'],
      ['version', 'Version et changements'],
    ],
  },
];

/**
 * Tout le texte de la documentation. Chaque phrase décrit le serveur tel qu'il est.
 * Après un changement : `npm run docs:assistant`, pour que l'assistant dise la même chose.
 */
export function Chapters({
  keys,
  site,
  clientId,
  appsButton,
}: {
  keys: Keys;
  site: string;
  /** Identifiant réel, ou null si aucune application n'existe encore. */
  clientId: string | null;
  appsButton: ReactNode;
}) {
  const origin = new URL(keys.base).origin;
  return (
    <>
      <Chapter id="presentation" title="Ce que tu peux faire">
        <P>
          Mixify te prête son catalogue. Ton application peut chercher un morceau, montrer sa pochette et faire
          écouter <b>un extrait de 30 secondes</b>, comme WhatsApp le fait avec la musique dans les statuts.
          La personne n’a pas besoin de compte Mixify pour écouter.
        </P>
        <P>Il y a deux services. Tu peux utiliser le premier sans jamais toucher au second.</P>
        <Fields
          head={['Service', 'À quoi il sert']}
          rows={[
            [
              'Le catalogue et les extraits',
              <>
                Chercher des morceaux et des artistes, lire leurs informations, jouer les extraits. Il te faut
                seulement ton <b>identifiant</b>. Ça marche depuis une page web, une application mobile ou un serveur.
              </>,
            ],
            [
              'Se connecter avec Mixify',
              <>
                Lire les favoris, les playlists et les écoutes d’une personne, <b>si elle est d’accord</b>. Il te
                faut ton identifiant, ton <b>secret</b> et un serveur à toi. Cette méthode s’appelle OAuth 2.0.
              </>,
            ],
          ]}
        />
        <H>Ce que l’API ne fait pas</H>
        <Bullets items={[
            'Elle ne donne jamais une chanson entière, même avec l’accord de la personne.',
            'Elle ne modifie rien : ni favori, ni playlist, ni publication. Elle est en lecture seule.',
            'Elle ne donne pas les paroles.',
          ]} />
        <H>L’adresse de l’API</H>
        <P>Toutes les adresses de cette page commencent par :</P>
        <Code title="Adresse de base" code={`${keys.base}/v1`} />
        <P>
          Les réponses sont en JSON, en UTF-8. Les dates sont au format ISO 8601, à l’heure universelle
          (<C>2027-01-02T07:45:00.000Z</C>). Les durées sont en millisecondes.
        </P>
      </Chapter>

      <Chapter id="demarrer" title="Démarrer en 5 minutes">
        <H>1. Crée ton application</H>
        <P>
          Dans l’onglet Applications, choisis « Nouvelle application » et donne-lui un nom. L’adresse de retour
          est facultative : laisse-la vide si tu veux seulement les extraits.
        </P>
        {appsButton}
        <H>2. Copie ton identifiant</H>
        <P>
          Il commence par <C>mxf_</C>. Il dit à Mixify quelle application appelle. Il n’est pas secret : il peut
          rester dans une page web ou une application installée.
        </P>
        <H>3. Cherche un morceau</H>
        <P>
          Envoie ton identifiant dans l’en-tête <C>X-Mixify-Client</C>. Les exemples de cette page contiennent
          déjà celui de l’application choisie en haut : tu peux les copier tels quels.
        </P>
        <CodeTabs samples={quickStart(keys)} />
        <H>4. Fais écouter l’extrait</H>
        <P>
          Chaque morceau trouvé a un champ <C>preview_url</C>. C’est l’adresse directe d’un fichier audio : donne-la
          à n’importe quel lecteur. Elle contient déjà ton identifiant, tu n’as rien à ajouter.
        </P>
        <Code title="HTML" code={quickPlay(keys)} />
        <P>
          Remplace <C>ID_DU_MORCEAU</C> par le champ <C>id</C> reçu à l’étape 3. C’est tout : ton application joue de
          la musique Mixify.
        </P>
      </Chapter>

      <Chapter id="essai" title="Essayer ici">
        <P>
          Ce formulaire appelle la vraie API avec l’identifiant de l’application choisie en haut. Cherche un
          titre ou un artiste, écoute un extrait, puis regarde la réponse complète.
        </P>
        <TryIt base={keys.base} clientId={clientId} />
        <P>Ces appels et ces écoutes comptent dans les chiffres de ton application.</P>
      </Chapter>

      <Chapter id="cles" title="Identifiant et secret">
        <P>Chaque application reçoit deux clés. Elles n’ont pas le même rôle.</P>
        <Fields
          head={['Clé', 'Ce qu’il faut savoir']}
          rows={[
            [
              <>
                Identifiant
                <br />
                <C>client_id</C>
              </>,
              <>
                Commence par <C>mxf_</C>. Public. Il suffit pour le catalogue et les extraits. Tu le retrouves à tout
                moment dans la fiche de ton application.
              </>,
            ],
            [
              <>
                Secret
                <br />
                <C>client_secret</C>
              </>,
              <>
                Commence par <C>mxs_</C>. <b>Privé.</b> Il sert seulement à « Se connecter avec Mixify », depuis ton
                serveur. Il est affiché une seule fois. Mixify n’en garde qu’une empreinte : si tu le perds, personne
                ne peut te le redonner, il faut en créer un autre.
              </>,
            ],
          ]}
        />
        <H>Envoyer l’identifiant</H>
        <P>Deux façons, au choix :</P>
        <Bullets items={[
            <>
              dans l’en-tête <C>X-Mixify-Client: {keys.clientId}</C>, conseillé pour les appels JSON ;
            </>,
            <>
              dans l’adresse, avec <C>?client_id={keys.clientId}</C>, pratique pour une balise <C>{'<audio>'}</C> ou un
              lecteur qui n’accepte pas d’en-tête.
            </>,
          ]} />
        <P>
          Comme l’identifiant est public, quelqu’un peut le recopier et consommer tes appels. Si tu vois des
          chiffres étranges, crée une nouvelle application, mets son identifiant chez toi, puis supprime l’ancienne.
        </P>
        <H>Changer le secret</H>
        <P>
          Dans la fiche de l’application, choisis « Changer ». L’ancien secret cesse de marcher aussitôt : mets le
          nouveau sur ton serveur juste après. Les extraits ne s’arrêtent pas, et les personnes déjà connectées le
          restent.
        </P>
      </Chapter>

      <Chapter id="morceau" title="L’objet morceau">
        <P>
          La recherche, le catalogue, les fiches et les favoris renvoient tous le même objet. Apprends-le une
          fois, il sert partout.
        </P>
        <Code title="Un morceau" code={trackJson(keys, site)} />
        <Note title="Beaucoup de champs peuvent être null">
          Les artistes ne remplissent pas toujours tout. La durée, la pochette, l’album et l’année manquent souvent.
          Prévois ce cas à l’affichage : ne montre pas « null » ni « 0:00 ».
        </Note>
        <Fields
          head={['Champ', 'Explication']}
          rows={[
            [<C>id</C>, 'Identifiant du morceau. Il ne change jamais. C’est lui qu’il faut garder dans ta base.'],
            [<C>title</C>, 'Titre, toujours présent.'],
            [
              <C>artist.name</C>,
              'Nom à afficher sous le titre, toujours présent. Il vient du titre publié quand celui-ci nomme le chanteur, sinon du compte qui a publié.',
            ],
            [
              <C>artist.id</C>,
              <>
                Compte qui a publié le morceau, à utiliser avec <Go to="fiches">la fiche artiste</Go>. Peut être null.
              </>,
            ],
            [<C>featuring</C>, 'Artistes invités, en texte libre. Null s’il n’y en a pas.'],
            [<C>album</C>, 'Nom de l’album, ou null.'],
            [<C>genre</C>, 'Genre choisi par l’artiste (« Rumba », « Afrobeat »…), ou null. Ce n’est pas une liste fermée.'],
            [<C>year</C>, 'Année, en nombre, ou null.'],
            [<C>bpm</C>, 'Tempo en battements par minute, ou null.'],
            [<C>isrc</C>, 'Code international de l’enregistrement, ou null. Utile pour retrouver le même titre ailleurs.'],
            [
              <C>duration_ms</C>,
              <>
                Durée de la <b>chanson entière</b>, pas de l’extrait, en millisecondes. Souvent null.
              </>,
            ],
            [<C>cover_url</C>, 'Adresse de la pochette, ou null. Sa taille varie : impose la tienne et recadre (object-fit: cover).'],
            [
              <C>preview_url</C>,
              <>
                Adresse de l’extrait, prête à jouer. <b>Null si le morceau n’a pas d’extrait</b> : cache alors le bouton
                de lecture.
              </>,
            ],
            [<C>preview_seconds</C>, 'Durée prévue de l’extrait : 30. Une chanson plus courte donne un extrait plus court.'],
            [
              <C>url</C>,
              <>
                Page du morceau sur Mixify, pour <Go to="ouvrir">écouter la chanson entière</Go>.
              </>,
            ],
          ]}
        />
      </Chapter>

      <Chapter id="chercher" title="Chercher">
        <Endpoint path="/v1/search" />
        <P>
          Cherche dans les titres, les artistes, les invités, les albums et les genres. Les majuscules, les accents et
          la ponctuation ne comptent pas : « kongo » trouve « Kôngo ! ». Si tu envoies plusieurs mots, le morceau
          doit les contenir tous. Un mot trouvé dans le titre fait remonter le résultat.
        </P>
        <Fields
          head={['Paramètre', 'Explication']}
          rows={[
            [<C>q</C>, 'Obligatoire. Le texte cherché, 100 caractères au plus. Pense à l’encoder (encodeURIComponent en JavaScript).'],
            [<C>limit</C>, 'Nombre de morceaux par page, de 1 à 50. 20 si tu ne dis rien.'],
            [<C>page</C>, 'Numéro de page, à partir de 1.'],
          ]}
        />
        <Code title="Réponse" code={searchJson} />
        <P>
          <C>artists</C> contient au plus 10 artistes dont le nom correspond et qui ont au moins un morceau sorti.
          Cette liste ne dépend pas de la page. Aucun résultat n’est pas une erreur : tu reçois deux listes vides.
        </P>
        <H>Passer d’une page à l’autre</H>
        <P>
          Lis <C>pagination.has_more</C>. Tant qu’il vaut <C>true</C>, demande la page suivante. <C>total</C> donne le
          nombre de morceaux trouvés en tout.
        </P>
        <H>Chercher pendant la frappe</H>
        <P>
          N’envoie pas un appel par lettre. Attends 300 millisecondes sans frappe, et annule l’appel précédent pour
          qu’une vieille réponse ne remplace pas la bonne. L’exemple complet de{' '}
          <Go to="partage">Musique dans un statut</Go> fait les deux.
        </P>
      </Chapter>

      <Chapter id="parcourir" title="Parcourir">
        <Endpoint path="/v1/tracks" />
        <P>
          Donne le catalogue sans recherche. C’est ce qu’il faut pour remplir un écran avant que la personne tape
          quelque chose : nouveautés, morceaux du moment, un genre.
        </P>
        <Fields
          head={['Paramètre', 'Explication']}
          rows={[
            [
              <C>sort</C>,
              <>
                <C>recent</C> : la dernière sortie d’abord (par défaut). <C>popular</C> : les plus écoutés sur Mixify
                pendant les 30 derniers jours.
              </>,
            ],
            [<C>genre</C>, 'Garde les morceaux dont le genre contient ce texte. « afro » trouve « Afrobeat ».'],
            [<C>artist_id</C>, 'Garde les morceaux d’un seul compte.'],
            [<C>limit</C>, 'De 1 à 50, 20 par défaut.'],
            [<C>page</C>, 'À partir de 1.'],
          ]}
        />
        <Code title="Exemples" code={browseCalls(keys)} />
        <P>
          La réponse contient <C>tracks</C> et <C>pagination</C>, comme la recherche, mais sans <C>artists</C>. Un morceau
          programmé pour plus tard n’apparaît qu’à sa sortie.
        </P>
      </Chapter>

      <Chapter id="fiches" title="Un morceau, un artiste">
        <Endpoint path="/v1/tracks/{id}" />
        <P>
          Renvoie <C>{'{ "track": … }'}</C>. Sers-t’en quand tu as gardé l’identifiant d’un morceau et que tu veux
          l’afficher : tu auras toujours le titre et la pochette à jour. Si l’artiste a retiré le morceau, tu reçois
          une erreur 404 : affiche « Ce morceau n’est plus disponible ».
        </P>
        <Endpoint path="/v1/artists/{id}" />
        <P>
          Renvoie la fiche de l’artiste et tous ses morceaux sortis, le plus récent d’abord, sans pagination.
        </P>
        <Code title="Réponse" code={artistJson(site)} />
        <P>
          <C>bio</C>, <C>country</C>, <C>image_url</C> et <C>url</C> peuvent être null. <C>genres</C> est une liste, parfois
          vide. <C>verified</C> dit si Mixify a certifié le compte.
        </P>
      </Chapter>

      <Chapter id="extrait" title="L’extrait de 30 secondes">
        <Endpoint path="/v1/tracks/{id}/preview" />
        <P>
          Ce n’est pas du JSON : la réponse est le son lui-même. Le serveur coupe la chanson avant de l’envoyer, la
          suite n’est jamais transmise. L’extrait est toujours <b>le début de la chanson</b> ; on ne peut pas choisir
          un autre passage.
        </P>
        <Fields
          head={['Propriété', 'Explication']}
          rows={[
            [
              'Format',
              <>
                Celui du fichier publié, en général MP3 (<C>audio/mpeg</C>). L’en-tête <C>Content-Type</C> le dit.
              </>,
            ],
            ['Poids', 'Environ 500 Ko pour un MP3 courant, jusqu’à 1,2 Mo pour la meilleure qualité.'],
            [
              'Avancer, reculer',
              <>
                Le serveur accepte l’en-tête <C>Range</C> et répond alors 206. Les lecteurs s’en servent tout seuls.
              </>,
            ],
            ['Mémoire', 'Le navigateur peut garder l’extrait une heure (Cache-Control: max-age=3600).'],
            ['Autres sites', 'L’extrait peut être lu depuis n’importe quel domaine (CORS ouvert).'],
          ]}
        />
        <Note title="Le navigateur refuse la lecture sans geste">
          Chrome, Safari et Firefox bloquent le son qui démarre tout seul. Appelle <C>play()</C> dans la réponse à un
          clic ou à un toucher, et prévois le cas où il échoue : <C>play()</C> renvoie une promesse qui peut être
          rejetée.
        </Note>
        <H>Si ton site a une politique de sécurité du contenu</H>
        <P>
          Un site qui envoie l’en-tête <C>Content-Security-Policy</C> doit autoriser Mixify. Sans cela, la console
          affiche « Refused to load media ». Ajoute ces adresses à celles que tu as déjà :
        </P>
        <Code title="En-tête de ton site" code={csp(keys)} />
        <H>Ce qui compte comme une écoute</H>
        <P>
          Une lecture qui part du début compte pour un extrait écouté dans tes chiffres. Reprendre au milieu ne
          compte pas. Ces chiffres sont des ordres de grandeur, pas une base de facturation.
        </P>
      </Chapter>

      <Chapter id="lecteurs" title="Le lire dans ton application">
        <P>
          Choisis ta technologie et copie l’exemple. Il ne reste qu’à l’appeler avec le morceau choisi par la
          personne.
        </P>
        <CodeTabs samples={players(keys)} />
        <H>Un bon lecteur d’extraits</H>
        <Bullets items={[
            'Un seul extrait à la fois : lancer le deuxième coupe le premier.',
            'Le son s’arrête quand la personne quitte l’écran.',
            'Ne charge le son qu’au moment du toucher. Dans une longue liste, précharger tous les extraits coûte cher en données mobiles.',
            <>
              Montre l’avance avec la durée donnée par le lecteur, pas avec <C>duration_ms</C> qui parle de la chanson
              entière.
            </>,
            <>
              Cache le bouton quand <C>preview_url</C> est null.
            </>,
          ]} />
      </Chapter>

      <Chapter id="partage" title="Musique dans un statut">
        <P>
          C’est l’usage le plus demandé : la personne écrit un message, un statut ou une story, y ajoute un morceau, et
          ses amis l’écoutent sans quitter ton application. Voici comment le construire.
        </P>
        <Bullets ordered items={[
            <>
              <b>Choisir.</b> Ouvre une feuille avec un champ de recherche. Avant la frappe, montre{' '}
              <C>/v1/tracks?sort=popular</C>. Chaque ligne a la pochette, le titre, l’artiste et un bouton d’écoute.
            </>,
            <>
              <b>Joindre.</b> Au choix du morceau, enregistre son <C>id</C> dans ton message, et rien d’autre. N’y mets
              pas le fichier audio.
            </>,
            <>
              <b>Afficher.</b> À l’ouverture du statut, demande <C>/v1/tracks/{'{id}'}</C> et dessine la carte avec les
              informations du jour.
            </>,
            <>
              <b>Écouter.</b> Lance l’extrait au toucher. Si ton statut avance tout seul, règle sa durée sur
              l’événement de fin du lecteur, pas sur 30 secondes fixes.
            </>,
            <>
              <b>Continuer.</b> Ajoute le lien « Écouter sur Mixify » vers <C>url</C> : l’ami y trouve la chanson entière.
            </>,
          ]} />
        <Code title="Ce que tu gardes dans ta base" code={messageJson} />
        <H>L’exemple complet</H>
        <P>
          Enregistre ce fichier sous <C>extrait.html</C> et ouvre-le : il cherche, fait écouter, joint le morceau et
          affiche la carte. Il ne demande ni bibliothèque ni serveur.
        </P>
        <Code title="extrait.html" code={shareDemo(keys)} />
        <H>Si ton application a beaucoup de monde</H>
        <P>
          Garde la fiche d’un morceau quelques minutes sur ton serveur, au lieu de la demander à chaque
          affichage. Ne garde pas l’extrait : laisse le téléphone le demander à Mixify.
        </P>
      </Chapter>

      <Chapter id="ouvrir" title="Ouvrir dans Mixify">
        <P>
          Le champ <C>url</C> mène à la page du morceau. Utilise-le tel quel, comme un lien ordinaire. Sur Android,
          l’application Mixify peut l’ouvrir si elle est installée ; sinon, le site s’ouvre.
        </P>
        <Code title="Exemple" code={`${site}/track/6f1c0b52-0c0e-4a57-9a0e-2f6f6f0f7a11`} />
        <P>
          Cette page a une image et un titre de partage. Si quelqu’un colle le lien dans une messagerie qui montre des
          aperçus, la pochette et le titre apparaissent sans travail de ta part.
        </P>
        <P>
          Écris « Écouter sur Mixify » sur le lien. Ne fais pas croire que l’extrait est la chanson entière.
        </P>
      </Chapter>

      <Chapter id="oauth" title="Comment ça marche">
        <P>
          « Se connecter avec Mixify » laisse une personne te donner accès à son compte <b>sans te donner son mot de
          passe</b>. Elle passe par un écran de Mixify, elle voit ce que tu demandes, elle accepte ou refuse.
        </P>
        <P>Si tu veux seulement jouer des extraits, tu n’en as pas besoin : passe ce chapitre.</P>
        <H>Le trajet</H>
        <Bullets ordered items={[
            'La personne touche « Se connecter avec Mixify » chez toi.',
            'Ton serveur l’envoie sur Mixify, avec ton identifiant.',
            'Mixify lui demande de se connecter, puis lui montre le nom de ton application et ce qu’elle pourra lire.',
            'Si elle accepte, Mixify la renvoie à ton adresse de retour avec un code. Ce code vit 5 minutes et sert une fois.',
            'Ton serveur échange ce code et ton secret contre un jeton d’accès.',
            'Avec ce jeton, ton serveur lit son compte pendant 7 jours.',
          ]} />
        <H>Ce que le jeton permet</H>
        <Fields
          head={['Accès', 'Détail']}
          rows={[
            ['Oui', 'Nom, e-mail, photo, favoris, playlists et historique d’écoute, en lecture.'],
            ['Non', 'Modifier le compte, publier, lire une chanson entière, connaître le mot de passe.'],
          ]}
        />
        <P>
          Tous les jetons donnent ces mêmes droits. Il n’y a pas de <C>scope</C> à choisir.
        </P>
        <H>Ce qu’il te faut</H>
        <Bullets items={[
            <>
              <b>Un serveur.</b> Le secret ne doit jamais être dans une page web ni dans une application installée :
              n’importe qui peut l’y lire.
            </>,
            <>
              <b>Une adresse de retour</b>, écrite dans la fiche de ton application. Elle commence par{' '}
              <C>https://</C>. Pour tes essais, <C>http://localhost</C> est accepté.
            </>,
          ]} />
        <Note title="Pour une application mobile">
          L’adresse de retour reste une adresse <C>https://</C> de ton serveur. C’est lui qui reçoit le code, garde le
          jeton, puis rouvre ton application avec son propre lien.
        </Note>
      </Chapter>

      <Chapter id="oauth-etapes" title="Étape par étape">
        <H>1. Envoyer la personne sur Mixify</H>
        <Endpoint path="/oauth/authorize" />
        <P>Ouvre cette adresse dans le navigateur, sur une seule ligne. Ce n’est pas un appel à faire en JavaScript.</P>
        <Code title="Adresse à ouvrir" code={authorizeUrl(keys)} />
        <Fields
          head={['Paramètre', 'Explication']}
          rows={[
            [<C>response_type</C>, <>Toujours <C>code</C>.</>],
            [<C>client_id</C>, 'Ton identifiant.'],
            [
              <C>redirect_uri</C>,
              <>
                Ton adresse de retour, <b>exactement</b> celle de la fiche : une barre oblique en plus suffit à faire
                échouer la demande. Pense à l’encoder.
              </>,
            ],
            [
              <C>state</C>,
              'Une valeur au hasard, différente à chaque fois, que tu gardes dans la session de la personne. Mixify te la rend au retour. Facultatif pour nous, indispensable pour toi.',
            ],
          ]}
        />
        <Note title="À quoi sert state">
          Sans lui, quelqu’un peut faire suivre à ta victime un lien qui relie <b>son</b> compte Mixify au compte de la
          victime chez toi. En vérifiant que la valeur rendue est celle que tu as donnée, tu sais que la demande vient
          bien de cette personne.
        </Note>

        <H>2. Recevoir la réponse</H>
        <P>Si la personne accepte, elle arrive sur ton adresse de retour avec un code :</P>
        <Code title="Accord" code="https://exemple.com/mixify/retour?code=eyJ…&state=UNE_VALEUR_AU_HASARD" />
        <P>Si elle refuse :</P>
        <Code title="Refus" code="https://exemple.com/mixify/retour?error=access_denied&state=UNE_VALEUR_AU_HASARD" />
        <P>
          Un refus est normal. Ramène la personne où elle était, sans message d’alarme. Dans les deux cas, compare
          d’abord <C>state</C> avec la valeur gardée, et arrête tout si elle est différente.
        </P>

        <H>3. Échanger le code contre un jeton</H>
        <Endpoint method="POST" path="/oauth/token" />
        <P>
          Depuis ton serveur, dans les 5 minutes. Le corps peut être en JSON ou en formulaire{' '}
          (<C>application/x-www-form-urlencoded</C>).
        </P>
        <Fields
          head={['Champ', 'Explication']}
          rows={[
            [<C>grant_type</C>, <>Toujours <C>authorization_code</C>.</>],
            [<C>code</C>, 'Le code reçu à l’étape 2.'],
            [<C>client_id</C>, 'Ton identifiant.'],
            [<C>client_secret</C>, 'Ton secret.'],
            [<C>redirect_uri</C>, 'La même adresse de retour. Facultatif, conseillé.'],
          ]}
        />
        <Code title="Réponse" code={tokenJson} />
        <P>
          <C>expires_in</C> est en secondes : 604 800, soit 7 jours. En cas de problème, la réponse est{' '}
          <C>{'{ "error": "explication" }'}</C> avec un statut 400 (code faux, expiré ou déjà utilisé), 401 (identifiant ou
          secret faux), 403 (application suspendue) ou 429 (plus de 60 échanges par minute).
        </P>

        <H>4. Garder le jeton</H>
        <P>
          Range-le sur ton serveur, à côté du compte de la personne. Ne l’envoie pas dans la page. Il permet de lire
          son historique : protège-le comme un mot de passe.
        </P>

        <H>5. Quand le jeton ne marche plus</H>
        <P>
          Il n’y a pas de jeton de renouvellement. Quand Mixify répond 401, refais le parcours depuis l’étape 1. Un
          jeton s’arrête :
        </P>
        <Bullets items={[
            'au bout de 7 jours ;',
            'quand la personne change son mot de passe ;',
            'quand son compte est suspendu ou supprimé ;',
            'quand ton application est supprimée (401) ou suspendue (403).',
          ]} />
      </Chapter>

      <Chapter id="oauth-code" title="Le serveur complet">
        <P>
          Ces deux serveurs font tout le parcours : départ, retour, vérification de <C>state</C>, échange du code, lecture
          du compte. Mets <C>http://localhost:4000/mixify/retour</C> comme adresse de retour dans la fiche de ton
          application, lance le serveur, puis ouvre <C>http://localhost:4000/mixify/connexion</C>.
        </P>
        <CodeTabs samples={oauthServers(keys)} />
        <P>
          En production, remplace l’adresse de retour par la tienne en <C>https://</C>, des deux côtés, et range les
          sessions dans une base : celles de l’exemple Node.js disparaissent au redémarrage.
        </P>
      </Chapter>

      <Chapter id="compte" title="Lire le compte">
        <P>
          Ces adresses demandent le jeton de la personne, dans l’en-tête <C>Authorization</C>. L’identifiant n’est
          pas nécessaire : le jeton dit déjà de quelle application il vient.
        </P>
        <Code title="cURL" code={meCall(keys)} />
        <Fields
          head={['Adresse', 'Ce qu’elle renvoie']}
          rows={[
            [<C>/v1/me</C>, 'Identifiant, nom, e-mail et photo. Le nom et la photo peuvent être null.'],
            [<C>/v1/me/favorites</C>, 'Morceaux favoris, le dernier ajouté d’abord. Accepte page et limit.'],
            [<C>/v1/me/playlists</C>, 'Toutes ses playlists, avec leurs morceaux dans l’ordre. Sans pagination.'],
            [
              <C>/v1/me/history</C>,
              'Écoutes, la plus récente d’abord. Un morceau écouté deux fois apparaît deux fois. Accepte page et limit.',
            ],
          ]}
        />
        <Code title="Réponses" code={meJson} />
        <P>
          Chaque <C>track</C> est <Go to="morceau">l’objet morceau</Go> complet. Les morceaux retirés de Mixify sont
          absents des listes, même s’ils étaient en favori.
        </P>
      </Chapter>

      <Chapter id="erreurs" title="Erreurs">
        <P>Toutes les erreurs de <C>/v1</C> ont la même forme :</P>
        <Code title="Erreur" code={errorJson} />
        <P>
          Dans ton code, teste <C>error.code</C>, qui ne changera pas. <C>error.message</C> est fait pour toi, en
          français, et peut être réécrit.
        </P>
        <Fields
          head={['Code', 'Cause et solution']}
          rows={[
            [<><C>missing_client</C> 401</>, 'Identifiant absent. Ajoute l’en-tête X-Mixify-Client ou le paramètre client_id.'],
            [<><C>unknown_client</C> 401</>, 'Identifiant mal copié, ou application supprimée.'],
            [<><C>suspended_client</C> 403</>, 'Mixify a suspendu ton application. Écris-nous.'],
            [<><C>unauthorized</C> 401</>, 'Jeton absent, expiré ou annulé. Demande à la personne de se reconnecter.'],
            [<><C>invalid_request</C> 400</>, 'Un paramètre est faux. Le message dit lequel.'],
            [<><C>not_found</C> 404</>, 'Morceau ou artiste inconnu, ou retiré. Affiche « plus disponible ».'],
            [<><C>preview_unavailable</C> 404</>, 'Le morceau existe, mais il n’a pas d’extrait.'],
            [<><C>rate_limited</C> 429</>, 'Trop d’appels. Attends le nombre de secondes de l’en-tête Retry-After.'],
            [<><C>server_error</C> 500</>, 'Panne de notre côté. Réessaie dans quelques secondes.'],
          ]}
        />
        <H>Réessayer au bon moment</H>
        <P>
          Seules les erreurs 429 et 500 passent en attendant. Réessayer une erreur 400, 401 ou 404 ne sert à rien.
        </P>
        <Code title="JavaScript" code={retry(keys)} />
      </Chapter>

      <Chapter id="limites" title="Limites">
        <Fields
          head={['Limite', 'Valeur']}
          rows={[
            ['Par adresse IP', '300 appels par minute'],
            ['Par application', '600 appels par minute, toutes personnes confondues'],
            ['Échange de code', '60 par minute et par adresse IP'],
            ['Résultats par page', '50 au plus'],
            ['Applications par compte', '10 au plus'],
          ]}
        />
        <P>
          Les extraits comptent comme les autres appels, et un lecteur peut en faire plusieurs pour un seul extrait.
          Si tous tes appels passent par ton serveur, ils viennent d’une seule adresse IP : c’est alors la limite de
          300 qui s’applique.
        </P>
        <P>
          Chaque réponse porte <C>X-RateLimit-Limit</C> et <C>X-RateLimit-Remaining</C>, le nombre d’appels qui restent
          dans la minute. Le décompte est approché : ne règle pas ton application au ras de la limite.
        </P>
        <H>Données gardées en mémoire</H>
        <P>
          Les réponses du catalogue sont gardées une minute. Une nouvelle sortie ou une correction peut donc mettre
          jusqu’à deux minutes à apparaître chez toi.
        </P>
      </Chapter>

      <Chapter id="securite" title="Sécurité">
        <Bullets items={[
            'Le secret vit sur ton serveur, dans une variable d’environnement. Jamais dans le code envoyé sur GitHub.',
            'S’il a fuité, change-le tout de suite dans la fiche de l’application.',
            <>
              Vérifie toujours <C>state</C> au retour de la connexion.
            </>,
            <>
              Affiche les titres et les noms comme du texte (<C>textContent</C> en JavaScript), jamais comme du HTML :
              ils sont écrits par d’autres personnes.
            </>,
            'Ne recopie pas les jetons dans tes journaux ni dans une adresse.',
            'Si la personne supprime son compte chez toi, efface son jeton et ce que tu as lu de son compte.',
          ]} />
      </Chapter>

      <Chapter id="regles" title="Règles d’utilisation">
        <P>La musique appartient aux artistes. En utilisant l’API, tu t’engages à respecter ces règles.</P>
        <H>Tu dois</H>
        <Bullets items={[
            'montrer le titre et le nom de l’artiste à côté de l’extrait ;',
            <>
              mettre un lien visible vers <C>url</C>, avec le nom Mixify ;
            </>,
            'dire aux personnes ce que tu fais des données de leur compte.',
          ]} />
        <H>Tu ne dois pas</H>
        <Bullets items={[
            'enregistrer les extraits, ni proposer de les télécharger ;',
            'les couper, les mélanger ou les mettre bout à bout pour refaire une chanson ;',
            'faire payer l’écoute d’un extrait ;',
            'recopier le catalogue pour en faire un autre ;',
            'revendre ou donner les données d’un compte ;',
            'faire croire que ton application est Mixify.',
          ]} />
        <P>Mixify peut suspendre une application qui ne respecte pas ces règles. Ses appels s’arrêtent en moins d’une minute.</P>
      </Chapter>

      <Chapter id="questions" title="Questions fréquentes">
        <div className="border-t border-line">
          <Question ask="L’extrait ne joue pas dans le navigateur. Pourquoi ?">
            <P>Regarde la console du navigateur, dans cet ordre :</P>
            <Bullets items={[
                '« NotAllowedError » : la lecture n’a pas été lancée par un clic ou un toucher.',
                <>
                  « Refused to load media » : ton site a une politique de sécurité. Ajoute <C>{origin}</C> à{' '}
                  <C>media-src</C>.
                </>,
                <>
                  Statut 401 : l’adresse ne contient pas <C>client_id</C>. Prends <C>preview_url</C> telle quelle.
                </>,
                'Statut 404 : le morceau a été retiré, ou il n’a pas d’extrait.',
              ]} />
          </Question>
          <Question ask="Puis-je choisir le passage de l’extrait ?">
            <P>Non. L’extrait est toujours le début de la chanson.</P>
          </Question>
          <Question ask="Puis-je obtenir la chanson entière ?">
            <P>
              Non, même avec l’accord de la personne. Envoie-la sur <C>url</C> : elle écoute la chanson sur Mixify.
            </P>
          </Question>
          <Question ask="Dois-je garder preview_url dans ma base ?">
            <P>
              Garde plutôt <C>id</C>. Tu pourras toujours refaire l’adresse, et tu sauras si le morceau a été retiré.
            </P>
          </Question>
          <Question ask="Faut-il un serveur pour jouer des extraits ?">
            <P>Non. L’API accepte les appels de n’importe quel site et de n’importe quelle application.</P>
          </Question>
          <Question ask="Que se passe-t-il si je supprime mon application ?">
            <P>
              Son identifiant ne marchera plus jamais. Les extraits s’arrêtent partout où il est installé, en moins
              d’une minute, et les personnes connectées ne le sont plus.
            </P>
          </Question>
          <Question ask="Mon secret n’est plus affiché. Comment le retrouver ?">
            <P>C’est impossible, même pour nous. Ouvre la fiche de l’application et choisis « Changer ».</P>
          </Question>
          <Question ask="Pourquoi la connexion dit-elle que l’adresse de retour ne correspond pas ?">
            <P>
              Elle doit être identique, caractère par caractère, à celle de la fiche : <C>http</C> ou <C>https</C>,{' '}
              <C>www</C>, port, barre oblique à la fin.
            </P>
          </Question>
        </div>
      </Chapter>

      <Chapter id="version" title="Version et changements">
        <P>
          Tu utilises la version 1, reconnaissable à <C>/v1</C> dans l’adresse. Nous pouvons y ajouter des champs ou des
          adresses : ton code doit ignorer ce qu’il ne connaît pas.
        </P>
        <P>
          Nous n’enlèverons et ne renommerons aucun champ de la version 1. Un changement qui casserait ton application
          irait dans une version 2, à une autre adresse.
        </P>
      </Chapter>
    </>
  );
}
