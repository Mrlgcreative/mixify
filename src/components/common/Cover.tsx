import { UserRound } from 'lucide-react';

import { LogoMark } from '../Logo/Logo';

interface CoverProps {
  /** Nom du contenu, pour les lecteurs d'écran ; vide si le texte est à côté. */
  title?: string;
  className?: string;
  rounded?: 'card' | 'panel' | 'full';
  /** URL d'image à afficher (pochette/avatar). */
  imageUrl?: string;
  /** Visuel de repli : marque Mixify ou icône de profil. */
  fallback?: 'logo' | 'profile';
}

const RADIUS = { card: 'rounded-card', panel: 'rounded-panel', full: 'rounded-full' };

/** Pochette : l'image, sinon le « m » en or sur fond noir, ou un profil sur fond or. */
export function Cover({
  title = '',
  className = '',
  rounded = 'card',
  imageUrl,
  fallback = 'logo',
}: CoverProps) {
  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={title}
        loading="lazy"
        decoding="async"
        draggable={false}
        className={`shrink-0 bg-elevated object-cover ${RADIUS[rounded]} ${className}`}
      />
    );
  }
  return (
    <div
      role={title ? 'img' : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
      className={`flex shrink-0 items-center justify-center overflow-hidden ${
        fallback === 'profile' ? 'bg-primary text-primary-contrast' : 'bg-[#242427] text-[#F3C24B]'
      } ${RADIUS[rounded]} ${className}`}
    >
      {fallback === 'profile' ? (
        <UserRound className="h-[46%] w-[46%]" strokeWidth={1.8} />
      ) : (
        <LogoMark className="h-1/2 w-1/2" />
      )}
    </div>
  );
}
