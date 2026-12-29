import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { LucideIcon } from 'lucide-react';

export interface MenuItem {
  label: string;
  icon?: LucideIcon;
  onSelect: () => void;
  danger?: boolean;
  disabled?: boolean;
}

/** Menu flottant ouvert par un bouton : flèches, Échap et clic dehors. */
export function Menu({
  label,
  items,
  trigger,
  className = '',
  header,
}: {
  label: string;
  items: MenuItem[];
  trigger: ReactNode;
  className?: string;
  header?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState<{ left: number; top: number } | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!open || !button.current || !menu.current) return setPlace(null);
    const anchor = button.current.getBoundingClientRect();
    const { offsetWidth: width, offsetHeight: height } = menu.current;
    const below = anchor.bottom + 6 + height <= window.innerHeight - 8;
    setPlace({
      left: Math.max(8, Math.min(anchor.right - width, window.innerWidth - width - 8)),
      top: Math.max(8, below ? anchor.bottom + 6 : anchor.top - height - 6),
    });
    menu.current.querySelector<HTMLElement>('[role="menuitem"]')?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const onDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!menu.current?.contains(target) && !button.current?.contains(target)) close();
    };
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('resize', close);
    window.addEventListener('scroll', close, true);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('resize', close);
      window.removeEventListener('scroll', close, true);
    };
  }, [open]);

  const move = (step: number) => {
    const list = [...(menu.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
    const next = (list.indexOf(document.activeElement as HTMLElement) + step + list.length) % list.length;
    list[next]?.focus();
  };

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        title={label}
        onClick={(event) => {
          event.stopPropagation();
          setOpen((value) => !value);
        }}
        className={className}
      >
        {trigger}
      </button>
      {open &&
        createPortal(
          <div
            ref={menu}
            role="menu"
            aria-label={label}
            style={place ?? { left: 0, top: 0, visibility: 'hidden' }}
            onClick={(event) => event.stopPropagation()}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') move(1);
              else if (event.key === 'ArrowUp') move(-1);
              else if (event.key === 'Escape' || event.key === 'Tab') {
                setOpen(false);
                button.current?.focus();
              } else return;
              event.preventDefault();
              event.stopPropagation();
            }}
            className="fixed z-[95] min-w-[220px] max-w-[320px] rounded-panel bg-elevated p-1.5 text-text shadow-[0_12px_32px_rgba(0,0,0,0.45)] ring-1 ring-line"
          >
            {header}
            {items.map(({ label: text, icon: Icon, onSelect, danger, disabled }) => (
              <button
                key={text}
                type="button"
                role="menuitem"
                disabled={disabled}
                onClick={() => {
                  setOpen(false);
                  onSelect();
                }}
                className={`flex w-full items-center gap-3 rounded-card px-3 py-2.5 text-left text-sm font-medium transition hover:bg-line focus-visible:bg-line focus-visible:outline-none disabled:opacity-40 ${
                  danger ? 'text-danger' : ''
                }`}
              >
                {Icon && <Icon size={17} className="shrink-0 opacity-80" />}
                <span className="min-w-0 truncate">{text}</span>
              </button>
            ))}
          </div>,
          document.body,
        )}
    </>
  );
}
