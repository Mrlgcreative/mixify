import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';

import { t } from '../../i18n';
import { Logo } from '../Logo/Logo';
import { IconButton } from '../ui/ui';

export type Art = 'palmier' | 'ville' | 'arcs' | 'guitare' | 'ondes' | 'soleil';

/** Page d'entrée : illustration à gauche, formulaire à droite ; bandeau en haut sur téléphone. */
export function AuthLayout({
  art,
  onBack,
  children,
}: {
  art: Art;
  onBack?: () => void;
  children: ReactNode;
}) {
  return (
    <div className="scrollbar-thin h-full overflow-y-auto bg-bg text-text lg:grid lg:grid-cols-2 lg:overflow-hidden">
      <div className="on-dark relative h-[calc(150px+env(safe-area-inset-top))] overflow-hidden lg:h-full">
        <img src={`/art/${art}.svg`} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0a0a0bd9] to-[#0a0a0b00] to-[75%] lg:from-[#0a0a0b80] lg:to-[30%]" />
        <div className="relative flex items-center gap-2 px-4 pt-[calc(20px+env(safe-area-inset-top))] lg:px-12 lg:pt-10">
          {onBack && (
            <IconButton icon={ArrowLeft} label={t('Retour')} onClick={onBack} className="-ml-2 lg:hidden" />
          )}
          <Logo height={46} />
        </div>
      </div>
      <main className="scrollbar-thin flex lg:h-full lg:overflow-y-auto">
        <div className="m-auto w-full max-w-[488px] px-4 pb-[calc(40px+env(safe-area-inset-bottom))] pt-7 sm:px-6 lg:py-10">
          {children}
        </div>
      </main>
    </div>
  );
}

export function AuthTitle({ children }: { children: ReactNode }) {
  return (
    <h1 className="text-[34px] font-black leading-[1.05] lg:text-[42px]">{children}</h1>
  );
}

export function AuthError({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="text-sm font-medium leading-relaxed text-danger">
      {children}
    </p>
  );
}

/** Boutons pleine largeur de l'entrée. */
export const WIDE_BUTTON = 'w-full !h-[54px] !text-base';
