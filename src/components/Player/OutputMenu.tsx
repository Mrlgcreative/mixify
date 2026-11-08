import { useCallback, useEffect, useState } from 'react';
import { Bluetooth, Check, Headphones, Loader2, Speaker, X } from 'lucide-react';

import {
  getStoredOutputDeviceId,
  listAudioOutputs,
  selectAudioOutput,
  type AudioOutputDevice,
} from '../../audio/output';

const DEFAULT_OUTPUT: AudioOutputDevice = { deviceId: 'default', label: 'Sortie par défaut' };

/** Choix de la sortie audio : casque Bluetooth, haut-parleurs, sorties de l'appareil. */
export function OutputMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [devices, setDevices] = useState<AudioOutputDevice[]>([]);
  const [selected, setSelected] = useState<string | null>(() => getStoredOutputDeviceId());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setDevices(await listAudioOutputs());
  }, []);

  useEffect(() => {
    if (!open) return;
    void refresh();
    setSelected(getStoredOutputDeviceId());
    setError(null);
    const onChange = () => void refresh();
    navigator.mediaDevices?.addEventListener?.('devicechange', onChange);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      navigator.mediaDevices?.removeEventListener?.('devicechange', onChange);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, refresh, onClose]);

  if (!open) return null;

  const choose = async (deviceId: string | null) => {
    setBusy(true);
    setError(null);
    try {
      await selectAudioOutput(deviceId);
      setSelected(deviceId);
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Changement de sortie impossible.');
    } finally {
      setBusy(false);
    }
  };

  const options = [DEFAULT_OUTPUT, ...devices.filter((device) => device.deviceId !== 'default')];

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Choisir la sortie audio"
        onClick={(event) => event.stopPropagation()}
        className="relative w-full max-w-sm rounded-panel border border-line bg-card p-5 shadow-card"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="absolute top-3 right-3 rounded-full p-1.5 text-muted transition hover:bg-elevated hover:text-white"
        >
          <X size={18} />
        </button>

        <h2 className="text-base font-bold text-white">Sortie audio</h2>
        <p className="mt-1 text-xs leading-snug text-muted">
          Casque Bluetooth, haut-parleurs ou autre sortie de cet appareil.
        </p>

        <ul className="mt-4 space-y-1">
          {options.map((option) => {
            const active = (selected ?? 'default') === option.deviceId;
            const isBluetooth = /bluetooth/i.test(option.label);
            const Icon = isBluetooth ? Bluetooth : option.deviceId === 'default' ? Speaker : Headphones;
            return (
              <li key={option.deviceId}>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void choose(option.deviceId === 'default' ? null : option.deviceId)}
                  className={`flex w-full items-center gap-3 rounded-card px-3 py-2.5 text-left text-sm transition disabled:opacity-50 ${
                    active ? 'bg-primary/10 text-white' : 'text-subtle hover:bg-elevated'
                  }`}
                >
                  <Icon size={17} className={active ? 'text-primary' : ''} />
                  <span className="min-w-0 flex-1 truncate">{option.label}</span>
                  {active && <Check size={16} className="shrink-0 text-primary" />}
                </button>
              </li>
            );
          })}
        </ul>

        {busy && (
          <p className="mt-3 flex items-center gap-2 text-xs text-muted">
            <Loader2 size={13} className="animate-spin" /> Changement de sortie…
          </p>
        )}
        {error && (
          <p role="alert" className="mt-3 text-xs leading-snug text-danger">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
