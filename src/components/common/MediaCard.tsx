import { BadgeCheck } from 'lucide-react';

import { t } from '../../i18n';
import { PlayButton } from '../ui/ui';
import { Cover } from './Cover';

interface MediaCardProps {
  title: string;
  subtitle?: string;
  imageUrl?: string;
  shape?: 'square' | 'circle';
  /** Ouvre le contenu ; sans lui, la carte entière lance la lecture. */
  onSelect?: () => void;
  onPlay?: () => void;
  playing?: boolean;
  /** Titre en cours. */
  current?: boolean;
  verified?: boolean;
  fallback?: 'logo' | 'profile';
  /** Largeur : fixe dans une rangée, pleine dans une grille (`w-full`). */
  className?: string;
}

/** Carte d'un contenu : pochette, titre, détail. */
export function MediaCard({
  title,
  subtitle,
  imageUrl,
  shape = 'square',
  onSelect,
  onPlay,
  playing = false,
  current = false,
  verified = false,
  fallback,
  className = 'w-[136px] md:w-[148px]',
}: MediaCardProps) {
  const circle = shape === 'circle';
  const main = onSelect ?? onPlay;
  return (
    <div className={`group relative shrink-0 ${circle ? 'text-center' : ''} ${className}`}>
      <div className="relative">
        <Cover
          imageUrl={imageUrl}
          rounded={circle ? 'full' : 'card'}
          fallback={fallback ?? (circle ? 'profile' : 'logo')}
          className="aspect-square w-full transition group-hover:brightness-110"
        />
        {onPlay && !onSelect && (
          <span
            aria-hidden="true"
            className={`absolute bottom-2 right-2 transition ${playing ? '' : 'opacity-0 group-focus-within:opacity-100 group-hover:opacity-100'}`}
          >
            <PlayButton playing={playing} size={42} tabIndex={-1} />
          </span>
        )}
      </div>
      <p
        className={`mt-2.5 flex items-center gap-1 text-[15px] font-bold ${circle ? 'justify-center' : ''} ${current ? 'text-accent-text' : 'text-text'}`}
      >
        <span className="truncate">{title}</span>
        {verified && (
          <BadgeCheck size={15} className="shrink-0 text-accent-text" aria-label={t('Artiste certifié')} />
        )}
      </p>
      {subtitle && <p className="truncate text-sm text-muted">{subtitle}</p>}
      {main && (
        <button
          type="button"
          onClick={main}
          aria-label={
            onSelect ? title : playing ? t('Pause {title}', { title }) : t('Lire {title}', { title })
          }
          className="absolute inset-0 rounded-card"
        />
      )}
      {onPlay && onSelect && (
        <span className="pointer-events-none absolute inset-x-0 top-0 aspect-square">
          <PlayButton
            playing={playing}
            size={42}
            label={playing ? t('Pause {title}', { title }) : t('Lire {title}', { title })}
            onClick={onPlay}
            className={`pointer-events-auto absolute bottom-2 right-2 ${playing ? '' : 'opacity-0 focus-visible:opacity-100 group-hover:opacity-100'}`}
          />
        </span>
      )}
    </div>
  );
}
