import { useState, type ReactNode } from 'react';
import { Check, Copy } from 'lucide-react';

import type { DayCount, DeveloperApp } from '../../api/developerApi';
import { useToast } from '../../components/common/Toast';
import { IconButton } from '../../components/ui/ui';
import { intlLocale, t } from '../../i18n';
import { formatNumber } from '../../utils/format';
import { Tag } from '../admin/shared';

/** Première lettre de l'application, à la place d'un logo. */
export function AppTile({ name, size = 42 }: { name: string; size?: number }) {
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, borderRadius: size * 0.22, fontSize: size * 0.46 }}
      className="flex shrink-0 items-center justify-center bg-elevated font-black text-text"
    >
      {[...name.trim()][0]?.toLocaleUpperCase(intlLocale()) ?? '?'}
    </span>
  );
}

export function AppState({ status }: { status: DeveloperApp['status'] }) {
  if (status === 'active') return <Tag tone="good">{t('Active')}</Tag>;
  return status === 'suspended' ? <Tag tone="gold">{t('Suspendue')}</Tag> : <Tag tone="bad">{t('Révoquée')}</Tag>;
}

export function useCopy() {
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error(t('Copie impossible. Sélectionne le texte et copie-le.'));
    }
  };
  return { copied, copy };
}

/** Valeur technique à copier, sur une ou plusieurs lignes. */
export function CopyField({
  label,
  value,
  hint,
  strong = false,
}: {
  label: string;
  value: string;
  hint?: ReactNode;
  strong?: boolean;
}) {
  const { copied, copy } = useCopy();
  return (
    <div>
      <p className="mb-1.5 text-sm font-bold">{label}</p>
      <div
        className={`flex min-h-[46px] items-center gap-2 rounded-card border-[1.5px] bg-bg py-1.5 pl-3.5 pr-1 ${
          strong ? 'border-primary' : 'border-line'
        }`}
      >
        <code className="min-w-0 flex-1 break-all font-mono text-[14px]">{value}</code>
        <IconButton
          icon={copied ? Check : Copy}
          size={18}
          label={copied ? t('Copié') : t('Copier : {name}', { name: label })}
          onClick={() => void copy(value)}
          className={copied ? 'text-success' : ''}
        />
      </div>
      {hint && <p className="mt-1.5 text-[13px] text-muted">{hint}</p>}
    </div>
  );
}

const shortDay = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString(intlLocale(), { day: 'numeric', month: 'short' });

/** Trente jours en barres ; aujourd'hui en doré. */
export function DayBars({ days, label, height = 130 }: { days: DayCount[]; label: string; height?: number }) {
  const peak = Math.max(1, ...days.map((day) => day.count));
  const today = days[days.length - 1];
  return (
    <div>
      <div role="img" aria-label={label} className="flex items-end gap-[3px] md:gap-[5px]" style={{ height }}>
        {days.map((day, index) => (
          <span
            key={day.date}
            title={`${shortDay(day.date)} : ${formatNumber(day.count)}`}
            style={{ height: `${Math.max(3, (day.count / peak) * 100)}%` }}
            className={`min-w-0 flex-1 rounded-[4px] ${index === days.length - 1 ? 'bg-primary' : 'bg-line'}`}
          />
        ))}
      </div>
      <div className="mt-2.5 flex justify-between gap-3 text-[13px] text-muted">
        <span>{days[0] && shortDay(days[0].date)}</span>
        <span>{days[15] && shortDay(days[15].date)}</span>
        <span className="text-text">
          {t('Aujourd’hui, {n}', { n: formatNumber(today?.count ?? 0) })}
        </span>
      </div>
    </div>
  );
}
