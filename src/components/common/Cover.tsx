import { UserRound } from 'lucide-react';

import { LogoMark } from '../Logo/Logo';

interface CoverProps {
  /** Conservé pour les appelants historiques : la marque ne varie plus. */
  seed: string;
  /** Nom du contenu (accessibilité). */
  title?: string;
  className?: string;
  rounded?: 'card' | 'panel' | 'full';
  /** URL d'image à afficher (pochette/avatar). */
  imageUrl?: string;
  /** Visuel de repli : marque Mixify ou icône de profil. */
  fallback?: 'logo' | 'profile';
}

/**
 * Pochette : image si fournie, sinon la marque Mixify (ou une icône de profil)
 * sur un champ or.
 */
export function Cover({
  title,
  className = '',
  rounded = 'card',
  imageUrl,
  fallback = 'logo',
}: CoverProps) {
  const radius =
    rounded === 'full' ? 'rounded-full' : rounded === 'panel' ? 'rounded-panel' : 'rounded-card';

  return (
    <div
      aria-label={title}
      className={`relative flex items-center justify-center overflow-hidden ${radius} ${
        imageUrl ? '' : 'bg-primary text-primary-contrast'
      } ${className}`}
      style={
        imageUrl
          ? {
              backgroundImage: `url(${imageUrl})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }
          : undefined
      }
    >
      {!imageUrl &&
        (fallback === 'profile' ? (
          <UserRound className="h-[42%] w-[42%]" strokeWidth={1.5} />
        ) : (
          <LogoMark className="h-[42%] w-[42%]" />
        ))}
    </div>
  );
}
