import { useEffect, useState } from 'react';
import { BadgeCheck } from 'lucide-react';

import { api } from '../../api/musicApi';
import { intlLocale, t } from '../../i18n';
import { useRouter } from '../../store/routerStore';
import type { ArtistProfile, Track } from '../../types/music';
import { hasArtistPage } from '../../utils/track';
import { Cover } from '../common/Cover';
import { FollowButton } from '../Follow/FollowButton';

/** « À propos de l'artiste » : photo, abonnés, courte bio. */
export function ArtistCard({ track, className = '' }: { track: Track; className?: string }) {
  const [profile, setProfile] = useState<ArtistProfile | null>(null);
  const go = useRouter((s) => s.go);
  const id = track.artist.id;
  const known = hasArtistPage(track);

  useEffect(() => {
    setProfile(null);
    if (!known) return;
    let current = true;
    api
      .getArtist(id)
      .then((next) => current && setProfile(next))
      .catch(() => undefined); // Sans fiche, le nom du titre suffit.
    return () => {
      current = false;
    };
  }, [id, known]);

  if (!known) return null;
  const photo = profile?.bannerUrl ?? profile?.imageUrl ?? track.artist.imageUrl;
  const followers = profile?.followers ?? track.artist.followers;

  return (
    <section className={`overflow-hidden rounded-panel bg-black/25 ${className}`}>
      {photo && <Cover imageUrl={photo} className="aspect-[16/10] w-full !rounded-none" />}
      <div className="p-4">
        <h3 className="text-sm font-bold tracking-normal">{t("À propos de l'artiste")}</h3>
        <button
          type="button"
          onClick={() => go('artist-page', { id })}
          className="mt-2 flex max-w-full items-center gap-1.5 text-left text-lg font-black hover:underline"
        >
          <span className="truncate">{profile?.name ?? track.artist.name}</span>
          {(profile?.verified ?? track.artist.verified) && (
            <BadgeCheck size={17} className="shrink-0 text-accent-text" aria-label={t('Artiste certifié')} />
          )}
        </button>
        <div className="mt-1.5 flex items-center justify-between gap-3">
          <p className="text-sm text-subtle">
            {followers !== undefined
              ? t('{n} abonnés', { n: followers.toLocaleString(intlLocale()) })
              : ''}
          </p>
          <FollowButton artist={track.artist} />
        </div>
        {profile?.bio && (
          <p className="mt-3 line-clamp-4 whitespace-pre-line text-sm leading-relaxed text-subtle">
            {profile.bio}
          </p>
        )}
      </div>
    </section>
  );
}
