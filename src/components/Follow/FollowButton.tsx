import { t } from '../../i18n';
import { useFollows } from '../../store/followsStore';
import type { Artist } from '../../types/music';
import { Button } from '../ui/ui';

/** Bouton d'abonnement à un artiste (état partagé avec le profil). */
export function FollowButton({ artist, size = 'sm' }: { artist: Artist; size?: 'sm' | 'md' }) {
  const following = useFollows((s) => s.following.some((item) => item.id === artist.id));
  const busy = useFollows((s) => s.busyId === artist.id);
  const toggle = useFollows((s) => s.toggle);
  return (
    <Button
      kind="outline"
      size={size}
      busy={busy}
      aria-pressed={following}
      onClick={() => void toggle(artist)}
    >
      {following ? t('Suivi') : t("S'abonner")}
    </Button>
  );
}
