import { useEffect, useRef } from 'react';

import { useCurrentLine, useLyrics } from '../../hooks/useLyrics';
import { t } from '../../i18n';
import { isGuest, useGuest } from '../../store/guestStore';
import { usePlayer } from '../../store/playerStore';
import type { Track } from '../../types/music';
import { Skeleton } from '../common/Skeleton';
import { Button } from '../ui/ui';

/** Aperçu des paroles : quatre lignes autour de celle qui est chantée. */
export function LyricsCard({ track, onOpen }: { track: Track; onOpen: () => void }) {
  const { lines, plain, loading } = useLyrics(track);
  const current = useCurrentLine(lines);
  const seek = usePlayer((s) => s.seek);

  if (loading) return <Skeleton className="mt-[18px] h-[180px] !rounded-panel" />;
  if (lines.length === 0 && !plain) return null;

  const from = Math.max(0, Math.min(current - 1, lines.length - 4));
  const shown = lines.length
    ? lines.slice(from, from + 4).map((line, index) => ({ ...line, index: from + index }))
    : [];

  return (
    <section
      className="mt-[18px] rounded-panel p-4 text-[#0a0a0b]"
      style={{ background: 'var(--tint-light)' }}
    >
      <button type="button" onClick={onOpen} className="mb-1.5 block text-[13px] font-bold">
        {t('Paroles')}
      </button>
      {shown.length > 0 ? (
        shown.map((line) => (
          <button
            key={line.index}
            type="button"
            onClick={() => seek(line.at)}
            className={`block w-full break-words py-0.5 text-left text-[21px] font-black leading-[1.28] transition-opacity ${
              line.index === current ? '' : 'opacity-50'
            }`}
          >
            {line.text || '♪'}
          </button>
        ))
      ) : (
        <button
          type="button"
          onClick={onOpen}
          className="line-clamp-4 whitespace-pre-line text-left text-[19px] font-black leading-[1.35]"
        >
          {plain}
        </button>
      )}
    </section>
  );
}

/** Paroles entières ; la ligne chantée reste au tiers haut de la zone. */
export function LyricsView({ track, className = '' }: { track: Track; className?: string }) {
  const { lines, plain, loading, failed, retry } = useLyrics(track);
  const current = useCurrentLine(lines);
  const seek = usePlayer((s) => s.seek);
  const box = useRef<HTMLDivElement>(null);
  // Un défilement à la main suspend le suivi pendant quelques secondes.
  const touchedAt = useRef(0);

  useEffect(() => {
    const line = box.current?.querySelector<HTMLElement>(`[data-line="${current}"]`);
    if (!box.current || !line || Date.now() - touchedAt.current < 4000) return;
    box.current.scrollTo({
      top: line.offsetTop - box.current.clientHeight * 0.3,
      behavior: 'smooth',
    });
  }, [current]);

  const touched = () => {
    touchedAt.current = Date.now();
  };

  if (loading) {
    return (
      <div className={`space-y-5 ${className}`} aria-label={t('Chargement des paroles...')}>
        {[80, 62, 74, 55, 68].map((width) => (
          <div
            key={width}
            className="h-9 animate-pulse rounded-lg bg-white/10"
            style={{ width: `${width}%` }}
          />
        ))}
      </div>
    );
  }
  if (failed) {
    return (
      <div className={`flex flex-col items-start justify-center gap-5 ${className}`}>
        <p className="max-w-sm text-3xl font-black leading-tight text-white/45">
          {t('Les paroles sont momentanément indisponibles.')}
        </p>
        <Button kind="light" onClick={retry}>
          {t('Réessayer')}
        </Button>
      </div>
    );
  }
  if (lines.length === 0 && !plain && isGuest()) {
    return (
      <div className={`flex flex-col items-start justify-center gap-5 ${className}`}>
        <p className="max-w-sm text-3xl font-black leading-tight text-white/45">
          {t('Les paroles s’affichent avec un compte gratuit.')}
        </p>
        <Button kind="light" onClick={() => useGuest.getState().openAuth('register')}>
          {t('Créer un compte')}
        </Button>
      </div>
    );
  }
  if (lines.length === 0 && !plain) {
    return (
      <div className={`flex items-center ${className}`}>
        <p className="max-w-sm text-3xl font-black leading-tight text-white/45">
          {t('Pas encore de paroles pour cette chanson.')}
        </p>
      </div>
    );
  }
  const size = 'text-[27px] leading-[1.36] lg:text-[34px] xl:text-[42px]';
  return (
    <div
      ref={box}
      onWheel={touched}
      onTouchMove={touched}
      className={`no-scrollbar relative overflow-y-auto [mask-image:linear-gradient(transparent,#000_7%,#000_86%,transparent)] ${className}`}
    >
      <div className="py-8">
        {lines.length > 0 ? (
          lines.map((line, index) => (
            <button
              key={`${line.at}-${index}`}
              type="button"
              data-line={index}
              onClick={() => {
                touchedAt.current = 0;
                seek(line.at);
              }}
              className={`block w-full text-left font-black transition-colors duration-300 hover:text-white/80 ${size} ${
                index === current ? 'text-[#f5f1e8]' : 'text-white/35'
              }`}
            >
              {line.text || '♪'}
            </button>
          ))
        ) : (
          <p className="whitespace-pre-line text-[24px] font-black leading-[1.5] text-[#f5f1e8]/90 xl:text-[30px]">
            {plain}
          </p>
        )}
      </div>
    </div>
  );
}
