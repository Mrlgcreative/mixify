import { useEffect, useState } from 'react';
import { Bluetooth, Headphones, Laptop, type LucideIcon } from 'lucide-react';

import {
  getStoredOutputDeviceId,
  listAudioOutputs,
  selectAudioOutput,
  type AudioOutputDevice,
} from '../../audio/output';
import { t } from '../../i18n';
import { Equalizer, Modal } from '../ui/ui';

/** Choix de la sortie audio : casque, haut-parleurs, autres sorties de l'appareil. */
export function OutputMenu({ onClose }: { onClose: () => void }) {
  const [devices, setDevices] = useState<AudioOutputDevice[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const selected = getStoredOutputDeviceId() ?? 'default';

  useEffect(() => {
    let current = true;
    const refresh = () => void listAudioOutputs().then((list) => current && setDevices(list));
    refresh();
    navigator.mediaDevices?.addEventListener?.('devicechange', refresh);
    return () => {
      current = false;
      navigator.mediaDevices?.removeEventListener?.('devicechange', refresh);
    };
  }, []);

  const choose = async (deviceId: string) => {
    setBusy(deviceId);
    setError(null);
    try {
      await selectAudioOutput(deviceId === 'default' ? null : deviceId);
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('Changement de sortie impossible.'));
      setBusy(null);
    }
  };

  const options: AudioOutputDevice[] = [
    { deviceId: 'default', label: t('Cet appareil') },
    ...devices.filter((device) => device.deviceId !== 'default'),
  ];

  return (
    <Modal title={t('Où écouter ?')} onClose={onClose} width={400}>
      <ul className="-mx-2">
        {options.map(({ deviceId, label }) => {
          const active = selected === deviceId;
          const Icon: LucideIcon =
            deviceId === 'default' ? Laptop : /bluetooth/i.test(label) ? Bluetooth : Headphones;
          return (
            <li key={deviceId}>
              <button
                type="button"
                disabled={busy !== null}
                aria-pressed={active}
                onClick={() => void choose(deviceId)}
                className={`flex w-full items-center gap-3.5 rounded-card px-2 py-3 text-left font-bold transition hover:bg-line disabled:opacity-60 ${
                  active ? 'text-accent-text' : ''
                }`}
              >
                <Icon size={22} className="shrink-0" />
                <span className="min-w-0 flex-1 truncate">{label}</span>
                {active && <Equalizer />}
              </button>
            </li>
          );
        })}
      </ul>
      {options.length === 1 && (
        <p className="mt-2 text-sm leading-relaxed text-muted">
          {t('Branche un casque ou une enceinte : il s’affichera ici.')}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      )}
    </Modal>
  );
}
