import { useId } from 'react';

import { formatNumber } from '../../utils/format';

/** Chiffre en grand ; la première tuile d'une rangée est dorée. */
export function StatTile({
  label,
  value,
  detail,
  gold = false,
}: {
  label: string;
  value: string | number;
  detail?: React.ReactNode;
  gold?: boolean;
}) {
  return (
    <div
      className={`min-w-0 rounded-panel p-4 md:p-[18px] ${gold ? 'bg-primary text-primary-contrast' : 'bg-elevated'}`}
    >
      <p className="truncate font-medium">{label}</p>
      <p className="mt-1 truncate text-[30px] font-black leading-tight c-lg:text-[38px]">
        {typeof value === 'number' ? formatNumber(value) : value}
      </p>
      {detail && <div className={`mt-1 text-sm ${gold ? '' : 'text-muted'}`}>{detail}</div>}
    </div>
  );
}

export const TILES = 'grid grid-cols-2 gap-3 c-lg:grid-cols-4 md:gap-3.5';

/** Barres par jour ; la plus haute est dorée. */
export function Bars({
  data,
  label,
  height = 220,
}: {
  data: Array<{ label: string; value: number; title?: string }>;
  label: string;
  height?: number;
}) {
  const peak = Math.max(...data.map((item) => item.value), 1);
  const best = data.findIndex((item) => item.value === peak);
  return (
    <div role="img" aria-label={label} className="flex items-end gap-2.5" style={{ height }}>
      {data.map((item, index) => (
        <div key={index} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2" title={item.title}>
          <span className="text-[13px] font-bold tabular-nums">{item.value > 0 ? formatNumber(item.value) : ''}</span>
          <span
            className={`w-full max-w-[56px] rounded-[6px] ${index === best ? 'bg-primary' : 'bg-line'}`}
            style={{ height: `${Math.max(2, (item.value / peak) * 78)}%` }}
          />
          <span className="text-[13px] text-muted">{item.label}</span>
        </div>
      ))}
    </div>
  );
}

/** Courbe d'une période, avec son aire. */
export function Spark({ values, label, height = 220 }: { values: number[]; label: string; height?: number }) {
  const id = useId();
  const peak = Math.max(...values, 1);
  const points = values.map((value, index) => ({
    x: values.length > 1 ? (index / (values.length - 1)) * 100 : 0,
    y: 96 - (value / peak) * 88,
  }));
  const line = points.slice(1).reduce((path, point, index) => {
    const before = points[index];
    const middle = (before.x + point.x) / 2;
    return `${path} C${middle} ${before.y} ${middle} ${point.y} ${point.x} ${point.y}`;
  }, `M${points[0]?.x ?? 0} ${points[0]?.y ?? 96}`);
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="block w-full text-accent-text"
      style={{ height }}
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.32" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[25, 50, 75].map((y) => (
        <line key={y} x1="0" x2="100" y1={y} y2={y} stroke="rgb(var(--line))" vectorEffect="non-scaling-stroke" />
      ))}
      <path d={`${line} L100 100 L0 100 Z`} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke="currentColor" strokeWidth="3" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Part d'un total, en barre. */
export function Meter({
  label,
  value,
  ratio,
  gold = false,
}: {
  label: string;
  value: string;
  ratio: number;
  gold?: boolean;
}) {
  return (
    <div>
      <div className="flex justify-between gap-3">
        <span className="truncate font-bold">{label}</span>
        <span className="shrink-0 tabular-nums text-muted">{value}</span>
      </div>
      <div className="mt-2 h-[9px] overflow-hidden rounded-full bg-line">
        <div
          className={`h-full rounded-full ${gold ? 'bg-primary' : 'bg-muted'}`}
          style={{ width: `${Math.max(2, Math.min(1, ratio) * 100)}%` }}
        />
      </div>
    </div>
  );
}
