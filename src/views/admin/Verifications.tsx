import { useState } from 'react';
import { ArrowUpRight, BadgeCheck, Check } from 'lucide-react';

import { adminApi, type VerificationRequest } from '../../api/adminApi';
import { Cover } from '../../components/common/Cover';
import { Button, Chips, EmptyState } from '../../components/ui/ui';
import { t } from '../../i18n';
import { formatDate } from '../../utils/format';
import { toUrl } from '../../utils/artistStudio';
import { AdminPage, Loaded, useAction, useResource } from './shared';

type Status = VerificationRequest['status'];

const FILTERS: Array<{ value: Status; label: string }> = [
  { value: 'pending', label: 'En attente' },
  { value: 'approved', label: 'Approuvées' },
  { value: 'rejected', label: 'Rejetées' },
];

const linksOf = (request: VerificationRequest) =>
  (
    [
      ['Instagram', request.instagram_url],
      ['TikTok', request.tiktok_url],
      ['YouTube', request.youtube_url],
      ['Spotify', request.spotify_url],
      ['SoundCloud', request.soundcloud_url],
      ['Site web', request.website_url],
    ] as const
  ).flatMap(([label, value]) => {
    const url = toUrl(value ?? '');
    return url ? [{ label, url }] : [];
  });

export function Verifications({ onReviewed }: { onReviewed: () => void }) {
  const [status, setStatus] = useState<Status>('pending');
  const requests = useResource(() => adminApi.verificationRequests(status), [status]);
  const artists = useResource(() => adminApi.artists({ limit: 200 }), []);
  const { busy, run } = useAction();

  const review = (request: VerificationRequest, name: string, next: 'approved' | 'rejected') =>
    run(
      request.id,
      next === 'approved'
        ? {
            title: t('Certifier {name} ?', { name }),
            description: t("L'artiste recevra le badge certifié sur son profil et ses morceaux."),
            confirmLabel: t('Certifier'),
          }
        : {
            title: t('Rejeter la demande de {name} ?', { name }),
            description: t('La demande passera en « rejetée ».'),
            confirmLabel: t('Rejeter'),
            danger: true,
          },
      () => adminApi.reviewVerification(request.id, next),
      next === 'approved' ? t('Artiste certifié.') : t('Demande rejetée.'),
      () => {
        requests.refresh();
        onReviewed();
      },
    );

  return (
    <AdminPage
      title={t('Vérifications')}
      tools={<Chips label={t('Vérifications')} options={FILTERS} value={status} onChange={setStatus} />}
    >
      <Loaded state={requests}>
        {(items) =>
          items.length === 0 ? (
            <EmptyState icon={BadgeCheck} title={t('Aucune demande dans cette catégorie.')} />
          ) : (
            <ul className="grid gap-3.5 c-2xl:grid-cols-2">
              {items.map((request) => {
                const artist = artists.data?.items.find(({ id }) => id === request.artist_id);
                const name = artist?.name ?? t('Artiste {id}', { id: request.artist_id.slice(0, 8) });
                return (
                  <li key={request.id} className="flex flex-col rounded-panel bg-panel p-5">
                    <div className="flex items-center gap-3">
                      <Cover
                        imageUrl={artist?.image_url ?? undefined}
                        rounded="full"
                        fallback="profile"
                        className="h-[46px] w-[46px]"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-bold">{name}</p>
                        <p className="text-sm text-muted">
                          {t('Demandé le {date}', { date: formatDate(request.created_at) })}
                        </p>
                      </div>
                    </div>
                    {request.message && (
                      <p className="mt-3.5 whitespace-pre-line break-words text-subtle">« {request.message} »</p>
                    )}
                    <div className="mt-4 flex flex-wrap gap-2">
                      {linksOf(request).map(({ label, url }) => (
                        <a
                          key={label}
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-elevated px-4 text-sm font-bold transition hover:bg-line"
                        >
                          {t(label)} <ArrowUpRight size={15} />
                        </a>
                      ))}
                    </div>
                    {request.admin_note && (
                      <p className="mt-3 text-sm text-muted">
                        {t('Note admin : {note}', { note: request.admin_note })}
                      </p>
                    )}
                    {request.status === 'pending' && (
                      <div className="mt-auto flex gap-2.5 pt-5">
                        <Button
                          icon={Check}
                          disabled={busy === request.id}
                          onClick={() => void review(request, name, 'approved')}
                        >
                          {t('Certifier')}
                        </Button>
                        <Button
                          kind="danger"
                          disabled={busy === request.id}
                          onClick={() => void review(request, name, 'rejected')}
                        >
                          {t('Rejeter')}
                        </Button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )
        }
      </Loaded>
    </AdminPage>
  );
}
