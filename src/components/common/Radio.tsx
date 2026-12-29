import { useRouter } from '../../store/routerStore';
import type { Station } from '../../utils/radio';
import { coverOf } from '../../utils/track';
import { Cover } from './Cover';

/** Trois pochettes différentes de la radio, la plus présente au milieu. */
export function stationCovers({ tracks }: Station): Array<string | undefined> {
  const covers = [...new Set(tracks.map(coverOf).filter((url): url is string => Boolean(url)))];
  return [covers[0], covers[1] ?? covers[0], covers[2] ?? covers[0]];
}

/** Carte de radio : couleur du style et trois pochettes rondes. */
export function RadioCard({ station, className = '' }: { station: Station; className?: string }) {
  const go = useRouter((s) => s.go);
  const [main, left, right] = stationCovers(station);
  return (
    <button
      type="button"
      onClick={() => go('station', { id: station.id })}
      style={{ background: station.color }}
      className={`relative h-[170px] shrink-0 overflow-hidden rounded-panel text-left text-[#0a0a0b] transition hover:brightness-105 ${className}`}
    >
      <span className="absolute inset-x-0 top-3.5 flex items-center justify-center">
        <Cover imageUrl={left} rounded="full" className="h-[60px] w-[60px]" />
        <span className="relative z-10 -mx-3.5 rounded-full" style={{ boxShadow: `0 0 0 4px ${station.color}` }}>
          <Cover imageUrl={main} rounded="full" className="h-[84px] w-[84px]" />
        </span>
        <Cover imageUrl={right} rounded="full" className="h-[60px] w-[60px]" />
      </span>
      <span className="absolute inset-x-4 bottom-3.5 truncate text-[21px] font-black">
        {station.name}
      </span>
    </button>
  );
}
