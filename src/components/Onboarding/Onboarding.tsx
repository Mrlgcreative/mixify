import { useState } from 'react';

import { t } from '../../i18n';
import type { Art } from '../Auth/AuthLayout';
import { Logo } from '../Logo/Logo';
import { Button } from '../ui/ui';

interface OnboardingProps {
  /** `register` si l'utilisateur termine par « Créer mon compte ». */
  onFinish: (next: 'login' | 'register') => void;
}

const STEPS: Array<{ art: Art; title: string; text: string }> = [
  {
    art: 'guitare',
    title: 'La musique d’ici, en entier',
    text: 'Les artistes publient eux-mêmes leurs chansons sur Mixify. Tu les écoutes sans intermédiaire.',
  },
  {
    art: 'soleil',
    title: 'Des chansons qui se suivent sans coupure',
    text: 'Mixify prépare le titre suivant et cale son rythme sur celui que tu écoutes.',
  },
  {
    art: 'ondes',
    title: 'Tes titres te suivent partout',
    text: 'Tes favoris et tes playlists sont sur ton ordinateur et sur ton téléphone, même sans réseau.',
  },
];

/** Première visite : trois écrans avant la connexion. */
export function Onboarding({ onFinish }: OnboardingProps) {
  const [step, setStep] = useState(0);
  const last = step === STEPS.length - 1;

  return (
    <div className="on-dark relative flex h-full flex-col overflow-hidden bg-[#0a0a0b]">
      {STEPS.map(({ art }, index) => (
        <img
          key={art}
          src={`/art/${art}.svg`}
          alt=""
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${index === step ? '' : 'opacity-0'}`}
        />
      ))}
      <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0bf2] via-[#0a0a0b99] to-[#0a0a0b26] md:bg-gradient-to-r md:from-[#0a0a0be6] md:via-[#0a0a0b80] md:to-[#0a0a0b00]" />

      <header className="relative flex items-center justify-between px-5 pt-[calc(20px+env(safe-area-inset-top))] md:px-16 md:pt-12">
        <Logo height={52} />
        <button type="button" onClick={() => onFinish('login')} className="p-2 font-bold hover:underline">
          {t('Passer')}
        </button>
      </header>

      <main className="relative flex min-h-0 flex-1 flex-col justify-end overflow-y-auto px-5 pb-8 pt-10 md:justify-center md:px-16">
        <div key={step} className="max-w-[720px] animate-hero-in">
          <h1 className="text-[44px] font-black leading-none md:text-[64px] xl:text-[84px]">
            {t(STEPS[step].title)}
          </h1>
          <p className="mt-5 max-w-[520px] text-[17px] font-medium leading-normal md:text-xl">
            {t(STEPS[step].text)}
          </p>
        </div>
        <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3 md:mt-10">
          <Button
            size="lg"
            className="!h-14 !px-9 !text-[17px]"
            onClick={() => (last ? onFinish('register') : setStep(step + 1))}
          >
            {last ? t('Créer mon compte') : t('Suivant')}
          </Button>
          <button type="button" onClick={() => onFinish('login')} className="py-3 font-bold hover:underline">
            {t('J’ai déjà un compte')}
          </button>
        </div>
      </main>

      <div
        role="group"
        aria-label={t('Progression')}
        className="relative flex gap-2 px-5 pb-[calc(28px+env(safe-area-inset-bottom))] md:px-16 md:pb-12"
      >
        {STEPS.map(({ title }, index) => (
          <button
            key={title}
            type="button"
            onClick={() => setStep(index)}
            aria-label={t('Étape {n} : {title}', { n: index + 1, title: t(title) })}
            aria-current={index === step ? 'step' : undefined}
            className={`h-2.5 rounded-full transition-all ${index === step ? 'w-[34px] bg-primary' : 'w-2.5 bg-white/40 hover:bg-white/70'}`}
          />
        ))}
      </div>
    </div>
  );
}
