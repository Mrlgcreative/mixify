import { useEffect, useRef } from 'react';
import { RotateCw, SearchX, TriangleAlert, WifiOff } from 'lucide-react';

import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { t } from '../../i18n';
import { Button } from '../ui/ui';

interface ErrorStateProps {
  /** Ce qui n'a pas pu être chargé (« Bibliothèque indisponible », …). */
  title?: string;
  /** Message renvoyé par l'API. */
  error?: string | null;
  /** Le contenu demandé n'existe pas (404 ou élément absent). */
  notFound?: boolean;
  /** Relance le chargement ; réessaie aussi au retour du réseau. */
  onRetry?: () => void;
}

/** Page d'erreur commune : hors ligne, contenu introuvable ou service indisponible. */
export function ErrorState({ title, error, notFound, onRetry }: ErrorStateProps) {
  const online = useOnlineStatus();
  const wasOnline = useRef(online);

  // Retour du réseau : recharge tout seul la page en erreur.
  useEffect(() => {
    if (online && !wasOnline.current) onRetry?.();
    wasOnline.current = online;
  }, [online, onRetry]);

  const offline = !online;
  const Icon = offline ? WifiOff : notFound ? SearchX : TriangleAlert;
  const heading = offline
    ? t('Tu es hors ligne')
    : notFound
      ? t('Page introuvable')
      : (title ?? t('Impossible de charger la page'));
  const detail = offline
    ? t('Vérifie ta connexion : la page se rechargera dès que le réseau sera de retour.')
    : notFound
      ? t("Ce contenu n'existe plus ou n'est pas accessible.")
      : (error ?? t('Une erreur inattendue est survenue.'));

  return (
    <section role="alert" className="mx-auto flex max-w-sm flex-col items-center px-6 py-14 text-center">
      <Icon size={34} className="text-muted" aria-hidden />
      <h2 className="mt-4 text-xl font-black text-text">{heading}</h2>
      <p className="mt-2 text-[15px] leading-relaxed text-muted">{detail}</p>
      {onRetry && !notFound && (
        <Button kind="light" icon={RotateCw} onClick={onRetry} className="mt-6">
          {t('Réessayer')}
        </Button>
      )}
    </section>
  );
}
