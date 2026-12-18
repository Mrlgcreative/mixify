import { Plus } from 'lucide-react';
import { useState } from 'react';

import { useStories } from '../../hooks/useMusicApi';
import { useAuthStore } from '../../store/authStore';
import { Cover } from '../common/Cover';
import { StoriesViewer } from './StoriesViewer';
import { StoryComposer } from './StoryComposer';

/** Barre de stories en haut de l'accueil : un rond par artiste. */
export function StoriesBar() {
  const { data, retry } = useStories();
  const user = useAuthStore((s) => s.user);
  const stories = data ?? [];
  const [viewer, setViewer] = useState<{ start: number } | null>(null);
  const [composing, setComposing] = useState(false);
  const canPublish = user?.role === 'artiste' || user?.role === 'admin';

  // Regroupe par artiste en gardant l'ordre : les stories récentes d'abord.
  const groups = new Map<string, { name: string; image?: string; first: number }>();
  stories.forEach((story, i) => {
    if (!groups.has(story.artistId)) {
      groups.set(story.artistId, { name: story.artistName, image: story.artistImage, first: i });
    }
  });
  const groupList = [...groups.entries()];

  if (groupList.length === 0 && !canPublish) return null;

  return (
    <section className="mt-4 flex gap-3 overflow-x-auto pb-1" aria-label="Stories">
      {canPublish && (
        <button
          type="button"
          onClick={() => setComposing(true)}
          className="flex w-16 flex-none flex-col items-center gap-1"
          aria-label="Publier une story"
        >
          <span className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-dashed border-primary/70 p-0.5 text-primary">
            <Plus size={22} />
          </span>
          <span className="w-full truncate text-center text-[11px] text-muted">Ta story</span>
        </button>
      )}
      {groupList.map(([artistId, group]) => (
        <button
          key={artistId}
          type="button"
          onClick={() => setViewer({ start: group.first })}
          className="flex w-16 flex-none flex-col items-center gap-1"
          aria-label={`Stories de ${group.name}`}
        >
          <span className="h-16 w-16 rounded-full border-2 border-primary p-0.5">
            <Cover
              seed={artistId}
              title={group.name}
              imageUrl={group.image}
              rounded="full"
              fallback="profile"
              className="h-full w-full text-lg"
            />
          </span>
          <span className="w-full truncate text-center text-[11px] text-muted">{group.name}</span>
        </button>
      ))}
      {viewer && (
        <StoriesViewer stories={stories} start={viewer.start} onClose={() => setViewer(null)} />
      )}
      {composing && (
        <StoryComposer
          onClose={() => setComposing(false)}
          onPublished={() => {
            setComposing(false);
            retry();
          }}
        />
      )}
    </section>
  );
}
