import { useEffect, useRef, useState, type FormEvent } from 'react';
import { BadgeCheck, Image, MicVocal } from 'lucide-react';

import { api, askBadgeRequest, badgeRequestsRequest, type BadgeRequest } from '../../api/musicApi';
import { Cover } from '../../components/common/Cover';
import { useToast } from '../../components/common/Toast';
import { Button, TextArea, TextField } from '../../components/ui/ui';
import { t } from '../../i18n';
import { useAuthStore } from '../../store/authStore';
import type { ArtistInput, ArtistProfile } from '../../types/music';
import { instagramOf, joinLinks, otherLinks, toInstagram, toUrl } from '../../utils/artistStudio';
import { countTracks, formatNumber } from '../../utils/format';

const failure = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;

/** Premier passage : le nom de scène suffit, le reste vient ensuite. */
export function CreateArtist({ onCreated }: { onCreated: () => void }) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      await api.createArtist({ name: name.trim(), bio: bio.trim() });
      toast.success(t('Profil artiste créé.'));
      onCreated();
    } catch (error) {
      toast.error(failure(error, t('Enregistrement impossible')));
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} className="mx-auto max-w-[520px] px-4 py-14">
      <MicVocal size={40} className="text-accent-text" />
      <h1 className="mt-4 text-[38px] font-black leading-tight">{t('Crée ton profil artiste')}</h1>
      <p className="mt-2 leading-relaxed text-subtle">
        {t('Choisis le nom sous lequel tu publieras. Tu pourras compléter le reste plus tard.')}
      </p>
      <TextField
        label={t('Nom de scène')}
        value={name}
        onChange={(event) => setName(event.target.value)}
        required
        maxLength={80}
        wrapClassName="mt-7"
      />
      <TextArea
        label={t('Présentation')}
        value={bio}
        onChange={(event) => setBio(event.target.value)}
        rows={3}
        maxLength={1000}
        placeholder={t('Quelques mots sur toi et ta musique')}
        wrapClassName="mt-4"
      />
      <Button type="submit" size="lg" busy={busy} disabled={!name.trim()} className="mt-7">
        {t('Créer mon profil')}
      </Button>
    </form>
  );
}

/** Demande du badge certifié, avec un lien qui prouve l'identité. */
function BadgePanel({ artist }: { artist: ArtistProfile }) {
  const role = useAuthStore((s) => s.user?.role);
  const toast = useToast();
  const [requests, setRequests] = useState<BadgeRequest[]>([]);
  const [link, setLink] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Le serveur réserve cette demande aux comptes artiste.
  const allowed = role === 'artiste' && !artist.verified;

  useEffect(() => {
    if (!allowed) return;
    let alive = true;
    badgeRequestsRequest()
      .then((result) => alive && setRequests(result.requests))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [allowed]);

  if (artist.verified) {
    return (
      <aside className="rounded-[16px] bg-elevated p-6">
        <BadgeCheck size={40} className="text-accent-text" />
        <h2 className="mt-3.5 text-[22px] font-black">{t('Ton compte est certifié')}</h2>
        <p className="mt-2 leading-relaxed text-subtle">{t('Le badge s’affiche à côté de ton nom, partout sur Mixify.')}</p>
      </aside>
    );
  }
  if (!allowed) return null;

  const pending = requests.some((request) => request.status === 'pending');
  const refused = !pending && requests[0]?.status === 'rejected' ? requests[0] : undefined;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const url = toUrl(link);
    if (!url) {
      setError(t('Ce lien ne semble pas complet.'));
      return;
    }
    setError(null);
    setBusy(true);
    const field = (
      [
        ['instagram_url', /instagram\.com/i],
        ['tiktok_url', /tiktok\.com/i],
        ['youtube_url', /youtu\.?be/i],
        ['spotify_url', /spotify\.com/i],
        ['soundcloud_url', /soundcloud\.com/i],
      ] as const
    ).find(([, host]) => host.test(url))?.[0];
    try {
      const { request } = await askBadgeRequest({ [field ?? 'website_url']: url, message: note.trim() });
      setRequests([request, ...requests]);
      toast.success(t('Demande envoyée'));
    } catch (cause) {
      setError(failure(cause, t('Envoi impossible.')));
    } finally {
      setBusy(false);
    }
  };

  return (
    <aside className="rounded-[16px] bg-elevated p-6">
      <BadgeCheck size={40} className="text-accent-text" />
      <h2 className="mt-3.5 text-[22px] font-black">
        {pending ? t('Ta demande est partie') : t('Demander le badge certifié')}
      </h2>
      <p className="mt-2 leading-relaxed text-subtle">
        {pending
          ? t('On la regarde et on te répond par notification.')
          : t('Ajoute un lien vers tes réseaux pour prouver que c’est bien toi. On te répond par notification.')}
      </p>
      {refused && (
        <p className="mt-3 text-sm text-danger">
          {t('Ta dernière demande a été refusée.')} {refused.admin_note}
        </p>
      )}
      {!pending && (
        <form onSubmit={submit} className="mt-[18px] space-y-4">
          <TextField
            label={t('Ton lien')}
            value={link}
            onChange={(event) => setLink(event.target.value)}
            placeholder="instagram.com/…"
            error={error}
          />
          <TextField
            label={t('Message (facultatif)')}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={500}
          />
          <Button type="submit" kind="light" busy={busy} disabled={!link.trim()}>
            {t('Envoyer ma demande')}
          </Button>
        </form>
      )}
    </aside>
  );
}

/** Page publique de l'artiste : bannière, photo, présentation et liens. */
export function StudioProfile({
  artist,
  trackCount,
  onSaved,
}: {
  artist: ArtistProfile;
  trackCount: number;
  onSaved: () => void;
}) {
  const toast = useToast();
  const [form, setForm] = useState({
    name: artist.name,
    bio: artist.bio ?? '',
    genres: artist.genres?.join(', ') ?? '',
    country: artist.country ?? '',
    website: artist.websiteUrl ?? '',
    instagram: instagramOf(artist.socialLinks),
    others: otherLinks(artist.socialLinks),
  });
  const [images, setImages] = useState({ imageUrl: artist.imageUrl ?? '', bannerUrl: artist.bannerUrl ?? '' });
  const [sending, setSending] = useState<keyof typeof images | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof typeof form, string>>>({});
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const target = useRef<keyof typeof images>('imageUrl');

  const bind = (field: keyof typeof form) => ({
    value: form[field],
    error: errors[field],
    onChange: (event: { target: { value: string } }) =>
      setForm((current) => ({ ...current, [field]: event.target.value })),
  });

  const pick = (which: keyof typeof images) => {
    target.current = which;
    input.current?.click();
  };

  const upload = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) {
      toast.error(t('Choisis une image de 5 Mo maximum.'));
      return;
    }
    const which = target.current;
    setSending(which);
    try {
      const url = await api.uploadImage(file, which === 'imageUrl' ? 'avatars' : 'banners');
      setImages((current) => ({ ...current, [which]: url }));
      toast.success(t('Image prête : enregistre pour la publier.'));
    } catch (error) {
      toast.error(failure(error, t('Envoi impossible.')));
    } finally {
      setSending(null);
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const website = toUrl(form.website);
    const instagram = toInstagram(form.instagram);
    const others = form.others.split('\n').map(toUrl);
    const incomplete = t('Ce lien ne semble pas complet.');
    const found = {
      ...(website === null && { website: incomplete }),
      ...(instagram === null && { instagram: incomplete }),
      ...(others.includes(null) && { others: incomplete }),
    };
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    const payload: ArtistInput = {
      name: form.name.trim(),
      bio: form.bio.trim(),
      genres: form.genres.trim(),
      country: form.country.trim(),
      websiteUrl: website ?? '',
      socialLinks: joinLinks(instagram ?? '', ...others.map((link) => link ?? '')),
      ...images,
    };
    setBusy(true);
    try {
      await api.updateArtist(artist.id, payload);
      toast.success(t('Profil artiste mis à jour.'));
      onSaved();
    } catch (error) {
      toast.error(failure(error, t('Enregistrement impossible')));
    } finally {
      setBusy(false);
    }
  };

  const banner = images.bannerUrl || images.imageUrl;
  return (
    <>
      <header className="on-dark relative flex h-[290px] items-end overflow-hidden bg-[#1c1c1f]">
        {banner && (
          <img src={banner} alt="" className="absolute inset-0 h-full w-full object-cover object-[50%_30%]" />
        )}
        <div className="photo-scrim absolute inset-0" />
        <Button
          kind="soft"
          icon={Image}
          busy={sending === 'bannerUrl'}
          disabled={sending !== null}
          onClick={() => pick('bannerUrl')}
          className="!absolute right-4 top-5 md:right-7"
        >
          {t('Changer la bannière')}
        </Button>
        <div className="relative flex min-w-0 items-center gap-4 px-4 pb-5 md:gap-[22px] md:px-7">
          <button
            type="button"
            onClick={() => pick('imageUrl')}
            disabled={sending !== null}
            aria-label={t('Changer la photo')}
            className="group relative shrink-0 rounded-full"
          >
            <Cover
              imageUrl={images.imageUrl || undefined}
              rounded="full"
              fallback="profile"
              className="h-[92px] w-[92px] md:h-32 md:w-32"
            />
            <span
              className={`absolute inset-0 flex items-center justify-center rounded-full bg-black/55 ${sending === 'imageUrl' ? 'animate-pulse' : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'}`}
            >
              <Image size={24} />
            </span>
          </button>
          <div className="min-w-0">
            <h1 className="truncate pb-1 text-[34px] font-black leading-tight md:text-[50px]">{form.name}</h1>
            <p className="font-medium">
              {artist.followers > 1
                ? t('{n} abonnés', { n: formatNumber(artist.followers) })
                : t('{n} abonné', { n: artist.followers })}
              {' · '}
              {countTracks(trackCount)}
            </p>
          </div>
        </div>
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(event) => {
            void upload(event.target.files?.[0]);
            event.target.value = '';
          }}
        />
      </header>
      <div className="grid items-start gap-x-12 gap-y-9 px-4 pt-7 md:px-7 c-2xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <form onSubmit={submit} className="space-y-4">
          <TextField label={t('Nom de scène')} required maxLength={80} {...bind('name')} />
          <TextArea
            label={t('Présentation')}
            rows={4}
            maxLength={1000}
            placeholder={t('Quelques mots sur toi et ta musique')}
            {...bind('bio')}
          />
          <div className="grid gap-3.5 c-md:grid-cols-2">
            <TextField label={t('Genres')} placeholder="Rumba, folk" {...bind('genres')} />
            <TextField label={t('Pays')} placeholder="RD Congo" maxLength={60} {...bind('country')} />
            <TextField label={t('Site web')} placeholder="monsite.com" {...bind('website')} />
            <TextField label="Instagram" placeholder="@tonnom" {...bind('instagram')} />
          </div>
          <TextArea label={t('Autres liens')} rows={2} hint={t('Un lien par ligne.')} {...bind('others')} />
          <Button type="submit" busy={busy} disabled={!form.name.trim() || sending !== null}>
            {t('Enregistrer')}
          </Button>
        </form>
        <BadgePanel artist={artist} />
      </div>
    </>
  );
}
