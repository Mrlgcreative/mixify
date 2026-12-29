import type { ReactNode } from 'react';

import { Logo } from '../components/Logo/Logo';
import { t } from '../i18n';

/** Adresse de contact, surchargeable au build (`VITE_PRIVACY_EMAIL`). */
const CONTACT = import.meta.env.VITE_PRIVACY_EMAIL || 'privacy@mixify.imasomo.com';

/** Page publique de la politique de confidentialité (`/privacy`), sans compte. */
export function PrivacyView() {
  return (
    <main className="scrollbar-thin h-full overflow-y-auto bg-bg text-text">
      <div className="mx-auto max-w-3xl px-5 py-10 md:px-6 md:py-14">
        <a href="/" aria-label={t('Revenir à Mixify')} className="inline-block">
          <Logo height={46} />
        </a>

        <h1 className="mt-8 text-[34px] font-black leading-tight md:text-[44px]">
          {t('Politique de confidentialité')}
        </h1>
        <p className="mt-2 text-sm text-muted">{t('Dernière mise à jour : 2 novembre 2026')}</p>

        <p className="mt-6 leading-7 text-subtle">
          Cette politique décrit les données traitées lorsque tu utilises l’application Mixify et
          les services associés. Mixify est le responsable du traitement. Pour toute question sur
          tes données, écris à{' '}
          <a className="text-accent-text underline" href={`mailto:${CONTACT}`}>
            {CONTACT}
          </a>
          .
        </p>

        <Section title="Données traitées">
          <List>
            <li>
              <b>Compte :</b> adresse e-mail, mot de passe sous forme hachée, nom affiché, rôle et,
              si fourni, date de naissance.
            </li>
            <li>
              <b>Profil artiste :</b> nom public, biographie, genres, pays, site web, liens sociaux,
              avatar et morceaux publiés.
            </li>
            <li>
              <b>Utilisation :</b> historique d’écoute, favoris, playlists, abonnements aux
              artistes, statistiques liées aux morceaux et parrainages.
            </li>
            <li>
              <b>Abonnements payants :</b> formule, état de paiement, opérateur et numéro mobile
              transmis pour initier un paiement, si tu achètes un pass.
            </li>
            <li>
              <b>Sur l’appareil :</b> jeton de session, préférences d’affichage et de qualité
              audio, cache des pages et morceaux téléchargés pour l’écoute hors ligne. Ces éléments
              restent sur ton appareil.
            </li>
          </List>
        </Section>

        <Section title="Localisation">
          <p>
            La localisation est facultative et ne sert qu’à adapter les recommandations à ta ville.
            Si tu refuses l’autorisation, l’application fonctionne normalement et affiche des
            sélections générales.
          </p>
          <p>
            La position est traitée <b>sur ton appareil</b>. Seuls la ville et le pays renvoyés par
            le service de géocodage de ton système (Google ou Apple) sont utilisés pour filtrer les
            artistes et titrer les sélections. Les coordonnées ne sont ni envoyées à Mixify, ni
            enregistrées sur nos serveurs, ni conservées au-delà de la session en cours.
          </p>
        </Section>

        <Section title="Utilisation et partage">
          <p>
            Ces données servent à créer et sécuriser ton compte, fournir les fonctions musicales,
            synchroniser ta bibliothèque, gérer les profils publics d’artistes et traiter les
            paiements que tu demandes. Les informations de profil artiste et les morceaux publiés
            sont visibles publiquement.
          </p>
          <p>
            Pour faire fonctionner le service, certaines données sont traitées par nos prestataires
            d’hébergement et de base de données (Vercel et Forge), de stockage audio (Cloudflare R2)
            et d’envoi d’e-mails (Resend), notamment pour vérifier l’adresse de ton compte. Les
            paiements sont transmis à PawaPay lorsque tu choisis un pass. Les fonctions de recherche
            de musique ou de mix peuvent transmettre des requêtes ou métadonnées musicales aux
            fournisseurs concernés, notamment Jamendo ou le service IA configuré par Mixify. Ces
            prestataires traitent les données selon leurs propres conditions. Mixify n’intègre pas
            de publicité ciblée dans l’application mobile.
          </p>
        </Section>

        <Section title="Base légale">
          <List>
            <li>
              <b>Exécution du contrat :</b> compte, lecture, bibliothèque, profil artiste.
            </li>
            <li>
              <b>Consentement :</b> localisation, que tu peux retirer à tout moment dans les
              réglages de ton téléphone.
            </li>
            <li>
              <b>Obligation légale :</b> conservation des justificatifs de paiement.
            </li>
            <li>
              <b>Intérêt légitime :</b> sécurité du service et prévention des abus.
            </li>
          </List>
        </Section>

        <Section title="Conservation et sécurité">
          <p>
            Les données du compte sont conservées tant que le compte existe. Les mots de passe sont
            stockés sous forme hachée. Les échanges avec l’API utilisent HTTPS et le jeton est
            conservé dans le stockage local de l’appareil. Après suppression, les données sont
            supprimées des systèmes actifs de Mixify ; des copies techniques de sauvegarde peuvent
            subsister temporairement selon les cycles de conservation de nos prestataires. Les
            prestataires de paiement peuvent conserver leurs propres dossiers de transaction selon
            leurs obligations.
          </p>
        </Section>

        <Section title="Tes droits">
          <p>
            Tu peux demander l’accès à tes données, leur rectification, leur effacement, une copie
            portable de celles que tu nous as fournies, ou t’opposer à un traitement. Une demande
            s’envoie à{' '}
            <a className="text-accent-text underline" href={`mailto:${CONTACT}`}>
              {CONTACT}
            </a>{' '}
            depuis l’adresse du compte ; nous répondons dans un délai de 30 jours.
          </p>
          <p>
            Pour supprimer ton compte et les données associées, utilise l’option « Supprimer mon
            compte » dans les paramètres de l’application mobile, ou écris-nous à l’adresse
            ci-dessus depuis l’adresse du compte. Une demande par e-mail est confirmée par un lien
            de vérification.
          </p>
        </Section>

        <Section title="Enfants">
          <p>
            Mixify n’est pas conçu pour les enfants de moins de 13 ans. Lorsqu’une date de naissance
            est fournie à l’inscription, le service refuse les comptes indiquant un âge inférieur à
            13 ans. Si tu penses qu’un enfant nous a transmis des données, contacte-nous à l’adresse
            ci-dessus.
          </p>
        </Section>

        <Section title="Contact">
          <p>
            Pour toute question ou demande relative à la confidentialité :{' '}
            <a className="text-accent-text underline" href={`mailto:${CONTACT}`}>
              {CONTACT}
            </a>
            .
          </p>
        </Section>
      </div>
    </main>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="text-[22px] font-black text-text">{title}</h2>
      <div className="mt-3 space-y-3 leading-7 text-subtle">{children}</div>
    </section>
  );
}

function List({ children }: { children: ReactNode }) {
  return <ul className="list-disc space-y-2 pl-6">{children}</ul>;
}
