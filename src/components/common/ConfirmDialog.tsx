import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';

import { t } from '../../i18n';
import { Button } from '../ui/ui';

export interface ConfirmOptions {
  /** Question courte : « Supprimer « Mokili » ? » */
  title: string;
  /** Conséquence de l'action, en une phrase. */
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Action destructive : bouton rouge. */
  danger?: boolean;
}

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmFn | null>(null);

/** Demande une confirmation : `if (!(await confirm({...}))) return;` */
export function useConfirm(): ConfirmFn {
  const confirm = useContext(ConfirmContext);
  if (!confirm) throw new Error('useConfirm doit être utilisé dans <ConfirmProvider>');
  return confirm;
}

interface PendingConfirm {
  options: ConfirmOptions;
  resolve: (value: boolean) => void;
}

/** Boîte de dialogue de confirmation unique, partagée par toute l'application. */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<PendingConfirm | null>(null);

  const confirm = useCallback<ConfirmFn>(
    (options) => new Promise<boolean>((resolve) => setPending({ options, resolve })),
    [],
  );

  const close = useCallback(
    (value: boolean) => {
      setPending((current) => {
        current?.resolve(value);
        return null;
      });
    },
    [],
  );

  useEffect(() => {
    if (!pending) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      // La fenêtre du dessous reste ouverte.
      event.stopImmediatePropagation();
      close(false);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [pending, close]);

  const options = pending?.options;

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {options && (
        <div
          className="fixed inset-0 z-[110] flex items-end justify-center bg-[#0a0a0bb8] p-3 sm:items-center"
          onClick={() => close(false)}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-dialog-title"
            aria-describedby={options.description ? 'confirm-dialog-description' : undefined}
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-sm animate-sheet-in rounded-[18px] bg-elevated p-6"
          >
            <h2 id="confirm-dialog-title" className="text-xl font-black leading-snug text-text">
              {options.title}
            </h2>
            {options.description && (
              <p id="confirm-dialog-description" className="mt-2 text-[15px] leading-relaxed text-subtle">
                {options.description}
              </p>
            )}
            <div className="mt-6 flex justify-end gap-2">
              <Button kind="outline" autoFocus onClick={() => close(false)}>
                {options.cancelLabel ?? t('Annuler')}
              </Button>
              <Button
                onClick={() => close(true)}
                className={options.danger ? '!bg-danger !text-[#0a0a0b]' : ''}
              >
                {options.confirmLabel ?? t('Confirmer')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}
