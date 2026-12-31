import { useId, useState } from 'react';

import { Section } from '../../components/common/Carousel';
import { t } from '../../i18n';
import type { WeekSummary } from '../../utils/homeMix';

const MIN_PLAYS = 3;
/** Haut et bas de la courbe ; la place au-dessus garde le texte du jour choisi. */
const TOP = 48;
const BASE = 150;

/** Une ligne sur sept jours ; toucher ou survoler un jour montre son nombre d'écoutes. */
export function Week({ week }: { week: WeekSummary }) {
  const fill = useId();
  const [touched, setTouched] = useState<number | null>(null);
  if (week.total < MIN_PLAYS) return null;
  const { days, total, singer } = week;
  const most = Math.max(...days.map(({ plays }) => plays));
  const best = days.findIndex(({ plays }) => plays === most);
  const shown = touched ?? best;
  // Largeur en centièmes : la courbe suit la carte, les points restent ronds.
  const points = days.map(({ plays }, index) => ({
    x: ((index + 0.5) / days.length) * 100,
    y: BASE - (plays / most) * (BASE - TOP),
  }));
  const line = points.slice(1).reduce((path, { x, y }, index) => {
    const before = points[index];
    const middle = (before.x + x) / 2;
    return `${path} C${middle} ${before.y} ${middle} ${y} ${x} ${y}`;
  }, `M${points[0].x} ${points[0].y}`);
  const count = (plays: number) => (plays > 1 ? t('{n} écoutes', { n: plays }) : t('{n} écoute', { n: plays }));
  const { x, y } = points[shown];

  return (
    <Section title={t('Ta semaine en musique')}>
      <div className="overflow-hidden rounded-[12px] bg-elevated">
        <div className="px-4 pt-4 md:px-6 md:pt-5">
          <p className="text-[26px] font-black leading-tight">{count(total)}</p>
          <p className="truncate text-sm font-medium text-muted">
            {t('Surtout {name}', { name: singer ?? days[best].name })}
          </p>
        </div>
        <div className="relative h-[196px]" onMouseLeave={() => setTouched(null)}>
          <svg
            aria-hidden="true"
            viewBox={`0 0 100 ${BASE + 8}`}
            preserveAspectRatio="none"
            className="absolute inset-x-0 top-0 w-full text-accent-text"
            style={{ height: BASE + 8 }}
          >
            <defs>
              <linearGradient id={fill} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="currentColor" stopOpacity="0.28" />
                <stop offset="1" stopColor="currentColor" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[
              { x1: 4, x2: 96, y1: BASE, y2: BASE },
              { x1: x, x2: x, y1: y, y2: BASE },
            ].map((rule, index) => (
              <line key={index} {...rule} stroke="rgb(var(--text) / 0.16)" vectorEffect="non-scaling-stroke" />
            ))}
            <path d={`${line} L${points[6].x} ${BASE} L${points[0].x} ${BASE} Z`} fill={`url(#${fill})`} />
            <path
              d={line}
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          {points.map((point, index) => (
            <span
              key={index}
              aria-hidden="true"
              className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-elevated ${
                index === shown ? 'h-3.5 w-3.5 bg-text' : 'h-2.5 w-2.5 bg-accent-text'
              }`}
              style={{ left: `${point.x}%`, top: point.y }}
            />
          ))}
          <p
            aria-hidden="true"
            className="pointer-events-none absolute w-[170px] -translate-x-1/2 text-center text-[13px] font-bold"
            style={{ left: `clamp(93px, ${x}%, 100% - 93px)`, top: y - 32 }}
          >
            {days[shown].name}, {count(days[shown].plays)}
          </p>
          <div className="absolute inset-0 flex">
            {days.map((day, index) => (
              <button
                key={day.name}
                type="button"
                aria-label={`${day.name}, ${count(day.plays)}`}
                aria-pressed={index === shown}
                onClick={() => setTouched(index)}
                onMouseEnter={() => setTouched(index)}
                onFocus={() => setTouched(index)}
                className={`flex flex-1 items-end justify-center pb-3 text-[13px] ${
                  index === shown ? 'font-bold text-text' : 'font-medium text-muted'
                }`}
              >
                {day.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Section>
  );
}
