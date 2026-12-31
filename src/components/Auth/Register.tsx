import { useState, type FormEvent } from 'react';
import { Headphones, MicVocal } from 'lucide-react';

import { t } from '../../i18n';
import { useAuthStore } from '../../store/authStore';
import { GENRES } from '../../views/studio/genres';
import { Button, Chip, TextArea, TextField } from '../ui/ui';
import { AuthError, AuthLayout, AuthTitle, WIDE_BUTTON } from './AuthLayout';
import { EMAIL_PATTERN, MIN_AGE, ageAt, maxBirthDate, referralCodeFromUrl } from './authValidation';
import { Divider, GoogleButton } from './GoogleButton';

type Field = 'name' | 'email' | 'password' | 'confirm' | 'birthDate' | 'country' | 'bio';
type Errors = Partial<Record<Field, string>>;

const EMPTY: Record<Field, string> = {
  name: '',
  email: '',
  password: '',
  confirm: '',
  birthDate: '',
  country: '',
  bio: '',
};

const KINDS = [
  { artist: false, label: 'J’écoute', icon: Headphones },
  { artist: true, label: 'Je suis artiste', icon: MicVocal },
];

/** Inscription en deux temps : le compte, puis la personne (ou l'univers de l'artiste). */
export function Register({ onLogin, onClose }: { onLogin: () => void; onClose: () => void }) {
  const [step, setStep] = useState(0);
  const [artist, setArtist] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [genres, setGenres] = useState<string[]>([]);
  const [errors, setErrors] = useState<Errors>({});
  const busy = useAuthStore((s) => s.busy);
  const error = useAuthStore((s) => s.error);
  const clearError = useAuthStore((s) => s.clearError);

  const bind = (field: Field) => ({
    value: form[field],
    error: errors[field],
    onChange: (event: { target: { value: string } }) =>
      setForm((current) => ({ ...current, [field]: event.target.value })),
  });

  const goTo = (next: number) => {
    clearError();
    setErrors({});
    setStep(next);
  };

  const checkAccount = (): Errors => ({
    ...(!artist && !form.name.trim() && { name: t('Indique un pseudo.') }),
    ...(!EMAIL_PATTERN.test(form.email.trim()) && { email: t("Format d'email invalide.") }),
    ...(form.password.length < 6 && { password: t('6 caractères minimum') }),
    ...(form.password !== form.confirm && {
      confirm: t('Les deux mots de passe ne correspondent pas.'),
    }),
  });

  const checkPerson = (): Errors => {
    const age = form.birthDate ? ageAt(form.birthDate) : null;
    return {
      ...(artist && !form.name.trim() && { name: t("Indique ton nom d'artiste.") }),
      ...((age === null || age > 120) && { birthDate: t('Indique une date de naissance valide.') }),
      ...(age !== null &&
        age < MIN_AGE && {
          birthDate: t('Tu dois avoir au moins {n} ans pour créer un compte.', { n: MIN_AGE }),
        }),
    };
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    clearError();
    const found = step === 0 ? checkAccount() : checkPerson();
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    if (step === 0) {
      setStep(1);
      return;
    }
    useAuthStore
      .getState()
      .register({
        email: form.email.trim(),
        password: form.password,
        name: form.name.trim(),
        role: artist ? 'artiste' : 'utilisateur',
        birthDate: form.birthDate,
        referralCode: referralCodeFromUrl(),
        ...(artist && {
          artist: {
            genres: genres.join(', ') || undefined,
            bio: form.bio.trim() || undefined,
            country: form.country.trim() || undefined,
          },
        }),
      })
      .catch(() => undefined);
  };

  const birthDate = (
    <TextField
      label={t('Date de naissance')}
      type="date"
      min="1900-01-01"
      max={maxBirthDate()}
      hint={artist ? undefined : t('Elle reste privée.')}
      {...bind('birthDate')}
    />
  );

  return (
    <AuthLayout
      art={artist && step === 1 ? 'guitare' : 'arcs'}
      onBack={() => (step > 0 ? goTo(0) : onClose())}
    >
      <div
        role="img"
        aria-label={t('Étape {n} sur {total}', { n: step + 1, total: 2 })}
        className="mb-7 flex gap-2"
      >
        {[0, 1].map((index) => (
          <span key={index} className={`h-[5px] flex-1 rounded-full ${index <= step ? 'bg-primary' : 'bg-line'}`} />
        ))}
      </div>

      <form onSubmit={submit} noValidate>
        {step === 0 ? (
          <>
            <AuthTitle>{t('Crée ton compte')}</AuthTitle>
            <div role="group" aria-label={t('Type de compte')} className="mt-6 grid grid-cols-2 gap-3">
              {KINDS.map(({ artist: value, label, icon: Icon }) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={artist === value}
                  onClick={() => setArtist(value)}
                  className={`flex h-[88px] flex-col justify-between rounded-panel px-4 py-3.5 text-left font-bold transition ${
                    artist === value ? 'bg-primary text-primary-contrast' : 'bg-elevated hover:bg-line'
                  }`}
                >
                  <Icon size={23} />
                  {t(label)}
                </button>
              ))}
            </div>
            {!artist && (
              <>
                <div className="mt-3" />
                <GoogleButton />
                <Divider>{t('ou avec ton e-mail')}</Divider>
              </>
            )}
            <div className={`space-y-3.5 ${artist ? 'mt-6' : ''}`}>
              {!artist && (
                <TextField
                  label={t('Pseudo')}
                  placeholder={t('Ton pseudo')}
                  autoComplete="nickname"
                  maxLength={80}
                  {...bind('name')}
                />
              )}
              <TextField
                label={t('E-mail')}
                type="email"
                placeholder={t('toi@exemple.com')}
                autoComplete="email"
                {...bind('email')}
              />
              <div className="grid gap-3.5 sm:grid-cols-2">
                <TextField
                  label={t('Mot de passe')}
                  type="password"
                  placeholder={t('6 caractères minimum')}
                  autoComplete="new-password"
                  {...bind('password')}
                />
                <TextField
                  label={t('Encore une fois')}
                  type="password"
                  placeholder={t('Le même')}
                  autoComplete="new-password"
                  {...bind('confirm')}
                />
              </div>
            </div>
          </>
        ) : artist ? (
          <>
            <AuthTitle>{t('Ton univers')}</AuthTitle>
            <p className="mb-6 mt-3 text-subtle">{t('C’est ce que le public verra sur ta page.')}</p>
            <div className="space-y-3.5">
              <TextField label={t('Nom de scène')} maxLength={80} {...bind('name')} />
              <div className="grid gap-3.5 sm:grid-cols-2">
                {birthDate}
                <TextField
                  label={t('Pays')}
                  placeholder="RD Congo"
                  autoComplete="country-name"
                  maxLength={60}
                  {...bind('country')}
                />
              </div>
              <p className="text-[13px] text-muted">{t('Ta date de naissance reste privée.')}</p>
              <div role="group" aria-label={t('Genres')}>
                <p className="mb-2 text-sm font-bold">{t('Genres')}</p>
                <div className="flex flex-wrap gap-2">
                  {GENRES.map((genre) => {
                    const active = genres.includes(genre);
                    return (
                      <Chip
                        key={genre}
                        gold
                        active={active}
                        onClick={() =>
                          setGenres(active ? genres.filter((item) => item !== genre) : [...genres, genre])
                        }
                      >
                        {genre}
                      </Chip>
                    );
                  })}
                </div>
              </div>
              <TextArea
                label={t('Bio')}
                rows={2}
                maxLength={1000}
                placeholder={t('Quelques mots sur toi et ta musique')}
                {...bind('bio')}
              />
            </div>
          </>
        ) : (
          <>
            <AuthTitle>{t('Ta date de naissance')}</AuthTitle>
            <p className="mb-6 mt-3 text-subtle">
              {t('Il faut avoir au moins {n} ans pour utiliser Mixify.', { n: MIN_AGE })}
            </p>
            {birthDate}
          </>
        )}

        <div className="mt-4">
          <AuthError>{error}</AuthError>
        </div>
        <div className="mt-5 flex gap-3">
          {step > 0 && (
            <Button kind="soft" disabled={busy} onClick={() => goTo(0)} className="!h-[54px] !text-base">
              {t('Retour')}
            </Button>
          )}
          <Button type="submit" busy={busy} className={`min-w-0 flex-1 ${WIDE_BUTTON}`}>
            {step === 0 ? t('Continuer') : t('Créer mon compte')}
          </Button>
        </div>
      </form>
      {step === 0 && (
        <p className="mt-6 text-center text-subtle">
          {t('Déjà un compte ?')}{' '}
          <button type="button" onClick={onLogin} className="font-bold text-accent-text hover:underline">
            {t('Se connecter')}
          </button>
        </p>
      )}
    </AuthLayout>
  );
}
