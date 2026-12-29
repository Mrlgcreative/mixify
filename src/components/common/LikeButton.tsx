import { Heart } from 'lucide-react';

import { t } from '../../i18n';
import { useLibraryStore } from '../../store/libraryStore';
import type { Track } from '../../types/music';
import { trackLabel } from '../../utils/trackLabel';

export function LikeButton({
  track,
  size = 18,
  className = '',
}: {
  track: Track;
  size?: number;
  className?: string;
}) {
  const liked = useLibraryStore((s) => Boolean(s.favorites[track.id]));
  const toggle = useLibraryStore((s) => s.toggleFavorite);
  const { title } = trackLabel(track);
  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        void toggle(track.id);
      }}
      aria-pressed={liked}
      title={liked ? t('Retirer des favoris') : t('Ajouter aux favoris')}
      aria-label={
        liked
          ? t('Retirer {title} des favoris', { title })
          : t('Ajouter {title} aux favoris', { title })
      }
      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition active:scale-90 ${
        liked ? 'text-accent-text' : 'opacity-70 hover:opacity-100'
      } ${className}`}
    >
      <Heart size={size} fill={liked ? 'currentColor' : 'none'} />
    </button>
  );
}
