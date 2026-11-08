import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Loader2, QrCode } from 'lucide-react';

import { pairingListRequest, pairingRevokeRequest, pairingStartRequest } from '../api/musicApi';
import { useConfirm } from '../components/common/ConfirmDialog';
import { useToast } from '../components/common/Toast';

function formatDate(value?: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

// ---------------------------------------------------------------- appariement

/** Appariement : QR scannable ou code à 6 caractères vers l'app mobile. */
export function PairingView() {
  const toast = useToast();
  const ask = useConfirm();
  const [pairing, setPairing] = useState<{ code: string; qr: string; expiresAt: string | null } | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [devices, setDevices] = useState<Array<{ id: string; device: string; linkedAt: string | null }>>([]);

  const loadDevices = async () => {
    try {
      const { pairings } = await pairingListRequest();
      setDevices(pairings);
    } catch {
      // La liste est un confort : le code reste génératable sans elle.
    }
  };

  useEffect(() => {
    void loadDevices();
  }, []);

  const generate = async () => {
    setBusy(true);
    try {
      const created = await pairingStartRequest();
      setPairing(created);
      const dataUrl = await QRCode.toDataURL(created.qr, { width: 220, margin: 1 });
      setQrDataUrl(dataUrl);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Génération impossible.');
    } finally {
      setBusy(false);
    }
  };

  const revoke = async (id: string, device: string) => {
    const ok = await ask({
      title: `Détacher « ${device} » ?`,
      description: 'Cet appareil perdra sa session Mixify immédiatement.',
      confirmLabel: 'Détacher',
      danger: true,
    });
    if (!ok) return;
    try {
      await pairingRevokeRequest(id);
      await loadDevices();
      toast.success('Appareil détaché.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Détachage impossible.');
    }
  };

  return (
    <div>
      <h3 className="text-xl font-bold text-white">Apparer un appareil</h3>
      <p className="mt-1 max-w-xl text-sm text-muted">
        Ouvre l’app mobile, scanne le QR ou saisis le code : l’appareil se connecte à ce même compte,
        sans mot de passe à retaper. Valide 10 minutes, usage unique.
      </p>

      <div className="mt-5 flex flex-wrap items-center gap-5">
        <div className="flex h-44 w-44 items-center justify-center rounded-panel border border-line bg-white p-2">
          {qrDataUrl ? (
            <img src={qrDataUrl} alt="QR d’appariement Mixify" className="h-full w-full" />
          ) : (
            <QrCode size={56} className="text-muted" />
          )}
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Ton code</p>
          <p
            className="mt-1 text-3xl font-extrabold tracking-[0.3em] text-white"
            aria-live="polite"
          >
            {pairing?.code ?? '······'}
          </p>
          {pairing?.expiresAt ? (
            <p className="mt-1 text-xs text-muted">
              Expire le {formatDate(pairing.expiresAt)} — régénère un code si besoin.
            </p>
          ) : null}
          <button
            type="button"
            disabled={busy}
            onClick={() => void generate()}
            className="mt-3 flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-black transition enabled:hover:scale-[1.02] disabled:opacity-40"
          >
            {busy ? <Loader2 size={15} className="animate-spin" /> : <QrCode size={15} />}
            {pairing ? 'Régénérer un code' : 'Générer un code'}
          </button>
        </div>
      </div>

      <h4 className="mt-8 text-base font-bold text-white">Appareils liés</h4>
      {devices.length === 0 ? (
        <p className="mt-2 text-sm text-muted">Aucun appareil lié pour l’instant.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {devices.map((device) => (
            <li
              key={device.id}
              className="flex items-center justify-between gap-3 rounded-card border border-line bg-card px-4 py-3"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">{device.device}</p>
                <p className="text-xs text-muted">Lié le {formatDate(device.linkedAt)}</p>
              </div>
              <button
                type="button"
                onClick={() => void revoke(device.id, device.device)}
                className="shrink-0 rounded-full border border-danger/40 px-3 py-1.5 text-xs font-bold text-danger transition hover:bg-danger/10"
              >
                Détacher
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
