import {
  useEffect,
  useId,
  useRef,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Loader2, Pause, Play, Search, X, type LucideIcon } from 'lucide-react';

import { t } from '../../i18n';

/** Briques communes du site : tous les écrans les partagent. */

type ButtonKind = 'gold' | 'light' | 'outline' | 'soft' | 'danger';

const KINDS: Record<ButtonKind, string> = {
  gold: 'bg-primary text-primary-contrast enabled:hover:brightness-105',
  light: 'bg-text text-bg enabled:hover:opacity-90',
  outline: 'border-[1.5px] border-muted/60 text-text enabled:hover:border-text',
  soft: 'bg-elevated text-text enabled:hover:bg-line',
  danger: 'bg-elevated text-danger enabled:hover:bg-line',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  kind?: ButtonKind;
  icon?: LucideIcon;
  size?: 'sm' | 'md' | 'lg';
  busy?: boolean;
}

export function Button({
  kind = 'gold',
  icon: Icon,
  size = 'md',
  busy = false,
  className = '',
  children,
  disabled,
  type = 'button',
  ...rest
}: ButtonProps) {
  const sizes = {
    sm: 'h-9 px-4 text-sm',
    md: 'h-11 px-5 text-sm',
    lg: 'h-[52px] px-7 text-base',
  };
  return (
    <button
      type={type}
      disabled={disabled || busy}
      className={`inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full font-bold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 ${sizes[size]} ${KINDS[kind]} ${className}`}
      {...rest}
    >
      {busy ? <Loader2 size={17} className="animate-spin" /> : Icon && <Icon size={17} />}
      {children}
    </button>
  );
}

/** Pastille de filtre ou d'onglet. */
export function Chip({
  active = false,
  gold = false,
  className = '',
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean; gold?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={`inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 text-sm font-bold transition ${
        active
          ? gold
            ? 'bg-primary text-primary-contrast'
            : 'bg-text text-bg'
          : 'bg-elevated text-text hover:bg-line'
      } ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

/** Rangée de pastilles à choix unique. */
export function Chips<Value extends string>({
  options,
  value,
  onChange,
  label,
  gold,
  className = '',
}: {
  options: Array<{ value: Value; label: string }>;
  value: Value;
  onChange: (value: Value) => void;
  label: string;
  gold?: boolean;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={`no-scrollbar flex gap-2 overflow-x-auto ${className}`}>
      {options.map((option) => (
        <Chip
          key={option.value}
          active={option.value === value}
          gold={gold}
          onClick={() => onChange(option.value)}
        >
          {t(option.label)}
        </Chip>
      ))}
    </div>
  );
}

/** Bouton réduit à son icône, zone de clic de 40 px. */
export function IconButton({
  icon: Icon,
  label,
  size = 20,
  active = false,
  filled = false,
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: LucideIcon;
  label: string;
  size?: number;
  active?: boolean;
  filled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition disabled:opacity-40 ${
        active ? 'text-accent-text' : 'text-current opacity-75 hover:opacity-100'
      } ${className}`}
      {...rest}
    >
      <Icon size={size} fill={filled ? 'currentColor' : 'none'} />
    </button>
  );
}

/** Rond doré de lecture. */
export function PlayButton({
  playing = false,
  size = 56,
  label,
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { playing?: boolean; size?: number; label?: string }) {
  const Icon = playing ? Pause : Play;
  return (
    <button
      type="button"
      aria-label={label ?? (playing ? t('Pause') : t('Lecture'))}
      style={{ width: size, height: size }}
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-primary text-primary-contrast transition enabled:hover:scale-105 enabled:active:scale-95 disabled:opacity-40 ${className}`}
      {...rest}
    >
      <Icon size={size * 0.4} fill="currentColor" className={playing ? '' : 'translate-x-[6%]'} />
    </button>
  );
}

/** Trois barres qui bougent : titre en cours. */
export function Equalizer({ playing = true }: { playing?: boolean }) {
  return (
    <span className="inline-flex h-4 items-end gap-[3px] text-accent-text" aria-hidden="true">
      {[0, 1, 2].map((bar) => (
        <span
          key={bar}
          className="h-full w-[3px] origin-bottom animate-equalizer rounded-full bg-current"
          style={{ animationDelay: `${bar * -0.35}s`, animationPlayState: playing ? 'running' : 'paused' }}
        />
      ))}
    </span>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-7 w-[46px] shrink-0 rounded-full transition disabled:opacity-40 ${
        checked ? 'bg-primary' : 'bg-line'
      }`}
    >
      <span
        className={`absolute left-[3px] top-[3px] h-[22px] w-[22px] rounded-full transition-transform ${
          checked ? 'translate-x-[18px] bg-primary-contrast' : 'bg-text'
        }`}
      />
    </button>
  );
}

const CONTROL =
  'w-full rounded-card border-[1.5px] border-line bg-bg px-3.5 text-[15px] font-medium text-text placeholder:text-muted transition focus:border-text focus:outline-none disabled:opacity-60';

function FieldShell({
  label,
  hint,
  error,
  id,
  className = '',
  children,
}: {
  label: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  id: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-bold text-text">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-aide`} role="alert" className="mt-1.5 text-[13px] text-danger">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-aide`} className="mt-1.5 text-[13px] text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

interface FieldExtras {
  label: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  wrapClassName?: string;
}

export function TextField({
  label,
  hint,
  error,
  wrapClassName,
  className = '',
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & FieldExtras) {
  const id = useId();
  return (
    <FieldShell label={label} hint={hint} error={error} id={id} className={wrapClassName}>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error || hint ? `${id}-aide` : undefined}
        className={`${CONTROL} h-[46px] ${error ? 'border-danger' : ''} ${className}`}
        {...rest}
      />
    </FieldShell>
  );
}

export function TextArea({
  label,
  hint,
  error,
  wrapClassName,
  className = '',
  ...rest
}: TextareaHTMLAttributes<HTMLTextAreaElement> & FieldExtras) {
  const id = useId();
  return (
    <FieldShell label={label} hint={hint} error={error} id={id} className={wrapClassName}>
      <textarea
        id={id}
        aria-describedby={error || hint ? `${id}-aide` : undefined}
        className={`${CONTROL} scrollbar-thin resize-y py-3 leading-relaxed ${className}`}
        {...rest}
      />
    </FieldShell>
  );
}

/** Liste déroulante native habillée (champ avec libellé, ou compacte sans). */
export function Select({
  label,
  hint,
  wrapClassName = '',
  className = '',
  compact = false,
  children,
  ...rest
}: SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  hint?: ReactNode;
  wrapClassName?: string;
  compact?: boolean;
}) {
  const id = useId();
  const control = (
    <div className={`relative ${compact ? wrapClassName : ''}`}>
      <select
        id={id}
        aria-label={compact ? label : undefined}
        className={
          compact
            ? `h-10 w-full appearance-none rounded-card bg-elevated pl-3.5 pr-9 text-sm font-bold text-text ${className}`
            : `${CONTROL} h-[46px] appearance-none pr-10 ${className}`
        }
        {...rest}
      >
        {children}
      </select>
      <ChevronDown
        size={16}
        aria-hidden="true"
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
      />
    </div>
  );
  if (compact) return control;
  return (
    <FieldShell label={label} hint={hint} id={id} className={wrapClassName}>
      {control}
    </FieldShell>
  );
}

/** Champ de recherche en pastille. */
export function SearchField({
  value,
  onChange,
  placeholder,
  className = '',
  autoFocus,
  tall = false,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  className?: string;
  autoFocus?: boolean;
  tall?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div
      className={`flex items-center gap-3 rounded-full bg-elevated px-4 text-muted ring-text transition focus-within:text-text focus-within:ring-2 ${
        tall ? 'h-11' : 'h-10'
      } ${className}`}
    >
      <Search size={tall ? 19 : 17} className="shrink-0" aria-hidden="true" />
      <input
        ref={input}
        type="search"
        enterKeyHint="search"
        value={value}
        autoFocus={autoFocus}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="min-w-0 flex-1 bg-transparent text-[15px] font-medium text-text placeholder:text-muted focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          aria-label={t('Effacer la recherche')}
          onClick={() => {
            onChange('');
            input.current?.focus();
          }}
          className="-mr-1 shrink-0 rounded-full p-1 text-muted hover:text-text"
        >
          <X size={17} />
        </button>
      )}
    </div>
  );
}

/** Titre de section, avec un lien facultatif à droite. */
export function SectionTitle({
  children,
  action,
  onAction,
  className = '',
}: {
  children: ReactNode;
  action?: string;
  onAction?: () => void;
  className?: string;
}) {
  return (
    <div className={`flex items-baseline justify-between gap-4 ${className}`}>
      <h2 className="text-xl font-black text-text md:text-[22px]">{children}</h2>
      {action && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="shrink-0 text-sm font-bold text-muted transition hover:text-text"
        >
          {action}
        </button>
      )}
    </div>
  );
}

/** Message d'un écran vide : quoi faire ensuite. */
export function EmptyState({
  icon: Icon,
  title,
  children,
  action,
}: {
  icon: LucideIcon;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <Icon size={34} className="text-muted" aria-hidden="true" />
      <h2 className="mt-4 text-xl font-black text-text">{title}</h2>
      {children && <p className="mt-2 max-w-sm text-[15px] leading-relaxed text-muted">{children}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"]';

/** Fenêtre centrée (feuille en bas sur téléphone). Échap et clic dehors la ferment. */
export function Modal({
  title,
  onClose,
  children,
  header,
  width = 480,
  locked = false,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** Ni Échap ni clic dehors : le contenu serait perdu. */
  locked?: boolean;
  /** Contenu à droite du titre. */
  header?: ReactNode;
  width?: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = locked ? () => undefined : onClose;

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const first = box.current?.querySelector<HTMLElement>('[data-autofocus]') ?? box.current;
    first?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        close.current();
      }
      if (event.key !== 'Tab' || !box.current) return;
      const items = [...box.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
      const edge = event.shiftKey ? items[0] : items[items.length - 1];
      if (!edge || document.activeElement !== edge) return;
      event.preventDefault();
      (event.shiftKey ? items[items.length - 1] : items[0]).focus();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      before?.focus();
    };
  }, []);

  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex items-end justify-center bg-[#0a0a0bb8] sm:items-center sm:p-4"
      onClick={(event) => {
        event.stopPropagation();
        if (!locked) onClose();
      }}
    >
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        style={{ maxWidth: width }}
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[92dvh] w-full animate-sheet-in flex-col rounded-t-[18px] bg-elevated pb-[env(safe-area-inset-bottom)] text-text outline-none sm:rounded-[18px]"
      >
        <div className="flex items-center gap-4 px-5 pt-4 sm:px-6 sm:pt-5">
          <h2 className="min-w-0 flex-1 truncate text-xl font-black">{title}</h2>
          {header}
          <IconButton icon={X} label={t('Fermer')} onClick={onClose} className="-mr-2" />
        </div>
        <div className="scrollbar-thin min-h-0 overflow-y-auto px-5 pb-6 pt-4 sm:px-6">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

/** Marges communes d'une page. */
export function Page({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`px-4 pb-10 pt-5 md:px-7 md:pt-7 ${className}`}>{children}</div>;
}

export function PageTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-[32px] font-black leading-tight text-text md:text-[38px]">{children}</h1>
      {action}
    </div>
  );
}

/** Onglets soulignés d'une page large (profil, espace artiste). */
export function Tabs<Value extends string>({
  options,
  value,
  onChange,
  label,
  className = '',
}: {
  options: Array<{ value: Value; label: string }>;
  value: Value;
  onChange: (value: Value) => void;
  label: string;
  className?: string;
}) {
  const row = useRef<HTMLElement>(null);
  // L'onglet ouvert reste visible quand la rangée défile (téléphone).
  useEffect(() => {
    const nav = row.current;
    const active = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (nav && active) nav.scrollLeft = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2;
  }, [value]);
  return (
    <nav
      ref={row}
      aria-label={label}
      className={`no-scrollbar relative flex gap-7 overflow-x-auto border-b border-line ${className}`}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-current={active ? 'page' : undefined}
            onClick={() => onChange(option.value)}
            className={`shrink-0 whitespace-nowrap border-b-[3px] pb-3 pt-3 font-bold transition ${
              active ? 'border-primary text-text' : 'border-transparent text-muted hover:text-text'
            }`}
          >
            {t(option.label)}
          </button>
        );
      })}
    </nav>
  );
}

/** Ligne de réglage : libellé et explication à gauche, commande à droite. */
export function SettingRow({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-line py-3.5">
      <div className="min-w-0 flex-1 basis-[180px]">
        <p className="font-bold">{label}</p>
        {hint && <p className="mt-0.5 text-sm text-muted">{hint}</p>}
      </div>
      {children}
    </div>
  );
}
