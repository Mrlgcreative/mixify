import { t } from '../../i18n';
import { formatTime } from '../../utils/format';

/** Choix d'un passage dans une chanson : la fenêtre dorée glisse. */
export function ClipRange({
  duration,
  length,
  start,
  onChange,
  label,
}: {
  duration: number;
  length: number;
  start: number;
  onChange: (start: number) => void;
  label: string;
}) {
  const last = Math.max(0, duration - length);
  const width = Math.min(100, (length / Math.max(duration, length)) * 100);
  const left = last > 0 ? (start / last) * (100 - width) : 0;
  return (
    <div className="relative h-[54px] overflow-hidden rounded-[10px] bg-line focus-within:ring-2 focus-within:ring-text">
      <span
        aria-hidden="true"
        className="absolute inset-x-3 inset-y-4 opacity-40"
        style={{
          background: 'repeating-linear-gradient(90deg, rgb(var(--muted)) 0 2px, transparent 2px 9px)',
        }}
      />
      <span
        aria-hidden="true"
        className="absolute inset-y-0 rounded-[10px] border-[3px] border-primary bg-primary/25"
        style={{ left: `${left}%`, width: `${width}%` }}
      />
      <input
        type="range"
        min={0}
        max={last}
        step={1}
        value={Math.min(start, last)}
        disabled={last === 0}
        onChange={(event) => onChange(Number(event.target.value))}
        aria-label={label}
        aria-valuetext={t('{start} à {end}', {
          start: formatTime(start),
          end: formatTime(start + length),
        })}
        className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0 disabled:cursor-default"
      />
    </div>
  );
}
