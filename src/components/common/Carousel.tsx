import { useRef, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

import { t } from '../../i18n';
import { IconButton } from '../ui/ui';

/** Section de l'accueil : titre, lien facultatif, puis contenu. */
export function Section({
  title,
  action,
  onAction,
  extra,
  heading,
  children,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
  extra?: ReactNode;
  /** Remplace le titre à l'écran (photo et nom d'un artiste). */
  heading?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="mt-8 px-4 md:px-7">
      <header className="mb-3.5 flex min-h-[32px] items-center gap-3">
        <h2 className="min-w-0 flex-1 text-xl font-black text-text md:text-[22px]">{heading ?? title}</h2>
        {action && onAction && (
          <button
            type="button"
            onClick={onAction}
            className="shrink-0 rounded text-sm font-bold text-muted transition hover:text-text"
          >
            {action}
          </button>
        )}
        {extra}
      </header>
      {children}
    </section>
  );
}

/** Rangée à faire défiler ; les flèches aident à la souris. */
export function Carousel({
  title,
  action,
  onAction,
  heading,
  children,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
  heading?: ReactNode;
  children: ReactNode;
}) {
  const row = useRef<HTMLDivElement>(null);
  const move = (direction: -1 | 1) =>
    row.current?.scrollBy({ left: direction * row.current.clientWidth * 0.8, behavior: 'smooth' });
  return (
    <Section
      title={title}
      action={action}
      onAction={onAction}
      heading={heading}
      extra={
        <span className="-mr-2 hidden md:[@media(hover:hover)]:flex">
          <IconButton icon={ChevronLeft} label={t('Faire défiler vers la gauche')} onClick={() => move(-1)} />
          <IconButton icon={ChevronRight} label={t('Faire défiler vers la droite')} onClick={() => move(1)} />
        </span>
      }
    >
      <div
        ref={row}
        className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 md:-mx-7 md:px-7"
      >
        {children}
      </div>
    </Section>
  );
}
