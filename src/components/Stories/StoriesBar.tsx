import { useState } from 'react';
import { Plus } from 'lucide-react';

import { useStories } from '../../hooks/useMusicApi';
import { t } from '../../i18n';
import { useAuthStore } from '../../store/authStore';
import { useRouter } from '../../store/routerStore';
import { canPublish as isPublisher } from '../../utils/roles';
import { Carousel } from '../common/Carousel';
import { Cover } from '../common/Cover';
import { StoriesViewer } from './StoriesViewer';

const CARD = 'relative h-[152px] w-[116px] shrink-0 overflow-hidden rounded-panel text-left';

/** Stories de l'accueil : une carte par artiste, la plus récente en image. */
export function StoriesBar() {
  const { data } = useStories();
  const user = useAuthStore((s) => s.user);
  const go = useRouter((s) => s.go);
  const [start, setStart] = useState<number | null>(null);
  const stories = data ?? [];
  const canPublish = isPublisher(user);
  const groups = stories
    .map((story, index) => ({ story, index }))
    .filter(({ story, index }) => stories.findIndex((item) => item.artistId === story.artistId) === index);

  if (groups.length === 0 && !canPublish) return null;

  return (
    <>
      <Carousel title={t('Stories')}>
        {canPublish && (
          <button
            type="button"
            onClick={() => go('story-new')}
            className={`${CARD} flex flex-col justify-end bg-elevated p-3 transition hover:bg-line`}
          >
            <span className="absolute left-1/2 top-9 flex h-11 w-11 -translate-x-1/2 items-center justify-center rounded-full bg-primary text-primary-contrast">
              <Plus size={24} />
            </span>
            <span className="text-center text-sm font-bold">{t('Ta story')}</span>
          </button>
        )}
        {groups.map(({ story, index }) => (
          <button
            key={story.artistId}
            type="button"
            onClick={() => setStart(index)}
            aria-label={t('Story de {name}', { name: story.artistName })}
            className={`${CARD} group on-dark bg-elevated`}
          >
            <img
              src={story.imageUrl}
              alt=""
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-105"
            />
            <span className="absolute inset-0 bg-gradient-to-t from-[#0a0a0be0] via-transparent to-transparent" />
            <Cover
              imageUrl={story.artistImage}
              rounded="full"
              fallback="profile"
              className="absolute left-2.5 top-2.5 h-[34px] w-[34px] ring-2 ring-primary"
            />
            <span className="absolute inset-x-2.5 bottom-2.5 line-clamp-2 text-sm font-bold leading-tight">
              {story.artistName}
            </span>
          </button>
        ))}
      </Carousel>
      {start !== null && <StoriesViewer stories={stories} start={start} onClose={() => setStart(null)} />}
    </>
  );
}
